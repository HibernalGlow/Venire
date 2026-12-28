// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_timeline_feed.dart
import { Each, signal, Text, View, type VNode } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloTimelineSection<T = unknown> {
  readonly key: string;
  readonly label: string;
  readonly items: readonly T[];
}

export interface PtiloTimelineFeedSliverProps<T = unknown> {
  readonly sections?: readonly PtiloTimelineSection<T>[];
  readonly collapsedPreviewCount?: number;
  readonly renderItem?: (item: T, index: number) => VNode;
  readonly onSelectSection?: (sectionKey: string) => void;
}

/**
 * Date-grouped timeline feed sliver matching `_PtiloTimelineFeedSliverState.build`.
 */
export function Tree__PtiloTimelineFeedSliverState_build<T = unknown>(
  props: PtiloTimelineFeedSliverProps<T> = {},
): VNode {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const sections = props.sections ?? [];
  const totalItems = sections.reduce((sum, s) => sum + s.items.length, 0);
  const previewLimit = Math.max(1, props.collapsedPreviewCount ?? 4);

  if (sections.length === 0) {
    return (
      <Card
        testID="ptilo_timeline_feed_empty"
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="暂无时间线分组"
        style={{ padding: 20, alignItems: "center" }}
      >
        <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
          暂无可分组的时间线项。
        </Text>
      </Card>
    );
  }

  return (
    <View testID="ptilo_timeline_feed" style={{ width: "100%", rowGap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
        <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
          {`按已加载的 ${totalItems} 项分组`}
        </Text>
        <Badge
          inline
          label={`${sections.length} 组`}
          accessibilityLabel={`共 ${sections.length} 个分组`}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
      </View>

      <Each items={sections} key={(sec) => sec.key}>
        {(sec) => {
          const expanded = signal(false);
          const visibleItems = () =>
            expanded() ? sec.items : sec.items.slice(0, previewLimit);
          const hiddenCount = () => Math.max(0, sec.items.length - previewLimit);

          return (
            <Card
              testID={`timeline_section_${sec.key}`}
              variant="outlined"
              shape="large"
              containerColor="surfaceContainerLow"
              accessibilityLabel={`分组 ${sec.label}，${sec.items.length} 项`}
              style={{ padding: 12, rowGap: 8 }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
                <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
                    {sec.label}
                  </Text>
                  <Badge
                    inline
                    label={`${sec.items.length} 项`}
                    accessibilityLabel={`${sec.items.length} 项`}
                    containerColor="surfaceContainerHigh"
                    contentColor="onSurfaceVariant"
                  />
                </View>
                {props.onSelectSection ? (
                  <Button
                    variant="text"
                    size="extraSmall"
                    label="选择该分组"
                    accessibilityLabel={`选择分组 ${sec.label}`}
                    onPress={() => props.onSelectSection?.(sec.key)}
                  />
                ) : null}
              </View>

              <View style={{ rowGap: 6 }}>
                <Each items={visibleItems()} key={(_, idx) => `${sec.key}-${idx}`}>
                  {(item, idx) =>
                    props.renderItem ? (
                      props.renderItem(item, idx)
                    ) : (
                      <Text style={{ fontSize: 12.5, color: scheme().onSurfaceVariant }}>
                        {`#${idx + 1}`}
                      </Text>
                    )
                  }
                </Each>
              </View>

              {hiddenCount() > 0 ? (
                <View style={{ alignItems: "flex-start" }}>
                  <Button
                    variant="text"
                    size="extraSmall"
                    label={expanded() ? "收起" : `展开其余 ${hiddenCount()} 项`}
                    accessibilityLabel={expanded() ? "收起该分组" : `展开其余 ${hiddenCount()} 项`}
                    onPress={() => expanded.set(!expanded())}
                  />
                </View>
              ) : null}
            </Card>
          );
        }}
      </Each>
    </View>
  );
}
