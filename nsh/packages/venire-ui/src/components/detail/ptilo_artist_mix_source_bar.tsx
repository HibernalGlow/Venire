// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_artist_mix_source_bar.dart

import { Show, Text, View } from "nsh";
import { ButtonGroup, ButtonGroupItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { detailHexAlpha } from "./detail_tokens";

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
        style={{ flexDirection: "row", flexWrap: "wrap", minWidth: 0, flexShrink: 1 }}
      >
        <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
          {items().map((item) => (
            <ButtonGroupItem
              selected={Boolean(item.selected)}
              accessibilityLabel={
                item.failed
                  ? `${item.label}，加载失败，点击重试`
                  : item.selected
                    ? `${item.label}，已选中，点击切换`
                    : `${item.label}，未选中，点击切换`
              }
              onPress={() => props.onToggleSource?.(item.handle)}
            >
              {item.failed ? `✕ ${item.label}` : item.focused ? `✓ ${item.label}` : item.label}
            </ButtonGroupItem>
          ))}
        </ButtonGroup>
      </View>
    </Show>
  );
}

export function Tree__PtiloArtistMixSourceBar_build(
  props: PtiloArtistMixSourceBarProps,
) {
  return <PtiloArtistMixSourceBar {...props} />;
}
