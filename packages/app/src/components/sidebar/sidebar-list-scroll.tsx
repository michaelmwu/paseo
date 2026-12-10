import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type MutableRefObject,
  type ReactNode,
} from "react";
import {
  ScrollView,
  View,
  type CellRendererProps,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { createStore } from "zustand/vanilla";
import type { GestureType } from "react-native-gesture-handler";
import { NestableScrollContainer } from "react-native-draggable-flatlist";
import { StyleSheet } from "react-native-unistyles";
import { useSidebarJump } from "./sidebar-jump";
import { SidebarToastClearance } from "@/components/sidebar/sidebar-toast-region";
import { getScrollOffsetToRevealItem } from "@/components/ui/scroll-reveal";
import { isNative } from "@/constants/platform";

interface RowReveal {
  key: string;
  projectKey?: string;
  complete: boolean;
}

export function createSidebarRowRevealStore() {
  return createStore<{ request: RowReveal | null }>(() => ({ request: null }));
}
export const SidebarRowRevealContext = createContext<ReturnType<
  typeof createSidebarRowRevealStore
> | null>(null);
const RevealContext = createContext<
  ((block: View, isCurrent: () => boolean) => Promise<boolean>) | null
>(null);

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
    const measureRow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(async () => {
        const view = node.current;
        // A newer jump may already be queued before the panel commits its new target.
        const current = () =>
          active &&
          node.current === view &&
          readTarget() === target &&
          !useSidebarJump.getState().pending;
        if (view && !target.complete && (await reveal(view, current))) target.complete = true;
      });
    };
    retry.current = measureRow;
    measureRow();
    return () => {
      active = false;
      retry.current = null;
      cancelAnimationFrame(frame);
    };
  }, [target, reveal, readTarget]);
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
const NATIVE_FILL_PROPS = { CellRendererComponent: FillingCell } as object;

function measure(view: View | null): Promise<{ y: number; height: number } | null> {
  if (!view) return Promise.resolve(null);
  return new Promise((resolve) => {
    view.measureInWindow((_x, y, _width, height) => resolve({ y, height }));
  });
}

/**
 * How far the list's rows run past the bottom of its visible area, in pixels: negative when they
 * end above it. The scroll writes it; whatever covers the list's bottom reads it.
 */
interface RowsPastBottom {
  get: () => number;
  set: (pixels: number) => void;
  subscribe: (listener: () => void) => () => void;
}

function createRowsPastBottom(): RowsPastBottom {
  let pixels = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => pixels,
    set: (next) => {
      if (next === pixels) return;
      pixels = next;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const RowsPastBottomContext = createContext<RowsPastBottom | null>(null);

/** Shares the sidebar list's extent with what is drawn over its bottom, such as Archived. */
const BottomOverlapContext = createContext(0);

export function SidebarListExtentProvider({
  children,
  bottomOverlap = 0,
}: {
  children: ReactNode;
  bottomOverlap?: number;
}) {
  const [rowsPastBottom] = useState(createRowsPastBottom);
  return (
    <RowsPastBottomContext.Provider value={rowsPastBottom}>
      <BottomOverlapContext.Provider value={bottomOverlap}>
        {children}
      </BottomOverlapContext.Provider>
    </RowsPastBottomContext.Provider>
  );
}

// Layout rounds to fractions of a pixel; a row cut by less than this is not cut.
const CUT_TOLERANCE = 1;

/**
 * Whether the list has rows out of sight under something covering the bottom `cover` pixels of
 * its visible area. A scroll at its end with room to spare has none.
 */
export function useSidebarListRowsCutOff(cover: number): boolean {
  const rowsPastBottom = useContext(RowsPastBottomContext);
  const getSnapshot = useCallback(
    () => (rowsPastBottom ? rowsPastBottom.get() > CUT_TOLERANCE - cover : false),
    [rowsPastBottom, cover],
  );
  return useSyncExternalStore(
    rowsPastBottom?.subscribe ?? subscribeToNothing,
    getSnapshot,
    getSnapshot,
  );
}

function subscribeToNothing() {
  return () => {};
}

/**
 * Keeps the shared extent current: where the rows end, how tall the visible area is, and how far
 * it is scrolled. Native lists report the scroll when it settles; their container owns `onScroll`.
 * A list that shrinks under its scroll position, or one scrolled to a group it reveals, reports
 * no scroll at all, so the offset is capped at the furthest the content can scroll and a reveal
 * records where it scrolled.
 */
function useRowsPastBottomReporter() {
  const rowsPastBottom = useContext(RowsPastBottomContext);
  const extent = useRef({ rowsEnd: 0, viewport: 0, content: 0, scrolled: 0 });
  const report = useCallback(() => {
    const { rowsEnd, viewport, content, scrolled } = extent.current;
    const offset = Math.min(scrolled, Math.max(0, content - viewport));
    rowsPastBottom?.set(rowsEnd - offset - viewport);
  }, [rowsPastBottom]);
  const scrolledTo = useCallback(
    (offset: number) => {
      extent.current.scrolled = offset;
      report();
    },
    [report],
  );
  const onContentSizeChange = useCallback(
    (_width: number, height: number) => {
      extent.current.content = height;
      report();
    },
    [report],
  );
  const onViewportLayout = useCallback(
    (event: LayoutChangeEvent) => {
      extent.current.viewport = event.nativeEvent.layout.height;
      report();
    },
    [report],
  );
  const onRowsLayout = useCallback(
    (event: LayoutChangeEvent) => {
      extent.current.rowsEnd = event.nativeEvent.layout.y + event.nativeEvent.layout.height;
      report();
    },
    [report],
  );
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) =>
      scrolledTo(event.nativeEvent.contentOffset.y),
    [scrolledTo],
  );
  return { onViewportLayout, onRowsLayout, onContentSizeChange, onScroll, scrolledTo };
}

