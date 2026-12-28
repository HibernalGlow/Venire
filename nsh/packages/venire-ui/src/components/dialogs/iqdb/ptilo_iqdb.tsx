// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/dialogs/iqdb/ptilo_iqdb.dart

import { Each, Image, Pressable, ScrollView, Show, Text, View, createSignal } from "nsh";
import { Button, Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive";
import { DetailGlyph } from "../../detail/DetailGlyph";

export interface PtiloIqdbMatchItem {
  readonly id: string;
  readonly sourceId: string;
  readonly sourceDisplayName: string;
  readonly title: string;
  readonly previewUrl: string;
  readonly originUrl?: string;
  readonly width?: number;
  readonly height?: number;
  readonly similarity: number;
  readonly supported?: boolean;
}

export interface PtiloIqdbDialogProps {
  readonly title?: string;
  readonly queryImageUrl?: string;
  readonly matches?: readonly PtiloIqdbMatchItem[];
  readonly loading?: boolean;
  readonly errorText?: string;
  readonly onRetry?: () => void;
  readonly onOpenMatch?: (match: PtiloIqdbMatchItem) => void;
  readonly onClose?: () => void;
}

export function PtiloIqdbDialog(props: PtiloIqdbDialogProps) {
  const theme = useVenireExpressiveTheme();
  const [selectedIndex, setSelectedIndex] = createSignal(0);

  const hits = () => props.matches ?? [];
  const activeMatch = () => {
    const list = hits();
    if (list.length === 0) return undefined;
    const idx = Math.min(Math.max(0, selectedIndex()), list.length - 1);
    return list[idx];
  };
  const canOpen = () => {
    const match = activeMatch();
    return Boolean(match && (match.supported ?? true) && props.onOpenMatch);
  };

  return (
    <Card
      variant="elevated"
      radius={24}
      containerColor={theme().scheme.surfaceContainerHigh}
    >
      <View
        style={{
          width: 720,
          maxWidth: "100%",
          padding: 18,
          flexDirection: "column",
          gap: 12,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <Text
            style={() => ({
              fontSize: 16,
              fontWeight: "700",
              color: theme().scheme.onSurface,
            })}
          >
            {props.title ?? "IQDB 以图搜图结果"}
          </Text>
          <Show when={() => Boolean(props.onClose)}>
            <Pressable
              role="button"
              onPress={() => props.onClose?.()}
              style={{ width: 32, height: 32, alignItems: "center", justifyContent: "center" }}
            >
              <DetailGlyph name="close" size={18} color={() => theme().scheme.onSurfaceVariant} />
            </Pressable>
          </Show>
        </View>

        <Show when={() => Boolean(props.loading)}>
          <View style={{ paddingVertical: 48, alignItems: "center", justifyContent: "center", gap: 10 }}>
            <View
              style={() => ({
                width: 24,
                height: 24,
                borderRadius: 999,
                borderWidth: 2,
                borderColor: theme().scheme.primary,
                opacity: 0.7,
              })}
            />
            <Text style={() => ({ fontSize: 12, color: theme().scheme.onSurfaceVariant })}>
              正在匹配相似来源…
            </Text>
          </View>
        </Show>

        <Show when={() => !props.loading && hits().length === 0}>
          <View style={{ paddingVertical: 40, alignItems: "center", justifyContent: "center", gap: 12 }}>
            <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurfaceVariant })}>
              {props.errorText || "未找到匹配的相似作品"}
            </Text>
            <Button variant="tonal" onPress={() => props.onRetry?.()}>
              重试搜索
            </Button>
          </View>
        </Show>

        <Show when={() => !props.loading && hits().length > 0}>
          <View style={{ flexDirection: "column", gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 12, height: 220 }}>
              <View
                style={() => ({
                  flex: 1,
                  borderRadius: 14,
                  overflow: "hidden",
                  backgroundColor: theme().scheme.surfaceContainer,
                  alignItems: "center",
                  justifyContent: "center",
                })}
              >
                <Show
                  when={() => Boolean(props.queryImageUrl)}
                  fallback={
                    <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
                      原图
                    </Text>
                  }
                >
                  <Image
                    source={{ uri: props.queryImageUrl ?? "" }}
                    style={{ width: "100%", height: "100%" }}
                  />
                </Show>
              </View>
              <View
                style={() => ({
                  flex: 1,
                  borderRadius: 14,
                  overflow: "hidden",
                  backgroundColor: theme().scheme.surfaceContainer,
                  alignItems: "center",
                  justifyContent: "center",
                })}
              >
                <Show
                  when={() => Boolean(activeMatch()?.previewUrl)}
                  fallback={
                    <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
                      候选图
                    </Text>
                  }
                >
                  <Image
                    source={{ uri: activeMatch()?.previewUrl ?? "" }}
                    style={{ width: "100%", height: "100%" }}
                  />
                </Show>
              </View>
            </View>

            <Divider />

            <ScrollView style={{ maxHeight: 220 }}>
              <View style={{ flexDirection: "column", gap: 6 }}>
                <Each
                  of={hits()}
                  key={(item, idx) => `${item.sourceId}_${item.id}_${idx}`}
                >
                  {(item, idx) => {
                    const selected = () => idx === selectedIndex();
                    return (
                      <Pressable
                        role="button"
                        onPress={() => setSelectedIndex(idx)}
                        style={() => ({
                          paddingHorizontal: 10,
                          paddingVertical: 8,
                          borderRadius: 12,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 10,
                          backgroundColor: selected()
                            ? theme().scheme.secondaryContainer
                            : theme().scheme.surfaceContainer,
                        })}
                      >
                        <View
                          style={() => ({
                            width: 44,
                            height: 44,
                            borderRadius: 8,
                            overflow: "hidden",
                            backgroundColor: theme().scheme.surfaceContainerHighest,
                          })}
                        >
                          <Show when={() => Boolean(item.previewUrl)}>
                            <Image
                              source={{ uri: item.previewUrl }}
                              style={{ width: 44, height: 44 }}
                            />
                          </Show>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text
                            style={() => ({
                              fontSize: 13,
                              fontWeight: "600",
                              color: selected()
                                ? theme().scheme.onSecondaryContainer
                                : theme().scheme.onSurface,
                            })}
                          >
                            {item.title}
                          </Text>
                          <Show when={() => Boolean(item.width && item.height)}>
                            <Text
                              style={() => ({
                                fontSize: 11,
                                color: selected()
                                  ? theme().scheme.onSecondaryContainer
                                  : theme().scheme.onSurfaceVariant,
                              })}
                            >
                              {`${item.width} × ${item.height}`}
                            </Text>
                          </Show>
                        </View>
                        <Text
                          style={() => ({
                            fontSize: 12,
                            fontWeight: "700",
                            color: selected()
                              ? theme().scheme.onSecondaryContainer
                              : theme().scheme.primary,
                          })}
                        >
                          {`${item.similarity.toFixed(1)}%`}
                        </Text>
                      </Pressable>
                    );
                  }}
                </Each>
              </View>
            </ScrollView>

            <Button
              variant="filled"
              disabled={!canOpen()}
              onPress={() => {
                const match = activeMatch();
                if (match && (match.supported ?? true)) {
                  props.onOpenMatch?.(match);
                }
              }}
            >
              {activeMatch() && (activeMatch()?.supported ?? true)
                ? "打开对应作品"
                : "当前站点暂不支持"}
            </Button>
          </View>
        </Show>
      </View>
    </Card>
  );
}

export function Tree__PtiloIqdbDialogState_image(props: { uri?: string }) {
  return (
    <Show when={() => Boolean(props.uri)}>
      <Image source={{ uri: props.uri ?? "" }} style={{ width: "100%", height: "100%" }} />
    </Show>
  );
}

export function Tree__PtiloIqdbDialogState_build(props: PtiloIqdbDialogProps) {
  return <PtiloIqdbDialog {...props} />;
}
