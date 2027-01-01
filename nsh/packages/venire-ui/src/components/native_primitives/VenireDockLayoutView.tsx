/**
 * NSH-70 Native DockArea & ResizablePanelGroup Workspace View.
 * Rendering & native drag/resize belong to `nsh/base` `DockArea` / `ResizablePanelGroup`;
 * Undo/Redo stack, multi-monitor clamping, and layout persistence belong to Rust Core (`venire_state_core`).
 */
import { type JSX, Text, View } from "nsh";
import {
  DockArea,
  ResizablePanel,
  ResizablePanelGroup,
  type DockAreaLayout,
  type DockPanel,
  type DockTab,
} from "nsh/base";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface VenireDockLayoutViewProps {
  readonly layout: () => DockAreaLayout;
  readonly locked?: () => boolean;
  readonly compact?: () => boolean;
  readonly panelTitles: Readonly<Record<string, string>>;
  readonly renderPanel: (panel: DockPanel) => JSX.Element;
  readonly onLayoutChange?: (layout: DockAreaLayout) => void;
  readonly onPanelDropOutside?: (panel: string, screenPoint: { x: number; y: number } | null) => void;
  readonly testID?: string;
}

export function VenireDockLayoutView(props: VenireDockLayoutViewProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View testID={props.testID ?? "venire_dock_layout_view"} class="flex-1 w-full overflow-hidden rounded-[16px]">
      <DockArea
        testID="venire_native_dock_area"
        class="flex-1 w-full"
        layout={props.layout()}
        locked={props.locked?.() ?? false}
        compact={props.compact?.() ?? false}
        groupStyle={{
          backgroundColor: colors().surfaceContainerLow,
          borderWidth: 1,
          borderColor: colors().outlineVariant,
          borderRadius: 12,
        }}
        tabBarStyle={{
          height: 34,
          backgroundColor: colors().surfaceContainer,
          borderBottomWidth: 1,
          borderColor: colors().outlineVariant,
          paddingHorizontal: 6,
        }}
        handleStyle={{ backgroundColor: colors().outlineVariant }}
        renderTab={(tab: DockTab) => (
          <View
            testID={`dock_tab_${tab.panel}`}
            class="px-[10px] py-[4px] rounded-[8px] items-center justify-center"
            style={{
              backgroundColor: tab.active ? colors().secondaryContainer : "transparent",
            }}
          >
            <Text
              class="text-[12px] font-medium"
              style={{
                color: tab.active ? colors().onSecondaryContainer : colors().onSurfaceVariant,
              }}
            >
              {props.panelTitles[tab.panel] ?? tab.panel}
            </Text>
          </View>
        )}
        renderPanel={props.renderPanel}
        onLayoutChange={(e) => props.onLayoutChange?.(e.layout)}
        onPanelDropOutside={(e) => props.onPanelDropOutside?.(e.panel, e.screenPoint)}
      />
    </View>
  );
}

export interface VenireSplitPaneProps {
  readonly leftTitle: string;
  readonly rightTitle: string;
  readonly leftSize?: number;
  readonly leftContent: JSX.Element;
  readonly rightContent: JSX.Element;
  readonly onLeftResize?: (size: number) => void;
  readonly testID?: string;
}

export function VenireSplitPane(props: VenireSplitPaneProps) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <ResizablePanelGroup
      testID={props.testID ?? "venire_resizable_panel_group"}
      axis="horizontal"
      class="flex-1 w-full rounded-[14px] overflow-hidden"
      handleStyle={{ width: 2, backgroundColor: colors().outlineVariant }}
    >
      <ResizablePanel
        size={props.leftSize ?? 220}
        minSize={140}
        maxSize={420}
        onResize={(e) => props.onLeftResize?.(e.size)}
        style={{ backgroundColor: colors().surfaceContainerLow, padding: 10 }}
      >
        <Text class="text-[11px] font-semibold mb-[6px]" style={{ color: colors().onSurfaceVariant }}>
          {props.leftTitle}
        </Text>
        {props.leftContent}
      </ResizablePanel>
      <ResizablePanel minSize={200} style={{ backgroundColor: colors().surfaceContainer, padding: 10 }}>
        <Text class="text-[11px] font-semibold mb-[6px]" style={{ color: colors().onSurfaceVariant }}>
          {props.rightTitle}
        </Text>
        {props.rightContent}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
