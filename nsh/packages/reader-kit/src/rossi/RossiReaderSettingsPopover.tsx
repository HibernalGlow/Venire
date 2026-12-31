// Clean MD3E Bento popover for Reader Quick Settings (`popup() === "settings"`).
// Replaces the cramped flat wrapped chip box with structured grouped cards,
// M3 Switches, and quick-action rows. Zero hardcoded hex colors.

import { Scroll, Text, View } from "nsh";
import { Card, Icon, IconButton, Switch } from "nsh-m3";
import {
  CLOSE,
  DASHBOARD,
  LAYERS,
  PUSH_PIN,
  SETTINGS,
  TUNE,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";

export interface RossiReaderSettingsPopoverProps {
  readonly topPinned: boolean;
  readonly bottomPinned: boolean;
  readonly showThumbnails: boolean;
  readonly showEdgeProgress: boolean;
  readonly showPageBadge: boolean;
  readonly hoverRevealEnabled: boolean;
  readonly showHoverReveal: boolean;
  readonly loupeEnabled: boolean;
  readonly nineGridPreview: boolean;
  readonly radialOpen: boolean;
  readonly onToggleTopPin: () => void;
  readonly onToggleBottomPin: () => void;
  readonly onToggleThumbnails: () => void;
  readonly onToggleEdgeProgress: () => void;
  readonly onTogglePageBadge: () => void;
  readonly onToggleHoverReveal: () => void;
  readonly onToggleLoupe: () => void;
  readonly onOpenNineGrid: () => void;
  readonly onOpenRadialMenu: () => void;
  readonly onClose: () => void;
}

function SettingSwitchRow(props: {
  readonly testID?: string;
  readonly label: string;
  readonly checked: boolean;
  readonly onToggle: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onToggle}
      class="flex-row items-center justify-between gap-[10px] py-[2px]"
    >
      <Text
        class="truncate"
        style={{
          fontSize: 12,
          fontWeight: "600",
          color: theme().colors.onSurface,
        }}
      >
        {props.label}
      </Text>
      <Switch
        checked={props.checked}
        icons
        accessibilityLabel={props.label}
        onChange={props.onToggle}
      />
    </View>
  );
}

