/**
 * 1:1 Flutter -> NSH parity port for `flutter/packages/venire_side_detail/lib/src/media/`:
 * - `venire_detail_media_mode.dart`, `venire_detail_media_view.dart`
 * - `venire_detail_thumbnail_strip.dart`, `venire_image_load_settings.dart`
 * - `venire_side_detail_customize_sheet.dart`
 */

import { Scroll, signal, Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailHexAlpha, detailSchemeFromExpressiveColors } from "./detail_tokens";

export const VenireDetailMediaMode = { auto: "auto", tabs: "tabs", strip: "strip" } as const;
export type VenireDetailMediaMode =
  (typeof VenireDetailMediaMode)[keyof typeof VenireDetailMediaMode];

export const VenireDetailTabsPlacement = { overlay: "overlay", outside: "outside" } as const;
export type VenireDetailTabsPlacement =
  (typeof VenireDetailTabsPlacement)[keyof typeof VenireDetailTabsPlacement];

export const VenireThumbnailIndicatorPosition = { right: "right", left: "left" } as const;
export type VenireThumbnailIndicatorPosition =
  (typeof VenireThumbnailIndicatorPosition)[keyof typeof VenireThumbnailIndicatorPosition];

export const VenireThumbnailContainerStyle = {
  capsule: "capsule",
  roundedCard: "roundedCard",
  translucentGlass: "translucentGlass",
  seamlessFlat: "seamlessFlat",
} as const;
export type VenireThumbnailContainerStyle =
  (typeof VenireThumbnailContainerStyle)[keyof typeof VenireThumbnailContainerStyle];

export const VenireThumbnailItemShape = {
  expressiveMorph: "expressiveMorph",
  circle: "circle",
  roundedSquare: "roundedSquare",
} as const;
export type VenireThumbnailItemShape =
  (typeof VenireThumbnailItemShape)[keyof typeof VenireThumbnailItemShape];

export type VenireImageLoadIndicatorStyle =
  | "wavyRing"
  | "circularRing"
  | "wavyBar"
  | "morphShape"
  | "percentOnly"
  | "wavyAndCircularPercent";

export type VenireImageLoadFrameStyle = "auto" | "energy" | "expressive" | "staticBorder";

export interface VenireImageLoadFrameConfig {
  readonly enabled: boolean;
  readonly indicatorStyle: VenireImageLoadIndicatorStyle;
  readonly style: VenireImageLoadFrameStyle;
  readonly showPercentage: boolean;
  readonly showCenterIndicator: boolean;
}

export interface VenireCarouselSwipeConfig {
  readonly distancePaging: boolean;
  readonly distancePerPageFraction: number;
}

export interface VenireSideDetailConfig {
  readonly tabsMinWidth: number;
  readonly mediaMode: VenireDetailMediaMode;
  readonly tabsPlacement: VenireDetailTabsPlacement;
  readonly imageLoadFrame: VenireImageLoadFrameConfig;
  readonly wheelScrollsHorizontally: boolean;
  readonly carouselSwipe: VenireCarouselSwipeConfig;
}

export interface VenireThumbnailBarSettings {
  readonly indicatorPosition: VenireThumbnailIndicatorPosition;
  readonly containerStyle: VenireThumbnailContainerStyle;
  readonly itemShape: VenireThumbnailItemShape;
  readonly thumbnailSize: number;
  readonly maxVisibleThumbnails: number;
  readonly showPageIndicator: boolean;
  readonly enableSpringMorph: boolean;
}

export interface VenireSideDetailAppearance {
  readonly config: VenireSideDetailConfig;
  readonly thumbnailSettings: VenireThumbnailBarSettings;
}

export const DEFAULT_VENIRE_IMAGE_LOAD_FRAME_CONFIG: VenireImageLoadFrameConfig = {
  enabled: true,
  indicatorStyle: "wavyRing",
  style: "auto",
  showPercentage: true,
  showCenterIndicator: true,
};

export const DEFAULT_VENIRE_CAROUSEL_SWIPE_CONFIG: VenireCarouselSwipeConfig = {
  distancePaging: false,
  distancePerPageFraction: 0.45,
};

