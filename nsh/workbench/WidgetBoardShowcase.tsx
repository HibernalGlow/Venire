/**
 * Standalone showcase harness for the Venire Unified Widget Board & Settings Bento system.
 *
 * Layered strictly over `nsh-m3@0.3.3` and read-only `expressive/` helpers.
 * Does NOT touch `nsh/workbench/App.tsx`, `nsh/theme.json`, or `venire-ui/src/index.ts`.
 */

import { computed, mount, Scroll, setColorScheme, signal, Text, View, windowSize, type JSX } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Chip, Icon, Switch } from "nsh-m3";
import {
  AUTO_AWESOME,
  AUTO_STORIES,
  DARK_MODE,
  DASHBOARD,
  EXPLORE,
  LIGHT_MODE,
  LOCAL_FIRE_DEPARTMENT,
  NEW_RELEASES,
  PALETTE,
  SCHEDULE,
  SETTINGS,
  STAR,
  TAG,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
  VenireMotionScope,
  VenireShapeScope,
  VenireSuperellipseSurface,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive";
import {
  assignUniqueRandomShapes,
  DEFAULT_DISCOVER_WIDGET_PLACEMENTS,
  DEFAULT_WIDGET_CYCLE_SPANS,
  PTILO_DISCOVER_WIDGET_IDS,
  resolveResponsiveBoardMetrics,
  VENIRE_PREVIEW_STAGE_WIDGET_ID,
  VenireWidgetBoard,
  VenireWidgetBoardHeader,
  VenireWidgetCardShell,
  type VenireWidgetPlacement,
  type VenireWidgetScope,
  type WidgetAccentRole,
} from "../packages/venire-ui/src/components/widget_board";

type ShowcaseBoardId = "discover" | "settings";

interface WidgetMetaView {
  readonly title: string;
  readonly subtitle: string;
  readonly icon: string;
  readonly accentRole: WidgetAccentRole;
  readonly badge?: string;
}

const DISCOVER_META: Readonly<Record<string, WidgetMetaView>> = {
  [PTILO_DISCOVER_WIDGET_IDS.hottest]: {
    title: "今日热门",
    subtitle: "24h 综合热度精选",
    icon: LOCAL_FIRE_DEPARTMENT,
    accentRole: "primary",
    badge: "TOP 12",
  },
  [PTILO_DISCOVER_WIDGET_IDS.hotTags]: {
    title: "热门标签",
    subtitle: "高频主题速览",
    icon: TAG,
    accentRole: "secondary",
    badge: "8 枚",
  },
  [PTILO_DISCOVER_WIDGET_IDS.latest]: {
    title: "最新发布",
    subtitle: "关注与推荐实时流",
    icon: NEW_RELEASES,
    accentRole: "tertiary",
    badge: "刚刚",
  },
  [PTILO_DISCOVER_WIDGET_IDS.monthly]: {
    title: "月度榜单",
    subtitle: "收藏与点赞双榜",
    icon: SCHEDULE,
    accentRole: "primary",
    badge: "12月",
  },
  [PTILO_DISCOVER_WIDGET_IDS.pixivision]: {
    title: "专题精选",
    subtitle: "编辑策展长图文",
    icon: AUTO_STORIES,
    accentRole: "secondary",
    badge: "特辑",
  },
  [PTILO_DISCOVER_WIDGET_IDS.shaftRanks]: {
    title: "连轴排名",
    subtitle: "跨站点热度趋势",
    icon: STAR,
    accentRole: "tertiary",
    badge: "4 轨",
  },
};

const SETTINGS_META: Readonly<Record<string, WidgetMetaView>> = {
  [VENIRE_PREVIEW_STAGE_WIDGET_ID]: {
    title: "实时舞台",
    subtitle: "卡片预览区",
    icon: AUTO_AWESOME,
    accentRole: "primary",
  },
  "setting:title": {
    title: "卡片标题",
    subtitle: "标题行与收藏数显示",
    icon: TUNE,
    accentRole: "primary",
    badge: "设置项",
  },
  "setting:motion_tier": {
    title: "动效档位",
    subtitle: "临界阻尼与层级控制",
    icon: SETTINGS,
    accentRole: "secondary",
    badge: "4 档",
  },
  "setting:palette": {
    title: "主题色板",
    subtitle: "堆叠成员 A · 种子色",
    icon: PALETTE,
    accentRole: "primary",
    badge: "8 套",
  },
  "setting:shape_pool": {
    title: "形状轮换",
    subtitle: "堆叠成员 B · 35 枚图形",
    icon: AUTO_AWESOME,
    accentRole: "tertiary",
    badge: "31 池",
  },
  "setting:compact_badge": {
    title: "角标",
    subtitle: "轻量胶囊开关",
    icon: STAR,
    accentRole: "secondary",
  },
  "setting:hover_zoom": {
    title: "悬停缩放",
    subtitle: "桌面指针响应",
    icon: AUTO_AWESOME,
    accentRole: "tertiary",
  },
};

const DEFAULT_SETTINGS_BOARD_PLACEMENTS: readonly VenireWidgetPlacement[] = [
  {
    id: VENIRE_PREVIEW_STAGE_WIDGET_ID,
    span: { cols: 2, rows: 2 },
    visible: true,
    surfaceStyle: "transparent",
    chromeMode: "ambient",
    presentation: "widget",
  },
  {
    id: "setting:title",
    span: { cols: 2, rows: 1 },
    visible: true,
    surfaceStyle: "tinted",
    chromeMode: "minimal",
    presentation: "widget",
    shapeToken: "gem",
  },
  {
    id: "setting:motion_tier",
    span: { cols: 2, rows: 1 },
    visible: true,
    surfaceStyle: "card",
    chromeMode: "header",
    presentation: "widget",
    shapeToken: "cookie7Sided",
  },
  {
    id: "setting:palette",
    span: { cols: 2, rows: 1 },
    visible: true,
    surfaceStyle: "tinted",
    chromeMode: "minimal",
    presentation: "widget",
    shapeToken: "flower",
    groupId: "stack_appearance",
  },
  {
    id: "setting:shape_pool",
    span: { cols: 2, rows: 1 },
    visible: true,
    surfaceStyle: "card",
    chromeMode: "minimal",
    presentation: "widget",
    shapeToken: "clover8Leaf",
    groupId: "stack_appearance",
  },
  {
    id: "setting:compact_badge",
    span: { cols: 1, rows: 1 },
    visible: true,
    surfaceStyle: "expressiveShape",
    chromeMode: "ambient",
    presentation: "widget",
    shapeToken: "cookie9Sided",
  },
  {
    id: "setting:hover_zoom",
    span: { cols: 1, rows: 1 },
    visible: true,
    surfaceStyle: "tinted",
    chromeMode: "ambient",
    presentation: "widget",
    shapeToken: "bun",
  },
];

const SETTINGS_CYCLE_SPANS = [
  { cols: 1, rows: 1 },
  { cols: 2, rows: 1 },
  { cols: 2, rows: 2 },
  { cols: 4, rows: 1 },
] as const;

function cloneDefaults(list: readonly VenireWidgetPlacement[]): VenireWidgetPlacement[] {
  return list.map((p) => ({ ...p, span: { ...p.span } }));
}

function MiniPosterBar(props: { label: string; metric: string; bg: string; fg: string }) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        borderRadius: 16,
        backgroundColor: props.bg,
        padding: 10,
        justifyContent: "space-between",
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: "700", color: props.fg, numberOfLines: 1 }}>
        {props.label}
      </Text>
      <Text style={{ fontSize: 16, fontWeight: "800", color: props.fg, numberOfLines: 1 }}>
        {props.metric}
      </Text>
    </View>
  );
}

