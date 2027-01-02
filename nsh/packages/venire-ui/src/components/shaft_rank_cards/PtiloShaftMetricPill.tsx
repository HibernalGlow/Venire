/**
 * Atomic 1:1 port of `_MetricPill` (`ptilo_shaft_rank_cards.dart`).
 */

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloShaftMetricPillProps {
  readonly label: string;
  readonly highlighted?: boolean;
  readonly isDark: () => boolean;
}

export function PtiloShaftMetricPill(props: PtiloShaftMetricPillProps) {
  const theme = useVenireExpressiveTheme();
  const bg = () =>
    props.highlighted
      ? theme().colors.primaryContainer
      : theme().colors.surfaceContainerHighest;
  const fg = () =>
    props.highlighted
      ? theme().colors.onPrimaryContainer
      : theme().colors.onSurfaceVariant;

  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        borderCurve: "continuous",
        backgroundColor: bg(),
        flexDirection: "row",
        alignItems: "center",
        columnGap: 4,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontWeight: "800",
          lineHeight: 14,
          color: fg(),
          flexShrink: 1,
          minWidth: 0,
          numberOfLines: 1,
          textOverflow: "ellipsis",
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}
