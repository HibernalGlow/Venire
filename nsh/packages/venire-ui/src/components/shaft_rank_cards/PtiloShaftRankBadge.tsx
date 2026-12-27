/**
 * Atomic 1:1 port of `PtiloShaftRankBadge` (`ptilo_shaft_rank_cards.dart`).
 * #1 gold, #2 silver, #3 bronze, others tonal secondaryContainer.
 */

import { Text, View } from "nsh";

export interface PtiloShaftRankBadgeProps {
  readonly rank: number;
  readonly isDark: () => boolean;
}

export function PtiloShaftRankBadge(props: PtiloShaftRankBadgeProps) {
  const palette = () => {
    if (props.rank === 1) return { bg: "#FFD54F", fg: "#4A3200" };
    if (props.rank === 2) return { bg: "#E0E4EC", fg: "#28303D" };
    if (props.rank === 3) return { bg: "#E7A977", fg: "#472509" };
    return props.isDark()
      ? { bg: "#334155", fg: "#E2E8F0" }
      : { bg: "#E2E8F0", fg: "#1E293B" };
  };

  return (
    <View
      style={{
        minWidth: 32,
        minHeight: 28,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: palette().bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "900",
          lineHeight: 15,
          color: palette().fg,
        }}
      >
        {`#${props.rank}`}
      </Text>
    </View>
  );
}