function ShowcaseContent() {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const activeBoard = signal<ShowcaseBoardId>("discover");
  const isEditing = signal(false);
  const shapeSeed = signal(0);
  const measuredWidth = signal(0);
  const containerWidth = computed(() => {
    const m = measuredWidth();
    if (m > 0) return m;
    const winW = windowSize().width;
    return Math.max(280, (Number.isFinite(winW) && winW > 0 ? winW : 1000) - 32);
  });
  const titleToggle = signal(true);
  const badgeToggle = signal(true);
  const discoverPlacements = signal<VenireWidgetPlacement[]>(
    cloneDefaults(DEFAULT_DISCOVER_WIDGET_PLACEMENTS),
  );
  const settingsPlacements = signal<VenireWidgetPlacement[]>(
    cloneDefaults(DEFAULT_SETTINGS_BOARD_PLACEMENTS),
  );

  const currentPlacements = computed(() =>
    activeBoard() === "discover" ? discoverPlacements() : settingsPlacements(),
  );

  const resolveMeta = (id: string): WidgetMetaView => {
    const table = activeBoard() === "discover" ? DISCOVER_META : SETTINGS_META;
    return table[id] ?? { title: id, subtitle: "", icon: DASHBOARD, accentRole: "neutral" };
  };

  const boardMetrics = computed(() =>
    resolveResponsiveBoardMetrics({
      availableWidth: containerWidth(),
      baseCellHeight: activeBoard() === "settings" ? 132 : 148,
      minCellHeight: 116,
      maxCellHeight: 188,
    }),
  );

  const visibleCount = computed(() => currentPlacements().filter((p) => p.visible).length);
  const hiddenCount = computed(() => currentPlacements().filter((p) => !p.visible).length);

  const updateCurrent = (next: readonly VenireWidgetPlacement[]) => {
    const copy = next.map((p) => ({ ...p, span: { ...p.span } }));
    if (activeBoard() === "discover") discoverPlacements.set(copy);
    else settingsPlacements.set(copy);
  };

  const handleShuffle = () => {
    const nextSeed = shapeSeed() + 1;
    shapeSeed.set(nextSeed);
    updateCurrent(assignUniqueRandomShapes(currentPlacements(), nextSeed));
  };

  const handleReset = () => {
    if (activeBoard() === "discover") {
      discoverPlacements.set(cloneDefaults(DEFAULT_DISCOVER_WIDGET_PLACEMENTS));
    } else {
      settingsPlacements.set(cloneDefaults(DEFAULT_SETTINGS_BOARD_PLACEMENTS));
    }
  };

  const renderDiscoverBody = (scope: VenireWidgetScope) => {
    const meta = resolveMeta(scope.id);
    if (scope.id === PTILO_DISCOVER_WIDGET_IDS.hottest) {
      return (
        <View style={{ flex: 1, justifyContent: "space-between", gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 18, fontWeight: "800", color: c().onSurface }}>
              {meta.title}
            </Text>
            <Chip variant="suggestion" label="24h 精选" />
          </View>
          <View style={{ flex: 1, flexDirection: "row", gap: 8 }}>
            <MiniPosterBar label="插画" metric="1.8k" bg={c().primaryContainer} fg={c().onPrimaryContainer} />
            <MiniPosterBar label="漫画" metric="642" bg={c().secondaryContainer} fg={c().onSecondaryContainer} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant, numberOfLines: 1 }}>
              点击「定制布局」可调节外观、跨度与堆叠
            </Text>
          </View>
        </View>
      );
    }

    if (scope.id === PTILO_DISCOVER_WIDGET_IDS.hotTags) {
      return (
        <View style={{ flex: 1, justifyContent: "space-between", gap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: "800", color: c().onSecondaryContainer }}>
            {meta.title}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Chip variant="assist" label="#赛博风" />
            <Chip variant="assist" label="#光影" />
            <Chip variant="assist" label="#白发" />
          </View>
        </View>
      );
    }

    if (scope.id === PTILO_DISCOVER_WIDGET_IDS.latest) {
      return (
        <View style={{ flex: 1, justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 14, fontWeight: "800", color: c().onTertiaryContainer }}>
              {meta.title}
            </Text>
            <Text style={{ fontSize: 11, fontWeight: "700", color: c().onTertiaryContainer }}>
              +28
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <View style={{ flex: 1, height: 10, borderRadius: 999, backgroundColor: c().tertiary }} />
            <View style={{ flex: 0.65, height: 10, borderRadius: 999, backgroundColor: c().surface }} />
          </View>
          <Text style={{ fontSize: 11, color: c().onTertiaryContainer, numberOfLines: 1 }}>
            3 分钟前更新 · 关注画师动态
          </Text>
        </View>
      );
    }

    if (scope.id === PTILO_DISCOVER_WIDGET_IDS.monthly) {
      return (
        <View style={{ flex: 1, justifyContent: "space-between", gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: c().onPrimaryContainer }}>
              {meta.title}
            </Text>
            <Text style={{ fontSize: 11, fontWeight: "700", color: c().onPrimaryContainer }}>
              12 月
            </Text>
          </View>
          <View style={{ flex: 1, justifyContent: "flex-end", gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, height: 84 }}>
              {[0.58, 0.92, 0.72, 0.45, 0.81].map((h) => (
                <View
                  style={{
                    flex: 1,
                    height: Math.round(h * 84),
                    borderRadius: 10,
                    backgroundColor: c().primary,
                    opacity: 0.3 + h * 0.55,
                  }}
                />
              ))}
            </View>
          </View>
          <Text style={{ fontSize: 11, color: c().onPrimaryContainer, numberOfLines: 1 }}>
            收藏转化率 +18.4%
          </Text>
        </View>
      );
    }

    if (scope.id === PTILO_DISCOVER_WIDGET_IDS.pixivision) {
      return (
        <View style={{ flex: 1, justifyContent: "space-between", gap: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: c().onSurface }}>
            {meta.title}
          </Text>
          <VenireSuperellipseSurface
            radius={20}
            fillColor={c().surfaceContainerHigh}
            borderColor={c().outlineVariant}
            borderWidth={1}
            style={{ flex: 1, padding: 12, justifyContent: "space-between" }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
              冬季雪景与光斑构图特辑
            </Text>
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
              精选 14 幅高对比度冷暖色调作品
            </Text>
          </VenireSuperellipseSurface>
        </View>
      );
    }

    // shaft_ranks
    return (
      <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "800", color: c().onTertiaryContainer }}>
            {meta.title}
          </Text>
          <Text style={{ fontSize: 11, color: c().onTertiaryContainer }}>
            跨站热度联排 · 实时归并
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {["综合 #1", "插画 #2", "漫画 #4", "热搜 #3"].map((item) => (
            <Chip variant="suggestion" label={item} />
          ))}
        </View>
      </View>
    );
  };

  const renderSettingsBody = (scope: VenireWidgetScope) => {
    const meta = resolveMeta(scope.id);
    if (scope.id === VENIRE_PREVIEW_STAGE_WIDGET_ID) {
      return (
        <VenireSuperellipseSurface
          radius={24}
          fillColor={c().surfaceContainerHigh}
          borderColor={c().outlineVariant}
          borderWidth={1}
          style={{ flex: 1, padding: 14, justifyContent: "space-between" }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 14, fontWeight: "800", color: c().onSurface }}>
              实时预览舞台
            </Text>
            <Chip variant="suggestion" label={badgeToggle() ? "角标已开" : "角标已关"} />
          </View>
          <View
            style={{
              flex: 1,
              marginTop: 10,
              borderRadius: 18,
              backgroundColor: c().primaryContainer,
              padding: 14,
              justifyContent: "flex-end",
              gap: 4,
            }}
          >
            {() =>
              titleToggle() ? (
                <Text style={{ fontSize: 15, fontWeight: "800", color: c().onPrimaryContainer }}>
                  示例作品标题 · 苍蓝星夜
                </Text>
              ) : (
                <Text style={{ fontSize: 12, color: c().onPrimaryContainer }}>
                  （标题已隐藏）
                </Text>
              )
            }
            <Text style={{ fontSize: 11, color: c().onPrimaryContainer }}>
              双层堆叠 · 实时同步 Bento 参数
            </Text>
          </View>
        </VenireSuperellipseSurface>
      );
    }

    if (scope.id === "setting:title") {
      return (
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 13, fontWeight: "800", color: c().onPrimaryContainer, numberOfLines: 1 }}>
              {() => (scope.presentation === "native" ? "卡片标题（原样）" : "卡片标题")}
            </Text>
            <Text style={{ fontSize: 11, color: c().onPrimaryContainer, numberOfLines: 1 }}>
              {() => (scope.presentation === "native" ? "表单编辑器形态" : "小组件紧凑形态")}
            </Text>
          </View>
          <Switch
            accessibilityLabel="卡片标题开关"
            checked={titleToggle()}
            onChange={(e) => titleToggle.set(e.checked)}
          />
        </View>
      );
    }

    if (scope.id === "setting:motion_tier") {
      return (
        <View style={{ flex: 1, justifyContent: "center" }}>
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant, numberOfLines: 1 }}>
            当前：标准临界阻尼 · 无过冲弹簧
          </Text>
        </View>
      );
    }

    if (scope.id === "setting:palette" || scope.id === "setting:shape_pool") {
      return (
        <View style={{ flex: 1, justifyContent: "center", gap: 4 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSurface }}>
            {meta.title}
          </Text>
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant, numberOfLines: 1 }}>
            {meta.subtitle}
          </Text>
        </View>
      );
    }

    if (scope.id === "setting:compact_badge") {
      return (
        <View style={{ alignItems: "center", justifyContent: "center", gap: 4 }}>
          <Icon source={STAR} size={18} color={c().onSecondaryContainer} />
          <Text style={{ fontSize: 11, fontWeight: "800", color: c().onSecondaryContainer }}>
            {() => (badgeToggle() ? "角标开" : "角标关")}
          </Text>
        </View>
      );
    }

    return (
      <View style={{ flex: 1, justifyContent: "flex-end", gap: 4 }}>
        <Text style={{ fontSize: 13, fontWeight: "800", color: c().onTertiaryContainer }}>
          悬停缩放
        </Text>
        <Text style={{ fontSize: 11, color: c().onTertiaryContainer }}>
          桌面指针响应
        </Text>
      </View>
    );
  };

  const renderWidgetItem = (scope: VenireWidgetScope, editControls: JSX.Element) => {
    const meta = resolveMeta(scope.id);
    const body =
      activeBoard() === "discover" ? renderDiscoverBody(scope) : renderSettingsBody(scope);
    return (
      <VenireWidgetCardShell
        testID={`widget-card-${scope.id}`}
        title={meta.title}
        subtitle={meta.subtitle}
        badgeText={meta.badge}
        icon={meta.icon}
        accentRole={meta.accentRole}
        surfaceStyle={scope.surfaceStyle}
        chromeMode={scope.chromeMode}
        shapeToken={scope.shapeToken}
        seedKey={scope.id}
        widthDp={scope.widthDp}
        heightDp={scope.heightDp}
        isEditing={scope.isEditing}
        editControls={editControls}
      >
        {body}
      </VenireWidgetCardShell>
    );
  };

  return (
    <Scroll style={{ flex: 1, backgroundColor: c().surface }}>
      <View
        onLayout={(e) => {
          const w = e.bounds.size.width;
          if (Number.isFinite(w) && w > 0) measuredWidth.set(Math.max(280, w - 32));
        }}
        style={{
          padding: 16,
          gap: 12,
        }}
      >
        {/* Top control toolbar */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <View style={{ flex: 1, minWidth: 180 }}>
            <Text style={{ fontSize: 20, fontWeight: "800", color: c().onSurface }}>
              Venire 小组件系统
            </Text>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              统一看板 · 异形外壳 · 堆叠切换 · Layer 3 检查器
            </Text>
          </View>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 6,
              maxWidth: "100%",
              flexShrink: 1,
            }}
          >
            <ButtonGroup variant="connected" size="extraSmall">
              <ButtonGroupItem
                testID="showcase-board-discover"
                label="发现看板"
                leadingIcon={<Icon source={EXPLORE} size={14} />}
                selected={activeBoard() === "discover"}
                onPress={() => {
                  activeBoard.set("discover");
                  isEditing.set(false);
                }}
              />
              <ButtonGroupItem
                testID="showcase-board-settings"
                label="设置 Bento"
                leadingIcon={<Icon source={SETTINGS} size={14} />}
                selected={activeBoard() === "settings"}
                onPress={() => {
                  activeBoard.set("settings");
                  isEditing.set(false);
                }}
              />
            </ButtonGroup>

            <Button
              testID="showcase-toggle-preset"
              variant="outlined"
              size="extraSmall"
              label={presetSignal() === "ptiloSage" ? "苔青绿" : "EnergyUI"}
              leadingIcon={<Icon source={PALETTE} size={14} />}
              onPress={() =>
                presetSignal.set(presetSignal() === "ptiloSage" ? "energy" : "ptiloSage")
              }
            />

            <Button
              testID="showcase-toggle-theme"
              variant="tonal"
              size="extraSmall"
              label={theme().isDark ? "浅色" : "深色"}
              leadingIcon={<Icon source={theme().isDark ? LIGHT_MODE : DARK_MODE} size={14} />}
              onPress={() => {
                const next = theme().isDark ? "light" : "dark";
                themeModeSignal.set(next);
                setColorScheme(next);
              }}
            />
          </View>
        </View>

        {/* Status telemetry line */}
        <Text
          testID="showcase-status"
          style={{
            fontSize: 11,
            color: c().onSurfaceVariant,
          }}
        >
          {() =>
            `board=${activeBoard()} · cols=${boardMetrics().columns} · editing=${isEditing()} · visible=${visibleCount()} · hidden=${hiddenCount()} · seed=${shapeSeed()} · preset=${presetSignal()}`
          }
        </Text>

        {/* Board header */}
        <VenireWidgetBoardHeader
          title={activeBoard() === "discover" ? "发现 Bento 看板" : "设置 Bento 看板"}
          isEditing={isEditing()}
          onToggleEditing={() => isEditing.update((v) => !v)}
          onResetBoard={handleReset}
          onShuffleShapes={handleShuffle}
        />

        {/* Live widget board */}
        <VenireWidgetBoard
          slotKeyPrefix={activeBoard() === "discover" ? "discover_" : "settings_"}
          placements={currentPlacements()}
          isEditing={isEditing()}
          availableWidth={containerWidth()}
          baseCellHeight={activeBoard() === "settings" ? 132 : 148}
          minCellHeight={116}
          maxCellHeight={188}
          cycleSpans={
            activeBoard() === "discover" ? DEFAULT_WIDGET_CYCLE_SPANS : SETTINGS_CYCLE_SPANS
          }
          shapeShuffleSeed={shapeSeed()}
          titleResolver={(id) => resolveMeta(id).title}
          onUpdatePlacements={updateCurrent}
          onToggleEditing={() => isEditing.update((v) => !v)}
          renderItem={renderWidgetItem}
        />
      </View>
    </Scroll>
  );
}

const presetSignal = signal<VenirePalettePreset>("ptiloSage");
const themeModeSignal = signal<"light" | "dark">("dark");

export function WidgetBoardShowcase() {
  return (
    <VenireExpressiveThemeProvider
      preset={presetSignal()}
      appearanceOverride={themeModeSignal()}
    >
      <VenireMotionScope tier="standard">
        <VenireShapeScope>
          <ShowcaseContent />
        </VenireShapeScope>
      </VenireMotionScope>
    </VenireExpressiveThemeProvider>
  );
}

mount(() => <WidgetBoardShowcase />);
