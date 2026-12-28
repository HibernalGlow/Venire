// Hand-maintained NSH TSX component (R45 verified against Dart source & live callers).
// vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart#PtiloSearchTimelineView.build
import { type JSX, Text, View } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";
import { detailHexAlpha } from "../detail/detail_tokens";
import { _TimelineBucketSection } from "./_TimelineBucketSection.gen";
import type { PtiloSearchTimelineBucket } from "./SearchGroupingAdapters";

export interface PtiloSearchTimelineViewProps<T> {
  readonly testID?: string;
  readonly buckets: () => readonly PtiloSearchTimelineBucket<T>[];
  readonly scheme: () => VenireDetailScheme;
  readonly timestampOf: (item: T) => number;
  readonly itemKey: (item: T, index: number) => string;
  readonly itemBuilder: (item: T, timeLabel: string) => JSX.Element;
  readonly now?: () => Date | undefined;
}

export function PtiloSearchTimelineView<T>(props: PtiloSearchTimelineViewProps<T>) {
  const indexedBuckets = () => {
    const list = props.buckets();
    return list.map((bucket, index) => ({ bucket, index, isLast: index === list.length - 1 }));
  };
  return (
    <View testID={props.testID} style={{ flexDirection: "column", alignItems: "stretch" }}>
      <Each of={indexedBuckets()} key={(entry) => entry.bucket.key}>{(entry) => (<_TimelineBucketSection bucket={() => entry().bucket} isLast={() => entry().isLast} accentColor={() => entry().index === 0 ? props.scheme().primary : props.scheme().tertiary} railColor={() => detailHexAlpha(props.scheme().outlineVariant, 0.65)} scheme={props.scheme} timestampOf={props.timestampOf} itemKey={props.itemKey} itemBuilder={props.itemBuilder} now={props.now} />)}</Each>
    </View>
  );
}
