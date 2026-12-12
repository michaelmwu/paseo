import { Text, View, type ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import {
  SIDEBAR_DISPLAY_MENU_TRIGGER_SIZE,
  SidebarDisplayPreferencesMenu,
} from "@/components/sidebar/display-preferences/menu";
import { sectionActionSlot } from "@/components/sidebar/sidebar-metrics";
import { SidebarSectionHeader } from "@/components/sidebar/sidebar-section-header";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsCompactFormFactor } from "@/constants/layout";
import { isWeb } from "@/constants/platform";
import { useSidebarCollapsedSectionsStore } from "@/stores/sidebar-collapsed-sections-store";

const stickyPosition = { position: "sticky", top: 0 } as unknown as ViewStyle;

/**
 * The Workspaces section header. It carries the display menu, which is the way back out of a
 * filter, so a list that a filter emptied still shows it. `ruled` is false when nothing sits
 * above it in the list and the nav separator already draws the line; `peek` is as on
 * `SidebarSectionHeader`.
 */
export function WorkspacesSectionHeader({
  ruled,
  peek,
  sticky = false,
}: {
  ruled: boolean;
  peek: boolean;
  sticky?: boolean;
}) {
  const isCompact = useIsCompactFormFactor();
  const collapsed = useSidebarCollapsedSectionsStore((state) => state.collapsedWorkspaces);
  const toggle = useSidebarCollapsedSectionsStore((state) => state.toggleWorkspacesCollapsed);
  const header = (
    <SidebarSectionHeader
      title="Workspaces"
      collapsed={collapsed}
      onToggle={toggle}
      ruled={ruled}
      showRule={false}
      peek={peek}
      testID="sidebar-workspaces-section-header"
      actions={isCompact ? undefined : displayMenuAction}
    />
  );
  return isWeb && sticky ? (
    <View style={[styles.stickySurface, stickyPosition]}>{header}</View>
  ) : (
    header
  );
}

function DisplayMenuAction() {
  return (
    <Tooltip delayDuration={300}>
      <TooltipTrigger asChild>
        <View style={styles.railSlot}>
          <SidebarDisplayPreferencesMenu />
        </View>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="center" offset={8}>
        <Text style={styles.tooltipText}>Display preferences</Text>
      </TooltipContent>
    </Tooltip>
  );
}

// One element for every render, so the header's `actions` prop keeps its identity.
const displayMenuAction = <DisplayMenuAction />;

const styles = StyleSheet.create((theme) => ({
  stickySurface: {
    zIndex: 1,
    marginHorizontal: -theme.spacing[2],
    paddingHorizontal: theme.spacing[2],
    backgroundColor: theme.colors.surfaceSidebar,
  },
  railSlot: sectionActionSlot(SIDEBAR_DISPLAY_MENU_TRIGGER_SIZE),
  tooltipText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.popoverForeground,
  },
}));
