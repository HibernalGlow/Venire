// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_image_interaction_card.dart

import { Show, Text, View } from "nsh";
import { Card, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloDetailImageInteractionCardProps {
  readonly title?: string;
  readonly wheelHorizontalScroll?: boolean;
  readonly onWheelHorizontalScrollChange?: (value: boolean) => void;
  readonly swipeSwitchArtwork?: boolean;
  readonly onSwipeSwitchArtworkChange?: (value: boolean) => void;
  readonly carouselDistancePaging?: boolean;
  readonly onCarouselDistancePagingChange?: (value: boolean) => void;
  readonly carouselDistanceThresholdPercent?: number;
  readonly onCarouselDistanceThresholdChange?: (percent: number) => void;
}

const THRESHOLD_PRESETS = [20, 35, 50, 70, 100] as const;

export function PtiloDetailImageInteractionCard(
  props: PtiloDetailImageInteractionCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const distancePaging = () => props.carouselDistancePaging ?? false;
  const threshold = () => props.carouselDistanceThresholdPercent ?? 50;

  return (
    <Card
      variant="filled"
      radius={18}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 14, flexDirection: "column", gap: 10, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 }}>
          <DetailGlyph name="maximize" size={16} color={() => theme().scheme.primary} />
          <Text
            style={() => ({
              fontSize: 13,
              fontWeight: "700",
              flexShrink: 1,
              maxLines: 1,
              textOverflow: "ellipsis",
              color: theme().scheme.onSurface,
            })}
          >
            {props.title ?? "图片交互"}
          </Text>
        </View>

        <View
          style={() => ({
            borderRadius: 14,
            backgroundColor: theme().scheme.surfaceContainer,
            paddingHorizontal: 12,
            paddingVertical: 10,
            flexDirection: "column",
            gap: 12,
            minWidth: 0,
          })}
        >
          <View
            accessibilityLabel="图片上滚轮横向滚动"
            accessibilityState={() => ({ checked: props.wheelHorizontalScroll ?? true })}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 }}
          >
            <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 2 }}>
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "600",
                  flexShrink: 1,
                  color: theme().scheme.onSurface,
                })}
              >
                图片上滚轮横向滚动
              </Text>
              <Text
                style={() => ({
                  fontSize: 11,
                  flexShrink: 1,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                在多图画布上滚动滚轮横向翻页；在图片外仍滚动详情页
              </Text>
            </View>
            <Switch
              checked={props.wheelHorizontalScroll ?? true}
              onChange={(event) =>
                props.onWheelHorizontalScrollChange?.(Boolean(event.checked))
              }
            />
          </View>

          <View
            accessibilityLabel="左右滑动切换作品"
            accessibilityState={() => ({ checked: props.swipeSwitchArtwork ?? false })}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 }}
          >
            <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 2 }}>
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "600",
                  flexShrink: 1,
                  color: theme().scheme.onSurface,
                })}
              >
                左右滑动切换作品
              </Text>
              <Text
                style={() => ({
                  fontSize: 11,
                  flexShrink: 1,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                开启后，在单图画布上左右滑动可切换上一/下一作品（默认关闭）
              </Text>
            </View>
            <Switch
              checked={props.swipeSwitchArtwork ?? false}
              onChange={(event) =>
                props.onSwipeSwitchArtworkChange?.(Boolean(event.checked))
              }
            />
          </View>

          <View
            accessibilityLabel="多图轮播距离翻页"
            accessibilityState={() => ({ checked: distancePaging() })}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 }}
          >
            <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 2 }}>
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "600",
                  flexShrink: 1,
                  color: theme().scheme.onSurface,
                })}
              >
                多图轮播距离翻页
              </Text>
              <Text
                style={() => ({
                  fontSize: 11,
                  flexShrink: 1,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                按水平拖动距离阈值触发翻页，避免轻扫误触
              </Text>
            </View>
            <Switch
              checked={distancePaging()}
              onChange={(event) =>
                props.onCarouselDistancePagingChange?.(Boolean(event.checked))
              }
            />
          </View>

          <Show when={distancePaging}>
            <View style={{ flexDirection: "column", gap: 6, paddingTop: 4, minWidth: 0 }}>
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
                    fontSize: 12,
                    fontWeight: "600",
                    flexShrink: 1,
                    maxLines: 1,
                    textOverflow: "ellipsis",
                    color: theme().scheme.onSurface,
                  })}
                >
                  翻页距离阈值
                </Text>
                <Text
                  style={() => ({
                    fontSize: 12,
                    fontWeight: "700",
                    flexShrink: 0,
                    maxLines: 1,
                    textOverflow: "ellipsis",
                    color: theme().scheme.primary,
                  })}
                >
                  {`${Math.round(threshold())}%`}
                </Text>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
                {THRESHOLD_PRESETS.map((pct) => {
                  const active = () => Math.round(threshold()) === pct;
                  return (
                    <View
                      role="button"
                      accessibilityLabel={`设置翻页距离阈值为 ${pct}%`}
                      accessibilityState={() => ({ selected: active() })}
                      onClick={() => props.onCarouselDistanceThresholdChange?.(pct)}
                      style={() => ({
                        cursor: "pointer",
                        flex: 1,
                        minWidth: 44,
                        paddingVertical: 6,
                        paddingHorizontal: 4,
                        borderRadius: 999,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: active()
                          ? theme().scheme.primaryContainer
                          : theme().scheme.surfaceContainerHigh,
                      })}
                    >
                      <Text
                        style={() => ({
                          maxLines: 1,
                          textOverflow: "ellipsis",
                          fontSize: 11,
                          fontWeight: active() ? "700" : "500",
                          color: active()
                            ? theme().scheme.onPrimaryContainer
                            : theme().scheme.onSurfaceVariant,
                        })}
                      >
                        {`${pct}%`}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 6 }}>
                <Text style={() => ({ fontSize: 10, flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>
                  快速
                </Text>
                <Text style={() => ({ fontSize: 10, flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>
                  默认
                </Text>
                <Text style={() => ({ fontSize: 10, flexShrink: 1, color: theme().scheme.onSurfaceVariant })}>
                  单屏翻页
                </Text>
              </View>
            </View>
          </Show>
        </View>
      </View>
    </Card>
  );
}

export function Tree_PtiloDetailImageInteractionCard_build(
  props: PtiloDetailImageInteractionCardProps,
) {
  return <PtiloDetailImageInteractionCard {...props} />;
}
