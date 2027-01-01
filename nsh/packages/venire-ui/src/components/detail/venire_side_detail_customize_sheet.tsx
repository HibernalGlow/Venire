/**
 * 1:1 Flutter -> NSH parity port of
 * `flutter/packages/venire_side_detail/lib/src/media/venire_side_detail_customize_sheet.dart`.
 *
 * Full multi-image switcher & thumbnail strip appearance customizer with live
 * `VenireDetailThumbnailStrip` preview, carousel swipe threshold slider, and
 * embedded `VenireImageLoadSettings`.
 */

import { Scroll, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Slider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  DEFAULT_VENIRE_THUMBNAIL_BAR_SETTINGS,
  VenireDetailMediaMode,
  VenireDetailTabsPlacement,
  VenireDetailThumbnailStrip,
  VenireImageLoadSettings,
  VenireThumbnailContainerStyle,
  VenireThumbnailItemShape,
  normalizeVenireSideDetailConfig,
  normalizeVenireThumbnailBarSettings,
  type VenireSideDetailAppearance,
  type VenireSideDetailConfig,
  type VenireThumbnailBarSettings,
} from "./side_detail_media_parity";

const MEDIA_MODE_OPTIONS: readonly { readonly id: VenireDetailMediaMode; readonly label: string }[] = [
  { id: VenireDetailMediaMode.auto, label: "自动" },
  { id: VenireDetailMediaMode.tabs, label: "标签页" },
  { id: VenireDetailMediaMode.strip, label: "缩略条" },
];

const TABS_PLACEMENT_OPTIONS: readonly {
  readonly id: VenireDetailTabsPlacement;
  readonly label: string;
}[] = [
  { id: VenireDetailTabsPlacement.overlay, label: "画布内嵌" },
  { id: VenireDetailTabsPlacement.outside, label: "画布下方" },
];

const CONTAINER_STYLE_OPTIONS: readonly {
  readonly id: VenireThumbnailContainerStyle;
  readonly label: string;
}[] = [
  { id: VenireThumbnailContainerStyle.capsule, label: "胶囊" },
  { id: VenireThumbnailContainerStyle.roundedCard, label: "卡片" },
  { id: VenireThumbnailContainerStyle.translucentGlass, label: "毛玻璃" },
  { id: VenireThumbnailContainerStyle.seamlessFlat, label: "极简" },
];

const ITEM_SHAPE_OPTIONS: readonly {
  readonly id: VenireThumbnailItemShape;
  readonly label: string;
}[] = [
  { id: VenireThumbnailItemShape.expressiveMorph, label: "动态形变" },
  { id: VenireThumbnailItemShape.circle, label: "圆形" },
  { id: VenireThumbnailItemShape.roundedSquare, label: "圆角方" },
];

export interface VenireSideDetailCustomizeSheetProps {
  readonly initialConfig?: Partial<VenireSideDetailConfig>;
  readonly initialThumbnailSettings?: Partial<VenireThumbnailBarSettings>;
  readonly title?: string;
  readonly resetLabel?: string;
  readonly doneLabel?: string;
  readonly isDark?: boolean;
  readonly onChanged?: (next: VenireSideDetailAppearance) => void;
  readonly onDone?: (result: VenireSideDetailAppearance) => void;
  readonly testID?: string;
}

