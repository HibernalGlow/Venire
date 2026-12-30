/**
 * Extracted showcase demo sections for `ExpressiveShowcase.tsx`.
 * Keeps the standalone M3E showcase shell compact while preserving exact UI behavior.
 */

import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  ButtonGroup,
  ButtonGroupItem,
  LinearProgressIndicator,
  LoadingIndicator,
} from "nsh-m3";
import { BOOKMARK, EXPLORE, FAVORITE, HOME, PERSON, SEARCH } from "nsh-m3/icons/rounded";
import {
  contrastRatio,
  deriveCoverTintedSurface,
  guardDarkCalmContainer,
  VENIRE_SUPERELLIPSE_PRESETS,
  VenireControlDial,
  VenireCoverTintedBentoCard,
  VenireFloatingDock,
  VenireSuperellipseSurface,
  VenireSwipeToggleCapsule,
  useVenireExpressiveTheme,
  useVenireMotion,
  type VenireControlDialActionSpec,
  type VenireControlDialBindings,
  type VenireDockDestination,
  type VenireDockLabelMode,
} from "../../packages/venire-ui/src/components/expressive";

const SHOWCASE_DEMO_COLORS = {
  hotSeed: "#FF4FA3",
  darkGuardSample: "#FF9ED2",
  heroSeed: "#4A7CFF",
  heroCoverBg: "#2C4C9B",
  subSeed: "#E86A33",
  subCoverBg: "#B34B1E",
  feedCoverBg: "#9E2A64",
  coverOverlayInk: "#FFFFFF",
} as const;

const DOCK_DESTINATIONS: readonly VenireDockDestination[] = [
  { id: "recommend", label: "推荐", iconSource: HOME },
  { id: "discover", label: "发现", iconSource: EXPLORE },
  { id: "search", label: "搜索", iconSource: SEARCH },
  { id: "me", label: "我的", iconSource: PERSON },
];

function buildSectionCardStyle(colors: {
  readonly surfaceContainer: string;
  readonly outlineVariant: string;
}) {
  return {
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    rowGap: 10,
  };
}

function buildChipStyle(
  colors: {
    readonly primaryContainer: string;
    readonly surfaceContainerHigh: string;
    readonly primary: string;
    readonly outlineVariant: string;
  },
  active: boolean,
) {
  return {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: active ? colors.primaryContainer : colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: active ? colors.primary : colors.outlineVariant,
  };
}

function buildChipTextStyle(
  colors: {
    readonly onPrimaryContainer: string;
    readonly onSurfaceVariant: string;
  },
  active: boolean,
) {
  return {
    fontSize: 12,
    fontWeight: "600" as const,
    color: active ? colors.onPrimaryContainer : colors.onSurfaceVariant,
  };
}

export function ExpressiveDockShowcaseSection(props: {
  readonly dockLabelMode: () => VenireDockLabelMode;
  readonly onCycleDockLabelMode: () => void;
  readonly dockCollapsed: () => boolean;
  readonly onToggleDockCollapsed: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const selectedDock = signal("recommend");
  const c = theme().colors;

  return (
    <View style={buildSectionCardStyle(c)}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", rowGap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: c.onSurface }}>
          5. 浮动胶囊导航栏 VenireFloatingDock（复用 nsh-m3 Toolbar）
        </Text>
        <View style={{ flexDirection: "row", columnGap: 6 }}>
          <Button testID="btn-dock-label-mode" onPress={props.onCycleDockLabelMode} style={buildChipStyle(c, false)}>
            <Text style={buildChipTextStyle(c, false)}>{`label: ${props.dockLabelMode()}`}</Text>
          </Button>
          <Button testID="btn-dock-collapse" onPress={props.onToggleDockCollapsed} style={buildChipStyle(c, props.dockCollapsed())}>
            <Text style={buildChipTextStyle(c, props.dockCollapsed())}>
              {`collapsed: ${props.dockCollapsed() ? "on" : "off"}`}
            </Text>
          </Button>
        </View>
      </View>
      <View style={{ paddingVertical: 8, alignItems: "center", rowGap: 6 }}>
        <VenireFloatingDock
          destinations={DOCK_DESTINATIONS}
          selectedId={selectedDock()}
          onSelect={(id) => selectedDock.set(id)}
          labelMode={props.dockLabelMode()}
          collapsed={props.dockCollapsed()}
        />
        <Text testID="dock-selected-summary" style={{ fontSize: 11, color: c.onSurfaceVariant }}>
          {`selectedDock=${selectedDock()}`}
        </Text>
      </View>
    </View>
  );
}

export function ExpressiveReuseStripSection() {
  const theme = useVenireExpressiveTheme();
  const selectedGroup = signal<"standard" | "connected" | "wavy">("connected");
  const c = theme().colors;

  return (
    <View style={buildSectionCardStyle(c)}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: c.onSurface }}>
        6. 直接复用 nsh-m3 0.3.3 原生 M3E 组件（未重复造轮子）
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 10 }}>
        <ButtonGroup variant="connected" size="small">
          <>
            <ButtonGroupItem
              label="Standard"
              selected={selectedGroup() === "standard"}
              onPress={() => selectedGroup.set("standard")}
            />
            <ButtonGroupItem
              label="Connected"
              selected={selectedGroup() === "connected"}
              onPress={() => selectedGroup.set("connected")}
            />
            <ButtonGroupItem
              label="Wavy"
              selected={selectedGroup() === "wavy"}
              onPress={() => selectedGroup.set("wavy")}
            />
          </>
        </ButtonGroup>
        <LoadingIndicator size={32} accessibilityLabel="M3E Shape Loader" />
        <View style={{ width: 180 }}>
          <LinearProgressIndicator value={0.68} wavy accessibilityLabel="M3E Wavy Progress" />
        </View>
      </View>
    </View>
  );
}

