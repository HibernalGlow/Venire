// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_image_load_frame_settings_card.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Card, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";

export interface ImageLoadFrameConfig {
  readonly enabled: boolean;
  readonly style: "shimmer" | "outline" | "pulse";
  readonly showCenterIndicator: boolean;
  readonly indicatorStyle: "spinner" | "ring";
  readonly showPercentage: boolean;
}

export interface PtiloImageLoadFrameSettingsCardProps {
  readonly title?: string;
  readonly config?: Partial<ImageLoadFrameConfig>;
  readonly showPreview?: boolean;
  readonly onChanged?: (next: ImageLoadFrameConfig) => void;
}

const FRAME_STYLES = [
  { value: "shimmer" as const, label: "流光骨架" },
  { value: "outline" as const, label: "描边线框" },
  { value: "pulse" as const, label: "柔和呼吸" },
] as const;

export function PtiloImageLoadFrameSettingsCard(
  props: PtiloImageLoadFrameSettingsCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const enabled = signal(props.config?.enabled ?? true);
  const style = signal<ImageLoadFrameConfig["style"]>(props.config?.style ?? "shimmer");
  const showCenter = signal(props.config?.showCenterIndicator ?? true);
  const showPct = signal(props.config?.showPercentage ?? false);
  const indicatorStyle: ImageLoadFrameConfig["indicatorStyle"] =
    props.config?.indicatorStyle ?? "ring";

  const emit = (patch: Partial<ImageLoadFrameConfig>) => {
    const next: ImageLoadFrameConfig = {
      enabled: patch.enabled ?? enabled(),
      style: patch.style ?? style(),
      showCenterIndicator: patch.showCenterIndicator ?? showCenter(),
      indicatorStyle: patch.indicatorStyle ?? indicatorStyle,
      showPercentage: patch.showPercentage ?? showPct(),
    };
    enabled.set(next.enabled);
    style.set(next.style);
    showCenter.set(next.showCenterIndicator);
    showPct.set(next.showPercentage);
    props.onChanged?.(next);
  };

  const previewLabel = () =>
    showCenter() ? (showPct() ? "加载中 · 64%" : "正在加载…") : "仅占位框";

  return (
    <Card
      variant="filled"
      radius={20}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 14, flexDirection: "column", gap: 12, minWidth: 0 }}>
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
              flexShrink: 1,
              fontSize: 14,
              fontWeight: "700",
              color: theme().scheme.onSurface,
            })}
          >
            {props.title ?? "图片加载框与进度指示"}
          </Text>
          <Switch
            checked={enabled()}
            onChange={(event) => emit({ enabled: event.checked })}
          />
        </View>

        <Show when={() => enabled()}>
          <View style={{ flexDirection: "column", gap: 10, minWidth: 0 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Each of={FRAME_STYLES} key={(opt) => opt.value}>
                {(opt) => {
                  const selected = () => style() === opt.value;
                  return (
                    <Pressable
                      accessibilityLabel={`加载框样式：${opt.label}`}
                      accessibilityState={{ selected: selected() }}
                      onPress={() => emit({ style: opt.value })}
                      style={() => ({
                        flex: 1,
                        minWidth: 72,
                        paddingHorizontal: 8,
                        paddingVertical: 8,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: selected()
                          ? theme().scheme.primary
                          : theme().scheme.outlineVariant,
                        alignItems: "center",
                        backgroundColor: selected()
                          ? theme().scheme.primaryContainer
                          : theme().scheme.surfaceContainerHigh,
                      })}
                    >
                      <Text
                        style={() => ({
                          fontSize: 12,
                          flexShrink: 1,
                          fontWeight: selected() ? "700" : "500",
                          color: selected()
                            ? theme().scheme.onPrimaryContainer
                            : theme().scheme.onSurfaceVariant,
                        })}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                }}
              </Each>
            </View>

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
                  flexShrink: 1,
                  fontSize: 13,
                  color: theme().scheme.onSurface,
                })}
              >
                显示居中加载指示器
              </Text>
              <Switch
                checked={showCenter()}
                onChange={(event) => emit({ showCenterIndicator: event.checked })}
              />
            </View>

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
                  flexShrink: 1,
                  fontSize: 13,
                  color: theme().scheme.onSurface,
                })}
              >
                显示下载百分比
              </Text>
              <Switch
                checked={showPct()}
                onChange={(event) => emit({ showPercentage: event.checked })}
              />
            </View>

            <Show when={() => props.showPreview !== false}>
              <View
                accessibilityLabel={`加载框效果预览：${previewLabel()}`}
                style={() => ({
                  minHeight: 72,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor:
                    style() === "outline"
                      ? theme().scheme.outline
                      : theme().scheme.outlineVariant,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: theme().scheme.surfaceContainerHighest,
                })}
              >
                <Text
                  style={() => ({
                    fontSize: 12,
                    flexShrink: 1,
                    color: theme().scheme.onSurfaceVariant,
                  })}
                >
                  {previewLabel()}
                </Text>
              </View>
            </Show>
          </View>
        </Show>
      </View>
    </Card>
  );
}

export function Tree_PtiloImageLoadFrameSettingsCard_build(
  props: PtiloImageLoadFrameSettingsCardProps,
) {
  return <PtiloImageLoadFrameSettingsCard {...props} />;
}
