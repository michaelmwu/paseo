import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  type ComponentType,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type Ref,
} from "react";
import {
  ScrollView,
  View,
  type CellRendererProps,
  type FlatList as RNFlatList,
  type FlatListProps,
  type ViewStyle,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { FlatList as GHFlatList } from "react-native-gesture-handler";
import { StyleSheet } from "react-native-unistyles";
import { useSidebarSurface } from "@/components/sidebar-surface";
import { withContentDrag } from "@/components/ui/content-drag";
import { createStore } from "zustand/vanilla";
import { finishSidebarJump, useSidebarJump, type SidebarJump } from "./sidebar-jump";
import { EdgeFade } from "@/components/ui/edge-fade";
import { useRetainedPanelActive } from "@/components/retained-panel";
import {
  SidebarToastClearance,
  useSidebarToastOverlap,
} from "@/components/sidebar/sidebar-toast-region";
import { usesViewportWindow, ViewportWindow } from "@/components/viewport-window";
import { isNative } from "@/constants/platform";
import { useDragScrollContainer, type ScrollableRef } from "@/dnd";

interface RowReveal {
  jump?: SidebarJump;
  expandIfClipped?: () => boolean;
  key: string;
  projectKey?: string;
  complete: boolean;
  alignTop?: boolean;
}

export function createSidebarRowRevealStore() {
  return createStore<{
    request: RowReveal | null;
    highlightedProject: SidebarJump | null;
    highlightKey?: string;
  }>(() => ({
    request: null,
    highlightedProject: null,
  }));
}
export const SidebarRowRevealContext = createContext<ReturnType<
  typeof createSidebarRowRevealStore
> | null>(null);
export function useSidebarRevealRequest() {
  const store = useContext(SidebarRowRevealContext);
  const current = () => store?.getState().request ?? null;
  return useSyncExternalStore(store?.subscribe ?? subscribeToNothing, current, current);
}

export function useProjectJumpHighlight(projectKey: string) {
  const store = useContext(SidebarRowRevealContext);
  const readJump = () => {
    const jump = store?.getState().highlightedProject;
    return store?.getState().highlightKey === projectKey ? (jump ?? null) : null;
  };
  const jump = useSyncExternalStore(store?.subscribe ?? subscribeToNothing, readJump, readJump);
  return { jump, store };
}

interface RowFollow {
  target: RowReveal;
  current: () => boolean;
  retry: () => void;
  complete: () => void;
}

const RevealContext = createContext<((block: View, follow?: RowFollow) => Promise<void>) | null>(
  null,
);

/** A request survives a folded section mounting its row, and is consumed only after layout. */
export function useSidebarRevealRow(key: string, dragRef?: (node: unknown) => void) {
  const store = useContext(SidebarRowRevealContext);
  const readTarget = useCallback(() => {
    const request = store?.getState().request;
    return request?.key === key ? request : null;
  }, [key, store]);
  const target = useSyncExternalStore(
    store?.subscribe ?? subscribeToNothing,
    readTarget,
    readTarget,
  );
  const reveal = useContext(RevealContext);
  const node = useRef<View | null>(null);
  const ref = useCallback(
    (view: View | null) => {
      node.current = view;
      dragRef?.(view);
    },
    [dragRef],
  );
  const retry = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    if (!target || target.complete || !reveal) return;
    let active = true;
    let frame = 0;
    const complete = () => {
      if (target.complete) return;
      target.complete = true;
      if (target.jump?.kind === "project")
        store?.setState({ highlightedProject: target.jump, highlightKey: target.projectKey });
      finishSidebarJump(target.jump);
    };
    const measureRow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(async () => {
        const view = node.current;
        // A newer jump may already be queued before the panel commits its new target.
        const current = () => {
          const pending = useSidebarJump.getState().pending;
          return (
            active &&
            node.current === view &&
            readTarget() === target &&
            (!pending || pending === target.jump)
          );
        };
        if (view && !target.complete && current())
          await reveal(view, { target, current, retry: measureRow, complete });
      });
    };
    retry.current = measureRow;
    measureRow();
    return () => {
      active = false;
      retry.current = null;
      cancelAnimationFrame(frame);
    };
  }, [target, reveal, readTarget, store]);
  const onLayout = useCallback(() => retry.current?.(), []);
  return { ref, onLayout: target ? onLayout : undefined, collapsable: false };
}

