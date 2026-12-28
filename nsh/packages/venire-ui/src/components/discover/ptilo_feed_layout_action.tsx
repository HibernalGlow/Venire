/**
 * Real NSH TSX port of `ptilo_feed_layout_action.dart`.
 * Provides the shared layout-switch header action button with cycle & density popover hook.
 */

import { Text, View } from "nsh";
import { Button, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloFeedLayoutMode } from "./ptilo_masonry_grid";

export interface PtiloFeedLayoutActionProps {
  readonly destination: string;
  readonly mode: () => PtiloFeedLayoutMode;
  readonly label?: string;
  readonly tooltip?: string;
  readonly onCycleMode?: (nextMode: PtiloFeedLayoutMode) => void;
  readonly onOpenDensityPopover?: () => void;
  readonly showLabel?: boolean;
  readonly testID?: string;
}

function nextSelectableMode(mode: PtiloFeedLayoutMode): PtiloFeedLayoutMode {
  const normalized = mode === "grid" ? "masonry" : mode;
  return normalized === "masonry" ? "stream" : "masonry";
}

function layoutModeShortLabel(mode: PtiloFeedLayoutMode): string {
  switch (mode) {
    case "masonry":
      return "瀑布流";
    case "grid":
      return "网格";
    case "stream":
      return "信息流";
  }
}

export function Tree_ptiloFeedLayoutAction(props: PtiloFeedLayoutActionProps) {
  const theme = useVenireExpressiveTheme();
  const handlePress = () => {
    const next = nextSelectableMode(props.mode());
    props.onCycleMode?.(next);
  };
  const label = () => props.label ?? layoutModeShortLabel(props.mode());
  const a11y = () => props.tooltip ?? `切换布局，当前 ${layoutModeShortLabel(props.mode())}`;

  if (props.showLabel) {
    return (
      <View
        testID={props.testID ?? `${props.destination}_layout_btn`}
        style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}
      >
        <Button
          variant="tonal"
          size="extraSmall"
          label={label()}
          accessibilityLabel={a11y()}
          onPress={handlePress}
        />
        {props.onOpenDensityPopover ? (
          <Button
            variant="text"
            size="extraSmall"
            label="密度"
            accessibilityLabel="调整卡片密度"
            onPress={props.onOpenDensityPopover}
          />
        ) : null}
      </View>
    );
  }

  return (
    <IconButton
      testID={props.testID ?? `${props.destination}_layout_btn`}
      variant="tonal"
      size="small"
      accessibilityLabel={a11y()}
      onPress={handlePress}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: theme().colors.onSurface,
        }}
      >
        {props.mode() === "stream" ? "≡" : "⊞"}
      </Text>
    </IconButton>
  );
}
