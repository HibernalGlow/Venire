/**
 * Reusable Dynamic Stage modules for Ptilo Settings (`PtiloSettingsDynamicStages`).
 *
 * Strictly reuses:
 * - `nsh-m3@0.3.3` primitives (`Badge`, `Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `TextField`)
 * - `VenireExpressiveThemeProvider` / `useVenireExpressiveTheme` / `VENIRE_PALETTE_PRESETS`
 * - `VenireSettingsToggleList` (press-coordinated segmented toggle rows)
 * - `settings_dynamic_stage_contract.ts` (3-state view model, 20-section registry, store key defaults)
 *
 * Zero hardcoded hex colors: every accent, container, and Bezier leader line
 * reacts live to dynamic color presets, EnergyUI neutral grayscale, and AMOLED black.
 */

import { Canvas, signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, TextField } from "nsh-m3";
import {
  VENIRE_PALETTE_PRESET_ORDER,
  VENIRE_PALETTE_PRESETS,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../expressive/expressive_theme";
import {
  VenireSettingsToggleList,
  type VenireSettingToggleItem,
} from "../expressive/VenireSettingsToggleList";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { withAlpha } from "./settings_tokens";
import {
  SETTINGS_STAGE_VIEW_MODES,
  getSettingsStageSectionSpec,
  type PtiloDynamicStageSectionId,
  type SettingsStageViewMode,
} from "./settings_dynamic_stage_contract";

export interface SettingsDynamicStageStoreBridge {
  readonly stringValue: (key: string, fallback: string) => string;
  readonly boolValue: (key: string, fallback: boolean) => boolean;
  readonly numberValue: (key: string, fallback: number) => number;
  readonly writeSetting: (key: string, value: unknown) => void;
  readonly toggleBool: (key: string, fallback?: boolean) => void;
}

export interface SettingsDynamicStageFrameProps {
  readonly mode: () => SettingsStageViewMode;
  readonly compact: boolean;
  readonly variant?: "default" | "appearance" | "cards" | "network" | "download" | "navigation" | "permissions" | "theme" | "aiTranslate" | "diagnostics";
  readonly left: any;
  readonly right: any;
}

/** Shared curved Bezier leader-line overlay reacting to live semantic colors. */
export function SettingsStageLeaderLines(props: {
  readonly variant: NonNullable<SettingsDynamicStageFrameProps["variant"]>;
  readonly visible: () => boolean;
}) {
  const themeState = useVenireExpressiveTheme();
  return (
    <Canvas
      class="absolute inset-0"
      style={{ pointerEvents: "none" }}
      draw={(cx, sz) => {
        if (!props.visible() || sz.width < 460 || sz.height < 160) return;
        const c = themeState().colors;
        const w = sz.width;
        const h = sz.height;
        const leftX = w * 0.492;
        const rightX = w * 0.524;
        const routes: readonly { y0: number; y1: number; col: string }[] =
          props.variant === "cards"
            ? [
                { y0: h * 0.2, y1: h * 0.14, col: c.primary },
                { y0: h * 0.4, y1: h * 0.45, col: c.tertiary },
                { y0: h * 0.62, y1: h * 0.74, col: c.secondary },
              ]
            : props.variant === "network"
              ? [
                  { y0: h * 0.18, y1: h * 0.14, col: c.primary },
                  { y0: h * 0.34, y1: h * 0.45, col: c.tertiary },
                  { y0: h * 0.54, y1: h * 0.76, col: c.secondary },
                ]
              : props.variant === "permissions"
                ? [
                    { y0: h * 0.34, y1: h * 0.24, col: c.primary },
                    { y0: h * 0.58, y1: h * 0.68, col: c.tertiary },
                  ]
                : props.variant === "theme"
                  ? [
                      { y0: h * 0.24, y1: h * 0.18, col: c.primary },
                      { y0: h * 0.52, y1: h * 0.52, col: c.tertiary },
                      { y0: h * 0.74, y1: h * 0.78, col: c.secondary },
                    ]
                  : [
                      { y0: h * 0.18, y1: h * 0.14, col: c.primary },
                      { y0: h * 0.4, y1: h * 0.42, col: c.tertiary },
                      { y0: h * 0.64, y1: h * 0.7, col: c.secondary },
                    ];

        for (const r of routes) {
          cx.save();
          cx.strokeStyle = withAlpha(r.col, 0.74);
          cx.lineWidth = 1.6;
          cx.beginPath();
          cx.moveTo(leftX, r.y0);
          cx.bezierCurveTo(
            leftX + (rightX - leftX) * 0.55,
            r.y0,
            rightX - (rightX - leftX) * 0.45,
            r.y1,
            rightX,
            r.y1,
          );
          cx.stroke();
          cx.fillStyle = r.col;
          cx.beginPath();
          cx.arc(leftX, r.y0, 3.1, 0, Math.PI * 2);
          cx.fill();
          cx.beginPath();
          cx.arc(rightX, r.y1, 3.1, 0, Math.PI * 2);
          cx.fill();
          cx.restore();
        }
      }}
    />
  );
}

/** Unified 3-mode stage shell (`callout` / `canvas` / `list`) from contract metadata. */
export function SettingsDynamicStageFrame(props: SettingsDynamicStageFrameProps) {
  const meta = () => SETTINGS_STAGE_VIEW_MODES[props.mode()];
  const variant = props.variant ?? "default";

  if (props.compact || !meta().twoColumn) {
    return (
      <View testID={`settings-stage-list-${variant}`} style={{ rowGap: 12 }}>
        {props.left}
        {props.right}
      </View>
    );
  }

  return (
    <View
      testID={`settings-stage-${props.mode()}-${variant}`}
      style={{
        position: "relative",
        flexDirection: "row",
        alignItems: "flex-start",
        columnGap: meta().showsLeaderLines ? 32 : 18,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, rowGap: 10 }}>{props.left}</View>
      <View style={{ flex: 0.98, minWidth: 0, rowGap: 10 }}>{props.right}</View>
      <SettingsStageLeaderLines
        variant={variant}
        visible={() => meta().showsLeaderLines}
      />
    </View>
  );
}

/** Live dynamic theme stage with 8 presets, custom hex seed input, EnergyUI & AMOLED toggle. */
export function PtiloSettingsThemeLiveStage(props: {
  readonly bridge: SettingsDynamicStageStoreBridge;
  readonly mode: () => SettingsStageViewMode;
  readonly compact: boolean;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const seedDraft = signal(props.bridge.stringValue("appearance.customSeedColor", ""));
  const seedError = signal("");

  const themePackId = () =>
    props.bridge.stringValue("appearance.themePackId", "material_3_expressive");
  const isEnergyPack = () => themePackId() === "venire_energy";
  const activePresetId = () =>
    isEnergyPack()
      ? "energy"
      : props.bridge.stringValue("appearance.activeThemePresetId", "system");

  const applyPreset = (presetId: VenirePalettePreset) => {
    seedError.set("");
    if (presetId === "energy") {
      props.bridge.writeSetting("appearance.themePackId", "venire_energy");
      props.bridge.writeSetting("appearance.activeThemePresetId", "energy");
      props.bridge.writeSetting("appearance.useDynamicColor", false);
      return;
    }
    props.bridge.writeSetting("appearance.themePackId", "material_3_expressive");
    props.bridge.writeSetting("appearance.activeThemePresetId", presetId);
    props.bridge.writeSetting("appearance.useDynamicColor", presetId === "system");
    props.bridge.writeSetting("appearance.customSeedColor", "");
    seedDraft.set("");
  };

  const applyCustomSeed = () => {
    const clean = seedDraft().trim().toUpperCase();
    if (/^#[0-9A-F]{6}$/.test(clean)) {
      seedError.set("");
      props.bridge.writeSetting("appearance.themePackId", "material_3_expressive");
      props.bridge.writeSetting("appearance.customSeedColor", clean);
      return;
    }
    seedError.set("请输入有效的 6 位十六进制色值（#RRGGBB），或点击重置恢复预设。");
  };

  const clearCustomSeed = () => {
    seedDraft.set("");
    seedError.set("");
    props.bridge.writeSetting("appearance.customSeedColor", "");
  };

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "theme-dynamic-color",
      title: "跟随系统动态取色",
      description: "优先读取系统强调色；不可用时回退默认主题色",
      leading: <VenireGlyph name="sparkle" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("appearance.useDynamicColor", false),
      onChange: (next) => props.bridge.writeSetting("appearance.useDynamicColor", next),
    },
    {
      id: "theme-amoled-black",
      title: "AMOLED 纯黑表面",
      description: "深色模式下将画布背景压低至纯黑表面",
      leading: <VenireGlyph name="contrast" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("appearance.blackTheme", false),
      onChange: (next) => props.bridge.writeSetting("appearance.blackTheme", next),
    },
  ];

  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View
        testID="theme-live-preview-stage"
        style={{
          padding: 14,
          rowGap: 10,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: withAlpha(c().primary, 0.34),
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 7, flex: 1, minWidth: 0 }}>
            <VenireGlyph name="palette" size={15} color={() => c().primary} />
            <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
              实时色板预览舞台
            </Text>
          </View>
          <View style={{ flexShrink: 0 }}>
            <Badge
              inline
              label={themeState().isDark ? "深色" : "浅色"}
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
            />
          </View>
        </View>

        <View
          style={{
            height: 126,
            borderRadius: 16,
            backgroundColor: c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: withAlpha(c().primary, 0.3),
            padding: 12,
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
            <Badge
              inline
              label={`${isEnergyPack() ? "EnergyUI" : "M3E"} · ${themeState().seed}`}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
            {themeState().amoledBlack ? (
              <Badge inline label="AMOLED 纯黑" containerColor="tertiaryContainer" contentColor="onTertiaryContainer" />
            ) : null}
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            {[c().primary, c().secondary, c().tertiary, c().primaryContainer].map((hex) => (
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 999,
                  backgroundColor: hex,
                  borderWidth: 1,
                  borderColor: withAlpha(c().outlineVariant, 0.45),
                }}
              />
            ))}
          </View>

          <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
            优先级：自定义种子色 &gt; 显式预设 &gt; 系统强调色 &gt; 默认主题色
          </Text>
        </View>
      </View>
    </Card>
  );

  const right = (
    <View style={{ rowGap: 10 }}>
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>
            明暗与设计语言
          </Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              testID="theme-mode-dark"
              label="深色"
              selected={themeState().isDark}
              accessibilityLabel="切换为深色模式"
              accessibilityState={{ selected: themeState().isDark }}
              onPress={() => props.bridge.writeSetting("appearance.themeMode", "dark")}
            />
            <ButtonGroupItem
              testID="theme-mode-light"
              label="浅色"
              selected={!themeState().isDark}
              accessibilityLabel="切换为浅色模式"
              accessibilityState={{ selected: !themeState().isDark }}
              onPress={() => props.bridge.writeSetting("appearance.themeMode", "light")}
            />
            <ButtonGroupItem
              testID="theme-pack-m3e"
              label="M3E"
              selected={!isEnergyPack()}
              accessibilityLabel="切换为 M3E 设计语言"
              accessibilityState={{ selected: !isEnergyPack() }}
              onPress={() => props.bridge.writeSetting("appearance.themePackId", "material_3_expressive")}
            />
            <ButtonGroupItem
              testID="theme-pack-energy"
              label="EnergyUI"
              selected={isEnergyPack()}
              accessibilityLabel="切换为 EnergyUI 设计语言"
              accessibilityState={{ selected: isEnergyPack() }}
              onPress={() => applyPreset("energy")}
            />
          </ButtonGroup>
        </View>
      </Card>

      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>
            色板预设（8 选 1）
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {VENIRE_PALETTE_PRESET_ORDER.map((id) => {
              const meta = VENIRE_PALETTE_PRESETS[id];
              const active = activePresetId() === id;
              return (
                <Button
                  testID={`theme-preset-${id}`}
                  label={meta.label}
                  variant={active ? "tonal" : "outlined"}
                  size="extraSmall"
                  shape="round"
                  accessibilityLabel={`选择色板预设：${meta.label}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => applyPreset(id)}
                />
              );
            })}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <TextField
                testID="theme-custom-seed-input"
                variant="outlined"
                size="compact"
                value={seedDraft()}
                placeholder="#RRGGBB 自定义种子色"
                accessibilityLabel="自定义种子色输入框，格式为 #RRGGBB"
                onChange={(e) => {
                  seedDraft.set(e.value);
                  if (seedError()) seedError.set("");
                }}
              />
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button
                testID="theme-custom-seed-apply"
                label="应用"
                variant="filled"
                size="extraSmall"
                shape="round"
                accessibilityLabel="应用自定义种子色"
                onPress={applyCustomSeed}
              />
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button
                testID="theme-custom-seed-clear"
                label="重置"
                variant="text"
                size="extraSmall"
                shape="round"
                accessibilityLabel="重置自定义种子色"
                onPress={clearCustomSeed}
              />
            </View>
          </View>
          {seedError() ? (
            <Text style={{ fontSize: 11, color: c().tertiary }}>
              {seedError()}
            </Text>
          ) : null}
        </View>
      </Card>

      <VenireSettingsToggleList testID="theme-toggle-list" items={toggleItems()} />
    </View>
  );

  return (
    <SettingsDynamicStageFrame
      mode={props.mode}
      compact={props.compact}
      variant="theme"
      left={left}
      right={right}
    />
  );
}

/** Live bilingual preview stage for `aiTranslate`. */
export function PtiloSettingsAiTranslateLiveStage(props: {
  readonly bridge: SettingsDynamicStageStoreBridge;
  readonly mode: () => SettingsStageViewMode;
  readonly compact: boolean;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const engine = () => props.bridge.stringValue("ai.translateEngine", "hybrid");
  const showBilingual = () => props.bridge.boolValue("ai.showBilingual", true);
  const autoTag = () => props.bridge.boolValue("ai.translateTags", true);

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "ai-bilingual",
      title: "双语对照显示",
      description: "保留原文并叠加译文，方便核对专有名词",
      leading: <VenireGlyph name="translate" size={16} color={() => c().primary} />,
      value: showBilingual(),
      onChange: (next) => props.bridge.writeSetting("ai.showBilingual", next),
    },
    {
      id: "ai-tags",
      title: "自动翻译作品标签",
      description: "优先命中本地 ~/.freya 词典，未命中回退翻译引擎",
      leading: <VenireGlyph name="sparkle" size={16} color={() => c().tertiary} />,
      value: autoTag(),
      onChange: (next) => props.bridge.writeSetting("ai.translateTags", next),
    },
  ];

  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
            双语翻译预览
          </Text>
          <View style={{ flexShrink: 0 }}>
            <Badge
              inline
              label={engine() === "local" ? "端侧离线" : engine() === "cloud" ? "云端模型" : "混合自动"}
              containerColor="primaryContainer"
              contentColor="onPrimaryContainer"
            />
          </View>
        </View>
        <View style={{ padding: 12, borderRadius: 14, backgroundColor: c().surfaceContainerHigh, rowGap: 6 }}>
          {showBilingual() ? (
            <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
              夏の夜の星空と海風を感じて。
            </Text>
          ) : null}
          <Text style={{ fontSize: 13.5, fontWeight: "700", color: c().onSurface }}>
            感受夏夜的星空与海风。
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, paddingTop: 2 }}>
            <Badge
              inline
              label={autoTag() ? "星空 (hoshizora)" : "星空"}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
            <Badge
              inline
              label={autoTag() ? "海风 (umikaze)" : "海風"}
              containerColor="tertiaryContainer"
              contentColor="onTertiaryContainer"
            />
          </View>
        </View>
      </View>
    </Card>
  );

  const right = (
    <View style={{ rowGap: 10 }}>
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>
            翻译引擎策略
          </Text>
          <ButtonGroup variant="connected" size="extraSmall">
            <ButtonGroupItem
              testID="ai-engine-local"
              label="端侧离线"
              selected={engine() === "local"}
              accessibilityLabel="翻译引擎：端侧离线"
              accessibilityState={{ selected: engine() === "local" }}
              onPress={() => props.bridge.writeSetting("ai.translateEngine", "local")}
            />
            <ButtonGroupItem
              testID="ai-engine-hybrid"
              label="混合自动"
              selected={engine() === "hybrid"}
              accessibilityLabel="翻译引擎：混合自动"
              accessibilityState={{ selected: engine() === "hybrid" }}
              onPress={() => props.bridge.writeSetting("ai.translateEngine", "hybrid")}
            />
            <ButtonGroupItem
              testID="ai-engine-cloud"
              label="云端模型"
              selected={engine() === "cloud"}
              accessibilityLabel="翻译引擎：云端模型"
              accessibilityState={{ selected: engine() === "cloud" }}
              onPress={() => props.bridge.writeSetting("ai.translateEngine", "cloud")}
            />
          </ButtonGroup>
        </View>
      </Card>
      <VenireSettingsToggleList testID="ai-translate-toggle-list" items={toggleItems()} />
    </View>
  );

  return (
    <SettingsDynamicStageFrame
      mode={props.mode}
      compact={props.compact}
      variant="aiTranslate"
      left={left}
      right={right}
    />
  );
}

/** Live diagnostics & telemetry preview stage for `diagnostics`. */
export function PtiloSettingsDiagnosticsLiveStage(props: {
  readonly bridge: SettingsDynamicStageStoreBridge;
  readonly mode: () => SettingsStageViewMode;
  readonly compact: boolean;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const logLevel = () => props.bridge.stringValue("diagnostics.logLevel", "INFO");
  const logLevelLabel = (lvl: string) =>
    lvl === "DEBUG" ? "调试" : lvl === "WARN" ? "警告" : "常规";
  const targetHz = () => props.bridge.numberValue("performance.targetHz", 60);

  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "diag-fps-overlay",
      title: "显示实时帧率叠层",
      description: "在画布右上角叠加当前帧时间与丢帧统计",
      leading: <VenireGlyph name="speed" size={16} color={() => c().primary} />,
      value: props.bridge.boolValue("diagnostics.fpsOverlay", false),
      onChange: (next) => props.bridge.writeSetting("diagnostics.fpsOverlay", next),
    },
    {
      id: "diag-net-log",
      title: "记录详细网络诊断日志",
      description: "采集 HTTP/2 调度、DoH 与镜像竞速耗时",
      leading: <VenireGlyph name="bug" size={16} color={() => c().tertiary} />,
      value: props.bridge.boolValue("diagnostics.verboseNetworkLog", false),
      onChange: (next) => props.bridge.writeSetting("diagnostics.verboseNetworkLog", next),
    },
  ];

  const left = (
    <Card variant="filled" radius={20} containerColor="surfaceContainer">
      <View style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
            运行时状态摘要
          </Text>
          <View style={{ flexShrink: 0 }}>
            <Badge inline label={`${targetHz()} Hz`} containerColor="primaryContainer" contentColor="onPrimaryContainer" />
          </View>
        </View>
        <View style={{ padding: 12, borderRadius: 14, backgroundColor: c().surfaceContainerHigh, rowGap: 6 }}>
          <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
            {`主题种子：${themeState().seed} · 风格：${themeState().isEnergy ? "EnergyUI" : "M3E"}`}
          </Text>
          <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
            {`日志级别：${logLevelLabel(logLevel())} · 配置真源：~/.freya/`}
          </Text>
        </View>
      </View>
    </Card>
  );

  const right = (
    <View style={{ rowGap: 10 }}>
      <Card variant="filled" radius={18} containerColor="surfaceContainer">
        <View style={{ padding: 12, rowGap: 8 }}>
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>
            日志采集级别
          </Text>
          <ButtonGroup variant="connected" size="extraSmall">
            {(["INFO", "WARN", "DEBUG"] as const).map((lvl) => (
              <ButtonGroupItem
                testID={`diag-level-${lvl.toLowerCase()}`}
                label={logLevelLabel(lvl)}
                selected={logLevel() === lvl}
                accessibilityLabel={`日志采集级别：${logLevelLabel(lvl)}`}
                accessibilityState={{ selected: logLevel() === lvl }}
                onPress={() => props.bridge.writeSetting("diagnostics.logLevel", lvl)}
              />
            ))}
          </ButtonGroup>
        </View>
      </Card>
      <VenireSettingsToggleList testID="diagnostics-toggle-list" items={toggleItems()} />
    </View>
  );

  return (
    <SettingsDynamicStageFrame
      mode={props.mode}
      compact={props.compact}
      variant="diagnostics"
      left={left}
      right={right}
    />
  );
}

/** Contract-backed compact stage card replacing single-switch fallbacks across remaining sections. */
export function PtiloSettingsStageFallbackCard(props: {
  readonly sectionId: PtiloDynamicStageSectionId;
  readonly glyph: VenireGlyphName;
  readonly badge: string;
  readonly bridge: SettingsDynamicStageStoreBridge;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const spec = getSettingsStageSectionSpec(props.sectionId);
  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: `section-${props.sectionId}-enabled`,
      title: `启用${spec.title}`,
      description: spec.subtitle,
      leading: <VenireGlyph name={props.glyph} size={16} color={() => c().primary} />,
      value: props.bridge.boolValue(`sections.${props.sectionId}.enabled`, true),
      onChange: (next) => props.bridge.writeSetting(`sections.${props.sectionId}.enabled`, next),
    },
  ];

  return (
    <Card variant="filled" radius={18} containerColor="surfaceContainer">
      <View style={{ padding: 14, rowGap: 10 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8, flex: 1, minWidth: 0 }}>
            <VenireGlyph name={props.glyph} size={16} color={() => c().primary} />
            <Text style={{ fontSize: 13.5, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
              {spec.title}
            </Text>
          </View>
          <View style={{ flexShrink: 0 }}>
            <Badge
              inline
              label={props.badge}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          </View>
        </View>
        <VenireSettingsToggleList
          testID={`fallback-toggle-${props.sectionId}`}
          items={toggleItems()}
        />
        <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
          {props.bridge.boolValue(`sections.${props.sectionId}.enabled`, true)
            ? "已启用当前分组，可随时在对应动态舞台中调整细节。"
            : "当前分组已停用，开启上方开关即可恢复默认体验。"}
        </Text>
      </View>
    </Card>
  );
}
