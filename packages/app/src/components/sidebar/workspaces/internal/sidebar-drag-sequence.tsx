import {
  useCallback,
  useContext,
  useSyncExternalStore,
  useLayoutEffect,
  useRef,
  type MutableRefObject,
  type ReactElement,
  type RefObject,
} from "react";
import type { ViewStyle } from "react-native";
import type { GestureType } from "react-native-gesture-handler";
import { SidebarSurfaceProvider, useSidebarSurface } from "@/components/sidebar-surface";
import {
  usesViewportWindow,
  useViewportWindowHold,
  ViewportWindowCell,
} from "@/components/viewport-window";
import { SidebarRowRevealContext } from "@/components/sidebar/sidebar-list-scroll";
import { usesTouchLongPressHold } from "@/constants/touch-timing";
import { SortableList, type SortableListCellInfo, type SortableListRenderItemInfo } from "@/dnd";
import { useSidebarModelPortalBridge } from "./model-provider";
import {
  SidebarWorkspaceSwitchProvider,
  useSidebarWorkspaceSwitch,
} from "./sidebar-workspace-switch-context";

export interface SidebarDragPressGuard {
  didDragRef: RefObject<boolean>;
  onPressIn: () => void;
  consumeDidDrag: () => boolean;
}

/**
 * Single press-suppression policy for draggable sidebar rows and headers: suppresses a trailing
 * `onPress` after a committed touch long-press drag lifts and releases in place.
 */
export function useSidebarDragPressGuard(isDragging: boolean): SidebarDragPressGuard {
  const didDragRef = useRef(false);
  useLayoutEffect(() => {
    if (usesTouchLongPressHold && isDragging) {
      didDragRef.current = true;
    }
  }, [isDragging]);

  const onPressIn = useCallback(() => {
    didDragRef.current = false;
  }, []);

  const consumeDidDrag = useCallback(() => {
    if (!didDragRef.current) return false;
    didDragRef.current = false;
    return true;
  }, []);

  return { didDragRef, onPressIn, consumeDidDrag };
}

/** A lifted item outlives scrolling away from its slot, along with the group it came from. */
function LiftedItemHold() {
  useViewportWindowHold(true);
  return null;
}
const noopSubscribe = () => () => {};

export interface SidebarDragSequenceProps<T> {
  kind: "project" | "workspace";
  items: readonly T[];
  keyExtractor: (item: T) => string;
  estimateItemHeight: (item: T) => number;
  renderItem: (info: SortableListRenderItemInfo<T>) => ReactElement;
  onReorderKeys: (reorderedVisibleKeys: string[]) => void;
  disabled?: boolean;
  testID?: string;
  containerStyle?: ViewStyle;
  parentGestureRef?: MutableRefObject<GestureType | undefined>;
}

/**
 * The single drag adapter for every reorderable sidebar sequence (pinned rows, manual project
 * workspace rows, and whole project sections). Coordinates with `SidebarListScroll`'s outer
 * `ScrollScope` and `withContentDrag`, preserves simultaneous drawer close-swipe arbitration,
 * reattaches native handlers across retained host transitions, and bridges sidebar contexts into
 * the root `<DragOverlayHost>` preview. Each slot stays mounted so drop targets stay measurable;
 * when `ViewportWindow` is active, `renderCell` windows the entire `SortableRow` (including
 * `SortableTransformHost` and drag handlers) so offscreen items do not allocate Reanimated hosts.
 */
export function SidebarDragSequence<T>({
  kind,
  items,
  keyExtractor,
  estimateItemHeight,
  renderItem,
  onReorderKeys,
  disabled = false,
  testID,
  containerStyle,
  parentGestureRef,
}: SidebarDragSequenceProps<T>) {
  const revealStore = useContext(SidebarRowRevealContext);
  const readRevealKey = useCallback(() => {
    const request = revealStore?.getState().request;
    if (!request) return null;
    if (kind === "project") return request.projectKey ?? null;
    return request.key.startsWith("workspace:") ? request.key.slice("workspace:".length) : null;
  }, [kind, revealStore]);
  const revealKey = useSyncExternalStore(
    revealStore?.subscribe ?? noopSubscribe,
    readRevealKey,
    readRevealKey,
  );
  const revealIndex =
    revealKey === null ? -1 : items.findIndex((item) => keyExtractor(item) === revealKey);
  const bridgeModel = useSidebarModelPortalBridge();
  const sidebarSurface = useSidebarSurface();
  const switchCommand = useSidebarWorkspaceSwitch();

  const handleReorder = useCallback(
    (reorderedItems: T[]) => {
      onReorderKeys(reorderedItems.map(keyExtractor));
    },
    [keyExtractor, onReorderKeys],
  );

  const renderListItem = useCallback(
    (info: SortableListRenderItemInfo<T>): ReactElement => {
      const element = renderItem(info);
      if (!info.isDragging) return element;
      return (
        <>
          <LiftedItemHold />
          {bridgeModel(
            <SidebarSurfaceProvider surface={sidebarSurface}>
              <SidebarWorkspaceSwitchProvider value={switchCommand}>
                {element}
              </SidebarWorkspaceSwitchProvider>
            </SidebarSurfaceProvider>,
          )}
        </>
      );
    },
    [bridgeModel, renderItem, sidebarSurface, switchCommand],
  );

  const renderWindowedCell = useCallback(
    ({ item, children }: SortableListCellInfo<T>): ReactElement => (
      <ViewportWindowCell
        retained={keyExtractor(item) === revealKey}
        estimatedHeight={estimateItemHeight(item)}
      >
        {children}
      </ViewportWindowCell>
    ),
    [estimateItemHeight, keyExtractor, revealKey],
  );

  return (
    <SortableList
      testID={testID}
      data={items}
      keyExtractor={keyExtractor}
      renderItem={renderListItem}
      renderCell={usesViewportWindow ? renderWindowedCell : undefined}
      retainedIndex={revealIndex >= 0 ? revealIndex : undefined}
      onReorder={handleReorder}
      handleOnly
      disabled={disabled}
      simultaneousGestureRef={parentGestureRef}
      retainedGestureHost
      virtualized={!usesViewportWindow}
      style={containerStyle}
    />
  );
}