export function ExpressiveBentoShowcaseSection() {
  const theme = useVenireExpressiveTheme();
  const c = theme().colors;
  const hotSeed = SHOWCASE_DEMO_COLORS.hotSeed;
  const guarded = guardDarkCalmContainer(SHOWCASE_DEMO_COLORS.darkGuardSample, theme().isDark);
  const tinted = deriveCoverTintedSurface({
    baseScheme: c,
    coverSeed: hotSeed,
    isDark: theme().isDark,
  });
  const textCr = contrastRatio(tinted.onSurface, tinted.surface).toFixed(2);
  const bandCr = contrastRatio(tinted.bandLabelColor, tinted.surface).toFixed(2);
  const heroLiked = signal(false);
  const feedSelected = signal(false);

  return (
    <View style={buildSectionCardStyle(c)}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: c.onSurface }}>
        {"7. 超椭圆连续圆角 + 封面取色护栏 + Bento 卡片（Batch 2）"}
      </Text>
      <View style={{ gap: 10 }}>
        <Text style={{ fontSize: 11, color: c.onSurfaceVariant }}>
          {`coverTint=${tinted.surface} · guarded=${guarded} · textCR=${textCr}:1 · bandCR=${bandCr}:1`}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <View accessibilityLabel="顶部超椭圆容器 (16/4)">
            <VenireSuperellipseSurface
              testID="superellipse-top"
              radius={VENIRE_SUPERELLIPSE_PRESETS.topListItem}
              fillColor={c.surfaceContainerHigh}
              borderColor={c.outlineVariant}
              borderWidth={1}
              style={{ paddingHorizontal: 12, paddingVertical: 8 }}
            >
              <Text style={{ fontSize: 11, color: c.onSurface }}>{"Top (16/4)"}</Text>
            </VenireSuperellipseSurface>
          </View>
          <View accessibilityLabel="中部超椭圆容器 (4/4)">
            <VenireSuperellipseSurface
              testID="superellipse-mid"
              radius={VENIRE_SUPERELLIPSE_PRESETS.middleListItem}
              fillColor={c.surfaceContainerHigh}
              borderColor={c.outlineVariant}
              borderWidth={1}
              style={{ paddingHorizontal: 12, paddingVertical: 8 }}
            >
              <Text style={{ fontSize: 11, color: c.onSurface }}>{"Mid (4/4)"}</Text>
            </VenireSuperellipseSurface>
          </View>
          <View accessibilityLabel="底部超椭圆容器 (4/16)">
            <VenireSuperellipseSurface
              testID="superellipse-bot"
              radius={VENIRE_SUPERELLIPSE_PRESETS.bottomListItem}
              fillColor={c.surfaceContainerHigh}
              borderColor={c.outlineVariant}
              borderWidth={1}
              style={{ paddingHorizontal: 12, paddingVertical: 8 }}
            >
              <Text style={{ fontSize: 11, color: c.onSurface }}>{"Bot (4/16)"}</Text>
            </VenireSuperellipseSurface>
          </View>
        </View>

        <VenireCoverTintedBentoCard
          testID="bento-rank-hero"
          variant="rankHero"
          coverSeedColor={SHOWCASE_DEMO_COLORS.heroSeed}
          rankBadgeText="#1"
          durationBadgeText="12:34"
          title="日榜冠军封面染色英雄卡"
          subtitle="Cookie12 印章 + 0.30 取色底板 + Connected 动作条"
          metrics={["12.4k 播放", "3.8k 收藏"]}
          cover={
            <View
              style={{
                width: "100%",
                height: "100%",
                backgroundColor: SHOWCASE_DEMO_COLORS.heroCoverBg,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: SHOWCASE_DEMO_COLORS.coverOverlayInk, fontSize: 14, fontWeight: "700" }}>
                {"HERO COVER"}
              </Text>
            </View>
          }
          actions={[
            {
              label: heroLiked() ? "已赞" : "点赞",
              iconSource: FAVORITE,
              selected: heroLiked(),
              testID: "bento-hero-like",
              onPress: () => heroLiked.update((v) => !v),
            },
            {
              label: "收藏",
              iconSource: BOOKMARK,
              testID: "bento-hero-bookmark",
            },
          ]}
        />

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <View style={{ flex: 1, minWidth: 220 }}>
            <VenireCoverTintedBentoCard
              testID="bento-rank-sub"
              variant="rankSubCard"
              coverSeedColor={SHOWCASE_DEMO_COLORS.subSeed}
              rankBadgeText="#2"
              title="高饱和暖橙子卡"
              subtitle="暗色冷静护栏 T26"
              cover={
                <View
                  style={{
                    width: "100%",
                    height: "100%",
                    backgroundColor: SHOWCASE_DEMO_COLORS.subCoverBg,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: SHOWCASE_DEMO_COLORS.coverOverlayInk, fontSize: 12, fontWeight: "700" }}>
                    {"SUB #2"}
                  </Text>
                </View>
              }
            />
          </View>
          <View style={{ flex: 1, minWidth: 220 }}>
            <VenireCoverTintedBentoCard
              testID="bento-feed-card"
              variant="feedBentoCard"
              coverSeedColor={hotSeed}
              selected={feedSelected()}
              onPress={() => feedSelected.update((v) => !v)}
              title="动态取色 Bento 卡"
              subtitle="点击切换选中边框"
              metrics={[`对比度 ${textCr}:1`]}
              cover={
                <View
                  style={{
                    width: "100%",
                    height: "100%",
                    backgroundColor: SHOWCASE_DEMO_COLORS.feedCoverBg,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: SHOWCASE_DEMO_COLORS.coverOverlayInk, fontSize: 12, fontWeight: "700" }}>
                    {feedSelected() ? "SELECTED" : "FEED COVER"}
                  </Text>
                </View>
              }
            />
          </View>
        </View>
      </View>
    </View>
  );
}

