/**
 * Standalone showcase harness for Venire Material 3 Expressive (M3E) foundations
 * and thin adapters layered over `nsh-m3@0.3.3`.
 *
 * Does NOT touch `nsh/workbench/App.tsx`, `nsh/theme.json`, or `venire-ui/src/index.ts`.
 */

import { computed, mount, Scroll, setColorScheme, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Icon } from "nsh-m3";
import {
  ADD,
  ANIMATION,
  AUTO_AWESOME,
  BOLT,
  BOOKMARK,
  CAMPAIGN,
  DARK_MODE,
  FAVORITE,
  FORUM,
  GROUPS,
  LIGHT_MODE,
  PALETTE,
  PERSON,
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
  VenireMotionScope,
  VenirePageBadge,
  VenireSettingsToggleList,
  VenireShapedBox,
  VenireShapedButton,
  VenireShapeScope,
  VenireTonalIconBadge,
  useVenireExpressiveTheme,
  useVenireMotion,
  type VenireDockLabelMode,
  type VenireEntityShape,
  type VenireMotionTier,
  type VenirePalettePreset,
  type VenireShapeConfig,
} from "../packages/venire-ui/src/components/expressive";
import {
  ExpressiveA11yMotionSection,
  ExpressiveBentoShowcaseSection,
  ExpressiveDockShowcaseSection,
  ExpressiveReuseStripSection,
} from "./src/ExpressiveShowcaseParts";

const PRESET_CYCLE: readonly VenirePalettePreset[] = [
  "ptiloSage",
  "fuyunjian",
  "energy",
  "rossiCrimson",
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
          <ExpressiveDockShowcaseSection
            dockLabelMode={props.dockLabelMode}
            onCycleDockLabelMode={props.onCycleDockLabelMode}
            dockCollapsed={props.dockCollapsed}
            onToggleDockCollapsed={props.onToggleDockCollapsed}
          />

          {/* 6. Direct nsh-m3 0.3.3 Reuse Strip */}
          <ExpressiveReuseStripSection />

          {/* 7. Batch 2: Superellipse, SurfaceTint & Cover-Tinted Bento Cards */}
          <ExpressiveBentoShowcaseSection />

          {/* 8. R41 A11y & reducedMotion: SwipeToggleCapsule & ControlDial */}
          <ExpressiveA11yMotionSection />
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
