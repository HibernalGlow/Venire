// Hand-maintained NSH TSX component (R45 verified against Dart source & live callers).
// vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart#_TimelineBucketSection.build
import { type JSX, Text, View } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";
import { detailHexAlpha } from "../detail/detail_tokens";
import { ptiloFormatSearchTimelineTime, type PtiloSearchTimelineBucket } from "./SearchGroupingAdapters";

export interface _TimelineBucketSectionProps<T> {
  readonly bucket: () => PtiloSearchTimelineBucket<T>;
  readonly isLast: () => boolean;
  readonly accentColor: () => string;
  readonly railColor: () => string;
  readonly scheme: () => VenireDetailScheme;
  readonly timestampOf: (item: T) => number;
  readonly itemKey: (item: T, index: number) => string;
  readonly itemBuilder: (item: T, timeLabel: string) => JSX.Element;
  readonly now?: () => Date | undefined;
}

export function _TimelineBucketSection<T>(props: _TimelineBucketSectionProps<T>) {
  return (
    <View style={{ flexDirection: "row", alignItems: "stretch" }}>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "stretch" }}>
        <View style={{ width: 18, flexDirection: "column", alignItems: "center" }}>
          <View style={{ flex: 1, flexDirection: "column", alignItems: "center" }}>
            <View style={{ height: 4 }} />
            <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: props.accentColor(), borderWidth: 1.5, borderColor: props.scheme().surface }} />
            <If when={!props.isLast()}>
              <View style={{ flex: 1, width: 1.5, marginVertical: 3, backgroundColor: props.railColor() }} />
            </If>
          </View>
        </View>
        <View style={{ width: 6 }} />
        <View style={{ flex: 1 }}>
          <View style={{ paddingBottom: props.isLast() ? 0 : 12 }}>
            <View style={{ flexDirection: "column", alignItems: "flex-start" }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, fontWeight: "700", color: props.accentColor() }}>{props.bucket().label}</Text>
                <View style={{ width: 5 }} />
                <Text style={{ fontFamily: "PingFang SC", fontSize: 11, lineHeight: 16, letterSpacing: 0.5, color: detailHexAlpha(props.scheme().onSurfaceVariant, 0.72) }}>{String(props.bucket().items.length)}</Text>
              </View>
              <View style={{ height: 6 }} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
                <Each of={props.bucket().items.map((item, idx) => ({ item, idx }))} key={(it) => props.itemKey(it.item, it.idx)}>{(it) => props.itemBuilder(it().item, ptiloFormatSearchTimelineTime(props.timestampOf(it().item), props.now?.()))}</Each>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
