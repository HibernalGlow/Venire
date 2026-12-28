/**
 * Real NSH TSX port of `ptilo_following_layout_button.dart`.
 * Compact or labeled toggle button switching between waterfall (masonry) and stream feed modes.
 */

import { Text } from "nsh";
import { Button, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import type { PtiloFeedLayoutMode } from "../discover/ptilo_masonry_grid";

export interface FollowingLayoutButtonProps {
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly compact?: boolean;
  readonly onToggle: () => void;
}

export function Tree__LayoutModeSwitchButton__buildButton(
  props: FollowingLayoutButtonProps,
) {
  const theme = useVenireExpressiveTheme();
  const isMasonry = props.layoutMode === "masonry";
  const label = isMasonry ? "信息流" : "瀑布流";
  const hint = `切换为${label}`;

  if (props.compact) {
    return (
      <IconButton
        testID="following_layout_mode_toggle"
        variant="tonal"
        size="small"
        accessibilityLabel={hint}
        onPress={props.onToggle}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: theme().colors.onSecondaryContainer,
          }}
        >
          {isMasonry ? "≡" : "⊞"}
        </Text>
      </IconButton>
    );
  }

  return (
    <Button
      testID="following_layout_mode_toggle"
      variant="tonal"
      size="small"
      label={label}
      accessibilityLabel={hint}
      onPress={props.onToggle}
    />
  );
}

export function Tree__LayoutModeSwitchButton_build(
  props: FollowingLayoutButtonProps,
) {
  return <Tree__LayoutModeSwitchButton__buildButton {...props} />;
}