/** The scrolling body of the sidebar list. */
export function SidebarListScroll({
  children,
  testID,
  parentGestureRef,
  stickyHeaderIndices,
  contentContainerStyle,
}: {
  children: ReactNode;
  testID: string;
  parentGestureRef?: MutableRefObject<GestureType | undefined>;
  stickyHeaderIndices?: number[];
  contentContainerStyle?: ComponentProps<typeof ScrollView>["contentContainerStyle"];
}) {
  const viewportRef = useRef<View>(null);
  const contentRef = useRef<View>(null);
  const scrollRef = useRef<ScrollView>(null);
  const stickyHeaderRef = useRef<View>(null);
  const extent = useRowsPastBottomReporter();
  const bottomOverlap = useContext(BottomOverlapContext);
  const overlapRef = useRef(bottomOverlap);
  const overlapStyle = useMemo(() => ({ height: bottomOverlap }), [bottomOverlap]);
  const {
    scrolledTo,
    onScroll: reportScroll,
    onViewportLayout: reportViewport,
    onContentSizeChange: reportContentSize,
  } = extent;

  // Opening a workspace can resize the list again after the row first appears (e.g. Archived
  // measures its footer). Keep that row visible across the resize until the user scrolls away.
  const lastReveal = useRef<{ block: View; current: () => boolean; offset: number } | null>(null);
  const measurement = useRef(0);
  const reveal = useCallback(
    async (block: View, isCurrent: () => boolean) => {
      const revision = ++measurement.current;
      const [viewport, content, group, stickyHeader] = await Promise.all([
        measure(viewportRef.current),
        measure(contentRef.current),
        measure(block),
        measure(stickyHeaderRef.current),
      ]);
      if (
        revision !== measurement.current ||
        !viewport?.height ||
        !content ||
        !group?.height ||
        !isCurrent()
      )
        return false;
      const offset = viewport.y - content.y;
      const stickyInset =
        stickyHeader && stickyHeader.y <= viewport.y + 1 ? stickyHeader.height : 0;
      const next = getScrollOffsetToRevealItem({
        currentOffset: offset,
        viewportHeight: Math.max(0, viewport.height - overlapRef.current - stickyInset),
        itemTop: group.y - content.y - stickyInset,
        itemHeight: group.height,
      });
      lastReveal.current = { block, current: isCurrent, offset: next };
      if (Math.abs(next - offset) > 0.5) {
        scrollRef.current?.scrollTo({ y: next, animated: false });
        scrolledTo(next);
      }
      return true;
    },
    [scrolledTo],
  );

  const followLastReveal = useCallback(() => {
    const last = lastReveal.current;
    if (last?.current()) void reveal(last.block, last.current);
  }, [reveal]);
  useLayoutEffect(() => {
    const previous = overlapRef.current;
    overlapRef.current = bottomOverlap;
    if (bottomOverlap > previous) followLastReveal();
  }, [bottomOverlap, followLastReveal]);

  const onNativeContentSizeChange = useCallback(
    (width: number, height: number) => {
      reportContentSize(width, height);
      // As the native window fills around a distant destination, measured cells replace
      // estimated spacer heights. Re-check the row until the user takes over the scroll.
      followLastReveal();
    },
    [reportContentSize, followLastReveal],
  );
  const stopFollowing = useCallback(() => {
    ++measurement.current;
    lastReveal.current = null;
  }, []);

  const onViewportLayout = useCallback(
    (event: LayoutChangeEvent) => {
      reportViewport(event);
      followLastReveal();
    },
    [reportViewport, followLastReveal],
  );
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const last = lastReveal.current;
      if (last && Math.abs(event.nativeEvent.contentOffset.y - last.offset) > 1) stopFollowing();
      reportScroll(event);
    },
    [reportScroll, stopFollowing],
  );

  // Keep the pinned Workspaces header a direct child of the web scroll view.
  const stickyContent = stickyHeaderIndices?.length
    ? [
        <View key="sidebar-scroll-origin" ref={contentRef} collapsable={false} />,
        ...Children.toArray(children).map((child, index) =>
          stickyHeaderIndices.includes(index) ? (
            <View
              key={isValidElement(child) ? child.key : "sidebar-sticky-header"}
              ref={stickyHeaderRef}
              collapsable={false}
            >
              {child}
            </View>
          ) : (
            child
          ),
        ),
        <SidebarToastClearance key="sidebar-scroll-clearance" />,
      ]
    : null;

  const content = (
    <View ref={contentRef} style={FILL} collapsable={false}>
      {/* Measured on its own, without the fill and the room left for toasts: where the rows end.
          Web reports a view's layout only when its size changes, so this is the rows' own box. */}
      <View onLayout={extent.onRowsLayout} collapsable={false}>
        {children}
      </View>
      {bottomOverlap > 0 ? <View style={overlapStyle} /> : null}
      <SidebarToastClearance />
    </View>
  );

  return (
    <RevealContext.Provider value={reveal}>
      <View
        ref={viewportRef}
        style={styles.viewport}
        collapsable={false}
        onLayout={onViewportLayout}
      >
        {isNative ? (
          <NestableScrollContainer
            // The native container forwards this gesture ref to its host scroll view.
            {...({ simultaneousHandlers: parentGestureRef } as object)}
            {...NATIVE_FILL_PROPS}
            // The container hands out the host scroll view, typed as gesture-handler's.
            ref={scrollRef as unknown as ComponentProps<typeof NestableScrollContainer>["ref"]}
            style={styles.viewport}
            contentContainerStyle={[styles.listContent, contentContainerStyle]}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={onNativeContentSizeChange}
            onScrollBeginDrag={stopFollowing}
            onScrollEndDrag={onScroll}
            onMomentumScrollEnd={onScroll}
            testID={testID}
          >
            {content}
          </NestableScrollContainer>
        ) : (
          <ScrollView
            ref={scrollRef}
            stickyHeaderIndices={stickyHeaderIndices?.map((index) => index + 1)}
            style={styles.viewport}
            contentContainerStyle={[styles.listContent, contentContainerStyle]}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={extent.onContentSizeChange}
            onScroll={onScroll}
            scrollEventThrottle={16}
            testID={testID}
          >
            {stickyContent ?? content}
          </ScrollView>
        )}
      </View>
    </RevealContext.Provider>
  );
}

const styles = StyleSheet.create((theme) => ({
  viewport: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    // Section headers and group blocks carry their own vertical space, so the list adds none.
    // Room for the sidebar toast comes from SidebarToastClearance at the end of the content.
    paddingHorizontal: theme.spacing[2],
  },
}));
