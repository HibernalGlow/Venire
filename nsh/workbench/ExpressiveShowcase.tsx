/**
 * Standalone showcase harness for Venire Material 3 Expressive (M3E) foundations
 * and thin adapters layered over `nsh-m3@0.3.3`.
 *
 * Does NOT touch `nsh/workbench/App.tsx`, `nsh/theme.json`, or `venire-ui/src/index.ts`.
 */

import { computed, mount, Scroll, setColorScheme, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  ButtonGroup,
  ButtonGroupItem,
  Icon,
  LinearProgressIndicator,
  LoadingIndicator,
} from "nsh-m3";
import {
  ADD,
  ANIMATION,
  AUTO_AWESOME,
  BOLT,
  BOOKMARK,
  CAMPAIGN,
  DARK_MODE,
  EXPLORE,
  FAVORITE,
  FORUM,
  GROUPS,
  HOME,
  LIGHT_MODE,
  PALETTE,
  PERSON,
  SEARCH,
  SETTINGS,
  SPEED,
  STAR,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  dampingRatioOf,
  DEFAULT_VENIRE_SHAPE_CONFIG,
  resolveVenireMotionSpec,
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_DOCK_LABEL_MODES,
  VENIRE_ENTITY_SHAPES,
  VENIRE_MOTION_TIER_ORDER,
  VENIRE_SHAPE_PRESETS,
  VenireExpressiveAvatar,
  VenireExpressiveThemeProvider,
  VenireFloatingDock,
  VenireMotionScope,
  VenirePageBadge,
  VenireSettingsToggleList,
  VenireShapedBox,
  VenireShapedButton,
  VenireShapeScope,
  VenireTonalIconBadge,
  useVenireExpressiveTheme,
  useVenireMotion,
  contrastRatio,
  deriveCoverTintedSurface,
  guardDarkCalmContainer,
  VENIRE_SHAPE_TOKENS,
  VENIRE_SUPERELLIPSE_PRESETS,
  VenireControlDial,
  VenireCoverTintedBentoCard,
  VenireSuperellipseSurface,
  VenireSwipeToggleCapsule,
  type VenireControlDialActionSpec,
  type VenireControlDialBindings,
  type VenireDockDestination,
  type VenireDockLabelMode,
  type VenireEntityShape,
  type VenireMotionTier,
  type VenirePalettePreset,
  type VenireShapeConfig,
} from "../packages/venire-ui/src/components/expressive";

const PRESET_CYCLE: readonly VenirePalettePreset[] = [
  "ptiloSage",
  "fuyunjian",
  "energy",
  "rossiCrimson",
];

const DOCK_DESTINATIONS: readonly VenireDockDestination[] = [
  { id: "recommend", label: "推荐", iconSource: HOME },
  { id: "discover", label: "发现", iconSource: EXPLORE },
  { id: "search", label: "搜索", iconSource: SEARCH },
  { id: "me", label: "我的", iconSource: PERSON },
];

const ENTITY_ENTRIES: readonly { key: VenireEntityShape; label: string; icon: string }[] = [
  { key: "album", label: "专辑", icon: BOOKMARK },
  { key: "itemOrCreator", label: "创作者", icon: PERSON },
  { key: "activeOrPlaying", label: "活跃", icon: BOLT },
  { key: "collectionOrPool", label: "收藏池", icon: FAVORITE },
  { key: "honorScoreSelected", label: "荣誉", icon: STAR },
  { key: "destructiveClear", label: "清除", icon: TUNE },
];