function ToolActionTile(props: {
  readonly testID?: string;
  readonly icon: typeof TUNE;
  readonly label: string;
  readonly active?: boolean;
  readonly onPress: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      class="flex-1 flex-row items-center justify-center gap-[6px] px-[10px] py-[8px]"
      style={{
        borderRadius: 12,
        backgroundColor: props.active
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerHighest,
      }}
    >
      <Icon
        source={props.icon}
        size={15}
        color={props.active ? "onSecondaryContainer" : "onSurfaceVariant"}
      />
      <Text
        class="truncate"
        style={{
          fontSize: 11.5,
          fontWeight: "600",
          color: props.active
            ? theme().colors.onSecondaryContainer
            : theme().colors.onSurface,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

/**
 * Grouped Bento popover replacing the flat wrapped settings chip bar.
 */
export function RossiReaderSettingsPopover(props: RossiReaderSettingsPopoverProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();

  return (
    <View class="w-full flex-row justify-end" style={{ marginTop: 6 }}>
      <Card
        testID="rossi-reader-settings-popover"
        variant="filled"
        radius={22}
        containerColor="surfaceContainerLow"
        style={{ width: 312, maxWidth: "100%" }}
      >
        <Scroll style={{ maxHeight: 520 }}>
          <View class="flex-col gap-[8px] p-[14px]">
            {/* Header */}
            <View class="flex-row items-center justify-between gap-[8px]">
              <View class="flex-row items-center gap-[8px]">
                <View
                  class="items-center justify-center"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    backgroundColor: theme().colors.primaryContainer,
                  }}
                >
                  <Icon source={SETTINGS} size={17} color="onPrimaryContainer" />
                </View>
                <Text
                  style={{
                    fontSize: 13.5,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  {readerLabel("settings")}
                </Text>
              </View>
              <IconButton
                testID="rossi-settings-close-btn"
                size="small"
                accessibilityLabel={readerLabel("done")}
                onPress={props.onClose}
              >
                <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
              </IconButton>
            </View>

            {/* Group 1: Bar pinning */}
            <View
              class="flex-col gap-[6px] px-[12px] py-[10px]"
              style={{
                borderRadius: 14,
                backgroundColor: theme().colors.surfaceContainerHigh,
              }}
            >
              <View class="flex-row items-center gap-[6px]" style={{ marginBottom: 2 }}>
                <Icon source={PUSH_PIN} size={14} color="onSurfaceVariant" />
                <Text style={{ fontSize: 11, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
                  工具栏固定
                </Text>
              </View>
              <SettingSwitchRow
                testID="rossi-pin-top"
                label={readerLabel("pinTop")}
                checked={props.topPinned}
                onToggle={props.onToggleTopPin}
              />
              <SettingSwitchRow
                testID="rossi-pin-bottom"
                label={readerLabel("pinBottom")}
                checked={props.bottomPinned}
                onToggle={props.onToggleBottomPin}
              />
            </View>

            {/* Group 2: Display & Chrome */}
            <View
              class="flex-col gap-[6px] px-[12px] py-[10px]"
              style={{
                borderRadius: 14,
                backgroundColor: theme().colors.surfaceContainerHigh,
              }}
            >
              <View class="flex-row items-center gap-[6px]" style={{ marginBottom: 2 }}>
                <Icon source={LAYERS} size={14} color="onSurfaceVariant" />
                <Text style={{ fontSize: 11, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
                  界面与进度
                </Text>
              </View>
              <SettingSwitchRow
                testID="rossi-toggle-thumbs"
                label={readerLabel("thumbs")}
                checked={props.showThumbnails}
                onToggle={props.onToggleThumbnails}
              />
              <SettingSwitchRow
                testID="rossi-toggle-edge-progress"
                label={readerLabel("edgeProgressBar")}
                checked={props.showEdgeProgress}
                onToggle={props.onToggleEdgeProgress}
              />
              <SettingSwitchRow
                testID="rossi-toggle-page-badge"
                label={readerLabel("pageInfoBadge")}
                checked={props.showPageBadge}
                onToggle={props.onTogglePageBadge}
              />
              {props.showHoverReveal ? (
                <SettingSwitchRow
                  testID="rossi-toggle-hover-reveal"
                  label={readerLabel("hoverReveal")}
                  checked={props.hoverRevealEnabled}
                  onToggle={props.onToggleHoverReveal}
                />
              ) : null}
            </View>

            {/* Group 3: Quick interactive tools */}
            <View
              class="flex-col gap-[8px] px-[12px] py-[10px]"
              style={{
                borderRadius: 14,
                backgroundColor: theme().colors.surfaceContainerHigh,
              }}
            >
              <View class="flex-row items-center gap-[6px]">
                <Icon source={TUNE} size={14} color="onSurfaceVariant" />
                <Text style={{ fontSize: 11, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
                  快捷工具
                </Text>
              </View>
              <SettingSwitchRow
                testID="rossi-toggle-loupe"
                label={readerLabel("loupe")}
                checked={props.loupeEnabled}
                onToggle={props.onToggleLoupe}
              />
              <View class="flex-row items-center gap-[8px]">
                <ToolActionTile
                  testID="rossi-toggle-nine-grid-preview"
                  icon={DASHBOARD}
                  label="九宫格预览"
                  active={props.nineGridPreview}
                  onPress={props.onOpenNineGrid}
                />
                <ToolActionTile
                  testID="rossi-open-radial-menu"
                  icon={TUNE}
                  label="轮盘菜单"
                  active={props.radialOpen}
                  onPress={props.onOpenRadialMenu}
                />
              </View>
            </View>
          </View>
        </Scroll>
      </Card>
    </View>
  );
}
