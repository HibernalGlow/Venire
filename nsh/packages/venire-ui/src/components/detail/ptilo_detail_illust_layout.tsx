// Source: vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_layout.dart
import { Each, Scroll, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha, detailSchemeFromExpressiveColors, type VenireDetailScheme } from "./detail_tokens";

export interface PtiloIllustLayoutProps {
  readonly media?: unknown;
  readonly controls?: unknown;
  readonly header?: unknown;
  readonly cards?: readonly unknown[];
  readonly sidebarWidth?: number;
  readonly sideFirst?: boolean;
  readonly gap?: number;
  readonly scheme?: VenireDetailScheme;
}

export function Tree__PtiloIllustLayout__buildDetailLayout_controls(props: {
  readonly controls?: unknown;
  readonly scheme?: VenireDetailScheme;
}) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  return (
    <View
      testID="ptilo_illust_layout_controls"
      accessibilityLabel="插画详情操作栏"
      class="flex-row items-center justify-between w-full"
      style={() => ({
        paddingHorizontal: 10,
        paddingVertical: 6,
        columnGap: 8,
        rowGap: 6,
        flexWrap: "wrap",
        minWidth: 0,
        flexShrink: 1,
        borderRadius: 16,
        backgroundColor: detailHexAlpha(s().surfaceContainerHigh, 0.72),
      })}
    >
      {props.controls ?? (
        <Text
          numberOfLines={1}
          style={() => ({ fontSize: 12, flexShrink: 1, color: s().onSurfaceVariant })}
        >
          操作栏
        </Text>
      )}
    </View>
  );
}

export function Tree__PtiloIllustLayout__buildDetailLayout_cards(props: {
  readonly cards?: readonly unknown[];
  readonly gap?: number;
  readonly scheme?: VenireDetailScheme;
}) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const cards = () => props.cards ?? [];
  const gap = props.gap ?? 12;

  if (cards().length === 0) {
    return (
      <Card
        variant="outlined"
        accessibilityLabel="暂无详情卡片"
        style={() => ({
          padding: 16,
          borderRadius: 20,
          minWidth: 0,
          flexShrink: 1,
          backgroundColor: s().surfaceContainer,
        })}
      >
        <Text
          style={() => ({
            fontSize: 12,
            flexShrink: 1,
            color: s().onSurfaceVariant,
          })}
        >
          暂无详情卡片
        </Text>
      </Card>
    );
  }

  return (
    <View
      testID="ptilo_illust_layout_cards"
      accessibilityLabel="插画详情卡片列表"
      class="flex-col w-full"
      style={{ rowGap: gap, minWidth: 0 }}
    >
      <Each of={cards()} key={(_item: unknown, idx: number) => `illust_card_${idx}`}>
        {(card) => <View class="w-full" style={{ minWidth: 0 }}>{card()}</View>}
      </Each>
    </View>
  );
}

export function Tree__PtiloIllustLayout__buildDetailLayout(props: PtiloIllustLayoutProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const gap = props.gap ?? 16;
  const sideWidth = Math.max(280, Math.min(520, props.sidebarWidth ?? 360));

  return (
    <View
      testID="ptilo_illust_detail_layout"
      accessibilityLabel="插画详情主布局"
      class="flex-row flex-1 w-full"
      style={() => ({
        padding: gap,
        columnGap: gap,
        minWidth: 0,
        backgroundColor: s().surface,
      })}
    >
      <View class="flex-1 flex-col" style={{ rowGap: 10, minWidth: 0, flexShrink: 1 }}>
        <If when={props.header}>
          <View class="w-full" style={{ minWidth: 0 }}>{props.header}</View>
        </If>
        <View class="flex-1 w-full" style={{ minWidth: 0 }}>{props.media}</View>
        <If when={props.controls}>
          <Tree__PtiloIllustLayout__buildDetailLayout_controls
            controls={props.controls}
            scheme={s()}
          />
        </If>
      </View>

      <Scroll style={{ width: sideWidth, flexShrink: 0, minWidth: 0 }}>
        <Tree__PtiloIllustLayout__buildDetailLayout_cards
          cards={props.cards}
          gap={12}
          scheme={s()}
        />
      </Scroll>
    </View>
  );
}

export function Tree__PtiloIllustLayout__buildSideFirstLayout(props: PtiloIllustLayoutProps) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const gap = props.gap ?? 16;
  const sideWidth = Math.max(280, Math.min(520, props.sidebarWidth ?? 360));

  return (
    <View
      testID="ptilo_illust_side_first_layout"
      accessibilityLabel="侧栏优先插画详情布局"
      class="flex-row flex-1 w-full"
      style={() => ({
        padding: gap,
        columnGap: gap,
        minWidth: 0,
        backgroundColor: s().surface,
      })}
    >
      <Scroll style={{ width: sideWidth, flexShrink: 0, minWidth: 0 }}>
        <Tree__PtiloIllustLayout__buildDetailLayout_cards
          cards={props.cards}
          gap={12}
          scheme={s()}
        />
      </Scroll>

      <View class="flex-1 flex-col" style={{ rowGap: 10, minWidth: 0, flexShrink: 1 }}>
        <If when={props.header}>
          <View class="w-full" style={{ minWidth: 0 }}>{props.header}</View>
        </If>
        <View class="flex-1 w-full" style={{ minWidth: 0 }}>{props.media}</View>
        <If when={props.controls}>
          <Tree__PtiloIllustLayout__buildDetailLayout_controls
            controls={props.controls}
            scheme={s()}
          />
        </If>
      </View>
    </View>
  );
}

export function Tree__PtiloIllustLayout__buildStackedSpatialLayout(
  props: PtiloIllustLayoutProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const s = () => props.scheme ?? detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark, expressiveTheme().amoledBlack);
  const gap = props.gap ?? 12;

  return (
    <Scroll
      accessibilityLabel="堆叠式插画详情布局"
      style={() => ({ flex: 1, minWidth: 0, backgroundColor: s().surface })}
    >
      <View
        testID="ptilo_illust_stacked_spatial_layout"
        class="flex-col w-full"
        style={{ padding: gap, rowGap: gap, minWidth: 0 }}
      >
        <If when={props.header}>
          <View class="w-full" style={{ minWidth: 0 }}>{props.header}</View>
        </If>
        <View class="w-full" style={{ minWidth: 0 }}>{props.media}</View>
        <If when={props.controls}>
          <Tree__PtiloIllustLayout__buildDetailLayout_controls
            controls={props.controls}
            scheme={s()}
          />
        </If>
        <Tree__PtiloIllustLayout__buildDetailLayout_cards
          cards={props.cards}
          gap={gap}
          scheme={s()}
        />
      </View>
    </Scroll>
  );
}
