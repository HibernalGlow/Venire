/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_compact_and_results.dart`.
 *
 * Layout mode toggle button for search result views (grid / masonry / compact list).
 */

import { type JSX } from "nsh";
import { Button } from "nsh-m3";

export type PtiloSearchLayoutMode = "grid" | "masonry" | "list" | "compact";

export interface PtiloSearchLayoutToggleButtonProps {
  readonly layoutMode: PtiloSearchLayoutMode | string;
  readonly onCycleLayout: () => void;
  readonly onOpenLayoutPopover?: () => void;
  readonly disabled?: boolean;
  readonly testID?: string;
}

const LAYOUT_LABELS: Readonly<Record<string, string>> = {
  grid: "网格",
  masonry: "瀑布流",
  list: "列表",
  compact: "紧凑",
};

/** Cycles or opens popover for the search result layout mode. */
export function Tree_PtiloSearchLayoutToggleButton_build(
  props: PtiloSearchLayoutToggleButtonProps,
): JSX.Element {
  const modeLabel = () => LAYOUT_LABELS[props.layoutMode] ?? props.layoutMode;

  return (
    <Button
      testID={props.testID ?? "ptilo_search_layout_toggle_btn"}
      variant="tonal"
      size="extraSmall"
      shape="round"
      disabled={Boolean(props.disabled)}
      accessibilityLabel={`切换布局模式（当前：${modeLabel()}）`}
      onPress={() => {
        if (props.onOpenLayoutPopover) {
          props.onOpenLayoutPopover();
        } else {
          props.onCycleLayout();
        }
      }}
    >
      {`布局：${modeLabel()}`}
    </Button>
  );
}
