// Hand-maintained NSH TSX component (R45 verified against Dart source & live callers).
// vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart#PtiloSearchCategoryGroupedWrap.build
import { type JSX, Text, View } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";
import { PtiloSearchCategoryGroupHeader } from "./PtiloSearchCategoryGroupHeader.gen";
import type { PtiloSearchCategoryGroup } from "./SearchGroupingAdapters";

export interface PtiloSearchCategoryGroupedWrapProps<T> {
  readonly testID?: string;
  readonly groups: () => readonly PtiloSearchCategoryGroup<T>[];
  readonly scheme: () => VenireDetailScheme;
  readonly itemKey: (item: T, index: number) => string;
  readonly itemBuilder: (item: T) => JSX.Element;
}

export function PtiloSearchCategoryGroupedWrap<T>(props: PtiloSearchCategoryGroupedWrapProps<T>) {
  const indexedGroups = () => props.groups().map((group, index) => ({ group, index }));
  return (
    <View testID={props.testID} style={{ flexDirection: "column", alignItems: "flex-start" }}>
      <Each of={indexedGroups()} key={(entry) => (entry.group.token ?? "__uncategorized__") + ":" + entry.index}>{(entry) => (
        <View style={{ flexDirection: "column", alignItems: "flex-start" }}>
          <If when={entry().index > 0}><View style={{ height: 8 }} /></If>
          <PtiloSearchCategoryGroupHeader token={() => entry().group.token} count={() => entry().group.items.length} scheme={props.scheme} />
          <View style={{ height: 6 }} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
            <Each of={entry().group.items.map((item, idx) => ({ item, idx }))} key={(it) => props.itemKey(it.item, it.idx)}>{(it) => props.itemBuilder(it().item)}</Each>
          </View>
        </View>
      )}</Each>
    </View>
  );
}
