/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_source_scope_sheet.dart`.
 *
 * Expandable sheet displaying source selector pills, media lens pills, and
 * search tool action list items (local pools, source visibility, tag workspace, subscriptions).
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { PTILO_MEDIA_LENSES, type PtiloMediaLensId } from "./search_tokens";

export interface PtiloScopeSourceOption {
  readonly id: string;
  readonly label: string;
}

export interface PtiloSearchSourceScopeSheetProps {
  readonly activeSourceId: string;
  readonly hasExternal?: boolean;
  readonly externalSources?: readonly PtiloScopeSourceOption[];
  readonly showMediaFilter?: boolean;
  readonly selectedMedia?: PtiloMediaLensId;
  readonly onSelectSource?: (sourceId: string) => void;
  readonly onSelectMedia?: (lens: PtiloMediaLensId) => void;
  readonly onOpenLocalPools?: () => void;
  readonly onOpenVisibilitySettings?: () => void;
  readonly onOpenTagWorkspace?: () => void;
  readonly onOpenSubscriptions?: () => void;
  readonly testID?: string;
}

interface ScopeToolEntry {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly onPress: () => void;
}

/** Source scope sheet matching `PtiloSearchSourceScopeSheet`. */
export function Tree_PtiloSearchSourceScopeSheet_build(
  props: PtiloSearchSourceScopeSheetProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  const sourceOptions = (): PtiloScopeSourceOption[] => {
    const list: PtiloScopeSourceOption[] = [{ id: "pixiv", label: "Pixiv" }];
    if (props.hasExternal) {
      list.push({ id: "all_prisma", label: "跨源统一" });
      for (const s of props.externalSources ?? []) {
        list.push(s);
      }
    }
    return list;
  };

  const toolEntries = (): ScopeToolEntry[] => {
    const entries: ScopeToolEntry[] = [];
    if (props.onOpenLocalPools) {
      entries.push({
        id: "local_pools",
        title: "本地采集池",
        subtitle: "管理与浏览本地缓存的采集批次",
        onPress: props.onOpenLocalPools,
      });
    }
    if (props.onOpenVisibilitySettings) {
      entries.push({
        id: "visibility",
        title: "图源显隐",
        subtitle: "配置当前启用的外部图源与展示范围",
        onPress: props.onOpenVisibilitySettings,
      });
    }
    if (props.onOpenTagWorkspace) {
      entries.push({
        id: "tag_workspace",
        title: "标签工作台",
        subtitle: "整理常用检索词、黑名单与标签预设",
        onPress: props.onOpenTagWorkspace,
      });
    }
    if (props.onOpenSubscriptions) {
      entries.push({
        id: "subscriptions",
        title: "关注与订阅",
        subtitle: "查看跨源订阅与画师更新动态",
        onPress: props.onOpenSubscriptions,
      });
    }
    return entries;
  };

  return (
    <View
      testID={props.testID ?? "ptilo_search_source_scope_sheet"}
      style={{
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 20,
        rowGap: 18,
      }}
    >
      <View style={{ rowGap: 8 }}>
        <Text
          style={{
            fontSize: 13,
            fontWeight: "700",
            color: theme().colors.onSurfaceVariant,
          }}
        >
          搜索图源
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
          <Each
            items={sourceOptions()}
            key={(src) => `scope_src_${src.id}`}
          >
            {(src) => (
              <Button
                variant={props.activeSourceId === src.id ? "filled" : "tonal"}
                size="extraSmall"
                shape="round"
                onPress={() => props.onSelectSource?.(src.id)}
              >
                {src.label}
              </Button>
            )}
          </Each>
        </View>
      </View>

      {props.showMediaFilter !== false ? (
        <View style={{ rowGap: 8 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: theme().colors.onSurfaceVariant,
            }}
          >
            媒体类型
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
            <Each
              items={PTILO_MEDIA_LENSES}
              key={(lens) => `scope_sheet_media_${lens.id}`}
            >
              {(lens) => (
                <Button
                  variant={(props.selectedMedia ?? "all") === lens.id ? "filled" : "tonal"}
                  size="extraSmall"
                  shape="round"
                  onPress={() => props.onSelectMedia?.(lens.id)}
                >
                  {lens.label}
                </Button>
              )}
            </Each>
          </View>
        </View>
      ) : null}

      {toolEntries().length > 0 ? (
        <View style={{ rowGap: 8 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: theme().colors.onSurfaceVariant,
            }}
          >
            搜索工具
          </Text>
          <View style={{ rowGap: 4 }}>
            <Each
              items={toolEntries()}
              key={(entry) => `scope_tool_${entry.id}`}
            >
              {(entry) => (
                <View
                  role="button"
                  onPress={() => entry.onPress()}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    borderRadius: 16,
                    backgroundColor: theme().colors.surfaceContainerHigh,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    columnGap: 12,
                  }}
                >
                  <View style={{ flexGrow: 1, flexShrink: 1, rowGap: 2 }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: theme().colors.onSurface,
                      }}
                    >
                      {entry.title}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        color: theme().colors.onSurfaceVariant,
                      }}
                    >
                      {entry.subtitle}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 16, color: theme().colors.onSurfaceVariant }}>
                    ›
                  </Text>
                </View>
              )}
            </Each>
          </View>
        </View>
      ) : null}
    </View>
  );
}
