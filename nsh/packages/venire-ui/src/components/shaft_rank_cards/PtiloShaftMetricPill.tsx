/**
 * Atomic 1:1 port of `_MetricPill` (`ptilo_shaft_rank_cards.dart`).
 */

import { Text, View } from "nsh";

export interface PtiloShaftMetricPillProps {
  readonly label: string;
  readonly highlighted?: boolean;
  readonly isDark: () => boolean;
}

export function PtiloShaftMetricPill(props: PtiloShaftMetricPillProps) {
  const bg = () =>
    props.highlighted
      ? props.isDark()
        ? "#1E3A5F"
        : "#D3E3FD"
      : props.isDark()
        ? "#2B303A"
        : "#E6E9EF";
  const fg = () =>
    props.highlighted
      ? props.isDark()
        ? "#D3E3FD"
        : "#041E49"
      : props.isDark()
        ? "#A3A8B2"
        : "#5B606B";

  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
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
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}