export function VenireSideDetailCustomizeSheet(props: VenireSideDetailCustomizeSheetProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const config = signal<VenireSideDetailConfig>(
    normalizeVenireSideDetailConfig(props.initialConfig),
  );
  const thumb = signal<VenireThumbnailBarSettings>(
    normalizeVenireThumbnailBarSettings(props.initialThumbnailSettings),
  );
  const previewPage = signal(0);

  const emit = (nextConfig = config(), nextThumb = thumb()) => {
    props.onChanged?.({ config: nextConfig, thumbnailSettings: nextThumb });
  };

  const updateConfig = (patch: Partial<VenireSideDetailConfig>) => {
    const next = normalizeVenireSideDetailConfig({ ...config(), ...patch });
    config.set(next);
    emit(next, thumb());
  };

  const updateThumb = (patch: Partial<VenireThumbnailBarSettings>) => {
    const next = normalizeVenireThumbnailBarSettings({ ...thumb(), ...patch });
    thumb.set(next);
    emit(config(), next);
  };

  const distancePct = () =>
    Math.min(100, Math.max(10, Math.round(config().carouselSwipe.distancePerPageFraction * 100)));

  return (
    <Card
      testID={props.testID ?? "venire_side_detail_customize_sheet"}
      variant="outlined"
      radius={22}
      containerColor="surfaceContainerLow"
      style={{ width: "100%" }}
    >
      <Scroll style={{ maxHeight: 620 }}>
        <View class="flex-col" style={{ padding: 18, rowGap: 14 }}>
          {/* Header */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: "700", color: c().onSurface }}>
              {props.title ?? "多图切换区外观"}
            </Text>
            <Button
              variant="text"
              size="extraSmall"
              label={props.resetLabel ?? "恢复默认"}
              onPress={() => {
                const resetCfg = normalizeVenireSideDetailConfig({
                  tabsMinWidth: props.initialConfig?.tabsMinWidth,
                });
                const resetThumb = { ...DEFAULT_VENIRE_THUMBNAIL_BAR_SETTINGS };
                config.set(resetCfg);
                thumb.set(resetThumb);
                emit(resetCfg, resetThumb);
              }}
            />
            {props.onDone ? (
              <Button
                variant="tonal"
                size="extraSmall"
                label={props.doneLabel ?? "完成"}
                onPress={() =>
                  props.onDone?.({ config: config(), thumbnailSettings: thumb() })
                }
              />
            ) : null}
          </View>

          {/* Live Thumbnail Strip Preview */}
          <View
            style={{
              padding: 12,
              borderRadius: 16,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: c().surfaceContainerLowest,
              borderWidth: 1,
              borderColor: c().outlineVariant,
            }}
          >
            <VenireDetailThumbnailStrip
              pageCount={9}
              activePage={previewPage()}
              settings={thumb()}
              onSelectPage={(i) => previewPage.set(i)}
              isDark={props.isDark}
            />
          </View>

          {/* Mode */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
              切换模式
            </Text>
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {MEDIA_MODE_OPTIONS.map((opt) => (
                <ButtonGroupItem
                  label={opt.label}
                  selected={config().mediaMode === opt.id}
                  onPress={() => updateConfig({ mediaMode: opt.id })}
                />
              ))}
            </ButtonGroup>
          </View>

          {/* Tabs Placement */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
              标签栏位置
            </Text>
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {TABS_PLACEMENT_OPTIONS.map((opt) => (
                <ButtonGroupItem
                  label={opt.label}
                  selected={config().tabsPlacement === opt.id}
                  onPress={() => updateConfig({ tabsPlacement: opt.id })}
                />
              ))}
            </ButtonGroup>
          </View>

          {/* Container Style */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
              缩略条容器风格
            </Text>
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {CONTAINER_STYLE_OPTIONS.map((opt) => (
                <ButtonGroupItem
                  label={opt.label}
                  selected={thumb().containerStyle === opt.id}
                  onPress={() => updateThumb({ containerStyle: opt.id })}
                />
              ))}
            </ButtonGroup>
          </View>

          {/* Item Shape */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
              缩略图形状
            </Text>
            <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
              {ITEM_SHAPE_OPTIONS.map((opt) => (
                <ButtonGroupItem
                  label={opt.label}
                  selected={thumb().itemShape === opt.id}
                  onPress={() => updateThumb({ itemShape: opt.id })}
                />
              ))}
            </ButtonGroup>
          </View>

          {/* Thumbnail Size */}
          <View style={{ rowGap: 4 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
                缩略图尺寸
              </Text>
              <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurfaceVariant }}>
                {`${Math.round(thumb().thumbnailSize)} dp`}
              </Text>
            </View>
            <Slider
              value={Math.min(56, Math.max(32, thumb().thumbnailSize))}
              min={32}
              max={56}
              step={2}
              size="extraSmall"
              accessibilityLabel={`缩略图尺寸 ${Math.round(thumb().thumbnailSize)} dp`}
              onChange={(e) => {
                const raw = Array.isArray(e.value) ? e.value[0] : e.value;
                updateThumb({ thumbnailSize: Math.round(raw) });
              }}
            />
          </View>

          {/* Toggles */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 12 }}>
            <Text style={{ flex: 1, fontSize: 13, color: c().onSurface }}>显示页码角标</Text>
            <Switch
              checked={thumb().showPageIndicator}
              onChange={(e) => updateThumb({ showPageIndicator: e.checked })}
            />
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 12 }}>
            <View style={{ flex: 1, rowGap: 2 }}>
              <Text style={{ fontSize: 13, color: c().onSurface }}>图片上滚轮横向滚动</Text>
              <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                在多图画布上滚动滚轮时横向切页；图片外仍滚动详情页
              </Text>
            </View>
            <Switch
              testID="venire_side_detail_wheel_horizontal_switch"
              checked={config().wheelScrollsHorizontally}
              onChange={(e) => updateConfig({ wheelScrollsHorizontally: e.checked })}
            />
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 12 }}>
            <View style={{ flex: 1, rowGap: 2 }}>
              <Text style={{ fontSize: 13, color: c().onSurface }}>按滑动距离切页</Text>
              <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
                单次连续拖动达到阈值时按距离切换多页
              </Text>
            </View>
            <Switch
              testID="venire_side_detail_carousel_distance_paging_switch"
              checked={config().carouselSwipe.distancePaging}
              onChange={(e) =>
                updateConfig({
                  carouselSwipe: {
                    ...config().carouselSwipe,
                    distancePaging: e.checked,
                  },
                })
              }
            />
          </View>

          {config().carouselSwipe.distancePaging ? (
            <View style={{ rowGap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
                  切页距离阈值
                </Text>
                <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurfaceVariant }}>
                  {`${distancePct()}% 屏宽`}
                </Text>
              </View>
              <Slider
                testID="venire_side_detail_carousel_distance_threshold_slider"
                value={distancePct()}
                min={10}
                max={100}
                step={5}
                size="extraSmall"
                accessibilityLabel={`切页距离阈值 ${distancePct()}%`}
                onChange={(e) => {
                  const raw = Array.isArray(e.value) ? e.value[0] : e.value;
                  updateConfig({
                    carouselSwipe: {
                      ...config().carouselSwipe,
                      distancePerPageFraction: Math.round(raw) / 100,
                    },
                  });
                }}
              />
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>灵敏</Text>
                <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>默认</Text>
                <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>一屏一页</Text>
              </View>
            </View>
          ) : null}

          {/* Embedded Image Load Settings */}
          <View style={{ rowGap: 6 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onSurface }}>
              图片加载动效
            </Text>
            <VenireImageLoadSettings
              config={config().imageLoadFrame}
              onChanged={(imageLoadFrame) => updateConfig({ imageLoadFrame })}
              isDark={props.isDark}
            />
          </View>
        </View>
      </Scroll>
    </Card>
  );
}

export function showVenireSideDetailCustomizeSheet(props: VenireSideDetailCustomizeSheetProps) {
  return <VenireSideDetailCustomizeSheet {...props} />;
}
