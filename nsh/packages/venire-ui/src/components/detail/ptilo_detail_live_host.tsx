// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_live_host.dart

import { Each, Pressable, Show, Text, View, createSignal } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloLiveDetailTab {
  readonly id: string;
  readonly title: string;
  readonly kind?: "illust" | "novel";
}

export interface PtiloLiveDetailHostProps {
  readonly tabs?: readonly PtiloLiveDetailTab[];
  readonly activeTabId?: string;
  readonly onSelectTab?: (tabId: string) => void;
  readonly onCloseTab?: (tabId: string) => void;
  readonly mode?: "illust" | "novel";
  readonly showFullComments?: boolean;
  readonly onCloseComments?: () => void;
  readonly inspectorContent?: unknown;
  readonly commentsContent?: unknown;
  readonly overlayBackground?: unknown;
  readonly children?: unknown;
}

export function PtiloLiveDetailHost(props: PtiloLiveDetailHostProps) {
  const theme = useVenireExpressiveTheme();
  const [localActiveTab, setLocalActiveTab] = createSignal(
    props.activeTabId ?? props.tabs?.[0]?.id ?? "",
  );

  const tabs = () => props.tabs ?? [];
  const activeTabId = () => props.activeTabId ?? localActiveTab();
  const hasMultipleTabs = () => tabs().length > 1;
  const showComments = () => Boolean(props.showFullComments);

  return (
    <View
      style={() => ({
        flex: 1,
        flexDirection: "column",
        position: "relative",
        minWidth: 0,
        backgroundColor: props.overlayBackground
          ? "transparent"
          : theme().scheme.surface,
      })}
    >
      <Show when={() => Boolean(props.overlayBackground)}>
        <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
          {props.overlayBackground as any}
        </View>
      </Show>

      <Show when={() => hasMultipleTabs()}>
        <View
          style={() => ({
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 6,
            minWidth: 0,
            paddingHorizontal: 10,
            paddingVertical: 6,
            backgroundColor: theme().scheme.surfaceContainerLow,
            borderBottomWidth: 1,
            borderColor: theme().scheme.outlineVariant,
          })}
        >
          <Each of={tabs()} key={(tab, idx) => `${tab.id}_${idx}`}>
            {(tab) => {
              const selected = () => tab.id === activeTabId();
              const titleText = tab.title?.trim() || "未命名标签";
              const kindLabel = tab.kind === "novel" ? "小说" : "插画";
              return (
                <Pressable
                  role="button"
                  accessibilityLabel={`切换至${kindLabel}标签：${titleText}`}
                  accessibilityState={{ selected: selected() }}
                  onPress={() => {
                    setLocalActiveTab(tab.id);
                    props.onSelectTab?.(tab.id);
                  }}
                  style={() => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    flexShrink: 1,
                    minWidth: 0,
                    maxWidth: "100%",
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: selected()
                      ? theme().scheme.outlineVariant
                      : "transparent",
                    backgroundColor: selected()
                      ? theme().scheme.secondaryContainer
                      : theme().scheme.surfaceContainer,
                  })}
                >
                  <DetailGlyph
                    name={tab.kind === "novel" ? "book" : "layers"}
                    size={13}
                    color={() =>
                      selected()
                        ? theme().scheme.onSecondaryContainer
                        : theme().scheme.onSurfaceVariant
                    }
                  />
                  <Text
                    style={() => ({
                      flexShrink: 1,
                      minWidth: 0,
                      fontSize: 12,
                      fontWeight: selected() ? "700" : "500",
                      color: selected()
                        ? theme().scheme.onSecondaryContainer
                        : theme().scheme.onSurface,
                    })}
                  >
                    {titleText}
                  </Text>
                  <Show when={() => Boolean(props.onCloseTab)}>
                    <Pressable
                      role="button"
                      accessibilityLabel={`关闭标签：${titleText}`}
                      accessibilityState={{ disabled: false }}
                      onPress={() => props.onCloseTab?.(tab.id)}
                      style={{
                        padding: 2,
                        borderRadius: 999,
                        flexShrink: 0,
                      }}
                    >
                      <DetailGlyph
                        name="close"
                        size={12}
                        color={() =>
                          selected()
                            ? theme().scheme.onSecondaryContainer
                            : theme().scheme.onSurfaceVariant
                        }
                      />
                    </Pressable>
                  </Show>
                </Pressable>
              );
            }}
          </Each>
        </View>
      </Show>

      <View
        style={{
          flex: 1,
          minWidth: 0,
          position: "relative",
          flexDirection: "row",
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Show
            when={() => Boolean(props.inspectorContent ?? props.children)}
            fallback={
              <View
                style={() => ({
                  flex: 1,
                  minWidth: 0,
                  padding: 24,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  backgroundColor: theme().scheme.surface,
                })}
              >
                <DetailGlyph
                  name="layers"
                  size={20}
                  color={() => theme().scheme.onSurfaceVariant}
                />
                <Text
                  style={() => ({
                    fontSize: 13,
                    fontWeight: "600",
                    color: theme().scheme.onSurfaceVariant,
                  })}
                >
                  暂无详情内容
                </Text>
              </View>
            }
          >
            {(props.inspectorContent ?? props.children) as any}
          </Show>
        </View>

        <Show when={() => showComments()}>
          <View
            style={{
              width: 360,
              maxWidth: "100%",
              flexShrink: 1,
              minWidth: 0,
              padding: 14,
            }}
          >
            <Card
              variant="filled"
              radius={20}
              containerColor={theme().scheme.surfaceContainerHigh}
            >
              <View style={{ padding: 14, flexDirection: "column", gap: 10, minWidth: 0 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    minWidth: 0,
                  }}
                >
                  <Text
                    style={() => ({
                      flex: 1,
                      minWidth: 0,
                      flexShrink: 1,
                      fontSize: 14,
                      fontWeight: "700",
                      color: theme().scheme.onSurface,
                    })}
                  >
                    全部评论
                  </Text>
                  <Show when={() => Boolean(props.onCloseComments)}>
                    <Pressable
                      role="button"
                      accessibilityLabel="关闭全部评论面板"
                      accessibilityState={{ disabled: false }}
                      onPress={() => props.onCloseComments?.()}
                      style={() => ({
                        width: 28,
                        height: 28,
                        flexShrink: 0,
                        borderRadius: 999,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: theme().scheme.surfaceContainer,
                      })}
                    >
                      <DetailGlyph
                        name="close"
                        size={16}
                        color={() => theme().scheme.onSurfaceVariant}
                      />
                    </Pressable>
                  </Show>
                </View>
                <Show
                  when={() => Boolean(props.commentsContent)}
                  fallback={
                    <View style={{ paddingVertical: 16, alignItems: "center" }}>
                      <Text
                        style={() => ({
                          fontSize: 12,
                          color: theme().scheme.onSurfaceVariant,
                        })}
                      >
                        暂无评论
                      </Text>
                    </View>
                  }
                >
                  {props.commentsContent as any}
                </Show>
              </View>
            </Card>
          </View>
        </Show>
      </View>
    </View>
  );
}

export function Tree__PtiloLiveDetailHostState_build(
  props: PtiloLiveDetailHostProps,
) {
  return <PtiloLiveDetailHost {...props} />;
}
