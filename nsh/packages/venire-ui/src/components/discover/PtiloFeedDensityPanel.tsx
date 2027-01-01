import { SystemMaterial } from "../chrome/system_material";
/**
 * 1:1 Flutter-parity Waterfall / Social Feed Density & Display Style panel
 * (`形态与显示样式`), backed by Crux Rust (`core/venire_state_core::domain::feed_density`).
 *
 * Source of truth:
 * `vendor/ptilo/flutter/lib/features/dialogs/ptilo_feed_density_popover.dart`
 *
 * Geometry & Visual Fidelity:
 * - Popover width `308`, maxHeight `560`, scrollable with `14px × 10px` padding
 * - Header: `形态与显示样式` + `重置`
 * - Top layout switcher: `瀑布流` | `信息流`
 * - Active section card highlight: `secondaryContainer @ 42%`, border `primary @ 35%`,
 *   rounded `16px`, `当前` pill badge (`primaryContainer` / `onPrimaryContainer`)
 * - Strictly dynamic `useVenireExpressiveTheme()` tokens (zero hardcoded hex)
 */

import { Scroll, Text, View } from "nsh";
import { Popover } from "nsh/base";
import type { JSX } from "nsh/jsx-runtime";
import { ButtonGroup, ButtonGroupItem, Slider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme, withHexAlpha } from "../expressive";
import {
  densityTierLabel,
  type CardAspectMode,
  type CardInfoStyle,
  type CardTagDisplayMode,
  type FeedDensityViewModel,
  type FeedLayoutMode,
  type SocialArrangement,
  type TimelineConfig,
  type TimelinePreset,
} from "./feedDensityTypes";
import { PtiloFeedTimelineSection } from "./PtiloFeedTimelineSection";

export interface PtiloFeedDensityPanelCallbacks {
  readonly onSetLayoutMode: (mode: FeedLayoutMode) => void;
  readonly onSetMasonryMinWidthDp: (widthDp: number) => void;
  readonly onSetGridSpacingDp: (spacingDp: number) => void;
  readonly onSetAspectMode: (mode: CardAspectMode) => void;
  readonly onSetInfoStyle?: (style: CardInfoStyle) => void;
  readonly onSetMasonryMultiImageCarousel: (enabled: boolean) => void;
  readonly onSetMasonryHorizontalMode: (enabled: boolean) => void;
  readonly onSetMasonryMagnifier: (enabled: boolean) => void;
  readonly onSetMasonryStepPaging: (enabled: boolean) => void;
  readonly onSetMasonryWeightedWall?: (enabled: boolean) => void;
  readonly onSetSocialFeedMinWidthDp: (widthDp: number) => void;
  readonly onSetSocialMultiColumnThresholdDp: (thresholdDp: number) => void;
  readonly onSetSocialArrangement: (arrangement: SocialArrangement) => void;
  readonly onSetSocialHorizontalMode: (enabled: boolean) => void;
  readonly onSetSocialStepPaging: (enabled: boolean) => void;
  readonly onSetCardTagDisplayMode: (mode: CardTagDisplayMode) => void;
  readonly onSetTimelineConfig?: (config: TimelineConfig) => void;
  readonly onApplyTimelinePreset?: (preset: TimelinePreset) => void;
  readonly onReset: () => void;
}

export interface PtiloFeedDensityPanelProps extends PtiloFeedDensityPanelCallbacks {
  readonly view: () => FeedDensityViewModel;
  readonly effectiveLayoutMode?: () => FeedLayoutMode;
  readonly timelineConfig?: () => TimelineConfig;
  readonly showTimeline?: boolean;
  readonly showDesktopOnly?: boolean;
  readonly showInfoStyle?: boolean;
  readonly showWeightedWall?: boolean;
  readonly weightedWallTestID?: string;
  readonly extraMasonrySlot?: JSX.Element;
  readonly testID?: string;
}

export interface PtiloFeedDensityPopoverProps extends PtiloFeedDensityPanelProps {
  readonly open: () => boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly trigger?: JSX.Element;
  readonly anchorTop?: number | (() => number);
  readonly anchorRight?: number | (() => number);
}

// `nsh-m3` emits colors as `#RRGGBBAA` (alpha last); the shared `withHexAlpha`
// parses that order correctly instead of reading the alpha byte as blue.
const withAlpha = withHexAlpha;

