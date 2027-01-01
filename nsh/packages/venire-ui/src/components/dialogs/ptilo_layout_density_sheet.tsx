/**
 * 1:1 Flutter-parity `PtiloLayoutDensitySheet` (`showPtiloLayoutDensitySheet`),
 * backed by Crux Rust (`core/venire_state_core::domain::feed_density`).
 *
 * Source of truth:
 * `vendor/ptilo/flutter/lib/features/dialogs/ptilo_layout_density_sheet.dart`
 *
 * Sections:
 * - 布局模式 (Layout Mode): 瀑布流 | 信息流
 * - 信息栏风格 (Card Info Style): 浮层信息 | 下方信息栏 | 纯图极简
 * - 封面比例 (Card Aspect): 原比例 | 1:1 方图 | 3:4 竖图 | 4:3 横图
 * - 列密度 (Column Density): 宽松 (-1) | 适中 (0) | 紧凑 (1) | 极密 (2)
 * - 交互与动效 (Interactions & Motion): 多图卡片内横向轮播 + 卡片拖动跟随动效
 */

import { Scroll, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { AppGlyphs, VenireGlyph } from "../icons/VenireGlyph";
import type {
  CardAspectMode,
  CardInfoStyle,
  FeedDensityViewModel,
  FeedLayoutMode,
} from "../discover/feedDensityTypes";

export type PtiloLayoutDensityPreset = "compact" | "standard" | "spacious";

export interface PtiloLayoutDensitySheetProps {
  readonly visible?: boolean;
  readonly view?: () => FeedDensityViewModel;
  readonly effectiveLayoutMode?: () => FeedLayoutMode;
  readonly onSetLayoutMode?: (mode: FeedLayoutMode) => void;
  readonly onSetInfoStyle?: (style: CardInfoStyle) => void;
  readonly onSetAspectMode?: (mode: CardAspectMode) => void;
  readonly onSetDensityOffset?: (offset: number) => void;
  readonly onSetMasonryMultiImageCarousel?: (enabled: boolean) => void;
  readonly onSetCardDragFollow?: (enabled: boolean) => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

const LAYOUT_OPTIONS: readonly {
  readonly id: FeedLayoutMode;
  readonly label: string;
  readonly glyph: string;
}[] = [
  { id: "masonry", label: "瀑布流", glyph: AppGlyphs.dashboard },
  { id: "stream", label: "信息流", glyph: AppGlyphs.layoutList },
];

const INFO_STYLE_OPTIONS: readonly {
  readonly id: CardInfoStyle;
  readonly label: string;
  readonly glyph: string;
}[] = [
  { id: "overlay", label: "浮层信息", glyph: AppGlyphs.layers },
  { id: "below", label: "下方信息栏", glyph: AppGlyphs.layoutList },
  { id: "minimal", label: "纯图极简", glyph: AppGlyphs.photo },
];

const ASPECT_OPTIONS: readonly {
  readonly id: CardAspectMode;
  readonly label: string;
  readonly glyph: string;
}[] = [
  { id: "masonry", label: "原比例", glyph: AppGlyphs.dashboard },
  { id: "square", label: "1:1", glyph: AppGlyphs.gridView },
  { id: "portrait", label: "3:4", glyph: AppGlyphs.photo },
  { id: "landscape", label: "4:3", glyph: AppGlyphs.photo },
];

const DENSITY_OPTIONS: readonly {
  readonly offset: number;
  readonly label: string;
}[] = [
  { offset: -1, label: "宽松" },
  { offset: 0, label: "适中" },
  { offset: 1, label: "紧凑" },
  { offset: 2, label: "极密" },
];

function SectionHeader(props: { readonly title: string }) {
  const theme = useVenireExpressiveTheme();
  return (
    <Text
      style={{
        fontSize: 12,
        fontWeight: "600",
        color: theme().colors.onSurfaceVariant,
      }}
    >
      {props.title}
    </Text>
  );
}

function ToggleTile(props: {
  readonly testID: string;
  readonly title: string;
  readonly description: string;
  readonly glyph: string;
  readonly checked: () => boolean;
  readonly onChange: (next: boolean) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      testID={props.testID}
      class="flex-row items-center justify-between"
      style={{
        gap: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: c().surfaceContainer,
      }}
    >
      <View
        class="items-center justify-center"
        style={{
          width: 34,
          height: 34,
          borderRadius: 12,
          flexShrink: 0,
          backgroundColor: props.checked() ? c().primaryContainer : c().surfaceContainerHigh,
        }}
      >
        <VenireGlyph
          name={props.glyph}
          size={18}
          color={() => (props.checked() ? c().onPrimaryContainer : c().onSurfaceVariant)}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={{ fontSize: 13, fontWeight: "600", color: c().onSurface }}>
          {props.title}
        </Text>
        <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
          {props.description}
        </Text>
      </View>
      <Switch
        checked={props.checked()}
        onChange={(e) => props.onChange(e.checked)}
      />
    </View>
  );
}

export function PtiloLayoutDensitySheet(props: PtiloLayoutDensitySheetProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  if (props.visible === false || !props.view) return null;

  const v = props.view;
  const layoutMode = () => props.effectiveLayoutMode?.() ?? v().layout_mode;

  return (
    <View
      testID={props.testID ?? "ptilo-layout-density-sheet"}
      class="w-full"
      accessibilityLabel="瀑布流布局与卡片外观"
    >
      <Card variant="elevated" radius={24} containerColor="surfaceContainerHigh">
        <View style={{ paddingHorizontal: 16, paddingVertical: 16, gap: 16 }}>
          <View class="flex-row items-center justify-between">
            <Text style={{ fontSize: 16, fontWeight: "700", color: c().onSurface }}>
              瀑布流布局与卡片外观
            </Text>
            <If when={!!props.onClose}>
              <Button
                variant="text"
                size="small"
                label="完成"
                onPress={props.onClose}
              />
            </If>
          </View>

          <View style={{ gap: 8 }}>
            <SectionHeader title="布局模式" />
            <ButtonGroup
              testID="layout-density-mode-group"
              variant="connected"
              spacing={2}
            >
              {LAYOUT_OPTIONS.map((opt) => (
                <ButtonGroupItem
                  testID={`layout-density-mode-${opt.id}`}
                  selected={layoutMode() === opt.id}
                  label={opt.label}
                  onPress={() => props.onSetLayoutMode?.(opt.id)}
                />
              ))}
            </ButtonGroup>
          </View>

          <View style={{ gap: 8 }}>
            <SectionHeader title="信息栏风格" />
            <Scroll horizontal>
              <ButtonGroup
                testID="layout-density-info-group"
                variant="connected"
                spacing={2}
              >
                {INFO_STYLE_OPTIONS.map((opt) => (
                  <ButtonGroupItem
                    testID={`layout-density-info-${opt.id}`}
                    selected={v().info_style === opt.id}
                    label={opt.label}
                    onPress={() => props.onSetInfoStyle?.(opt.id)}
                  />
                ))}
              </ButtonGroup>
            </Scroll>
          </View>

          <View style={{ gap: 8 }}>
            <SectionHeader title="封面比例" />
            <Scroll horizontal>
              <ButtonGroup
                testID="layout-density-aspect-group"
                variant="connected"
                spacing={2}
              >
                {ASPECT_OPTIONS.map((opt) => (
                  <ButtonGroupItem
                    testID={`layout-density-aspect-${opt.id}`}
                    selected={v().aspect_mode === opt.id}
                    label={opt.label}
                    onPress={() => props.onSetAspectMode?.(opt.id)}
                  />
                ))}
              </ButtonGroup>
            </Scroll>
          </View>

          <View style={{ gap: 8 }}>
            <SectionHeader title="列密度" />
            <Scroll horizontal>
              <ButtonGroup
                testID="layout-density-offset-group"
                variant="connected"
                spacing={2}
              >
                {DENSITY_OPTIONS.map((opt) => (
                  <ButtonGroupItem
                    testID={`layout-density-offset-${opt.offset}`}
                    selected={v().density_offset === opt.offset}
                    label={opt.label}
                    onPress={() => props.onSetDensityOffset?.(opt.offset)}
                  />
                ))}
              </ButtonGroup>
            </Scroll>
          </View>

          <View style={{ gap: 8 }}>
            <SectionHeader title="交互与动效" />
            <View style={{ gap: 6 }}>
              <ToggleTile
                testID="layout-density-carousel-toggle"
                title="多图卡片内横向轮播"
                description="多图作品在卡片内支持直接横向滑动预览"
                glyph={AppGlyphs.photo}
                checked={() => v().masonry_multi_image_carousel}
                onChange={(next) => props.onSetMasonryMultiImageCarousel?.(next)}
              />
              <ToggleTile
                testID="layout-density-drag-follow-toggle"
                title="卡片拖动跟随动效"
                description="关闭后卡片不再随指针拖动缩放位移"
                glyph={AppGlyphs.dashboard}
                checked={() => v().card_drag_follow}
                onChange={(next) => props.onSetCardDragFollow?.(next)}
              />
            </View>
          </View>
        </View>
      </Card>
    </View>
  );
}

/** Backwards-compatible alias matching Flutter `showPtiloLayoutDensitySheet`. */
export const Tree_showPtiloLayoutDensitySheet = PtiloLayoutDensitySheet;
