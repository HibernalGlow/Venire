// Hand-maintained NSH TSX component (R45 verified against Dart source & live callers).
// vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart#PtiloSearchCategoryGroupHeader.build
import { type JSX, Text, View } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";
import { detailHexAlpha } from "../detail/detail_tokens";
import { resolveSearchCategoryHeader, SearchCategoryIcon } from "./SearchGroupingAdapters";

export interface PtiloSearchCategoryGroupHeaderProps {
  readonly testID?: string;
  readonly token: () => string | null;
  readonly count: () => number;
  readonly scheme: () => VenireDetailScheme;
}

export function PtiloSearchCategoryGroupHeader(props: PtiloSearchCategoryGroupHeaderProps) {
  const resolved = () => resolveSearchCategoryHeader(props.token(), props.scheme());
  return (
    <View testID={props.testID} style={{ flexDirection: "row", alignItems: "center" }}>
      <SearchCategoryIcon name={() => resolved().icon} size={13} color={() => resolved().color} />
      <View style={{ width: 4 }} />
      <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, fontWeight: "700", color: resolved().color }}>{resolved().label}</Text>
      <View style={{ width: 4 }} />
      <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, color: detailHexAlpha(props.scheme().onSurfaceVariant, 0.72) }}>{String(props.count())}</Text>
    </View>
  );
}
