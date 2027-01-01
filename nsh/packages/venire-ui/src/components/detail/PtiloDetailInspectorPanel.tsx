/**
 * `PtiloDetailInspectorPanel` — 1:1 NSH port of Flutter's
 * `PtiloDetailLiveSettingsSheet` (`detail-customize.png`).
 *
 * Sections matching Flutter 1:1:
 * 1. M3E cookie icon badge header (`自定义详情页与工具区`) + round `✕` close button
 * 2. Horizontal scrollable scope pills (`全局默认`, `推荐`, `动态`, `快速回顾`, `画师页`, `发现`, `搜索`, `榜单`) with `· 独立` indicator
 * 3. Inheritance status banner (`「...」当前继承全局默认，修改任意项将自动独立覆盖`)
 * 4. `PtiloDetailLivePreviewStage` (`[← 返回]` + live `68%` indicator + live Quick-Strip + `↺ 恢复跟随默认`)
 * 5. `PtiloDetailImageLoadProgressCard` (6-style 2×3 visual preview grid + `显示加载边框`)
 * 6. 「图片交互」 (`图片上滚轮横向滚动`, `左右滑动切换作品`, `多图轮播距离翻页` + threshold slider, `侧栏留存`)
 * 7. 「标签展示」 (`标签默认按分类分组`)
 * 8. 「展开方式与固定（持久化）」 (Connected mode group + sidebar width slider + tap-to-collapse)
 * 9. 「详情页多标签」 (Placement + Style connected groups + Max width slider)
 * 10. 「详情页模块顺序」 & 「工具区按钮顺序」
 * 11. 「画布弹幕控制」 (`关 | 开` connected group)
 */