const ASPECT_OPTIONS: readonly { readonly id: CardAspectMode; readonly label: string }[] = [
  { id: "masonry", label: "原比例" },
  { id: "square", label: "1:1" },
  { id: "portrait", label: "3:4" },
  { id: "landscape", label: "4:3" },
];

const INFO_STYLE_OPTIONS: readonly { readonly id: CardInfoStyle; readonly label: string }[] = [
  { id: "overlay", label: "浮层" },
  { id: "below", label: "下方" },
  { id: "minimal", label: "纯图" },
];

const SOCIAL_ARRANGEMENT_OPTIONS: readonly {
  readonly id: SocialArrangement;
  readonly label: string;
}[] = [
  { id: "single", label: "单列" },
  { id: "double", label: "双列" },
  { id: "merged", label: "合并" },
];

const TAG_MODE_OPTIONS: readonly {
  readonly id: CardTagDisplayMode;
  readonly label: string;
}[] = [
  { id: "off", label: "不显示" },
  { id: "favorites_only", label: "仅已收藏" },
  { id: "all", label: "全部" },
];

function SwitchRow(props: {
  readonly title: string;
  readonly subtitle: string;
  readonly checked: () => boolean;
  readonly onChange: (checked: boolean) => void;
  readonly testID?: string;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      testID={props.testID}
      class="flex-row items-center justify-between"
      style={{ gap: 10, paddingVertical: 2 }}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text
          class="truncate"
          style={{ fontSize: 13, fontWeight: "500", color: c().onSurface }}
        >
          {props.title}
        </Text>
        <Text
          class="truncate"
          style={{ fontSize: 11, color: c().onSurfaceVariant }}
        >
          {props.subtitle}
        </Text>
      </View>
      <Switch
        checked={props.checked()}
        onChange={(e) => props.onChange(e.checked)}
      />
    </View>
  );
}

function SectionCard(props: {
  readonly title: string;
  readonly active: () => boolean;
  readonly testID?: string;
  readonly children: JSX.Element;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      testID={props.testID}
      style={{
        borderRadius: 16,
        padding: 12,
        gap: 10,
        backgroundColor: props.active()
          ? withAlpha(c().secondaryContainer, 0.42)
          : withAlpha(c().surfaceContainer, 0.7),
        borderWidth: 1,
        borderColor: props.active()
          ? withAlpha(c().primary, 0.35)
          : withAlpha(c().outlineVariant, 0.25),
      }}
    >
      <View class="flex-row items-center justify-between">
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: props.active() ? c().primary : c().onSurfaceVariant,
          }}
        >
          {props.title}
        </Text>
        <If when={props.active()}>
          <View
            style={{
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: c().primaryContainer,
            }}
          >
            <Text style={{ fontSize: 10, fontWeight: "600", color: c().onPrimaryContainer }}>
              当前
            </Text>
          </View>
        </If>
      </View>
      {props.children}
    </View>
  );
}

function SliderField(props: {
  readonly label: string;
  readonly valueText: () => string;
  readonly value: () => number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (v: number) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View style={{ gap: 4 }}>
      <View class="flex-row items-center justify-between">
        <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>{props.label}</Text>
        <Text style={{ fontSize: 12, fontWeight: "600", color: c().primary }}>
          {props.valueText()}
        </Text>
      </View>
      <Slider
        size="small"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value()}
        onChange={(e) => props.onChange(e.value)}
      />
    </View>
  );
}