function ShowcaseContent(props: {
  readonly appearance: () => "light" | "dark";
  readonly onToggleAppearance: () => void;
  readonly preset: () => VenirePalettePreset;
  readonly onCyclePreset: () => void;
  readonly amoled: () => boolean;
  readonly onToggleAmoled: () => void;
  readonly tier: () => VenireMotionTier;
  readonly onCycleTier: () => void;
  readonly morphEnabled: () => boolean;
  readonly onToggleMorph: () => void;
  readonly heroPresetIdx: () => number;
  readonly onCycleHeroPreset: () => void;
  readonly avatarChecked: () => boolean;
  readonly onToggleAvatarChecked: () => void;
  readonly dockLabelMode: () => VenireDockLabelMode;
  readonly onCycleDockLabelMode: () => void;
  readonly dockCollapsed: () => boolean;
  readonly onToggleDockCollapsed: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();

  const iconBadgeActive = signal(true);
  const shapedActionCount = signal(0);
  const toggleDynamicColor = signal(true);
  const toggleCriticalSpring = signal(true);
  const togglePeriodicShape = signal(false);
  const selectedDock = signal("recommend");
  const selectedGroup = signal<"standard" | "connected" | "wavy">("connected");

  const navSpec = computed(() =>
    resolveVenireMotionSpec("navTab", motion().tier, motion().systemReducedMotion),
  );
  const ratio = dampingRatioOf(VENIRE_CRITICAL_SPRINGS.defaultSpatial).toFixed(3);

  const chipStyle = (active: boolean) => ({
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: active ? theme().colors.primaryContainer : theme().colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: active ? theme().colors.primary : theme().colors.outlineVariant,
  });

  const chipTextStyle = (active: boolean) => ({
    fontSize: 12,
    fontWeight: "600" as const,
    color: active ? theme().colors.onPrimaryContainer : theme().colors.onSurfaceVariant,
  });

  const sectionCardStyle = () => ({
    padding: 14,
    borderRadius: 20,
    backgroundColor: theme().colors.surfaceContainer,
    borderWidth: 1,
    borderColor: theme().colors.outlineVariant,
    rowGap: 10,
  });

  return (
    <View
      testID="expressive-showcase-root"
      style={{ flex: 1, backgroundColor: theme().colors.surface }}
    >
      <Scroll style={{ flex: 1 }}>
        <View style={{ padding: 16, rowGap: 14, paddingBottom: 32 }}>
          {/* Header */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 10 }}>
            <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", columnGap: 10 }}>
              <View style={{ flexShrink: 0 }}>
                <VenirePageBadge
                  testID="badge-header-blue"
                  iconSource={AUTO_AWESOME}
                  family="blue"
                  shape="cookie12Sided"
                  size={34}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
                <Text style={{ fontSize: 18, fontWeight: "700", color: theme().colors.onSurface, numberOfLines: 1 }}>
                  Venire M3 Expressive
                </Text>
                <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, numberOfLines: 1 }}>
                  {`nsh-m3 0.3.3 复用 + 缺失表现力薄适配 · ζ=${ratio}`}
                </Text>
              </View>
            </View>
            <View style={{ flexShrink: 0, flexDirection: "row", alignItems: "center", columnGap: 6 }}>
              <VenirePageBadge iconSource={CAMPAIGN} family="red" shape="flower" size={26} />
              <VenirePageBadge iconSource={PALETTE} family="green" shape="clover4Leaf" size={26} />
            </View>
          </View>

          {/* Controls */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
            <Button testID="btn-appearance" onPress={props.onToggleAppearance} style={chipStyle(props.appearance() === "light")}>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
                <Icon
                  source={props.appearance() === "dark" ? DARK_MODE : LIGHT_MODE}
                  size={14}
                  color={chipTextStyle(props.appearance() === "light").color}
                />
                <Text style={chipTextStyle(props.appearance() === "light")}>
                  {`外观: ${props.appearance()}`}
                </Text>
              </View>
            </Button>

            <Button testID="btn-preset" onPress={props.onCyclePreset} style={chipStyle(true)}>
              <Text style={chipTextStyle(true)}>{`主题: ${props.preset()}`}</Text>
            </Button>

            <Button testID="btn-amoled" onPress={props.onToggleAmoled} style={chipStyle(props.amoled())}>
              <Text style={chipTextStyle(props.amoled())}>
                {`AMOLED: ${props.amoled() ? "on" : "off"}`}
              </Text>
            </Button>

            <Button testID="btn-motion-tier" onPress={props.onCycleTier} style={chipStyle(motion().tier !== "rich")}>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
                <Icon source={ANIMATION} size={14} color={chipTextStyle(motion().tier !== "rich").color} />
                <Text style={chipTextStyle(motion().tier !== "rich")}>
                  {`动效: ${motion().tier}`}
                </Text>
              </View>
            </Button>

            <Button testID="btn-morph" onPress={props.onToggleMorph} style={chipStyle(props.morphEnabled())}>
              <Text style={chipTextStyle(props.morphEnabled())}>
                {`全局形状: ${props.morphEnabled() ? "on" : "off"}`}
              </Text>
            </Button>

            <Button testID="btn-hero-preset" onPress={props.onCycleHeroPreset} style={chipStyle(false)}>
              <Text style={chipTextStyle(false)}>
                {`预设: ${VENIRE_SHAPE_PRESETS[props.heroPresetIdx()].id}`}
              </Text>
            </Button>
          </View>

          {/* 1. Theme & Motion Status */}
          <View style={sectionCardStyle()}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
              1. 主题桥梁 & 四级动效状态
            </Text>
            <Text testID="status-summary" style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {`seed=${theme().seed} · surface=${theme().colors.surface} · sysReduced=${motion().systemReducedMotion}`}
            </Text>
            <Text testID="motion-spec-summary" style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {`navTab: tier=${navSpec().tier} · dur=${navSpec().durationMs}ms · spatial=${navSpec().enableSpatialTransform} · sharedFlight=${navSpec().enableSharedFlight}`}
            </Text>
          </View>

          {/* 2. 35-Shape Entity Gallery & Shaped Controls */}
          <View style={sectionCardStyle()}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
              2. 全局形状系统 & 实体语义形状（复用 nsh-m3 Shape）
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 10, rowGap: 10, alignItems: "flex-end" }}>
              {ENTITY_ENTRIES.map((entry) => (
                <View style={{ alignItems: "center", rowGap: 4 }}>
                  <VenireShapedBox
                    testID={`entity-${entry.key}`}
                    entityShape={entry.key}
                    surface="badge"
                    size={46}
                    containerColor={entry.key === "destructiveClear" ? "tertiaryContainer" : "secondaryContainer"}
                    contentColor={entry.key === "destructiveClear" ? "onTertiaryContainer" : "onSecondaryContainer"}
                  >
                    <Icon source={entry.icon} size={20} />
                  </VenireShapedBox>
                  <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
                    {`${entry.label}(${VENIRE_ENTITY_SHAPES[entry.key]})`}
                  </Text>
                </View>
              ))}
              <View style={{ alignItems: "center", rowGap: 4 }}>
                <VenireShapedButton
                  testID="btn-shaped-action"
                  iconSource={ADD}
                  accessibilityLabel="形状按钮操作"
                  size={48}
                  onPress={() => shapedActionCount.update((n) => n + 1)}
                />
                <Text testID="shaped-action-count" style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
                  {`clicks: ${shapedActionCount()}`}
                </Text>
              </View>
              <Button
                testID="btn-tonal-badge"
                accessibilityLabel="切换色调方圆徽标"
                onPress={() => iconBadgeActive.update((v) => !v)}
              >
                <View style={{ alignItems: "center", rowGap: 4 }}>
                  <VenireTonalIconBadge iconSource={SETTINGS} active={iconBadgeActive()} />
                  <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
                    {iconBadgeActive() ? "active" : "idle"}
                  </Text>
                </View>
              </Button>
            </View>
          </View>

          {/* 3. Expressive Avatars */}
          <View style={sectionCardStyle()}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 8, rowGap: 6 }}>
              <Text style={{ flex: 1, minWidth: 180, fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
                3. 语义头像 VenireExpressiveAvatar（5 种类型 + 选中/在线）
              </Text>
              <Button
                testID="btn-avatar-checked"
                onPress={props.onToggleAvatarChecked}
                style={chipStyle(props.avatarChecked())}
              >
                <Text style={chipTextStyle(props.avatarChecked())}>
                  {`checked: ${props.avatarChecked() ? "on" : "off"}`}
                </Text>
              </Button>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 10, alignItems: "center" }}>
              <View style={{ alignItems: "center", rowGap: 4 }}>
                <VenireExpressiveAvatar testID="avatar-person" label="Alice Chen" kind="person" seed={1} online />
                <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>person</Text>
              </View>
              <View style={{ alignItems: "center", rowGap: 4 }}>
                <VenireExpressiveAvatar
                  testID="avatar-group"
                  label="Artist Hub"
                  kind="group"
                  seed={2}
                  checked={props.avatarChecked()}
                  iconSource={GROUPS}
                />
                <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>group</Text>
              </View>
              <View style={{ alignItems: "center", rowGap: 4 }}>
                <VenireExpressiveAvatar testID="avatar-channel" label="Feed Daily" kind="channel" seed={3} selected />
                <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>channel</Text>
              </View>
              <View style={{ alignItems: "center", rowGap: 4 }}>
                <VenireExpressiveAvatar testID="avatar-forum" label="Design Talk" kind="forum" seed={4} iconSource={FORUM} />
                <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>forum</Text>
              </View>
              <View style={{ alignItems: "center", rowGap: 4 }}>
                <VenireExpressiveAvatar testID="avatar-saved" label="Saved" kind="savedMessages" seed={5} iconSource={BOOKMARK} />
                <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>saved</Text>
              </View>
            </View>
          </View>

          {/* 4. Press-Coordinated Settings Toggle List */}
          <View style={sectionCardStyle()}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 8, rowGap: 4 }}>
              <Text style={{ flex: 1, minWidth: 180, fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
                4. 邻接按压圆角联动列表 VenireSettingsToggleList（复用 nsh-m3 Switch）
              </Text>
              <Text testID="toggle-summary" style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                {`dyn=${toggleDynamicColor()} · crit=${toggleCriticalSpring()} · per=${togglePeriodicShape()}`}
              </Text>
            </View>
            <VenireSettingsToggleList
              items={[
                {
                  id: "dynamic",
                  title: "系统动态配色",
                  description: "从宿主 accentColor 采样 seed 并回退苔青绿",
                  leading: <VenireTonalIconBadge iconSource={PALETTE} active={toggleDynamicColor()} />,
                  value: toggleDynamicColor(),
                  onChange: (v) => toggleDynamicColor.set(v),
                },
                {
                  id: "critical",
                  title: "临界阻尼弹簧（零过冲）",
                  description: "damping >= 2*sqrt(k*m)，避免负圆角风险",
                  leading: <VenireTonalIconBadge iconSource={SPEED} active={toggleCriticalSpring()} />,
                  value: toggleCriticalSpring(),
                  onChange: (v) => toggleCriticalSpring.set(v),
                },
                {
                  id: "periodic",
                  title: "周期形状轮换",
                  description: "动效档位 off 时自动停表",
                  leading: <VenireTonalIconBadge iconSource={AUTO_AWESOME} active={togglePeriodicShape()} />,
                  value: togglePeriodicShape(),
                  onChange: (v) => togglePeriodicShape.set(v),
                },
                {
                  id: "locked",
                  title: "Energy Shader（后续批次）",
                  description: "本批次保持禁用占位",
                  value: false,
                  enabled: false,
                  onChange: (v) => togglePeriodicShape.set(v),
                },
              ]}
            />
          </View>

          {/* 5. Floating Capsule Dock */}
          <View style={sectionCardStyle()}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", rowGap: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
                5. 浮动胶囊导航栏 VenireFloatingDock（复用 nsh-m3 Toolbar）
              </Text>
              <View style={{ flexDirection: "row", columnGap: 6 }}>
                <Button testID="btn-dock-label-mode" onPress={props.onCycleDockLabelMode} style={chipStyle(false)}>
                  <Text style={chipTextStyle(false)}>{`label: ${props.dockLabelMode()}`}</Text>
                </Button>
                <Button testID="btn-dock-collapse" onPress={props.onToggleDockCollapsed} style={chipStyle(props.dockCollapsed())}>
                  <Text style={chipTextStyle(props.dockCollapsed())}>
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
              <Text testID="dock-selected-summary" style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                {`selectedDock=${selectedDock()}`}
              </Text>
            </View>
          </View>

          {/* 6. Direct nsh-m3 0.3.3 Reuse Strip */}
          <View style={sectionCardStyle()}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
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

          {/* 7. Batch 2: Superellipse, SurfaceTint & Cover-Tinted Bento Cards */}
          <View style={sectionCardStyle()}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
              {"7. 超椭圆连续圆角 + 封面取色护栏 + Bento 卡片（Batch 2）"}
            </Text>
            {(() => {
              const c = theme().colors;
              const hotSeed = "#FF4FA3";
              const guarded = guardDarkCalmContainer("#FF9ED2", theme().isDark);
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
                    coverSeedColor="#4A7CFF"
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
                          backgroundColor: "#2C4C9B",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "700" }}>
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
                        coverSeedColor="#E86A33"
                        rankBadgeText="#2"
                        title="高饱和暖橙子卡"
                        subtitle="暗色冷静护栏 T26"
                        cover={
                          <View
                            style={{
                              width: "100%",
                              height: "100%",
                              backgroundColor: "#B34B1E",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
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
                              backgroundColor: "#9E2A64",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                              {feedSelected() ? "SELECTED" : "FEED COVER"}
                            </Text>
                          </View>
                        }
                      />
                    </View>
                  </View>
                </View>
              );
            })()}
          </View>

          {/* 8. R41 A11y & reducedMotion: SwipeToggleCapsule & ControlDial */}
          <View style={sectionCardStyle()}>
            {(() => {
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
              );
            })()}
          </View>
        </View>
      </Scroll>
    </View>
  );
}

