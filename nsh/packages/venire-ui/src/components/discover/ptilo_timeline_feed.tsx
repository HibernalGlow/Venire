// Rewrite of vendor/ptilo/flutter/lib/features/discover/ptilo_timeline_feed.dart
import { signal, Text, View, type JSX } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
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
  readonly renderItem?: (item: T, index: number) => JSX.Element;
  /** Embed the same virtualized feed used outside the timeline. */
  readonly renderItems?: (items: readonly T[]) => JSX.Element;
  readonly onSelectSection?: (sectionKey: string) => void;
}

/**
 * Date-grouped timeline feed sliver matching `_PtiloTimelineFeedSliverState.build`.
 */
export function PtiloTimelineFeed<T = unknown>(
  props: PtiloTimelineFeedSliverProps<T> = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const sections = () => props.sections ?? [];
  const totalItems = () =>
    sections().reduce((sum, s) => sum + s.items.length, 0);
  const previewLimit = Math.max(1, props.collapsedPreviewCount ?? 4);

  if (sections().length === 0) {
    return (
      <Card
        testID="ptilo_timeline_feed_empty"
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel={tr("feed.timeline.empty")}
        style={{ padding: 20, alignItems: "center" }}
      >
        <Text style={{ fontSize: 13, color: scheme().onSurfaceVariant }}>
          {tr("feed.timeline.empty")}
        </Text>
      </Card>
    );
  }

  return (
    <View testID="ptilo_timeline_feed" style={{ width: "100%", rowGap: 12 }}>
      {props.renderItems ? null : (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 8,
          }}
        >
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
            {tr("feed.timeline.loaded", { count: totalItems() })}
          </Text>
          <Badge
            inline
            label={tr("feed.timeline.groups", { count: sections().length })}
            accessibilityLabel={tr("feed.timeline.groups", {
              count: sections().length,
            })}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
        </View>
      )}

      <Each of={sections()} key={(section) => section.key}>
        {(section) => {
          const expanded = signal(false);
          const visibleItems = () =>
            expanded()
              ? section().items
              : section().items.slice(0, previewLimit);
          const hiddenCount = () =>
            Math.max(0, section().items.length - previewLimit);

          return (
            <Card
              testID={`timeline_section_${section().key}`}
              variant={props.renderItems ? "filled" : "outlined"}
              shape="large"
              containerColor={
                props.renderItems ? "surface" : "surfaceContainerLow"
              }
              accessibilityLabel={
                section().label +
                " · " +
                tr("feed.timeline.items", { count: section().items.length })
              }
              style={{ padding: props.renderItems ? 0 : 12, rowGap: 8 }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  columnGap: 8,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 8,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "700",
                      color: scheme().onSurface,
                    }}
                  >
                    {section().label}
                  </Text>
                  <Badge
                    inline
                    label={tr("feed.timeline.items", {
                      count: section().items.length,
                    })}
                    accessibilityLabel={tr("feed.timeline.items", {
                      count: section().items.length,
                    })}
                    containerColor="surfaceContainerHigh"
                    contentColor="onSurfaceVariant"
                  />
                </View>
                {props.onSelectSection ? (
                  <Button
                    variant="text"
                    size="extraSmall"
                    label={tr("feed.timeline.select")}
                    accessibilityLabel={
                      tr("feed.timeline.select") + " " + section().label
                    }
                    onPress={() => props.onSelectSection?.(section().key)}
                  />
                ) : null}
              </View>

              <View style={{ rowGap: 6 }}>
                {props.renderItems
                  ? props.renderItems(visibleItems())
                  : visibleItems().map((item, idx) =>
                      props.renderItem ? (
                        props.renderItem(item, idx)
                      ) : (
                        <Text
                          style={{
                            fontSize: 12.5,
                            color: scheme().onSurfaceVariant,
                          }}
                        >
                          {`#${idx + 1}`}
                        </Text>
                      ),
                    )}
              </View>

              {hiddenCount() > 0 ? (
                <View style={{ alignItems: "flex-start" }}>
                  <Button
                    variant="text"
                    size="extraSmall"
                    testID={`timeline_toggle_${section().key}`}
                    label={
                      expanded()
                        ? tr("feed.timeline.collapse")
                        : tr("feed.timeline.expand", { count: hiddenCount() })
                    }
                    accessibilityLabel={
                      expanded()
                        ? tr("feed.timeline.collapse")
                        : tr("feed.timeline.expand", { count: hiddenCount() })
                    }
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

export { PtiloTimelineFeed as Tree__PtiloTimelineFeedSliverState_build };