/** The native container is a one-cell list, and that cell has to fill it like the content does. */
function FillingCell({ children, style, onLayout }: CellRendererProps<number>) {
  return (
    <View style={[style, FILL]} onLayout={onLayout}>
      {children}
    </View>
  );
}

const FILL = { flexGrow: 1 } as const;
const CONTENT_CELL: readonly number[] = [0];
const contentCellKey = () => "content";
const ContentDragFlatList = withContentDrag<FlatListProps<number>, RNFlatList<number>>(
  GHFlatList as unknown as ComponentType<FlatListProps<number> & { ref?: Ref<RNFlatList<number>> }>,
);
// Web vertical ScrollViews default to touch-action: auto, which makes Chromium
// fire pointercancel on horizontal swipes instead of letting closeGesture run.
const WEB_VIEWPORT_TOUCH_STYLE = isNative
  ? undefined
  : ({ touchAction: "pan-y" } as unknown as ViewStyle);

interface VerticalBounds {
  y: number;
  height: number;
}

function isRowClipped(row: VerticalBounds, viewport: VerticalBounds, bottomOverlap: number) {
  const visibleHeight = viewport.height - bottomOverlap;
  return (
    visibleHeight > 0 &&
    (row.y < viewport.y - 0.5 || row.y + row.height > viewport.y + visibleHeight + 0.5)
  );
}

async function measureRowBounds(viewport: View | null, content: View | null, row: View) {
  const [frame, list, item] = await Promise.all([
    measure(viewport),
    measure(content),
    measure(row),
  ]);
  return frame?.height && list && item?.height
    ? { viewport: frame, content: list, group: item }
    : null;
}

function rowJumpLayout(
  row: VerticalBounds,
  viewport: VerticalBounds,
  content: VerticalBounds,
  tail: VerticalBounds,
  bottomOverlap: number,
  wasAligned: boolean,
  topInset = 0,
  jump?: SidebarJump,
) {
  // Leave context above the project and room for its children below it.
  const isProject = jump?.kind === "project";
  const projectInset = isProject
    ? Math.max(0, Math.floor((viewport.height - bottomOverlap - row.height) / 3))
    : 0;
  const alignTop = isProject || wasAligned || isRowClipped(row, viewport, bottomOverlap);
  const offset = alignTop
    ? Math.max(0, row.y - content.y - topInset - projectInset)
    : viewport.y - topInset - content.y;
  // Top-aligning the last rows requires extra room beyond the natural content.
  const room =
    offset > 0.5
      ? Math.max(0, Math.ceil(content.y + offset + viewport.height + topInset - tail.y))
      : 0;
  return {
    alignTop,
    offset,
    room,
    needsLayout: offset > Math.max(0, content.height - viewport.height - topInset) + 0.5,
  };
}

function measure(view: View | null): Promise<VerticalBounds | null> {
  if (!view) return Promise.resolve(null);
  return new Promise((resolve) => {
    view.measureInWindow((_x, y, _width, height) => resolve({ y, height }));
  });
}

/**
 * What floats over the bottom of the sidebar list, in pixels from the list's bottom edge: `list`
 * is the room the list leaves after its last row so that row can scroll clear, and `toasts` is
 * where the toast stage ends.
 */
export interface SidebarListBottomInsets {
  list: number;
  toasts: number;
}

const NO_BOTTOM_INSETS: SidebarListBottomInsets = { list: 0, toasts: 0 };
const BottomInsetsContext = createContext<SidebarListBottomInsets>(NO_BOTTOM_INSETS);
const TopScrimHeightContext = createContext<number>(0);

/** Declares controls floating over the sidebar list's bottom edge. */
export function SidebarListBottomInsetsProvider({
  insets,
  children,
}: {
  insets: SidebarListBottomInsets;
  children: ReactNode;
}) {
  return <BottomInsetsContext.Provider value={insets}>{children}</BottomInsetsContext.Provider>;
}

