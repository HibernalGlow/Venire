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
    <View style={{ flex: 1, flexDirection: "column", position: "relative" }}>
      <Show when={() => Boolean(props.overlayBackground)}>
        <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
          {props.overlayBackground as any}
        </View>
      </Show>

      <Show when={() => hasMultipleTabs()}>
        <View
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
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
              return (
                <Pressable
                  role="button"
                  onPress={() => {
                    setLocalActiveTab(tab.id);
                    props.onSelectTab?.(tab.id);
                  }}
                  style={() => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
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
                      fontSize: 12,
                      fontWeight: selected() ? "700" : "500",
                      color: selected()
                        ? theme().scheme.onSecondaryContainer
                        : theme().scheme.onSurface,
                    })}
                  >
                    {tab.title}
                  </Text>
                  <Show when={() => Boolean(props.onCloseTab)}>
                    <Pressable
                      role="button"
                      onPress={() => props.onCloseTab?.(tab.id)}
                      style={{ padding: 2 }}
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

      <View style={{ flex: 1, position: "relative", flexDirection: "row" }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          {(props.inspectorContent ?? props.children) as any}
        </View>

        <Show when={() => showComments()}>
          <View
            style={{
              width: 360,
              maxWidth: "100%",
              padding: 14,
            }}
          >
            <Card
              variant="filled"
              radius={20}
              containerColor={theme().scheme.surfaceContainerHigh}
            >
              <View style={{ padding: 14, flexDirection: "column", gap: 10 }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text
                    style={() => ({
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
                      onPress={() => props.onCloseComments?.()}
                      style={{ width: 28, height: 28, alignItems: "center", justifyContent: "center" }}
                    >
                      <DetailGlyph
                        name="close"
                        size={16}
                        color={() => theme().scheme.onSurfaceVariant}
                      />
                    </Pressable>
                  </Show>
                </View>
                {props.commentsContent as any}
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