export function PtiloFeedDensityPanel(props: PtiloFeedDensityPanelProps) {
  const material = SystemMaterial();
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const v = () => props.view();
  const layoutMode = () => props.effectiveLayoutMode?.() ?? v().layout_mode;
  const isSocial = () => layoutMode() === "stream";

  return (
    <View
      testID={props.testID ?? "ptilo-feed-density-panel"}
      style={{
        width: 308,
        maxHeight: 560,
        borderRadius: 20,
        backgroundColor: material.paint("overlay", c().surfaceContainerHigh),
        borderWidth: 1,
        borderColor: withAlpha(c().outlineVariant, 0.35),
        overflow: "hidden",
      }}
    >
      <Scroll
        style={{ flexShrink: 1, minHeight: 0, maxHeight: 560 }}
        contentStyle={{ paddingHorizontal: 14, paddingVertical: 10, gap: 10 }}
      >
        {/* Header: 形态与显示样式 + 重置 */}
        <View class="flex-row items-center justify-between">
          <Text style={{ fontSize: 14, fontWeight: "600", color: c().onSurface }}>
            形态与显示样式
          </Text>
          <View
            testID="feed-density-reset"
            role="button"
            accessibilityLabel="重置显示样式"
            onPress={props.onReset}
            style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 }}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: c().primary }}>重置</Text>
          </View>
        </View>

        {/* Top Segmented Switch: 瀑布流 | 信息流 (ConnectedButtonGroup.singleSelect size s) */}
        <ButtonGroup testID="feed-density-layout-tabs" variant="connected" size="small" spacing={2}>
          <ButtonGroupItem
            testID="feed-density-mode-masonry"
            selected={!isSocial()}
            label="瀑布流"
            onPress={() => props.onSetLayoutMode("masonry")}
          />
          <ButtonGroupItem
            testID="feed-density-mode-stream"
            selected={isSocial()}
            label="信息流"
            onPress={() => props.onSetLayoutMode("stream")}
          />
        </ButtonGroup>

        {/* Section 1: 瀑布流样式与密度 */}
        <SectionCard
          title="瀑布流样式与密度"
          active={() => !isSocial()}
          testID="feed-density-masonry-section"
        >
          <View style={{ gap: 10 }}>
            <SliderField
              label="卡片列宽"
              valueText={() => `${densityTierLabel(v().masonry_tier)} · ${v().masonry_min_width_dp} dp`}
              value={() => v().masonry_min_width_dp}
              min={140}
              max={320}
              step={5}
              onChange={props.onSetMasonryMinWidthDp}
            />

            <SliderField
              label="网格间距"
              valueText={() => `${v().grid_spacing_dp} dp`}
              value={() => v().grid_spacing_dp}
              min={4}
              max={24}
              step={2}
              onChange={props.onSetGridSpacingDp}
            />

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>画幅宽高比</Text>
              <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                {ASPECT_OPTIONS.map((opt) => (
                  <ButtonGroupItem
                    selected={v().aspect_mode === opt.id}
                    label={opt.label}
                    onPress={() => props.onSetAspectMode(opt.id)}
                  />
                ))}
              </ButtonGroup>
            </View>

            <If when={props.showInfoStyle !== false && !!props.onSetInfoStyle}>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>画框信息密度</Text>
                <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                  {INFO_STYLE_OPTIONS.map((opt) => (
                    <ButtonGroupItem
                      selected={v().info_style === opt.id}
                      label={opt.label}
                      onPress={() => props.onSetInfoStyle?.(opt.id)}
                    />
                  ))}
                </ButtonGroup>
              </View>
            </If>

            <SwitchRow
              title="多图轮播预览"
              subtitle="多图作品使用 Expressive 轮播展示"
              checked={() => v().masonry_multi_image_carousel}
              onChange={props.onSetMasonryMultiImageCarousel}
            />
            <SwitchRow
              title="横向翻页模式"
              subtitle="移动端左右滑动，桌面端滚轮上下切页"
              checked={() => v().masonry_horizontal_mode}
              onChange={props.onSetMasonryHorizontalMode}
            />
            <If when={props.showDesktopOnly !== false}>
              <SwitchRow
                title="悬停磁力放大镜"
                subtitle="悬停卡片磁力波浪放大并展示更多信息"
                checked={() => v().masonry_magnifier}
                onChange={props.onSetMasonryMagnifier}
              />
            </If>
            <SwitchRow
              title="轻滑平滑翻项"
              subtitle="上滑一定距离平滑滚到下一项，下滑返回上一项"
              checked={() => v().masonry_step_paging}
              onChange={props.onSetMasonryStepPaging}
            />
            {props.extraMasonrySlot ? (
              props.extraMasonrySlot
            ) : (
              <If when={props.showWeightedWall !== false && !!props.onSetMasonryWeightedWall}>
                <SwitchRow
                  testID={props.weightedWallTestID ?? "feed-density-weighted-wall-toggle"}
                  title="展墙权重占比"
                  subtitle="高赞与收藏作品自动扩大展示画幅"
                  checked={() => v().masonry_weighted_wall}
                  onChange={(checked) => props.onSetMasonryWeightedWall?.(checked)}
                />
              </If>
            )}
          </View>
        </SectionCard>

        {/* Section 2: 信息流密度 */}
        <SectionCard
          title="信息流密度"
          active={isSocial}
          testID="feed-density-social-section"
        >
          <View style={{ gap: 10 }}>
            <SliderField
              label="帖子列宽"
              valueText={() => `${densityTierLabel(v().social_tier)} · ${v().social_feed_min_width_dp} dp`}
              value={() => v().social_feed_min_width_dp}
              min={220}
              max={760}
              step={10}
              onChange={props.onSetSocialFeedMinWidthDp}
            />

            <SliderField
              label="外层多列阈值"
              valueText={() => `${v().social_multi_column_threshold_dp} dp`}
              value={() => v().social_multi_column_threshold_dp}
              min={320}
              max={1200}
              step={20}
              onChange={props.onSetSocialMultiColumnThresholdDp}
            />

            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {SOCIAL_ARRANGEMENT_OPTIONS.map((opt) => (
                <ButtonGroupItem
                  selected={v().social_arrangement === opt.id}
                  label={opt.label}
                  onPress={() => props.onSetSocialArrangement(opt.id)}
                />
              ))}
            </ButtonGroup>

            <SwitchRow
              title="横向翻页模式"
              subtitle="移动端左右滑动，桌面端滚轮上下切页"
              checked={() => v().social_horizontal_mode}
              onChange={props.onSetSocialHorizontalMode}
            />
            <SwitchRow
              title="轻滑平滑翻项"
              subtitle="上滑一定距离平滑滚到下一条，下滑返回上一条"
              checked={() => v().social_step_paging}
              onChange={props.onSetSocialStepPaging}
            />
          </View>
        </SectionCard>

        {/* Section 3: 卡片标签显示 */}
        <SectionCard
          title="卡片标签显示"
          active={() => v().card_tag_display_mode !== "off"}
          testID="feed-density-tags-section"
        >
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {TAG_MODE_OPTIONS.map((opt) => (
              <ButtonGroupItem
                selected={v().card_tag_display_mode === opt.id}
                label={opt.label}
                onPress={() => props.onSetCardTagDisplayMode(opt.id)}
              />
            ))}
          </ButtonGroup>
        </SectionCard>

        {/* Section 4: 时间线分组 (per-destination) */}
        <If
          when={
            Boolean(props.showTimeline) &&
            !!props.timelineConfig &&
            !!props.onSetTimelineConfig &&
            !!props.onApplyTimelinePreset
          }
        >
          <PtiloFeedTimelineSection
            config={props.timelineConfig!}
            onChangeConfig={props.onSetTimelineConfig!}
            onApplyPreset={props.onApplyTimelinePreset!}
          />
        </If>
      </Scroll>
    </View>
  );
}