import { DetailPositionMenu } from "./DetailPositionMenu";
import { Canvas, type CanvasRenderingContext2D, Scroll, signal, Text, View } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Icon,
  IconButton,
  Slider,
  Switch,
} from "nsh-m3";
import {
  ARROW_BACK as ARROW_DOWNWARD,
  CHEVRON_RIGHT as ARROW_UPWARD,
  CLOSE,
  REFRESH as RESTART_ALT,
  CLOSE as VISIBILITY_OFF,
} from "nsh-m3/icons/rounded";
import {
  PTILO_DETAIL_CUSTOMIZER_DEFAULTS,
  PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION,
  PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME,
  PTILO_DETAIL_DESKTOP_LAYOUT_MODES,
  PTILO_DETAIL_FREYA_KEYS,
  PTILO_DETAIL_MOBILE_LAYOUT_MODES,
  PTILO_DETAIL_SIDE_DRAWER_BOUNDS,
  PTILO_DETAIL_TABS_MODES,
  PTILO_DETAIL_TABS_STYLES,
  PTILO_DETAIL_TABS_WIDTH_BOUNDS,
  type PtiloDetailContextId,
  type PtiloDetailCustomizerConfig,
  type PtiloDetailDesktopLayoutMode,
  type PtiloDetailImageInteractionConfig,
  type PtiloDetailMobileLayoutMode,
  type PtiloDetailModuleId,
  type PtiloDetailTabsMode,
  type PtiloDetailTabsStyle,
  type PtiloDetailToolbarActionId,
  type PtiloDetailZoneConfig,
  type PtiloImageLoadFrameConfig,
} from "./detail_customizer_contract";
import { detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";
import { PtiloDetailImageLoadProgressCard } from "./PtiloDetailImageLoadProgressCard";
import { PtiloDetailLivePreviewStage } from "./PtiloDetailLivePreviewStage";
import type { PtiloDetailSidebarMode } from "./PtiloDetailSidebarModes";
import {
  PtiloDetailModuleOrderCustomizer,
  type PtiloDetailModuleEntry,
} from "./PtiloDetailSidebarTabsAndOrder";

const SCENE_SCOPE_OPTIONS: readonly { readonly id: "global" | PtiloDetailContextId; readonly label: string }[] = [
  { id: "global", label: "全局默认" },
  { id: "recommend", label: "推荐" },
  { id: "following", label: "动态" },
  { id: "quickReview", label: "快速回顾" },
  { id: "artist", label: "画师页" },
  { id: "discover", label: "发现" },
  { id: "search", label: "搜索" },
  { id: "ranking", label: "榜单" },
  { id: "library", label: tr("detail.library_scope") },
  { id: "other", label: tr("detail.other_scope") },
];

const TABS_MODE_LABELS: Readonly<Record<PtiloDetailTabsMode, string>> = {
  inline: "内联",
  hover: "悬停",
  belowImage: "图下",
  module: "模块",
};

const TABS_STYLE_LABELS: Readonly<Record<PtiloDetailTabsStyle, string>> = {
  auto: "自适应",
  selectedOnly: "仅选中展开",
  standard: "封面+标题",
  compact: "紧凑",
  coverOnly: "仅封面",
  labelOnly: "仅标题",
};

export const DETAIL_MODULE_LABELS: Readonly<Record<PtiloDetailModuleId, string>> = {
  tabs: "关联标签页",
  identity: "身份与操作卡",
  tags: "标签",
  comments: "简介与评论",
  artistMore: "画师更多作品",
  related: "相关推荐",
  stats: "作品信息",
};

export const DETAIL_TOOLBAR_LABELS: Readonly<Record<PtiloDetailToolbarActionId, string>> = {
  pin: "置顶",
  bubble: "气泡",
  layout: "布局",
  danmaku: "弹幕",
  close: "关闭",
  customize: "自定义",
};

export const DETAIL_DESKTOP_MODE_LABELS: Readonly<Record<PtiloDetailDesktopLayoutMode, string>> = {
  center: "居中",
  dockedLeft: "左停靠",
  dockedRight: "右停靠",
  floatingLeft: "左浮窗",
  floatingRight: "右浮窗",
  expanded: "展开",
};

export const DETAIL_MOBILE_MODE_LABELS: Readonly<Record<PtiloDetailMobileLayoutMode, string>> = {
  singleColumn: "单列流",
  compactSheet: "紧凑面板",
  immersive: "沉浸",
};

export function detailModuleLabel(id: PtiloDetailModuleId): string {
  const keys: Readonly<Record<PtiloDetailModuleId, string>> = {
    tabs: "detail.panel_tabs",
    identity: "detail.panel_identity",
    tags: "detail.tags",
    comments: "detail.intro_and_comments",
    artistMore: "detail.more_by_artist",
    related: "detail.related_works",
    stats: "detail.artwork_info",
  };
  return tr(keys[id]);
}

export function detailToolbarLabel(id: PtiloDetailToolbarActionId): string {
  const keys: Readonly<Record<PtiloDetailToolbarActionId, string>> = {
    pin: "detail.pin",
    bubble: "detail.bubble",
    layout: "detail.layout",
    danmaku: "detail.danmaku",
    close: "common.close",
    customize: "detail.customize",
  };
  return tr(keys[id]);
}

export function detailDesktopModeLabel(mode: PtiloDetailDesktopLayoutMode): string {
  const keys: Readonly<Record<PtiloDetailDesktopLayoutMode, string>> = {
    center: "detail.mode_center",
    dockedLeft: "detail.mode_docked_left",
    dockedRight: "detail.mode_docked_right",
    floatingLeft: "detail.mode_floating_left",
    floatingRight: "detail.mode_floating_right",
    expanded: "detail.mode_expanded",
  };
  return tr(keys[mode]);
}

export function detailMobileModeLabel(mode: PtiloDetailMobileLayoutMode): string {
  const keys: Readonly<Record<PtiloDetailMobileLayoutMode, string>> = {
    singleColumn: "detail.layout_single_column",
    compactSheet: "detail.layout_compact_sheet",
    immersive: "detail.layout_immersive",
  };
  return tr(keys[mode]);
}

function drawCookieHeaderBadge(ctx: CanvasRenderingContext2D, bgColor: string, iconColor: string) {
  ctx.clearRect(0, 0, 34, 34);
  const cx = 17;
  const cy = 17;
  const baseR = 14.5;
  const lobes = 9;
  const amp = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = baseR + Math.cos(a * lobes) * amp;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();

  // Inner customize window icon
  ctx.strokeStyle = iconColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(11, 12, 12, 10, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(11, 15.5);
  ctx.lineTo(23, 15.5);
  ctx.stroke();
}

export interface PtiloDetailInspectorPanelProps {
  readonly editZone?: import("./detail_zone").EditZone;
  readonly config: () => PtiloDetailCustomizerConfig;
  readonly scheme: () => VenireDetailScheme;
  readonly wideLayout: boolean;
  readonly drawerWidth: () => number;
  readonly activeContextId?: PtiloDetailContextId;
  readonly sidebarMode?: () => PtiloDetailSidebarMode;
  readonly onSidebarModeChange?: (mode: PtiloDetailSidebarMode) => void;
  readonly swipeSwitchArtwork?: () => boolean;
  readonly onToggleSwipeSwitchArtwork?: (enabled: boolean) => void;
  readonly keepPlaceholderWhenCollapsed?: () => boolean;
  readonly onToggleKeepPlaceholder?: (enabled: boolean) => void;
  readonly onUpdateConfig: (next: PtiloDetailCustomizerConfig) => void;
  readonly onSetDesktopMode: (mode: PtiloDetailDesktopLayoutMode) => void;
  readonly onSetMobileMode: (mode: PtiloDetailMobileLayoutMode) => void;
  readonly onMoveToolbarAction: (id: PtiloDetailToolbarActionId, delta: -1 | 1) => void;
  readonly onToggleToolbarAction: (id: PtiloDetailToolbarActionId) => void;
  readonly onMoveModule: (id: PtiloDetailModuleId, delta: -1 | 1) => void;
  readonly onToggleModuleHidden: (id: PtiloDetailModuleId) => void;
  readonly onPersistModuleOrder?: (next: PtiloDetailModuleEntry[], serializedJson: string) => void;
  readonly onClose?: () => void;
}

export function PtiloDetailInspectorPanel(props: PtiloDetailInspectorPanelProps) {
  const cfg = () => props.config();
  const s = () => props.scheme();
  const selectedScope = signal<"global" | PtiloDetailContextId>(
    props.activeContextId ?? "global",
  );
  const activeZone = (): PtiloDetailZoneConfig => {
    const scope = selectedScope();
    if (scope === "global") return cfg().globalZone;
    return cfg().contextOverrides[scope] ?? cfg().globalZone;
  };
  const hasSceneOverride = () => {
    const scope = selectedScope();
    return scope !== "global" && Boolean(cfg().contextOverrides[scope]);
  };
  const scopeLabel = () => {
    const scope = selectedScope();
    return SCENE_SCOPE_OPTIONS.find((o) => o.id === scope)?.label ?? "全局默认";
  };

  const imageLoadFrame = (): PtiloImageLoadFrameConfig =>
    cfg().imageLoadFrame ?? PTILO_DETAIL_DEFAULT_IMAGE_LOAD_FRAME;

  const imageInteraction = (): PtiloDetailImageInteractionConfig =>
    cfg().imageInteraction ?? PTILO_DETAIL_DEFAULT_IMAGE_INTERACTION;

  const localKeepPlaceholder = signal(true);
  const swipeEnabled = () =>
    props.swipeSwitchArtwork
      ? props.swipeSwitchArtwork()
      : imageInteraction().swipeSwitchArtwork;
  const keepPlaceholder = () =>
    props.keepPlaceholderWhenCollapsed
      ? props.keepPlaceholderWhenCollapsed()
      : localKeepPlaceholder();

  const updateZone = (patch: Partial<PtiloDetailZoneConfig>) => {
    const scope = selectedScope();
    if (props.editZone) return props.editZone(scope, {kind:"patch",fields:patch});
    const nextZone: PtiloDetailZoneConfig = { ...activeZone(), ...patch };
    if (scope === "global") {
      props.onUpdateConfig({ ...cfg(), globalZone: nextZone });
    } else {
      props.onUpdateConfig({
        ...cfg(),
        contextOverrides: { ...cfg().contextOverrides, [scope]: nextZone },
      });
    }
  };

  const updateImageLoadFrame = (next: PtiloImageLoadFrameConfig) => {
    props.onUpdateConfig({ ...cfg(), imageLoadFrame: next });
  };

  const updateInteraction = (patch: Partial<PtiloDetailImageInteractionConfig>) => {
    const next: PtiloDetailImageInteractionConfig = { ...imageInteraction(), ...patch };
    props.onUpdateConfig({ ...cfg(), imageInteraction: next });
  };

  const handleResetScope = () => {
    const scope = selectedScope();
    if (props.editZone) return props.editZone(scope, {kind:"reset"});
    if (scope === "global") {
      props.onUpdateConfig({...cfg(),globalZone:PTILO_DETAIL_CUSTOMIZER_DEFAULTS.globalZone});
      return;
    }
    const nextOverrides = { ...cfg().contextOverrides };
    delete nextOverrides[scope];
    props.onUpdateConfig({ ...cfg(), contextOverrides: nextOverrides });
  };

  const toolbarActions = () => activeZone().toolbarActions;
  const moduleOrder = () => activeZone().moduleOrder.filter(id => id !== "tabs" || activeZone().tabsMode === "module");
  const width = () => activeZone().sidebarWidth ?? 420;
  const zoneSwitches = [
    ["autoAdaptForNarrowWidth","detail.auto_switch_narrow_layout"],
    ["compactButtons","detail.compact_toolbar_icons"],
    ["showDragHandle","detail.show_toolbar_drag_handle"],
    ["showDragOut","detail.drag_export"],
    ["tabsShowCloseButton","detail.tab_close_button"],
  ] as const;

  const cardStyle = () => ({
    borderRadius: 20,
    padding: 14,
    gap: 10,
    backgroundColor: s().surfaceContainerLow,
    borderWidth: 1,
    borderColor: detailHexAlpha(s().outlineVariant, 0.32),
  });

  return (
    <View testID="detail-customizer-panel" class="flex-col gap-[12px]">
      {/* 1. Header with M3E 9-sided Cookie Badge + Round Close Button (detail-customize.png) */}
      <View class="flex-row items-center justify-between gap-[10px]">
        <View class="flex-row items-center gap-[10px]" style={{ flex: 1, minWidth: 0 }}>
          <Canvas
            style={{width:34,height:34}}
            draw={(ctx) => drawCookieHeaderBadge(ctx, s().primaryContainer, s().onPrimaryContainer)}
          />
          <View class="flex-col" style={{ flex: 1, minWidth: 0 }}>
            <Text class="text-[14.5px] leading-[19px] font-bold" style={{ color: s().onSurface }}>
              自定义详情页与工具区
            </Text>
            <Text class="text-[11px] leading-[15px]" style={{ color: s().onSurfaceVariant }}>
              支持全局默认与按场景独立覆盖，修改即时持久化生效
            </Text>
          </View>
        </View>
        {props.onClose ? (
          <View
            testID="detail-customizer-close-btn"
            accessibilityLabel="关闭自定义面板"
            class="w-[34px] h-[34px] items-center justify-center"
            style={{
              cursor: "pointer",
              borderRadius: 17,
              backgroundColor: s().surfaceContainerHigh,
            }}
            onPress={props.onClose}
          >
            <Icon source={CLOSE} size={16} color={s().onSurfaceVariant} />
          </View>
        ) : null}
      </View>

      {/* 2. Horizontal Scrollable Scope Pills (全局默认 / 推荐 / 动态·独立 / 快速回顾·独立 / ...) */}
      <Scroll horizontal scrollbar={false} testID="detail-customizer-scope-strip">
        <View class="flex-row items-center gap-[6px]">
          {SCENE_SCOPE_OPTIONS.map((opt) => {
            const isSelected = () => selectedScope() === opt.id;
            const isOverridden = () =>
              opt.id !== "global" && Boolean(cfg().contextOverrides[opt.id]);
            const pillLabel = () => (isOverridden() ? `${opt.label} · 独立` : opt.label);
            return (
              <View
                testID={`detail-scope-pill-${opt.id}`}
                accessibilityLabel={`作用范围：${pillLabel()}`}
                accessibilityState={{ selected: isSelected() }}
                class="px-[11px] h-[32px] items-center justify-center"
                style={{
                  cursor: "pointer",
                  borderRadius: 11,
                  backgroundColor: isSelected()
                    ? s().primaryContainer
                    : s().surfaceContainerHigh,
                  borderWidth: 1,
                  borderColor: isSelected()
                    ? s().primary
                    : detailHexAlpha(s().outlineVariant, 0.28),
                }}
                onPress={() => selectedScope.set(opt.id)}
              >
                <Text
                  class="text-[11.5px] font-semibold"
                  style={{
                    color: isSelected() ? s().onPrimaryContainer : s().onSurfaceVariant,
                  }}
                >
                  {pillLabel()}
                </Text>
              </View>
            );
          })}
        </View>
      </Scroll>

      {/* 3. Inheritance Status Banner */}
      <View
        testID="detail-scope-status-banner"
        class="flex-row items-center gap-[6px] px-[12px] py-[8px]"
        style={{
          borderRadius: 12,
          backgroundColor: s().surfaceContainer,
          borderWidth: 1,
          borderColor: detailHexAlpha(s().outlineVariant, 0.35),
        }}
      >
        <Text class="text-[11.5px] leading-[16px]" style={{ color: s().onSurfaceVariant }}>
          {selectedScope() === "global"
            ? "正在编辑「全局默认」，未独立覆盖的场景将自动继承此配置"
            : hasSceneOverride()
              ? `「${scopeLabel()}」当前使用独立配置，点击下方「恢复跟随默认」可重新继承`
              : `「${scopeLabel()}」当前继承全局默认，修改任意项将自动独立覆盖`}
        </Text>
      </View>

      {/* 4. Live Preview Stage (detail-customize.png) */}
      <PtiloDetailLivePreviewStage
        scheme={props.scheme}
        imageLoadFrame={imageLoadFrame}
        danmakuEnabled={() => imageInteraction().danmakuEnabled}
        isGlobalScope={() => selectedScope() === "global"}
        hasSceneOverride={hasSceneOverride}
        onReset={handleResetScope}
      />

      {/* 5. 「图片加载进度」 6-Style Visual Preview Grid + Show Loading Border */}
      <PtiloDetailImageLoadProgressCard
        config={imageLoadFrame}
        scheme={props.scheme}
        onChange={updateImageLoadFrame}
      />

      {/* 6. 「图片交互」 Card (1:1 ptilo_detail_image_interaction_card.dart) */}
      <View testID="detail-customizer-interaction-card" class="flex-col" style={cardStyle()}>
        <Text class="text-[13.5px] leading-[18px] font-bold" style={{ color: s().onSurface }}>
          图片交互
        </Text>

        <View class="flex-row items-center justify-between gap-[8px]">
          <View class="flex-col" style={{ flex: 1, minWidth: 0 }}>
            <Text class="text-[12.5px] font-medium" style={{ color: s().onSurface }}>
              图片上滚轮横向滚动
            </Text>
            <Text class="text-[10.5px]" style={{ color: s().onSurfaceVariant }}>
              指针在图片上滚轮横向切换多图，图片外滚动详情页
            </Text>
          </View>
          <Switch
            testID="detail-wheel-horizontal-toggle"
            checked={imageInteraction().wheelHorizontalScroll}
            accessibilityLabel="图片上滚轮横向滚动"
            accessibilityState={{ checked: imageInteraction().wheelHorizontalScroll }}
            onChange={(event) => updateInteraction({ wheelHorizontalScroll: event.checked })}
          />
        </View>

        <View class="flex-row items-center justify-between gap-[8px]">
          <View class="flex-col" style={{ flex: 1, minWidth: 0 }}>
            <Text class="text-[12.5px] font-medium" style={{ color: s().onSurface }}>
              左右滑动切换作品
            </Text>
            <Text class="text-[10.5px]" style={{ color: s().onSurfaceVariant }}>
              默认关闭；键盘 ←/→ 与底部切图始终可用
            </Text>
          </View>
          <Switch
            testID="detail-swipe-switch-toggle"
            checked={swipeEnabled()}
            accessibilityLabel="左右滑动切换作品"
            accessibilityState={{ checked: swipeEnabled() }}
            onChange={(event) => {
              updateInteraction({ swipeSwitchArtwork: event.checked });
              props.onToggleSwipeSwitchArtwork?.(event.checked);
            }}
          />
        </View>

        <View class="flex-row items-center justify-between gap-[8px]">
          <View class="flex-col" style={{ flex: 1, minWidth: 0 }}>
            <Text class="text-[12.5px] font-medium" style={{ color: s().onSurface }}>
              多图轮播距离翻页
            </Text>
            <Text class="text-[10.5px]" style={{ color: s().onSurfaceVariant }}>
              按单次滑动距离连续翻多页，而非每次仅翻 1 张
            </Text>
          </View>
          <Switch
            testID="detail-carousel-distance-paging-toggle"
            checked={imageInteraction().carouselDistancePaging}
            accessibilityLabel="多图轮播距离翻页"
            accessibilityState={{ checked: imageInteraction().carouselDistancePaging }}
            onChange={(event) => updateInteraction({ carouselDistancePaging: event.checked })}
          />
        </View>

        {imageInteraction().carouselDistancePaging ? (
          <View class="flex-col gap-[4px]">
            <View class="flex-row items-center justify-between">
              <Text class="text-[11.5px]" style={{ color: s().onSurfaceVariant }}>
                翻页距离阈值
              </Text>
              <Text class="text-[11.5px] font-bold" style={{ color: s().primary }}>
                {`${imageInteraction().carouselDistanceThresholdPercent}%`}
              </Text>
            </View>
            <Slider
              value={imageInteraction().carouselDistanceThresholdPercent}
              min={10}
              max={100}
              step={5}
              accessibilityLabel="翻页距离阈值"
              onChange={(event) => {
                const v = typeof event.value === "number" ? event.value : event.value[0];
                if (Number.isFinite(v)) {
                  updateInteraction({ carouselDistanceThresholdPercent: Math.round(v) });
                }
              }}
            />
          </View>
        ) : null}

        <View class="flex-row items-center justify-between gap-[8px]">
          <View class="flex-col" style={{ flex: 1, minWidth: 0 }}>
            <Text class="text-[12.5px] font-medium" style={{ color: s().onSurface }}>
              收起侧栏时保留多标签与历史留存
            </Text>
            <Text class="text-[10.5px]" style={{ color: s().onSurfaceVariant }}>
              切换导航或折叠侧栏时不清空已打开的详情标签
            </Text>
          </View>
          <Switch
            testID="detail-keep-placeholder-toggle"
            checked={keepPlaceholder()}
            accessibilityLabel="收起侧栏时保留留存状态"
            accessibilityState={{ checked: keepPlaceholder() }}
            onChange={(event) => {
              localKeepPlaceholder.set(event.checked);
              props.onToggleKeepPlaceholder?.(event.checked);
            }}
          />
        </View>
      </View>

      {/* 7. 「标签展示」 Card */}
      <View testID="detail-customizer-tags-card" class="flex-col" style={cardStyle()}>
        <Text class="text-[13.5px] leading-[18px] font-bold" style={{ color: s().onSurface }}>
          标签展示
        </Text>
        <View class="flex-row items-center justify-between gap-[8px]">
          <View class="flex-col" style={{ flex: 1, minWidth: 0 }}>
            <Text class="text-[12.5px] font-medium" style={{ color: s().onSurface }}>
              标签默认按分类分组
            </Text>
            <Text class="text-[10.5px]" style={{ color: s().onSurfaceVariant }}>
              自动按词典分类折叠展示作品标签
            </Text>
          </View>
          <Switch
            testID="detail-tags-group-toggle"
            checked={imageInteraction().tagsGroupByCategory}
            accessibilityLabel="标签默认按分类分组"
            accessibilityState={{ checked: imageInteraction().tagsGroupByCategory }}
            onChange={(event) => updateInteraction({ tagsGroupByCategory: event.checked })}
          />
        </View>
      </View>

      {/* 8. 「展开方式与固定（持久化）」 Card */}
      <View class="flex-col" style={cardStyle()}>
        <Text class="text-[13.5px] leading-[18px] font-bold" style={{ color: s().onSurface }}>
          {props.wideLayout ? "展开方式与固定（持久化）" : tr("detail.mobile_layout_mode")}
        </Text>
        {props.editZone ? <>
          <DetailPositionMenu position={() => activeZone().position ?? props.sidebarMode?.() ?? "dockedRight"}
            select={mode => props.editZone?.(selectedScope(),{kind:"position",mode})} />
          {zoneSwitches.map(([key,label]) => <View class="flex-row items-center justify-between gap-[8px]">
            <Text class="text-[12px] flex-1" style={{color:s().onSurface}}>{tr(label)}</Text>
            <Switch checked={activeZone()[key] === true} accessibilityLabel={tr(label)}
              onChange={e => updateZone({[key]:e.checked})}/>
          </View>)}
          {activeZone().autoAdaptForNarrowWidth ? <ButtonGroup variant="connected" size="small">
            {(["floatingCenter","domeSheet"] as const).map(style => <ButtonGroupItem
              label={tr(style === "domeSheet" ? "detail.layout_dome_sheet" : "detail.layout_floating_center")}
              selected={activeZone().narrowWidthFallbackStyle === style}
              onPress={() => updateZone({narrowWidthFallbackStyle:style})} />)}
          </ButtonGroup> : null}
          <Text class="text-[12px]" style={{color:s().onSurface}}>{tr("detail.sidebar_width")} {width()}px</Text>
          <Slider value={width()} min={280} max={820} step={1} accessibilityLabel={tr("detail.sidebar_width")}
            onChange={e => updateZone({sidebarWidth:typeof e.value === "number" ? e.value : e.value[0]})}/>
        </> : null}
        {props.wideLayout ? (
          <View class="flex-col gap-[8px]">
            {!props.editZone ? <ButtonGroup variant="connected" size="small">
              {PTILO_DETAIL_DESKTOP_LAYOUT_MODES.map(m => <ButtonGroupItem label={detailDesktopModeLabel(m)}
                selected={cfg().layout.desktopMode === m} onPress={() => props.onSetDesktopMode(m)} />)}
            </ButtonGroup> : null}

            {/* Interactive Side Drawer Width Slider */}
            <View class="flex-col gap-[4px]">
              <View class="flex-row items-center justify-between">
                <Text class="text-[12px]" style={{ color: s().onSurfaceVariant }}>
                  {tr("detail.sidebar_width")}
                </Text>
                <Text
                  class="text-[11.5px] font-bold"
                  style={{
                    color: s().onPrimaryContainer,
                    backgroundColor: s().primaryContainer,
                    paddingHorizontal: 7,
                    paddingVertical: 1,
                    borderRadius: 6,
                  }}
                >
                  {`${props.drawerWidth()}px`}
                </Text>
              </View>
              <Slider
                value={props.drawerWidth()}
                min={PTILO_DETAIL_SIDE_DRAWER_BOUNDS.minWidth}
                max={PTILO_DETAIL_SIDE_DRAWER_BOUNDS.maxWidth}
                step={10}
                ticks={true}
                valueIndicator={true}
                accessibilityLabel={tr("detail.sidebar_width")}
                onChange={(event) => {
                  const nextW = typeof event.value === "number" ? event.value : event.value[0];
                  if (Number.isFinite(nextW)) {
                    props.onUpdateConfig({
                      ...cfg(),
                      sideDrawer: { ...cfg().sideDrawer, width: Math.round(nextW) },
                    });
                  }
                }}
              />
            </View>

            <View class="flex-row items-center justify-between gap-[8px]">
              <Text class="flex-1 text-[12px]" style={{ color: s().onSurfaceVariant }}>
                {tr("detail.tap_main_collapse_sidebar")}
              </Text>
              <Switch
                checked={cfg().sideDrawer.dismissOnContentTap}
                accessibilityLabel={tr("detail.tap_main_collapse_sidebar")}
                accessibilityState={{ checked: cfg().sideDrawer.dismissOnContentTap }}
                onChange={(event) =>
                  props.onUpdateConfig({
                    ...cfg(),
                    sideDrawer: { ...cfg().sideDrawer, dismissOnContentTap: event.checked },
                  })
                }
              />
            </View>
          </View>
        ) : (
          <ButtonGroup variant="connected" size="small">
            {PTILO_DETAIL_MOBILE_LAYOUT_MODES.map((m) => (
              <ButtonGroupItem
                label={detailMobileModeLabel(m)}
                selected={cfg().layout.mobileMode === m}
                accessibilityLabel={detailMobileModeLabel(m)}
                accessibilityState={{ selected: cfg().layout.mobileMode === m }}
                onPress={() => props.onSetMobileMode(m)}
              />
            ))}
          </ButtonGroup>
        )}
      </View>

      {/* 9. 「详情页多标签」 Card */}
      <View testID="detail-customizer-tabs-card" class="flex-col" style={cardStyle()}>
        <Text class="text-[13.5px] leading-[18px] font-bold" style={{ color: s().onSurface }}>
          详情页多标签
        </Text>
        <ButtonGroup variant="connected" size="small">
          {PTILO_DETAIL_TABS_MODES.map((mode) => (
            <ButtonGroupItem
              label={TABS_MODE_LABELS[mode]}
              selected={activeZone().tabsMode === mode}
              accessibilityLabel={`多标签位置：${TABS_MODE_LABELS[mode]}`}
              accessibilityState={{ selected: activeZone().tabsMode === mode }}
              onPress={() => updateZone({ tabsMode: mode })}
            />
          ))}
        </ButtonGroup>
        <ButtonGroup variant="connected" size="small">
          {PTILO_DETAIL_TABS_STYLES.map((style) => (
            <ButtonGroupItem
              label={TABS_STYLE_LABELS[style]}
              selected={activeZone().tabsStyle === style}
              accessibilityLabel={`多标签样式：${TABS_STYLE_LABELS[style]}`}
              accessibilityState={{ selected: activeZone().tabsStyle === style }}
              onPress={() => updateZone({ tabsStyle: style })}
            />
          ))}
        </ButtonGroup>
        <View class="flex-col gap-[4px]">
          <View class="flex-row items-center justify-between">
            <Text class="text-[11.5px]" style={{ color: s().onSurfaceVariant }}>
              标签最大宽度
            </Text>
            <Text class="text-[11.5px] font-bold" style={{ color: s().primary }}>
              {`${activeZone().tabsMaxWidth}px`}
            </Text>
          </View>
          <Slider
            value={activeZone().tabsMaxWidth}
            min={PTILO_DETAIL_TABS_WIDTH_BOUNDS.min}
            max={PTILO_DETAIL_TABS_WIDTH_BOUNDS.max}
            step={8}
            accessibilityLabel="标签最大宽度"
            onChange={(event) => {
              const v = typeof event.value === "number" ? event.value : event.value[0];
              if (Number.isFinite(v)) updateZone({ tabsMaxWidth: Math.round(v) });
            }}
          />
        </View>
      </View>

      {/* 10. 「详情页模块顺序」 & 「工具区按钮顺序」 */}
      <View class="flex-col" style={cardStyle()}>
        <Text class="text-[13.5px] leading-[18px] font-bold" style={{ color: s().onSurface }}>
          {tr("detail.module_order_visibility")}
        </Text>
        {moduleOrder().map((id, idx) => {
          const hidden = activeZone().hiddenModules.includes(id);
          const label = detailModuleLabel(id);
          const atTop = idx === 0;
          const atBottom = idx === moduleOrder().length - 1;
          return (
            <View
              class="flex-row items-center justify-between gap-[4px]"
              style={{
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 10,
                backgroundColor: hidden ? s().surfaceContainerLowest : s().surfaceContainer,
              }}
            >
              <Text
                class="flex-1 text-[12px]"
                style={{ color: hidden ? s().onSurfaceVariant : s().onSurface }}
              >
                {`${idx + 1}. ${label}${hidden ? tr("detail.panel_hidden_suffix") : ""}`}
              </Text>
              <IconButton
                accessibilityLabel={tr("detail.move_module_up", { label })}
                accessibilityState={{ disabled: atTop }}
                variant="text"
                size="small"
                disabled={atTop}
                onPress={() => props.editZone ? props.editZone(selectedScope(),{kind:"move",tool:false,id:id,delta:-1}) : props.onMoveModule(id, -1)}
              >
                <Icon source={ARROW_UPWARD} size={14} color={s().onSurfaceVariant} />
              </IconButton>
              <IconButton
                accessibilityLabel={tr("detail.move_module_down", { label })}
                accessibilityState={{ disabled: atBottom }}
                variant="text"
                size="small"
                disabled={atBottom}
                onPress={() => props.editZone ? props.editZone(selectedScope(),{kind:"move",tool:false,id:id,delta:1}) : props.onMoveModule(id, 1)}
              >
                <Icon source={ARROW_DOWNWARD} size={14} color={s().onSurfaceVariant} />
              </IconButton>
              <IconButton
                accessibilityLabel={tr("detail.toggle_module", { label })}
                accessibilityState={{ checked: !hidden, selected: hidden }}
                variant={hidden ? "tonal" : "text"}
                size="small"
                onPress={() => props.editZone ? props.editZone(selectedScope(),{kind:"visibility",tool:false,id}) : props.onToggleModuleHidden(id)}
              >
                <Icon
                  source={VISIBILITY_OFF}
                  size={14}
                  color={hidden ? "error" : "onSurfaceVariant"}
                />
              </IconButton>
            </View>
          );
        })}
      </View>

      {props.onPersistModuleOrder && !props.editZone ? (
        <PtiloDetailModuleOrderCustomizer
          modules={moduleOrder().map((id) => ({
            id,
            label: detailModuleLabel(id),
            visible: !activeZone().hiddenModules.includes(id),
          }))}
          onChange={(next, serialized) => {
            props.onPersistModuleOrder?.(next, serialized);
            const nextOrder = next
              .map((entry) => entry.id)
              .filter((id): id is PtiloDetailModuleId => id in DETAIL_MODULE_LABELS);
            const nextHidden = next
              .filter((entry) => !entry.visible)
              .map((entry) => entry.id)
              .filter((id): id is PtiloDetailModuleId => id in DETAIL_MODULE_LABELS);
            updateZone({ moduleOrder: nextOrder, hiddenModules: nextHidden });
          }}
        />
      ) : null}

      <View class="flex-col" style={cardStyle()}>
        <Text class="text-[13.5px] leading-[18px] font-bold" style={{ color: s().onSurface }}>
          {tr("detail.toolbar_order_visibility")}
        </Text>
        {toolbarActions().map((rule, idx) => {
          const label = detailToolbarLabel(rule.id);
          const atTop = idx === 0;
          const atBottom = idx === toolbarActions().length - 1;
          return (
            <View
              class="flex-row items-center justify-between gap-[4px]"
              style={{
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 10,
                backgroundColor: rule.visible ? s().surfaceContainer : s().surfaceContainerLowest,
              }}
            >
              <Text
                class="flex-1 text-[12px]"
                style={{ color: rule.visible ? s().onSurface : s().onSurfaceVariant }}
              >
                {`${idx + 1}. ${label}${rule.visible ? "" : tr("detail.panel_hidden_suffix")}`}
              </Text>
              <IconButton
                accessibilityLabel={tr("detail.move_tool_up", { label })}
                accessibilityState={{ disabled: atTop }}
                variant="text"
                size="small"
                disabled={atTop}
                onPress={() => props.editZone ? props.editZone(selectedScope(),{kind:"move",tool:true,id:rule.id,delta:-1}) : props.onMoveToolbarAction(rule.id, -1)}
              >
                <Icon source={ARROW_UPWARD} size={14} color={s().onSurfaceVariant} />
              </IconButton>
              <IconButton
                accessibilityLabel={tr("detail.move_tool_down", { label })}
                accessibilityState={{ disabled: atBottom }}
                variant="text"
                size="small"
                disabled={atBottom}
                onPress={() => props.editZone ? props.editZone(selectedScope(),{kind:"move",tool:true,id:rule.id,delta:1}) : props.onMoveToolbarAction(rule.id, 1)}
              >
                <Icon source={ARROW_DOWNWARD} size={14} color={s().onSurfaceVariant} />
              </IconButton>
              {props.editZone ? <Button size="extraSmall" variant={rule.overflowOnly ? "filled" : "text"}
                label={tr("detail.more")} accessibilityLabel={tr("detail.tool_overflow",{label})}
                onPress={() => props.editZone?.(selectedScope(),{kind:"overflow",id:rule.id})}/> : null}
              <IconButton
                accessibilityLabel={tr("detail.toggle_tool", { label })}
                accessibilityState={{ checked: rule.visible, selected: !rule.visible }}
                variant={rule.visible ? "text" : "tonal"}
                size="small"
                onPress={() => props.editZone ? props.editZone(selectedScope(),{kind:"visibility",tool:true,id:rule.id}) : props.onToggleToolbarAction(rule.id)}
              >
                <Icon
                  source={VISIBILITY_OFF}
                  size={14}
                  color={rule.visible ? "onSurfaceVariant" : "error"}
                />
              </IconButton>
            </View>
          );
        })}
      </View>

      {/* 11. 「画布弹幕控制」 Card */}
      <View testID="detail-customizer-danmaku-card" class="flex-col" style={cardStyle()}>
        <Text class="text-[13.5px] leading-[18px] font-bold" style={{ color: s().onSurface }}>
          画布弹幕控制
        </Text>
        <ButtonGroup variant="connected" size="small">
          <ButtonGroupItem
            label="关"
            selected={!imageInteraction().danmakuEnabled}
            accessibilityLabel="关闭画布弹幕"
            accessibilityState={{ selected: !imageInteraction().danmakuEnabled }}
            onPress={() => updateInteraction({ danmakuEnabled: false })}
          />
          <ButtonGroupItem
            label="开"
            selected={imageInteraction().danmakuEnabled}
            accessibilityLabel="开启画布弹幕"
            accessibilityState={{ selected: imageInteraction().danmakuEnabled }}
            onPress={() => updateInteraction({ danmakuEnabled: true })}
          />
        </ButtonGroup>
      </View>

      {/* Footer persistence key + Reset */}
      <View class="flex-row items-center justify-between gap-[8px] pt-[2px]">
        <Text class="flex-1 text-[10px]" style={{ color: s().onSurfaceVariant }}>
          {PTILO_DETAIL_FREYA_KEYS.toolbarCustomization}
        </Text>
        <Button
          variant="outlined"
          size="small"
          label={tr("detail.reset_default")}
          accessibilityLabel={tr("detail.reset_default")}
          leadingIcon={<Icon source={RESTART_ALT} size={14} color={s().onSurfaceVariant} />}
          onPress={() => props.onUpdateConfig(PTILO_DETAIL_CUSTOMIZER_DEFAULTS)}
        />
      </View>
    </View>
  );
}