export function ExpressiveA11yMotionSection() {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const c = theme().colors;
  const swipeActive = signal(false);
  const dialAction = signal<"home" | "like" | "save">("home");
  const dialActions: readonly VenireControlDialActionSpec<"home" | "like" | "save">[] = [
    { id: "home", label: "回到主页", iconSvg: HOME, selected: dialAction() === "home" },
    { id: "like", label: "点赞作品", iconSvg: FAVORITE, selected: dialAction() === "like" },
    { id: "save", label: "收藏作品", iconSvg: BOOKMARK, selected: dialAction() === "save" },
  ];
  const dialBindings: VenireControlDialBindings<"home" | "like" | "save"> = {
    placement: "bar_bottom_center",
    tapAction: "home",
    radialActions: ["home", "like", "save"],
    radius: 64,
    buttonSize: 40,
    longPressDelayMs: 320,
    hapticsEnabled: false,
    barDisplayMode: "selectedLabel",
  };

  return (
    <View style={buildSectionCardStyle(c)}>
      <View style={{ rowGap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", rowGap: 4 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: c.onSurface }}>
            {"8. 无障碍与减弱动效验证（SwipeToggleCapsule & ControlDial）"}
          </Text>
          <Text testID="r41-status-summary" style={{ fontSize: 11, color: c.onSurfaceVariant }}>
            {`swipe=${swipeActive() ? "on" : "off"} · dial=${dialAction()} · reduced=${motion().systemReducedMotion}`}
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 10 }}>
          <VenireSwipeToggleCapsule
            testID="swipe-capsule-demo"
            active={swipeActive()}
            accessibilityLabel="滑动切换收藏状态"
            tooltip="点击或滑动切换"
            onTap={() => swipeActive.update((v) => !v)}
            onToggle={(next) => swipeActive.set(next)}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: swipeActive() ? c.onPrimary : c.onSurface }}>
              {swipeActive() ? "已收藏" : "收藏"}
            </Text>
          </VenireSwipeToggleCapsule>
          <VenireControlDial
            testID="control-dial-demo"
            actions={dialActions}
            bindings={dialBindings}
            activeActionId={dialAction()}
            onAction={(id) => dialAction.set(id)}
          />
        </View>
      </View>
    </View>
  );
}