/**
 * Anchored Popover wrapper matching the original Flutter `PtiloFeedDensityPopover`.
 * When `trigger` is supplied, uses native `nsh/base` `<Popover>` anchored directly to the
 * top-bar button; otherwise renders as a true floating overlay anchored top-right above
 * the page content with a transparent click-outside dismiss backdrop (never pushing layout).
 */
export function PtiloFeedDensityPopover(props: PtiloFeedDensityPopoverProps) {
  if (props.trigger) {
    return (
      <Popover
        open={props.open()}
        onOpenChange={(e) => props.onOpenChange(e.open)}
        placement="bottom"
        align="end"
        offset={8}
        closeOnEscape
        closeOnPressOutside
        trigger={props.trigger}
      >
        <PtiloFeedDensityPanel {...props} />
      </Popover>
    );
  }
  const topOffset = () =>
    typeof props.anchorTop === "function" ? props.anchorTop() : (props.anchorTop ?? 56);
  const rightOffset = () =>
    typeof props.anchorRight === "function" ? props.anchorRight() : (props.anchorRight ?? 16);
  return (
    <If when={props.open()}>
      <View
        testID={props.testID ? `${props.testID}-overlay` : "ptilo-feed-density-overlay"}
        class="absolute inset-0"
        style={{ zIndex: 60 }}
      >
        <View
          testID={props.testID ? `${props.testID}-backdrop` : "ptilo-feed-density-backdrop"}
          role="button"
          accessibilityLabel="关闭形态与显示样式浮层"
          class="absolute inset-0"
          onPress={() => props.onOpenChange(false)}
        />
        <View
          class="absolute"
          style={{
            top: topOffset(),
            right: rightOffset(),
          }}
        >
          <PtiloFeedDensityPanel {...props} />
        </View>
      </View>
    </If>
  );
}