export const DEFAULT_VENIRE_THUMBNAIL_BAR_SETTINGS: VenireThumbnailBarSettings = {
  indicatorPosition: VenireThumbnailIndicatorPosition.right,
  containerStyle: VenireThumbnailContainerStyle.capsule,
  itemShape: VenireThumbnailItemShape.expressiveMorph,
  thumbnailSize: 40,
  maxVisibleThumbnails: 0,
  showPageIndicator: true,
  enableSpringMorph: true,
};

function clampInt(value: number, min: number, max: number): number {
  const n = Math.trunc(Number.isFinite(value) ? value : min);
  return Math.max(min, Math.min(max, n));
}

function clampNum(value: number, min: number, max: number): number {
  const n = Number.isFinite(value) ? value : min;
  return Math.max(min, Math.min(max, n));
}

export function normalizeVenireThumbnailBarSettings(
  input?: Partial<VenireThumbnailBarSettings>,
): VenireThumbnailBarSettings {
  const d = DEFAULT_VENIRE_THUMBNAIL_BAR_SETTINGS;
  return {
    indicatorPosition:
      input?.indicatorPosition === VenireThumbnailIndicatorPosition.left
        ? VenireThumbnailIndicatorPosition.left
        : VenireThumbnailIndicatorPosition.right,
    containerStyle: input?.containerStyle ?? d.containerStyle,
    itemShape: input?.itemShape ?? d.itemShape,
    thumbnailSize: Math.round(clampNum(input?.thumbnailSize ?? d.thumbnailSize, 32, 56)),
    maxVisibleThumbnails: Math.max(0, Math.trunc(input?.maxVisibleThumbnails ?? d.maxVisibleThumbnails)),
    showPageIndicator: input?.showPageIndicator ?? d.showPageIndicator,
    enableSpringMorph: input?.enableSpringMorph ?? d.enableSpringMorph,
  };
}

export function normalizeVenireSideDetailConfig(
  input: Partial<VenireSideDetailConfig> = {},
): VenireSideDetailConfig {
  return {
    tabsMinWidth: Math.max(0, typeof input.tabsMinWidth === "number" && Number.isFinite(input.tabsMinWidth) ? input.tabsMinWidth : 640),
    mediaMode: input.mediaMode ?? VenireDetailMediaMode.auto,
    tabsPlacement: input.tabsPlacement ?? VenireDetailTabsPlacement.overlay,
    imageLoadFrame: { ...DEFAULT_VENIRE_IMAGE_LOAD_FRAME_CONFIG, ...(input.imageLoadFrame ?? {}) },
    wheelScrollsHorizontally: input.wheelScrollsHorizontally ?? true,
    carouselSwipe: {
      distancePaging: input.carouselSwipe?.distancePaging ?? DEFAULT_VENIRE_CAROUSEL_SWIPE_CONFIG.distancePaging,
      distancePerPageFraction: clampNum(
        input.carouselSwipe?.distancePerPageFraction ?? DEFAULT_VENIRE_CAROUSEL_SWIPE_CONFIG.distancePerPageFraction,
        0.1,
        1.0,
      ),
    },
  };
}

export function normalizeVenireSideDetailAppearance(
  input: Partial<VenireSideDetailAppearance> & {
    readonly config: Partial<VenireSideDetailConfig> & { readonly tabsMinWidth: number };
  },
): VenireSideDetailAppearance {
  return {
    config: normalizeVenireSideDetailConfig(input.config),
    thumbnailSettings: normalizeVenireThumbnailBarSettings(input.thumbnailSettings),
  };
}

/** 1:1 port of `resolveVenireDetailMediaMode`. Returns `tabs` when `count <= 1`. */
export function resolveVenireDetailMediaMode(
  config: VenireSideDetailConfig,
  params: { readonly width: number; readonly count: number },
): VenireDetailMediaMode {
  if (params.count <= 1) return VenireDetailMediaMode.tabs;
  if (config.mediaMode !== VenireDetailMediaMode.auto) return config.mediaMode;
  return params.width >= config.tabsMinWidth
    ? VenireDetailMediaMode.tabs
    : VenireDetailMediaMode.strip;
}

