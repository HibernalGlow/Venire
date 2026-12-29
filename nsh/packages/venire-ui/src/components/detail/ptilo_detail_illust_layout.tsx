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
      class="flex-row items-center justify-between w-full"
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        columnGap: 8,
        borderRadius: 16,
        backgroundColor: detailHexAlpha(s().surfaceContainerHigh, 0.72),
      }}
    >
      {props.controls ?? (
        <Text style={{ fontSize: 12, color: s().onSurfaceVariant }}>操作栏</Text>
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
        style={{
          padding: 16,
          borderRadius: 20,
          backgroundColor: s().surfaceContainer,
        }}
      >
        <Text style={{ fontSize: 12, color: s().onSurfaceVariant }}>暂无详情卡片</Text>
      </Card>
    );
  }

  return (
    <View testID="ptilo_illust_layout_cards" class="flex-col w-full" style={{ rowGap: gap }}>
      <Each of={cards()} key={(_item: unknown, idx: number) => `illust_card_${idx}`}>
        {(card) => <View class="w-full">{card()}</View>}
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
      class="flex-row flex-1 w-full"
      style={{
        padding: gap,
        columnGap: gap,
        backgroundColor: s().surface,
      }}
    >
      <View class="flex-1 flex-col" style={{ rowGap: 10, minWidth: 0 }}>
        <If when={props.header}>
          <View class="w-full">{props.header}</View>
        </If>
        <View class="flex-1 w-full">{props.media}</View>
        <If when={props.controls}>
          <Tree__PtiloIllustLayout__buildDetailLayout_controls
            controls={props.controls}
            scheme={s()}
          />
        </If>
      </View>

      <Scroll style={{ width: sideWidth, flexShrink: 0 }}>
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
      class="flex-row flex-1 w-full"
      style={{
        padding: gap,
        columnGap: gap,
        backgroundColor: s().surface,
      }}
    >
      <Scroll style={{ width: sideWidth, flexShrink: 0 }}>
        <Tree__PtiloIllustLayout__buildDetailLayout_cards
          cards={props.cards}
          gap={12}
          scheme={s()}
        />
      </Scroll>

      <View class="flex-1 flex-col" style={{ rowGap: 10, minWidth: 0 }}>
        <If when={props.header}>
          <View class="w-full">{props.header}</View>
        </If>
        <View class="flex-1 w-full">{props.media}</View>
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
    <Scroll style={{ flex: 1, backgroundColor: s().surface }}>
      <View
        testID="ptilo_illust_stacked_spatial_layout"
        class="flex-col w-full"
        style={{ padding: gap, rowGap: gap }}
      >
        <If when={props.header}>
          <View class="w-full">{props.header}</View>
        </If>
        <View class="w-full">{props.media}</View>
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
