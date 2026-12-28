// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_ai_compare_viewer.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloAiCompareViewerProps {
  readonly title?: string;
  readonly originalUrl?: string;
  readonly enhancedUrl?: string;
  readonly initialSplit?: number;
  readonly onSplitChanged?: (fraction: number) => void;
  readonly onClose?: () => void;
}

const SPLIT_PRESETS = [0.25, 0.5, 0.75] as const;

export function CompareBadge(props: { readonly label: string }) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={() => ({
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: theme().scheme.inverseSurface,
        opacity: 0.88,
      })}
    >
      <Text
        style={() => ({
          fontSize: 11,
          fontWeight: "700",
          color: theme().scheme.inverseOnSurface,
        })}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function PtiloAiCompareViewer(props: PtiloAiCompareViewerProps) {
  const theme = useVenireExpressiveTheme();
  const split = signal(Math.max(0.05, Math.min(0.95, props.initialSplit ?? 0.5)));

  const setPreset = (next: number) => {
    const clamped = Math.max(0.05, Math.min(0.95, next));
    split.set(clamped);
    props.onSplitChanged?.(clamped);
  };

  return (
    <Card
      variant="filled"
      radius={24}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View style={{ padding: 16, flexDirection: "column", gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <DetailGlyph
            name="sparkle"
            size={18}
            color={() => theme().scheme.primary}
          />
          <Text
            style={() => ({
              flex: 1,
              fontSize: 16,
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            {`AI 增强分屏对比${props.title ? ` · ${props.title}` : ""}`}
          </Text>
          <Show when={() => Boolean(props.onClose)}>
            <Pressable
              onPress={() => props.onClose?.()}
              style={() => ({
                width: 32,
                height: 32,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: theme().scheme.surfaceContainerHigh,
              })}
            >
              <DetailGlyph
                name="close"
                size={16}
                color={() => theme().scheme.onSurface}
              />
            </Pressable>
          </Show>
        </View>

        <View
          style={() => ({
            height: 260,
            borderRadius: 20,
            overflow: "hidden",
            flexDirection: "row",
            backgroundColor: theme().scheme.surfaceContainerHighest,
          })}
        >
          <View
            style={() => ({
              flex: split(),
              padding: 12,
              backgroundColor: theme().scheme.surfaceContainerHigh,
              justifyContent: "space-between",
            })}
          >
            <CompareBadge label={`原图 (${Math.round(split() * 100)}%)`} />
            <Show when={() => Boolean(props.originalUrl)}>
              <Text
                style={() => ({
                  fontSize: 10,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                {props.originalUrl ?? ""}
              </Text>
            </Show>
          </View>
          <View
            style={() => ({
              width: 3,
              backgroundColor: theme().scheme.primary,
            })}
          />
          <View
            style={() => ({
              flex: Math.max(0.05, 1 - split()),
              padding: 12,
              backgroundColor: theme().scheme.primaryContainer,
              alignItems: "flex-end",
              justifyContent: "space-between",
            })}
          >
            <CompareBadge label="AI 增强" />
            <Show when={() => Boolean(props.enhancedUrl)}>
              <Text
                style={() => ({
                  fontSize: 10,
                  color: theme().scheme.onPrimaryContainer,
                })}
              >
                {props.enhancedUrl ?? ""}
              </Text>
            </Show>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Each of={SPLIT_PRESETS} key={(preset) => String(preset)}>
              {(preset) => (
                <Pressable
                  onPress={() => setPreset(preset)}
                  style={() => ({
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor:
                      Math.abs(split() - preset) < 0.03
                        ? theme().scheme.primaryContainer
                        : theme().scheme.surfaceContainerHigh,
                  })}
                >
                  <Text
                    style={() => ({
                      fontSize: 12,
                      fontWeight: "700",
                      color:
                        Math.abs(split() - preset) < 0.03
                          ? theme().scheme.onPrimaryContainer
                          : theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {`${Math.round(preset * 100)}%`}
                  </Text>
                </Pressable>
              )}
            </Each>
          </View>
          <Text
            style={() => ({
              fontSize: 11,
              color: theme().scheme.onSurfaceVariant,
            })}
          >
            点击比例快捷切分对比细节
          </Text>
        </View>
      </View>
    </Card>
  );
}

export function Tree_showPtiloAiCompareDialog(props: PtiloAiCompareViewerProps) {
  return <PtiloAiCompareViewer {...props} />;
}

export function Tree__PtiloAiCompareViewerState_build(
  props: PtiloAiCompareViewerProps,
) {
  return <PtiloAiCompareViewer {...props} />;
}

export function Tree__CompareBadge_build(props: { readonly label?: string }) {
  return <CompareBadge label={props.label ?? ""} />;
}
