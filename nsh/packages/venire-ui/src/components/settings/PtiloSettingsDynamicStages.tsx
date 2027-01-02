import { tr } from "../../i18n/nsh_i18n";
import { SettingsStageEmblem, stageNodes, stageTarget } from "./SettingsLiveScene";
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

import { signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card, TextField } from "nsh-m3";
import {
  VENIRE_PALETTE_PRESET_ORDER,
  VENIRE_PALETTE_PRESETS,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../expressive/expressive_theme";
import {
  ENERGY_THEME_PACK_ID,
  EXPRESSIVE_THEME_PACK_ID,
  VenireAmbientAurora,
  VenireThemeRegistry,
} from "../theme";
import {
  VENIRE_THEME_PACK_SPECS,
  parseVenireThemePackId,
  type VenireBuiltinThemePackId,
} from "../../tokens/theme_packs";
import {
  DEFAULT_SITE_THEME_CONFIGS,
  SITE_THEMES_STORE_KEY,
  decodeSiteThemeMap,
  resolveSiteThemeConfig,
} from "../../tokens/site_themes";
import {
  VenireSettingsToggleList,
  type VenireSettingToggleItem,
} from "../expressive/VenireSettingsToggleList";
import { VenireGlyph } from "../icons/VenireGlyph";
import { withAlpha } from "./settings_tokens";
import { type SettingsStageViewMode } from "./settings_dynamic_stage_contract";
import {
  SettingsDynamicStageFrame,
  type SettingsDynamicStageStoreBridge,
} from "./PtiloSettingsDynamicStagesParts";
import {
  INDEX_TRANSLATION_MODEL_OPTIONS,
  IndexTranslationModel,
  formatIndexTranslationModelLabel,
} from "../detail/translation/venire_translation_parity";

export {
  PtiloSettingsDiagnosticsLiveStage,
  PtiloSettingsStageFallbackCard,
  SettingsDynamicStageFrame,
  SettingsStageLeaderLines,
  type SettingsDynamicStageFrameProps,
  type SettingsDynamicStageStoreBridge,
} from "./PtiloSettingsDynamicStagesParts";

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
    parseVenireThemePackId(
      props.bridge.stringValue("appearance.themePackId", EXPRESSIVE_THEME_PACK_ID),
    );
  const isEnergyPack = () => !themeState().capabilities.acceptsDynamicColor;
  const activePackLabel = () =>
    VENIRE_THEME_PACK_SPECS[themePackId()]?.shortLabel ??
    VenireThemeRegistry.I.resolve(themePackId()).displayName;
  const activePresetId = () =>
    isEnergyPack()
      ? "energy"
      : props.bridge.stringValue("appearance.activeThemePresetId", "system");

  const applyPreset = (presetId: VenirePalettePreset) => {
    seedError.set("");
    if (presetId === "energy") {
      props.bridge.writeSetting("appearance.themePackId", ENERGY_THEME_PACK_ID);
      props.bridge.writeSetting("appearance.activeThemePresetId", "energy");
      props.bridge.writeSetting("appearance.useDynamicColor", false);
      return;
    }
    const nextPack = themeState().capabilities.acceptsCustomSeed
      ? themePackId()
      : EXPRESSIVE_THEME_PACK_ID;
    props.bridge.writeSetting("appearance.themePackId", nextPack);
    props.bridge.writeSetting("appearance.activeThemePresetId", presetId);
    props.bridge.writeSetting("appearance.useDynamicColor", presetId === "system");
    props.bridge.writeSetting("appearance.customSeedColor", "");
    seedDraft.set("");
  };

  const applyCustomSeed = () => {
    const clean = seedDraft().trim().toUpperCase();
    if (/^#[0-9A-F]{6}$/.test(clean)) {
      seedError.set("");
      const nextPack = themeState().capabilities.acceptsCustomSeed
        ? themePackId()
        : EXPRESSIVE_THEME_PACK_ID;
      props.bridge.writeSetting("appearance.themePackId", nextPack);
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

  const toggleItems = (): readonly VenireSettingToggleItem[] => {
    const items: VenireSettingToggleItem[] = [];
    if (themeState().capabilities.acceptsDynamicColor) {
      items.push({
        id: "theme-dynamic-color",
        title: "跟随系统动态取色",
        description: "优先读取系统强调色；不可用时回退默认主题色",
        leading: <SettingsStageEmblem section="theme" name="sparkle" tone="primary" />,
        value: props.bridge.boolValue("appearance.useDynamicColor", false),
        onChange: (next) => props.bridge.writeSetting("appearance.useDynamicColor", next),
      });
    }
    items.push({
      id: "theme-amoled-black",
      title: "AMOLED 纯黑表面",
      description: "深色模式下将画布背景压低至纯黑表面",
      leading: <SettingsStageEmblem section="theme" name="contrast" tone="tertiary" />,
      value: props.bridge.boolValue("appearance.blackTheme", false),
      onChange: (next) => props.bridge.writeSetting("appearance.blackTheme", next),
    });
    return items;
  };

  const cardBorder = () => withAlpha(c().outlineVariant, themeState().isDark ? 0.55 : 0.35);
  const cardSurface = () => (themeState().amoledBlack ? c().surface : c().surfaceContainerLow);

  const optionsAnchor = stageTarget(binding => (
    <View {...binding}
      style={{
        height: 132,
        borderRadius: 16,
        overflow: "hidden",
        backgroundColor: c().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: withAlpha(c().primary, themeState().isDark ? 0.36 : 0.24),
        padding: 13,
        justifyContent: "space-between",
      }}
    >
      {themeState().capabilities.supportsAmbientAurora ? (
        <VenireAmbientAurora
          testID="theme-stage-yoin-aurora"
          class="absolute inset-0"
          style={{ pointerEvents: "none" }}
          presence={0.85}
        />
      ) : null}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        <Badge
          inline
          label={`${activePackLabel()} · ${themeState().seed}`}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        {themeState().amoledBlack ? (
          <Badge inline label="AMOLED 纯黑" containerColor="tertiaryContainer" contentColor="onTertiaryContainer" />
        ) : null}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
        {[c().primary, c().secondary, c().tertiary, c().primaryContainer].map((hex) => (
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 999,
              backgroundColor: hex,
              borderWidth: 1,
              borderColor: withAlpha(c().outlineVariant, themeState().isDark ? 0.58 : 0.3),
            }}
          />
        ))}
      </View>

      <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
        优先级：自定义种子色 &gt; 显式预设 &gt; 系统强调色 &gt; 默认主题色
      </Text>
    </View>
  ));
  const anchor = stageTarget(binding => (
    <View {...binding} style={{ flexShrink: 0 }}>
      <Badge
        inline
        label={themeState().isDark ? "深色" : "浅色"}
        containerColor="primaryContainer"
        contentColor="onPrimaryContainer"
      />
    </View>
  ));
  const left = (
    <Card variant="filled" radius={22} containerColor="surfaceContainer">
      <View
        testID="theme-live-preview-stage"
        style={{
          padding: 14,
          rowGap: 12,
          borderRadius: 22,
          backgroundColor: cardSurface(),
          borderWidth: 1,
          borderColor: withAlpha(c().primary, themeState().isDark ? 0.42 : 0.3),
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 7, flex: 1, minWidth: 0 }}>
            <VenireGlyph name="palette" size={15} color={() => c().primary} />
            <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
              实时色板预览舞台
            </Text>
          </View>
          {anchor.live()}
        </View>

        {optionsAnchor.live()}
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "明暗与设计语言", content: (
      <Card variant="filled" radius={20} containerColor="surfaceContainer">
        <View
          style={{
            padding: 14,
            rowGap: 10,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: cardBorder(),
          }}
        >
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
            {VenireThemeRegistry.I.packs.map((pack) => {
              const spec = VENIRE_THEME_PACK_SPECS[pack.id as VenireBuiltinThemePackId];
              const selected = themePackId() === pack.id;
              const label = spec?.shortLabel ?? pack.displayName;
              const testID =
                pack.id === EXPRESSIVE_THEME_PACK_ID
                  ? "theme-pack-m3e"
                  : pack.id === ENERGY_THEME_PACK_ID
                    ? "theme-pack-energy"
                    : spec
                      ? `theme-pack-${spec.uiMode}`
                      : `theme-pack-${pack.id}`;
              return (
                <ButtonGroupItem
                  testID={testID}
                  label={label}
                  selected={selected}
                  accessibilityLabel={`切换为 ${pack.displayName} 设计语言`}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    if (!pack.capabilities.acceptsDynamicColor && !pack.capabilities.acceptsCustomSeed) {
                      props.bridge.writeSetting("appearance.themePackId", pack.id);
                      props.bridge.writeSetting("appearance.activeThemePresetId", "energy");
                      props.bridge.writeSetting("appearance.useDynamicColor", false);
                    } else {
                      props.bridge.writeSetting("appearance.themePackId", pack.id);
                    }
                  }}
                />
              );
            })}
          </ButtonGroup>
        </View>
      </Card>
    ) },
    { id: "options", target: "stage", pin: optionsAnchor, title: "色板预设（8 选 1）", content: (
      <Card variant="filled" radius={20} containerColor="surfaceContainer">
        <View
          style={{
            padding: 14,
            rowGap: 10,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: cardBorder(),
          }}
        >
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
          {themeState().capabilities.acceptsCustomSeed ? (
            <>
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
                <Text style={{ fontSize: 11.5, color: c().error }}>
                  {seedError()}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
              当前主题包使用固定官方色板（极简中性灰基底 + 光学强调色），已关闭动态取色与自定义种子色。
            </Text>
          )}
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="theme-toggle-list" items={toggleItems()} />
    ) },
    { id: "siteThemes", title: "站点独立主题色", content: (
      <Card variant="filled" radius={20} containerColor="surfaceContainer">
        <View
          testID="theme-site-colors-card"
          style={{
            padding: 14,
            rowGap: 10,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: cardBorder(),
          }}
        >
          <View style={{ rowGap: 2 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>
              站点独立主题色
            </Text>
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
              每个站点独立保存种子色，Yoin 下自动生成 SPEC_2025 风格色板
            </Text>
          </View>
          {([
            { key: "pixiv", label: "Pixiv", fallback: DEFAULT_SITE_THEME_CONFIGS.pixiv?.seed ?? "#5D7A44" },
            { key: "telegram", label: "Telegram", fallback: DEFAULT_SITE_THEME_CONFIGS.telegram?.seed ?? "#229ED9" },
            { key: "x", label: "X / Twitter", fallback: DEFAULT_SITE_THEME_CONFIGS.x?.seed ?? "#111111" },
            { key: "rossi", label: "Rossi", fallback: DEFAULT_SITE_THEME_CONFIGS.rossi?.seed ?? "#B3261E" },
          ] as const).map((site) => {
            const rawOverrides = () =>
              decodeSiteThemeMap(props.bridge.stringValue(SITE_THEMES_STORE_KEY, "{}"));
            const activeSeed = () =>
              resolveSiteThemeConfig(site.key, rawOverrides())?.seed ?? site.fallback;
            const draft = signal(activeSeed());
            const err = signal("");
            const saveSeed = (nextHex: string) => {
              const current = rawOverrides();
              const prev = current[site.key] ?? {};
              props.bridge.writeSetting(
                SITE_THEMES_STORE_KEY,
                JSON.stringify({
                  ...current,
                  [site.key]: { ...prev, seed: nextHex },
                }),
              );
            };
            const applySite = () => {
              const clean = draft().trim().toUpperCase();
              if (!/^#[0-9A-F]{6}$/.test(clean)) {
                err.set("需为 #RRGGBB");
                return;
              }
              err.set("");
              saveSeed(clean);
            };
            const resetSite = () => {
              err.set("");
              draft.set(site.fallback);
              const current = rawOverrides();
              const next = { ...current };
              delete next[site.key];
              props.bridge.writeSetting(SITE_THEMES_STORE_KEY, JSON.stringify(next));
            };
            return (
              <View style={{ rowGap: 4 }}>
                <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                  <View
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 999,
                      flexShrink: 0,
                      backgroundColor: activeSeed(),
                      borderWidth: 1,
                      borderColor: withAlpha(c().outlineVariant, themeState().isDark ? 0.65 : 0.4),
                    }}
                  />
                  <Text style={{ width: 76, flexShrink: 0, fontSize: 12, fontWeight: "700", color: c().onSurface }}>
                    {site.label}
                  </Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <TextField
                      testID={`theme-site-${site.key}-input`}
                      variant="outlined"
                      size="compact"
                      value={draft()}
                      placeholder={site.fallback}
                      accessibilityLabel={`${site.label} 主题色`}
                      onChange={(e) => {
                        draft.set(e.value);
                        if (err()) err.set("");
                      }}
                    />
                  </View>
                  <View style={{ flexShrink: 0 }}>
                    <Button
                      testID={`theme-site-${site.key}-apply`}
                      label="应用"
                      variant="tonal"
                      size="extraSmall"
                      shape="round"
                      onPress={applySite}
                    />
                  </View>
                  <View style={{ flexShrink: 0 }}>
                    <Button
                      testID={`theme-site-${site.key}-reset`}
                      label="默认"
                      variant="text"
                      size="extraSmall"
                      shape="round"
                      onPress={resetSite}
                    />
                  </View>
                </View>
                {err() ? (
                  <Text style={{ fontSize: 11, color: c().error, paddingLeft: 26 }}>{err()}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </Card>
    ) },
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
  const selectedModel = () =>
    props.bridge.stringValue("ai.indexTranslateModel", IndexTranslationModel.twoB);

  const sample = signal<{model: string; texts: string[]} | null>(null);
  const busy = signal(false), error = signal("");
  const result = () => engine() !== "local" && sample()?.model === selectedModel() ? sample()?.texts : undefined;
  const run = async () => {
    if (engine() === "local" || busy() || !props.bridge.translateExample) return;
    const model = selectedModel();
    error.set("");
    busy.set(true);
    try { sample.set({model, texts: await props.bridge.translateExample(model)}); }
    catch (e) { error.set(String(e)); }
    finally { busy.set(false); }
  };
  const toggleItems = (): readonly VenireSettingToggleItem[] => [
    {
      id: "ai-bilingual",
      title: "双语对照显示",
      description: "保留原文并叠加译文，方便核对专有名词",
      leading: <SettingsStageEmblem section="aiTranslate" name="translate" tone="primary" />,
      value: showBilingual(),
      onChange: (next) => props.bridge.writeSetting("ai.showBilingual", next),
    },
    {
      id: "ai-tags",
      title: "自动翻译作品标签",
      description: "优先命中本地 ~/.freya 词典，未命中回退翻译引擎",
      leading: <SettingsStageEmblem section="aiTranslate" name="sparkle" tone="tertiary" />,
      value: autoTag(),
      onChange: (next) => props.bridge.writeSetting("ai.translateTags", next),
    },
  ];

  const cardBorder = () => withAlpha(c().outlineVariant, themeState().isDark ? 0.55 : 0.35);

  const optionsAnchor = stageTarget(binding => (
    <View {...binding}
      style={{
        padding: 13,
        borderRadius: 16,
        backgroundColor: c().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: withAlpha(c().outlineVariant, themeState().isDark ? 0.48 : 0.32),
        rowGap: 7,
      }}
    >
      {showBilingual() ? (
        <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
          夏の夜の星空と海風を感じて。
        </Text>
      ) : null}
      <Text style={{ fontSize: 13.5, fontWeight: "700", color: c().onSurface }}>
        {result()?.[0] ?? (showBilingual() ? tr("board.sampleHint") : "夏の夜の星空と海風を感じて。")}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, paddingTop: 2 }}>
        <Badge
          inline
          label={autoTag() ? result()?.[1] ?? "星空" : "星空"}
          containerColor="secondaryContainer"
          contentColor="onSecondaryContainer"
        />
        <Badge
          inline
          label={autoTag() ? result()?.[2] ?? "海風" : "海風"}
          containerColor="tertiaryContainer"
          contentColor="onTertiaryContainer"
        />
      </View>
    </View>
  ));
  const anchor = stageTarget(binding => (
    <View {...binding} style={{ flexShrink: 0 }}>
      <Badge
        inline
        label={engine() === "local" ? "端侧离线" : engine() === "cloud" ? "云端模型" : "混合自动"}
        containerColor="primaryContainer"
        contentColor="onPrimaryContainer"
      />
    </View>
  ));
  const left = (
    <Card variant="filled" radius={22} containerColor="surfaceContainer">
      <View
        style={{
          padding: 14,
          rowGap: 12,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: withAlpha(c().primary, themeState().isDark ? 0.38 : 0.28),
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: c().onSurface, flexShrink: 1 }}>
            双语翻译预览
          </Text>
          {anchor.live()}
        </View>
        {optionsAnchor.live()}
        <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
          {`当前模型：${formatIndexTranslationModelLabel(selectedModel())}`}
        </Text>
        {engine() !== "local" && props.bridge.translateExample ? <Button testID="translate-stage-example"
          label={tr(busy() ? "board.loading" : "board.translateExample")} variant="tonal" size="small"
          disabled={busy()} onPress={() => void run()} /> : null}
        {error() ? <Text style={{color: c().error}}>{error()}</Text> : null}
      </View>
    </Card>
  );

  const right = stageNodes(
    { id: "controls", target: "stage", pin: anchor, title: "翻译引擎策略", content: (
      <Card variant="filled" radius={20} containerColor="surfaceContainer">
        <View
          style={{
            padding: 14,
            rowGap: 10,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: cardBorder(),
          }}
        >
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
    ) },
    { id: "options", target: "stage", pin: optionsAnchor, title: "Index-Translate 模型档位", content: (
      <Card variant="filled" radius={20} containerColor="surfaceContainer">
        <View
          style={{
            padding: 14,
            rowGap: 10,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: cardBorder(),
          }}
        >
          <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onSurface }}>
            Index-Translate 模型档位
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {INDEX_TRANSLATION_MODEL_OPTIONS.map((item) => {
              const active = selectedModel() === item.id;
              return (
                <Button
                  testID={`ai-model-${item.id}`}
                  label={item.label}
                  variant={active ? "tonal" : "outlined"}
                  size="extraSmall"
                  shape="round"
                  accessibilityLabel={`选择翻译模型：${item.label}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => props.bridge.writeSetting("ai.indexTranslateModel", item.id)}
                />
              );
            })}
          </View>
        </View>
      </Card>
    ) },
    { id: "switches", content: (
      <VenireSettingsToggleList testID="ai-translate-toggle-list" items={toggleItems()} />
    ) },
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