export function ExpressiveShowcase() {
  const appearance = signal<"light" | "dark">("dark");
  const presetIdx = signal(0);
  const amoled = signal(false);
  const tierIdx = signal(0);
  const morphEnabled = signal(true);
  const heroPresetIdx = signal(0);
  const avatarChecked = signal(false);
  const dockLabelIdx = signal(0);
  const dockCollapsed = signal(false);

  const preset = () => PRESET_CYCLE[presetIdx() % PRESET_CYCLE.length];
  const tier = () => VENIRE_MOTION_TIER_ORDER[tierIdx() % VENIRE_MOTION_TIER_ORDER.length];
  const dockLabelMode = () => VENIRE_DOCK_LABEL_MODES[dockLabelIdx() % VENIRE_DOCK_LABEL_MODES.length];

  const shapeConfig = computed<VenireShapeConfig>(() => ({
    ...DEFAULT_VENIRE_SHAPE_CONFIG,
    morphEnabled: morphEnabled(),
    randomTrigger: "FIXED",
    fixedHeroPreset: VENIRE_SHAPE_PRESETS[heroPresetIdx() % VENIRE_SHAPE_PRESETS.length].id,
  }));

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      amoledBlack={amoled()}
      appearanceOverride={appearance()}
      desktopFeel
    >
      <VenireMotionScope tier={tier()}>
        <VenireShapeScope config={shapeConfig()}>
          <ShowcaseContent
            appearance={appearance}
            onToggleAppearance={() => {
              const next = appearance() === "dark" ? "light" : "dark";
              appearance.set(next);
              setColorScheme(next);
            }}
            preset={preset}
            onCyclePreset={() => presetIdx.update((i) => (i + 1) % PRESET_CYCLE.length)}
            amoled={amoled}
            onToggleAmoled={() => amoled.update((v) => !v)}
            tier={tier}
            onCycleTier={() => tierIdx.update((i) => (i + 1) % VENIRE_MOTION_TIER_ORDER.length)}
            morphEnabled={morphEnabled}
            onToggleMorph={() => morphEnabled.update((v) => !v)}
            heroPresetIdx={() => heroPresetIdx() % VENIRE_SHAPE_PRESETS.length}
            onCycleHeroPreset={() => heroPresetIdx.update((i) => (i + 1) % VENIRE_SHAPE_PRESETS.length)}
            avatarChecked={avatarChecked}
            onToggleAvatarChecked={() => avatarChecked.update((v) => !v)}
            dockLabelMode={dockLabelMode}
            onCycleDockLabelMode={() => dockLabelIdx.update((i) => (i + 1) % VENIRE_DOCK_LABEL_MODES.length)}
            dockCollapsed={dockCollapsed}
            onToggleDockCollapsed={() => dockCollapsed.update((v) => !v)}
          />
        </VenireShapeScope>
      </VenireMotionScope>
    </VenireExpressiveThemeProvider>
  );
}

mount(ExpressiveShowcase);