/** 1:1 port of `venireThumbnailWindow`. */
export function venireThumbnailWindow(params: {
  readonly count: number;
  readonly active: number;
  readonly maxVisible: number;
}): readonly number[] {
  const { count, active, maxVisible } = params;
  if (count <= 0) return [];
  const safe = clampInt(active, 0, count - 1);
  if (maxVisible < 1 || maxVisible >= count) return Array.from({ length: count }, (_, i) => i);
  const start = clampInt(safe - Math.floor(maxVisible / 2), 0, count - maxVisible);
  return Array.from({ length: maxVisible }, (_, i) => start + i);
}

export interface VenireDetailThumbnailStripProps {
  readonly pageCount: number;
  readonly activePage: number;
  readonly onSelectPage: (index: number) => void;
  readonly settings?: VenireThumbnailBarSettings;
  readonly thumbnailBuilder?: (index: number) => JSX.Element;
  readonly pageLabel?: (index: number) => string;
  readonly indicatorSemanticsLabel?: (active: number, total: number) => string;
  readonly customizeTooltip?: string;
  readonly onOpenAllPages?: () => void;
  readonly onOpenCustomization?: () => void;
  readonly isDark?: boolean;
}

export function VenireDetailThumbnailStrip(props: VenireDetailThumbnailStripProps) {
  if (props.pageCount <= 1) return null;
  const theme = useVenireExpressiveTheme();
  const s = detailSchemeFromExpressiveColors(
    theme().colors,
    props.isDark ?? theme().isDark,
    theme().amoledBlack,
  );
  const cfg = normalizeVenireThumbnailBarSettings(props.settings);
  const safe = clampInt(props.activePage, 0, Math.max(0, props.pageCount - 1));
  const indices = venireThumbnailWindow({
    count: props.pageCount,
    active: safe,
    maxVisible: cfg.maxVisibleThumbnails,
  });

  const containerRadius =
    cfg.containerStyle === VenireThumbnailContainerStyle.roundedCard
      ? 18
      : cfg.containerStyle === VenireThumbnailContainerStyle.seamlessFlat
        ? 12
        : 999;
  const containerBg =
    cfg.containerStyle === VenireThumbnailContainerStyle.roundedCard
      ? s.surfaceContainerHigh
      : cfg.containerStyle === VenireThumbnailContainerStyle.translucentGlass
        ? detailHexAlpha(s.surfaceContainer, 0.78)
        : cfg.containerStyle === VenireThumbnailContainerStyle.seamlessFlat
          ? "transparent"
          : s.surfaceContainer;
  const containerBorder =
    cfg.containerStyle === VenireThumbnailContainerStyle.seamlessFlat
      ? "transparent"
      : cfg.containerStyle === VenireThumbnailContainerStyle.translucentGlass
        ? detailHexAlpha(s.outlineVariant, 0.4)
        : detailHexAlpha(s.outlineVariant, 0.22);
  const itemRadius = (size: number, selected: boolean) =>
    cfg.itemShape === VenireThumbnailItemShape.circle
      ? size / 2
      : cfg.itemShape === VenireThumbnailItemShape.roundedSquare
        ? 10
        : selected
          ? size / 2
          : size * 0.3;
  const indicatorDim = Math.max(cfg.thumbnailSize - 2, 32);
  const indicatorFont = Math.max(9, Math.min(13, Math.floor(cfg.thumbnailSize * 0.28)));
  const indicatorNode =
    cfg.showPageIndicator || props.onOpenCustomization ? (
      <View class="flex-row items-center gap-[4px]">
        {cfg.showPageIndicator ? (
          <View
            accessibilityLabel={
              props.indicatorSemanticsLabel
                ? props.indicatorSemanticsLabel(safe + 1, props.pageCount)
                : `第 ${safe + 1} 页，共 ${props.pageCount} 页，点击展开全部`
            }
            onPress={() => props.onOpenAllPages?.()}
            class="items-center justify-center rounded-full"
            style={{
              cursor: "pointer",
              width: indicatorDim,
              height: indicatorDim,
              backgroundColor: s.primaryContainer,
              borderWidth: 1,
              borderColor: detailHexAlpha(s.primary, 0.25),
            }}
          >
            <Text class="font-semibold" style={{ fontSize: indicatorFont, color: s.onPrimaryContainer }}>
              {`${safe + 1}/${props.pageCount}`}
            </Text>
          </View>
        ) : null}
        {props.onOpenCustomization ? (
          <View
            accessibilityLabel={props.customizeTooltip ?? "自定义多图切换区外观"}
            onPress={props.onOpenCustomization}
            class="items-center justify-center rounded-full"
            style={{ cursor: "pointer", width: 28, height: 28, backgroundColor: s.surfaceContainerHigh }}
          >
            <Text class="text-[11px]" style={{ color: s.onSurfaceVariant }}>调</Text>
          </View>
        ) : null}
      </View>
    ) : null;
  const isLeft = cfg.indicatorPosition === VenireThumbnailIndicatorPosition.left;

  return (
    <View
      testID="venire_side_detail_thumbnail_strip"
      class="flex-row items-center gap-[8px] px-[8px] py-[6px]"
      style={{
        backgroundColor: containerBg,
        borderRadius: containerRadius,
        borderWidth: cfg.containerStyle === VenireThumbnailContainerStyle.seamlessFlat ? 0 : 1,
        borderColor: containerBorder,
      }}
    >
      {isLeft ? indicatorNode : null}
      <Scroll horizontal={true} class="flex-row">
        <View class="flex-row items-center gap-[6px]">
          {indices.map((idx) => {
            const selected = idx === safe;
            const size = selected ? cfg.thumbnailSize + 4 : cfg.thumbnailSize;
            return (
              <View
                testID={`venire_side_detail_thumb_${idx}`}
                accessibilityLabel={props.pageLabel ? props.pageLabel(idx) : `第 ${idx + 1} 页`}
                accessibilityState={{ selected }}
                onPress={() => props.onSelectPage(idx)}
                class="items-center justify-center overflow-hidden"
                style={{
                  cursor: "pointer",
                  width: size,
                  height: size,
                  borderRadius: itemRadius(size, selected),
                  backgroundColor: selected ? s.primaryContainer : s.surfaceContainerHigh,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? s.primary : s.outlineVariant,
                }}
              >
                {props.thumbnailBuilder ? (
                  props.thumbnailBuilder(idx)
                ) : (
                  <Text
                    class="text-[11px]"
                    style={{
                      fontWeight: selected ? "700" : "400",
                      color: selected ? s.onPrimaryContainer : s.onSurfaceVariant,
                    }}
                  >
                    {`${idx + 1}`}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      </Scroll>
      {!isLeft ? indicatorNode : null}
    </View>
  );
}

export interface VenireImageLoadSettingsProps {
  readonly config: VenireImageLoadFrameConfig;
  readonly onChanged: (next: VenireImageLoadFrameConfig) => void;
  readonly languageCode?: string;
  readonly showPreview?: boolean;
  readonly isDark?: boolean;
}

const IMAGE_LOAD_INDICATOR_OPTIONS: readonly { readonly value: VenireImageLoadIndicatorStyle; readonly zh: string; readonly en: string }[] = [
  { value: "wavyRing", zh: "波浪环", en: "Wavy" },
  { value: "circularRing", zh: "圆环", en: "Ring" },
  { value: "wavyBar", zh: "波浪条", en: "Bar" },
  { value: "morphShape", zh: "形变", en: "Morph" },
  { value: "percentOnly", zh: "纯百分比", en: "Percent" },
  { value: "wavyAndCircularPercent", zh: "双环", en: "Duo" },
];

const IMAGE_LOAD_BORDER_OPTIONS: readonly { readonly value: VenireImageLoadFrameStyle; readonly zh: string; readonly en: string }[] = [
  { value: "auto", zh: "自动", en: "Auto" },
  { value: "energy", zh: "能量", en: "Energy" },
  { value: "expressive", zh: "表现", en: "Expressive" },
  { value: "staticBorder", zh: "静止", en: "Still" },
];

export function VenireImageLoadSettings(props: VenireImageLoadSettingsProps) {
  const theme = useVenireExpressiveTheme();
  const s = detailSchemeFromExpressiveColors(
    theme().colors,
    props.isDark ?? theme().isDark,
    theme().amoledBlack,
  );
  const en = props.languageCode === "en";
  const cfg = props.config;

  return (
    <View class="flex-col gap-[10px]">
      {props.showPreview !== false ? (
        <View
          testID="detail_image_load_frame_preview"
          class="items-center justify-center rounded-[16px]"
          style={{
            height: 88,
            backgroundColor: s.surfaceContainerLow,
            borderWidth: cfg.enabled ? 2 : 1,
            borderColor: cfg.enabled ? s.primary : s.outlineVariant,
          }}
        >
          <Text class="text-[12px] font-semibold" style={{ color: s.onSurface }}>
            {cfg.showPercentage || cfg.indicatorStyle === "percentOnly" ? "68%" : "加载预览"}
          </Text>
        </View>
      ) : null}
      <View class="flex-row flex-wrap gap-[6px]">
        {IMAGE_LOAD_INDICATOR_OPTIONS.map((opt) => {
          const selected = cfg.indicatorStyle === opt.value;
          return (
            <View
              testID={`detail_image_load_indicator_style_${opt.value}`}
              accessibilityLabel={`加载指示样式：${opt.zh}`}
              accessibilityState={{ selected }}
              onPress={() => props.onChanged({ ...cfg, indicatorStyle: opt.value })}
              class="px-[10px] py-[7px] rounded-full"
              style={{
                cursor: "pointer",
                backgroundColor: selected ? s.primaryContainer : s.surfaceContainerHigh,
                borderWidth: 1,
                borderColor: selected ? s.primary : s.outlineVariant,
              }}
            >
              <Text class="text-[12px] font-medium" style={{ color: selected ? s.onPrimaryContainer : s.onSurfaceVariant }}>
                {en ? opt.en : opt.zh}
              </Text>
            </View>
          );
        })}
      </View>
      {cfg.indicatorStyle !== "percentOnly" ? (
        <View
          testID="detail_image_load_frame_percent_switch"
          accessibilityLabel="切换显示百分比"
          accessibilityState={{ checked: cfg.showPercentage }}
          onPress={() => props.onChanged({ ...cfg, showPercentage: !cfg.showPercentage })}
          class="flex-row items-center justify-between py-[6px]"
          style={{ cursor: "pointer" }}
        >
          <Text class="text-[13px]" style={{ color: s.onSurface }}>{en ? "Show percentage" : "显示百分比"}</Text>
          <Text class="text-[12px] font-semibold" style={{ color: cfg.showPercentage ? s.primary : s.onSurfaceVariant }}>
            {cfg.showPercentage ? "开" : "关"}
          </Text>
        </View>
      ) : null}
      <View
        testID="detail_image_load_frame_toggle"
        accessibilityLabel="切换加载边框动效"
        accessibilityState={{ checked: cfg.enabled }}
        onPress={() => props.onChanged({ ...cfg, enabled: !cfg.enabled })}
        class="flex-row items-center justify-between py-[6px]"
        style={{ cursor: "pointer" }}
      >
        <Text class="text-[13px]" style={{ color: s.onSurface }}>{en ? "Loading border" : "加载边框"}</Text>
        <Text class="text-[12px] font-semibold" style={{ color: cfg.enabled ? s.primary : s.onSurfaceVariant }}>
          {cfg.enabled ? "开" : "关"}
        </Text>
      </View>
      {cfg.enabled ? (
        <View class="flex-col gap-[6px]">
          <View class="flex-row flex-wrap gap-[6px]">
            {IMAGE_LOAD_BORDER_OPTIONS.map((opt) => {
              const selected = cfg.style === opt.value;
              return (
                <View
                  testID={`detail_image_load_frame_style_${opt.value}`}
                  accessibilityLabel={`边框风格：${opt.zh}`}
                  accessibilityState={{ selected }}
                  onPress={() => props.onChanged({ ...cfg, style: opt.value })}
                  class="px-[10px] py-[5px] rounded-full"
                  style={{
                    cursor: "pointer",
                    backgroundColor: selected ? s.primaryContainer : s.surfaceContainer,
                    borderWidth: 1,
                    borderColor: selected ? s.primary : s.outlineVariant,
                  }}
                >
                  <Text class="text-[12px]" style={{ color: selected ? s.onPrimaryContainer : s.onSurfaceVariant }}>
                    {en ? opt.en : opt.zh}
                  </Text>
                </View>
              );
            })}
          </View>
          <View
            testID="detail_image_load_frame_center_switch"
            accessibilityLabel="切换中央加载指示器"
            accessibilityState={{ checked: cfg.showCenterIndicator }}
            onPress={() => props.onChanged({ ...cfg, showCenterIndicator: !cfg.showCenterIndicator })}
            class="flex-row items-center justify-between py-[6px]"
            style={{ cursor: "pointer" }}
          >
            <Text class="text-[13px]" style={{ color: s.onSurface }}>{en ? "Center indicator" : "中央指示器"}</Text>
            <Text class="text-[12px] font-semibold" style={{ color: cfg.showCenterIndicator ? s.primary : s.onSurfaceVariant }}>
              {cfg.showCenterIndicator ? "开" : "关"}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export interface VenireDetailMediaViewProps {
  readonly config: VenireSideDetailConfig;
  readonly pageCount: number;
  readonly pageBuilder: (index: number, active: boolean) => JSX.Element;
  readonly pageLabel: (index: number) => string;
  readonly mediaKey?: string | number;
  readonly initialPage?: number;
  readonly width?: number;
  readonly onPageChanged?: (index: number) => void;
  readonly onOpenPage?: (index: number) => void;
  readonly thumbnailSettings?: VenireThumbnailBarSettings;
  readonly thumbnailBuilder?: (index: number) => JSX.Element;
  readonly onOpenAllPages?: () => void;
  readonly onOpenCustomization?: () => void;
  readonly indicatorSemanticsLabel?: (active: number, total: number) => string;
  readonly customizeTooltip?: string;
  readonly outsideTabsBuilder?: (media: JSX.Element, tabs: JSX.Element) => JSX.Element;
  readonly isDark?: boolean;
}

export function VenireDetailMediaView(props: VenireDetailMediaViewProps) {
  const theme = useVenireExpressiveTheme();
  const s = detailSchemeFromExpressiveColors(
    theme().colors,
    props.isDark ?? theme().isDark,
    theme().amoledBlack,
  );
  const count = clampInt(props.pageCount, 1, 200);
  const thumbSettings = normalizeVenireThumbnailBarSettings(props.thumbnailSettings);
  const currentPage = signal<number>(clampInt(props.initialPage ?? 0, 0, count - 1));
  const lastMediaKey = signal<string | number | undefined>(props.mediaKey);
  const allPagesOpen = signal<boolean>(false);

  if (lastMediaKey() !== props.mediaKey) {
    lastMediaKey.set(props.mediaKey);
    currentPage.set(clampInt(props.initialPage ?? 0, 0, count - 1));
  }
  const activePage = clampInt(currentPage(), 0, count - 1);
  const selectPage = (index: number) => {
    const next = clampInt(index, 0, count - 1);
    if (next === activePage) return;
    currentPage.set(next);
    props.onPageChanged?.(next);
  };
  const mode = resolveVenireDetailMediaMode(props.config, { width: props.width ?? 720, count });

  const stage = (
    <View
      testID="venire_side_detail_carousel"
      accessibilityLabel={`${props.pageLabel(activePage)}，点击打开阅读器`}
      onPress={() => props.onOpenPage?.(activePage)}
      class="relative flex-1 overflow-hidden"
      style={{ cursor: "pointer" }}
    >
      {props.pageBuilder(activePage, true)}
      {count > 1 && !(mode === VenireDetailMediaMode.strip && thumbSettings.showPageIndicator) ? (
        <View
          testID="venire_side_detail_page_counter"
          class="absolute top-[10px] right-[14px] rounded-full px-[10px] py-[4px]"
          style={{ backgroundColor: detailHexAlpha(s.surfaceContainerHigh, 0.82) }}
        >
          <Text class="text-[11px] font-medium" style={{ color: s.onSurface }}>
            {`${activePage + 1}/${count}`}
          </Text>
        </View>
      ) : null}
    </View>
  );

  const tabBar = (
    <Scroll testID="venire_side_detail_tabs" horizontal={true} class="flex-row">
      <View class="flex-row items-center gap-[4px] px-[4px]">
        {Array.from({ length: count }, (_, i) => {
          const selected = i === activePage;
          return (
            <View
              accessibilityLabel={props.pageLabel(i)}
              accessibilityState={{ selected }}
              onPress={() => selectPage(i)}
              class="px-[12px] py-[6px] rounded-full"
              style={{ cursor: "pointer", backgroundColor: selected ? s.primaryContainer : "transparent" }}
            >
              <Text
                class="text-[12px]"
                style={{
                  fontWeight: selected ? "700" : "400",
                  color: selected ? s.onPrimaryContainer : s.onSurfaceVariant,
                }}
              >
                {props.pageLabel(i)}
              </Text>
            </View>
          );
        })}
      </View>
    </Scroll>
  );

  const handleOpenAll = () => {
    if (props.onOpenAllPages) props.onOpenAllPages();
    else allPagesOpen.set(!allPagesOpen());
  };

  if (count > 1 && mode === VenireDetailMediaMode.tabs) {
    if (props.config.tabsPlacement === VenireDetailTabsPlacement.outside) {
      if (props.outsideTabsBuilder) return props.outsideTabsBuilder(stage, tabBar);
      return (
        <View class="flex-1 flex-col gap-[8px]">
          {stage}
          {tabBar}
        </View>
      );
    }
    return (
      <View class="relative flex-1">
        {stage}
        <View
          testID="venire_side_detail_tabs_overlay"
          class="absolute top-[8px] left-[12px] flex-row items-center rounded-full px-[6px] py-[2px]"
          style={{
            backgroundColor: detailHexAlpha(s.surfaceContainerHigh, 0.86),
            borderWidth: 1,
            borderColor: detailHexAlpha(s.outlineVariant, 0.35),
          }}
        >
          {tabBar}
          {props.onOpenCustomization ? (
            <View
              testID="venire_side_detail_tabs_customize"
              accessibilityLabel={props.customizeTooltip ?? "自定义多图切换区外观"}
              onPress={props.onOpenCustomization}
              class="px-[8px] py-[4px] rounded-full"
              style={{ cursor: "pointer" }}
            >
              <Text class="text-[11px]" style={{ color: s.onSurfaceVariant }}>调</Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View class="flex-1 flex-col gap-[8px]">
      {stage}
      {count > 1 ? (
        <View class="items-center">
          <VenireDetailThumbnailStrip
            pageCount={count}
            activePage={activePage}
            settings={thumbSettings}
            thumbnailBuilder={props.thumbnailBuilder}
            pageLabel={props.pageLabel}
            indicatorSemanticsLabel={props.indicatorSemanticsLabel}
            customizeTooltip={props.customizeTooltip}
            onSelectPage={selectPage}
            onOpenAllPages={handleOpenAll}
            onOpenCustomization={props.onOpenCustomization}
            isDark={props.isDark}
          />
        </View>
      ) : null}
      {allPagesOpen() && count > 1 ? (
        <View
          testID="venire_side_detail_all_pages_grid"
          class="flex-row flex-wrap gap-[8px] p-[12px] rounded-[16px]"
          style={{ backgroundColor: s.surfaceContainer, borderWidth: 1, borderColor: s.outlineVariant }}
        >
          {Array.from({ length: count }, (_, i) => {
            const selected = i === activePage;
            return (
              <View
                testID={`venire_side_detail_all_pages_${i}`}
                accessibilityLabel={props.pageLabel(i)}
                accessibilityState={{ selected }}
                onPress={() => { selectPage(i); allPagesOpen.set(false); }}
                class="items-center justify-center rounded-[12px] overflow-hidden"
                style={{
                  cursor: "pointer",
                  width: 64,
                  height: 64,
                  backgroundColor: s.surfaceContainerHigh,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? s.primary : s.outlineVariant,
                }}
              >
                {props.thumbnailBuilder ? props.thumbnailBuilder(i) : (
                  <Text class="text-[12px]" style={{ color: s.onSurface }}>{`${i + 1}`}</Text>
                )}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
