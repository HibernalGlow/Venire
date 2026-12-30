// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_mix_source_bar.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export interface PtiloArtistMixSourceItem {
  readonly handle: string;
  readonly label: string;
  readonly selected: boolean;
  readonly focused?: boolean;
  readonly failed?: boolean;
}

export interface PtiloArtistMixSourceBarProps {
  readonly items?: readonly PtiloArtistMixSourceItem[];
  readonly onToggleSource?: (handle: string) => void;
  readonly onFocusSource?: (handle: string) => void;
}

export function PtiloArtistMixSourceBar(props: PtiloArtistMixSourceBarProps) {
  const theme = useVenireExpressiveTheme();
  const items = () => props.items ?? [];

  return (
    <Show
      when={() => items().length >= 2}
      fallback={
        <Show when={() => items().length === 0}>
          <Text
            style={() => ({
              fontSize: 12,
              color: theme().scheme.onSurfaceVariant,
              flexShrink: 1,
            })}
          >
            暂无可切换来源
          </Text>
        </Show>
      }
    >
      <View
        accessibilityLabel="画师来源切换栏"
        style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0, flexShrink: 1 }}
      >
        <Each of={items} key={(item) => item.handle}>
          {(item) => (
            <Pressable
              accessibilityLabel={
                item.failed
                  ? `${item.label}，加载失败，点击重试`
                  : item.selected
                    ? `${item.label}，已选中，点击切换`
                    : `${item.label}，未选中，点击切换`
              }
              accessibilityState={{ selected: Boolean(item.selected) }}
              onPress={() => props.onToggleSource?.(item.handle)}
              style={() => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                maxWidth: "100%",
                minWidth: 0,
                flexShrink: 1,
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: item.failed
                  ? theme().scheme.error
                  : item.selected
                    ? theme().scheme.primary
                    : theme().scheme.outlineVariant,
                backgroundColor: item.failed
                  ? theme().scheme.errorContainer
                  : item.selected
                    ? theme().scheme.primaryContainer
                    : theme().scheme.surfaceContainerHigh,
              })}
            >
              <Show when={() => Boolean(item.focused || item.failed)}>
                <View style={{ flexShrink: 0 }}>
                  <DetailGlyph
                    name={item.failed ? "close" : "check"}
                    size={13}
                    color={() =>
                      item.failed
                        ? theme().scheme.onErrorContainer
                        : theme().scheme.onPrimaryContainer
                    }
                  />
                </View>
              </Show>
              <Text
                style={() => ({
                  fontSize: 12,
                  fontWeight: item.selected ? "800" : "600",
                  flexShrink: 1,
                  color: item.failed
                    ? theme().scheme.onErrorContainer
                    : item.selected
                      ? theme().scheme.onPrimaryContainer
                      : theme().scheme.onSurfaceVariant,
                })}
              >
                {item.label}
              </Text>
            </Pressable>
          )}
        </Each>
      </View>
    </Show>
  );
}

export function Tree__PtiloArtistMixSourceBar_build(
  props: PtiloArtistMixSourceBarProps,
) {
  return <PtiloArtistMixSourceBar {...props} />;
}
