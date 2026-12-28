/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_external_slivers.dart`.
 *
 * External search results section builder handling loading, errors, empty states,
 * pagination trigger, and result card list.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloExternalSearchResultItem {
  readonly id: string;
  readonly title: string;
  readonly authorName?: string | null;
  readonly sourceLabel?: string | null;
  readonly ratingLabel?: string | null;
  readonly scoreLabel?: string | null;
}

export interface PtiloSearchExternalSliversProps {
  readonly sourceLabel: string;
  readonly items: readonly PtiloExternalSearchResultItem[];
  readonly warnings?: readonly string[];
  readonly loading?: boolean;
  readonly loadingMore?: boolean;
  readonly hasMore?: boolean;
  readonly errorMessage?: string | null;
  readonly onOpenItem: (item: PtiloExternalSearchResultItem) => void;
  readonly onRetry?: () => void;
  readonly onLoadMore?: () => void;
  readonly controlsBar?: JSX.Element;
  readonly testID?: string;
}

/** External search results section matching `buildPtiloSearchExternalSlivers`. */
export function Tree_buildPtiloSearchExternalSlivers(
  props: PtiloSearchExternalSliversProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const warnings = () => props.warnings ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_search_external_slivers"}
      style={{ rowGap: 10 }}
    >
      {props.controlsBar ?? null}

      {warnings().length > 0 ? (
        <View
          style={{
            padding: 10,
            borderRadius: 12,
            backgroundColor: theme().colors.tertiaryContainer,
            rowGap: 4,
          }}
        >
          <Each
            items={warnings()}
            key={(w, idx) => `ext_warn_${idx}_${w.slice(0, 12)}`}
          >
            {(warning) => (
              <Text style={{ fontSize: 12, color: theme().colors.onTertiaryContainer }}>
                {warning}
              </Text>
            )}
          </Each>
        </View>
      ) : null}

      {props.errorMessage ? (
        <View
          style={{
            padding: 14,
            borderRadius: 16,
            backgroundColor: theme().colors.surfaceContainerLow,
            borderWidth: 1,
            borderColor: theme().colors.error,
            rowGap: 8,
            alignItems: "flex-start",
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.error }}>
            {props.errorMessage}
          </Text>
          {props.onRetry ? (
            <Button
              variant="tonal"
              size="extraSmall"
              shape="round"
              accessibilityLabel="重试搜索"
              onPress={() => props.onRetry?.()}
            >
              重试
            </Button>
          ) : null}
        </View>
      ) : props.loading && props.items.length === 0 ? (
        <View style={{ paddingVertical: 20, alignItems: "center" }}>
          <Text style={{ fontSize: 13, color: theme().colors.onSurfaceVariant }}>
            {`正在检索 ${props.sourceLabel}…`}
          </Text>
        </View>
      ) : props.items.length === 0 ? (
        <View
          style={{
            padding: 18,
            borderRadius: 16,
            backgroundColor: theme().colors.surfaceContainerLow,
            alignItems: "center",
            rowGap: 6,
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
            暂无匹配结果
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {`可尝试调整关键词或切换 ${props.sourceLabel} 筛选条件`}
          </Text>
        </View>
      ) : (
        <View style={{ rowGap: 8 }}>
          <Each
            items={props.items}
            key={(item, idx) => `ext_res_${item.id}_${idx}`}
          >
            {(item) => (
              <View
                role="button"
                accessibilityLabel={item.title}
                onPress={() => props.onOpenItem(item)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 14,
                  backgroundColor: theme().colors.surfaceContainerLow,
                  borderWidth: 1,
                  borderColor: theme().colors.outlineVariant,
                  columnGap: 10,
                }}
              >
                <View style={{ flexShrink: 1, rowGap: 2 }}>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
                    {item.title}
                  </Text>
                  <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                    {[item.authorName, item.sourceLabel, item.ratingLabel, item.scoreLabel]
                      .filter(Boolean)
                      .join(" · ") || item.id}
                  </Text>
                </View>
                <Text style={{ fontSize: 15, color: theme().colors.onSurfaceVariant }}>›</Text>
              </View>
            )}
          </Each>

          {props.hasMore && props.onLoadMore ? (
            <View style={{ alignItems: "center", paddingTop: 4 }}>
              <Button
                variant="tonal"
                size="small"
                shape="round"
                disabled={Boolean(props.loadingMore)}
                accessibilityLabel="加载更多搜索结果"
                onPress={() => props.onLoadMore?.()}
              >
                {props.loadingMore ? "加载中…" : "加载更多"}
              </Button>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}
