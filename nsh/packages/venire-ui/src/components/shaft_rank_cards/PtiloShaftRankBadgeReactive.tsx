// Hand-maintained NSH TSX component (R45 verified against Dart source & live callers).
// vendor/ptilo/flutter/lib/features/discover/ptilo_shaft_rank_cards.dart#PtiloShaftRankBadge.build
import { Text, View } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";

export function PtiloShaftRankBadge(props: { rank: () => number; scheme: () => VenireDetailScheme }) {
  function palette() {
    switch (props.rank()) {
      case 1: return { bg: "#FFD54F", fg: "#4A3200" };
      case 2: return { bg: "#E0E4EC", fg: "#28303D" };
      case 3: return { bg: "#E7A977", fg: "#472509" };
      default: return { bg: props.scheme().secondaryContainer, fg: props.scheme().onSecondaryContainer };
    }
  }
  return (
    <View style={{ minWidth: 32, minHeight: 28, paddingHorizontal: 8, paddingVertical: 4,
      alignItems: "center", justifyContent: "center", borderRadius: 999, backgroundColor: palette().bg }}>
      <Text style={{ fontFamily: "PingFang SC", fontSize: 12, lineHeight: 16, letterSpacing: 0.5, fontWeight: "900", color: palette().fg }}>{"#" + props.rank()}</Text>
    </View>
  );
}