/** Declares the height of the top dissolve scrim over the sidebar scroll viewport. */
export function SidebarListTopScrimProvider({
  height,
  children,
}: {
  height: number;
  children: ReactNode;
}) {
  return <TopScrimHeightContext.Provider value={height}>{children}</TopScrimHeightContext.Provider>;
}

export function useSidebarListBottomInsets(): SidebarListBottomInsets {
  return useContext(BottomInsetsContext);
}

function subscribeToNothing() {
  return () => {};
}

export function SidebarSectionScroll({
  leading,
  children: [pinnedSection, header, rows],
  testID,
  scrollResetKey,
}: {
  leading?: ReactNode;
  children: [ReactNode, ReactNode, ReactNode];
  testID: string;
  scrollResetKey?: number;
}) {
  return (
    <SidebarListScroll
      leading={leading}
      pinnedSection={pinnedSection}
      header={header}
      testID={testID}
      scrollResetKey={scrollResetKey}
    >
      {rows}
    </SidebarListScroll>
  );
}

function topInsetForRow(
  sticky: boolean,
  height: number,
  group: VerticalBounds,
  preamble: VerticalBounds,
) {
  return sticky && group.y >= preamble.y + preamble.height - 0.5 ? height : 0;
}

/** The scrolling body of the sidebar list. */
export function SidebarListScroll({
  leading,
  header,
  pinnedSection,
  children,
  testID,
  scrollResetKey,
}: {
  /** Scrolls ahead of the rows, edge to edge: it keeps its own horizontal inset. */
  leading?: ReactNode;
  pinnedSection?: ReactNode;
  header?: ReactNode;
  children: ReactNode;
  testID: string;
  /** Incrementing this resets scroll to top without remounting the persistent native scroll host. */
  scrollResetKey?: number;
}) {
  const sticky = Boolean(header && (leading || pinnedSection));
  const headerHeight = useRef(0);
  const hasStickyHeader = useRef(sticky);
  hasStickyHeader.current = sticky;
  const viewportRef = useRef<View>(null);
  const contentRef = useRef<View>(null);
  const scrollRef = useRef<ScrollableRef | null>(null);
  const { scrollProps, scrollTo, ScrollScope } = useDragScrollContainer({
    scrollRef,
    axis: "vertical",
  });
  const tailRef = useRef<View>(null);
  const [tailHeight, setTailHeight] = useState(0);
  const tailStyle = useMemo(() => ({ height: tailHeight }), [tailHeight]);

  const { list: bottomInset, toasts: toastInset } = useSidebarListBottomInsets();
  const toastCoverage = useSidebarToastOverlap();
  const bottomOverlap =
    toastCoverage === null ? null : Math.max(bottomInset, toastInset + toastCoverage);
  const overlapRef = useRef(bottomOverlap);
  const overlapStyle = useMemo(() => ({ height: bottomInset }), [bottomInset]);
  // Native virtualization can shift the target after a jump. Follow rows that actually
  // needed scrolling while their measured cells settle.
  const lastReveal = useRef<{
    block: View;
    follow: RowFollow;
    offset: number;
  } | null>(null);
  const measurement = useRef(0);
  const rowStore = useContext(SidebarRowRevealContext);
  const panelActive = useRetainedPanelActive();
  const reveal = useCallback(
    async (block: View, follow?: RowFollow) => {
      const revision = ++measurement.current;
      const [bounds, tail] = await Promise.all([
        measureRowBounds(viewportRef.current, contentRef.current, block),
        follow ? measure(tailRef.current) : null,
      ]);
      if (!bounds || revision !== measurement.current || (follow && !follow.current())) return;
      const { viewport, content, group } = bounds;
      const inset = topInsetForRow(hasStickyHeader.current, headerHeight.current, group, content);
      const visible = { y: viewport.y + inset, height: viewport.height - inset };
      const offset = viewport.y - content.y;
      let next = offset;
      if (follow) {
        if (!tail) return;
        const overlap = overlapRef.current;
        if (overlap === null) {
          lastReveal.current = { block, follow, offset };
          return;
        }
        const {
          alignTop,
          offset: destination,
          room,
          needsLayout,
        } = rowJumpLayout(
          group,
          visible,
          hasStickyHeader.current
            ? { y: content.y, height: tail.y + tail.height - content.y }
            : content,
          tail,
          overlap,
          follow.target.alignTop === true,
          inset,
          follow.target.jump,
        );
        follow.target.alignTop = alignTop;
        if (alignTop && !follow.target.complete && follow.target.expandIfClipped?.()) {
          follow.retry();
          return;
        }
        setTailHeight(room);
        if (needsLayout) {
          lastReveal.current = { block, follow, offset };
          return; // Retry once the tail has enlarged the scroll range.
        }
        next = destination;
        lastReveal.current = alignTop ? { block, follow, offset: next } : null;
      } else {
        lastReveal.current = null;
        next += Math.max(
          0,
          Math.min(group.y + group.height - viewport.y - viewport.height, group.y - visible.y),
        );
      }
      if (Math.abs(next - offset) > 0.5) {
        scrollTo(next, { animated: !follow });
      }
      if (follow) follow.complete();
    },
    [scrollTo],
  );

  const followLastReveal = useCallback(() => {
    const last = lastReveal.current;
    if (last?.follow.current()) void reveal(last.block, last.follow);
  }, [reveal]);
  useLayoutEffect(() => {
    const previous = overlapRef.current;
    overlapRef.current = bottomOverlap;
    if (bottomOverlap !== previous && !lastReveal.current?.follow.target.complete)
      followLastReveal();
  }, [bottomOverlap, followLastReveal]);

  const stopFollowing = useCallback(() => {
    ++measurement.current;
    lastReveal.current = null;
  }, []);

  const onDragStart = useCallback(() => {
    stopFollowing();
    if (!panelActive || !rowStore) return;
    rowStore.setState({ request: null });
    // The visible list owns the jump even if the directory cannot place its row yet.
    finishSidebarJump(useSidebarJump.getState().pending ?? undefined);
  }, [panelActive, rowStore, stopFollowing]);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      const last = lastReveal.current;
      if (last && Math.abs(contentOffset.y - last.offset) > 1) stopFollowing();
      const maxOffset = contentSize.height - layoutMeasurement.height;
      const discardTail = lastReveal.current?.follow.current() ? 0 : tailHeight;
      if (contentOffset.y <= Math.max(0, maxOffset - discardTail) + 0.5) {
        if (discardTail) setTailHeight(0);
      }
    },
    [stopFollowing, tailHeight],
  );
  const prevScrollResetKeyRef = useRef(scrollResetKey);
  useLayoutEffect(() => {
    if (scrollResetKey !== undefined && prevScrollResetKeyRef.current !== scrollResetKey) {
      prevScrollResetKeyRef.current = scrollResetKey;
      stopFollowing();
      setTailHeight(0);
      scrollTo(0, { animated: false });
    }
  }, [scrollResetKey, stopFollowing, scrollTo]);
  const topScrimHeight = useContext(TopScrimHeightContext);
  const sidebarSurface = useSidebarSurface();
  const topScrimStyle = useMemo(
    () => (topScrimHeight > 0 ? [styles.topScrim, { height: topScrimHeight }] : null),
    [topScrimHeight],
  );

  const body = useMemo(
    () => (
      <View style={FILL}>
        <View style={styles.rows}>{children}</View>
        <SidebarToastClearance />
        {bottomInset > 0 ? <View style={overlapStyle} /> : null}
        <View ref={tailRef} style={tailStyle} collapsable={false} onLayout={followLastReveal} />
      </View>
    ),
    [children, bottomInset, overlapStyle, tailStyle, followLastReveal],
  );
  const before = (
    <View ref={contentRef} collapsable={false}>
      {leading}
      <View style={styles.rows}>{pinnedSection}</View>
    </View>
  );
  const onHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    headerHeight.current = event.nativeEvent.layout.height;
  }, []);
  const bar = useMemo(
    () => (
      <View style={[styles.rows, styles.header]} onLayout={onHeaderLayout}>
        {header}
      </View>
    ),
    [header, onHeaderLayout],
  );
  const content = useMemo(
    () => (
      <View ref={contentRef} style={FILL} collapsable={false}>
        {leading}
        {pinnedSection ? <View style={styles.rows}>{pinnedSection}</View> : null}
        {body}
      </View>
    ),
    [leading, pinnedSection, body],
  );
  // The native nestable host is a one-cell FlatList. Pin that cell between the preamble
  // and rows; sticky indices on children nested inside the cell have no effect.
  const renderNativeContent = useCallback(() => (sticky ? bar : content), [sticky, bar, content]);
  const onNativeSize = useCallback(
    (w: number, h: number) => {
      scrollProps.onContentSizeChange(w, h);
      followLastReveal();
    },
    [scrollProps, followLastReveal],
  );
  const onWebScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollProps.onScroll(event);
      onScroll(event);
    },
    [scrollProps, onScroll],
  );
  const windowProps = useMemo(
    () => ({ ...scrollProps, onScroll: onWebScroll, scrollEventThrottle: 16 }),
    [scrollProps, onWebScroll],
  );
  const nativeSections = sticky
    ? { ListHeaderComponent: before, ListFooterComponent: body, stickyHeaderIndices: [1] }
    : { CellRendererComponent: FillingCell };

  return (
    <ScrollScope>
      <RevealContext.Provider value={reveal}>
        {header && !sticky ? bar : null}
        <View
          ref={viewportRef}
          style={styles.viewport}
          collapsable={false}
          onLayout={followLastReveal}
        >
          {!usesViewportWindow ? (
            <ContentDragFlatList
              data={CONTENT_CELL}
              keyExtractor={contentCellKey}
              renderItem={renderNativeContent}
              {...nativeSections}
              {...scrollProps}
              keyboardShouldPersistTaps="handled"
              ref={scrollRef as unknown as Ref<RNFlatList<number>>}
              style={styles.viewport}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={onNativeSize}
              onScrollBeginDrag={onDragStart}
              onScrollEndDrag={onScroll}
              onMomentumScrollEnd={onScroll}
              testID={testID}
            />
          ) : (
            <ViewportWindow scrollRef={scrollRef} scrollProps={windowProps}>
              {({ scrollProps: windowScrollProps }) => (
                <ScrollView
                  ref={scrollRef as unknown as Ref<ScrollView>}
                  {...scrollProps}
                  {...windowScrollProps}
                  style={[styles.viewport, WEB_VIEWPORT_TOUCH_STYLE]}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                  stickyHeaderIndices={sticky ? [1] : undefined}
                  scrollEventThrottle={16}
                  testID={testID}
                >
                  {sticky ? before : content}
                  {sticky ? bar : null}
                  {sticky ? body : null}
                </ScrollView>
              )}
            </ViewportWindow>
          )}
          {topScrimStyle ? (
            <EdgeFade
              edge="top"
              solidFraction={0}
              backdrop={sidebarSurface}
              style={topScrimStyle}
              testID="sidebar-top-scrim"
            />
          ) : null}
        </View>
      </RevealContext.Provider>
    </ScrollScope>
  );
}

/**
 * For a sidebar group that opens from its header: call `expanding` as the user opens it, and
 * put `ref` and `onLayout` on the view holding the header and its rows. Rows that would land
 * below the visible area are scrolled into it.
 */
export function useSidebarGroupReveal() {
  const reveal = useContext(RevealContext);
  const ref = useRef<View>(null);
  // Only a press scrolls: a group restored as open must not move the list on load.
  const pending = useRef(false);
  const expanding = useCallback(() => {
    pending.current = true;
  }, []);
  const onLayout = useCallback(() => {
    if (!pending.current) return;
    pending.current = false;
    if (ref.current) void reveal?.(ref.current);
  }, [reveal]);
  return { ref, onLayout, expanding };
}

const styles = StyleSheet.create((theme) => ({
  viewport: {
    flex: 1,
  },
  // Section headers and group blocks carry their own vertical space, so the list adds none.
  // Room for the sidebar toast comes from SidebarToastClearance at the end of the content.
  listContent: {
    flexGrow: 1,
  },
  header: { backgroundColor: theme.colors.surfaceSidebar },
  rows: {
    paddingHorizontal: theme.spacing[2],
  },
  topScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
}));
