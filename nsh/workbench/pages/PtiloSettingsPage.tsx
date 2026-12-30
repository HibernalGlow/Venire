import { stageActions } from "../src/settingsStageActions";
import { PinSettingMenu } from "../src/PinSettingMenu";
import { StageWorkspace, stageWorkspace } from "../../packages/venire-ui/src/components/settings/SettingsLiveScene";
import { SettingsPreviewBoard } from "../src/SettingsPreviewBoard";
import { FreyaWidgetBoard } from "../src/FreyaWidgetBoard";
import { buildPtiloSettingsBoardDefaults } from "./ptilo_settings_board";
/**
 * Standalone Ptilo Settings Page (`PtiloSettingsPage`) — migrated to `nsh-m3@0.3.3`
 * Material 3 Expressive primitives while preserving the 20 Dart settings sections,
 * Expressive Bento live-stage layouts, and `FreyaSharedStore` (`~/.freya/`) single source of truth.
 */
import { accentColor, Scroll, signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card as M3Card, Chip as M3Chip, IconButton, NavigationRail, NavigationRailItem, Slider } from "nsh-m3";
import { VenireExpressiveThemeProvider, useVenireExpressiveTheme, type VenirePalettePreset } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { getSettingsScheme, withAlpha, type SettingsScheme } from "../../packages/venire-ui/src/components/settings/settings_tokens";
import {
  SETTINGS_STAGE_SHELL_STORE_KEYS,
  SETTINGS_STAGE_VIEW_MODE_ORDER,
  SETTINGS_STAGE_VIEW_MODES,
  parseSettingsStageViewMode,
} from "../../packages/venire-ui/src/components/settings/settings_dynamic_stage_contract";
import {
  PtiloSettingsAiTranslateLiveStage,
  PtiloSettingsDiagnosticsLiveStage,
  PtiloSettingsThemeLiveStage,
  SettingsDynamicStageFrame,
  type SettingsDynamicStageStoreBridge,
} from "../../packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages";
import {
  PtiloSettingsGestureCommandsLiveStage,
  PtiloSettingsPulseHubLiveStage,
  PtiloSettingsQuickReviewLiveStage,
  PtiloSettingsReaderLiveStage,
  PtiloSettingsStackReviewLiveStage,
} from "../../packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2";
import {
  PtiloSettingsAboutLiveStage,
  PtiloSettingsBackupLiveStage,
  PtiloSettingsBooruSourcesLiveStage,
  PtiloSettingsBrowseLiveStage,
  PtiloSettingsMuteLiveStage,
} from "../../packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3";
import {
  VenireSettingSearchBar,
  VenireSettingSearchEngine,
  type VenireSettingSearchCategory,
} from "../../packages/venire-ui/src/components/settings/settings_kit_search_parity";
import { VenireDiagnosticsCenterView } from "../src/flutter_parity/venire_diagnostics_widgets";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  PTILO_SETTINGS_SECTIONS,
  SECTION_BY_ID,
  cardBg,
  clampInt,
  paneBg,
  railBg,
  resolveAccent,
  resolveSectionBg,
  sliderNumber,
  type PtiloSettingSectionId,
  type PtiloSettingSectionSpec,
  type PtiloSettingsPageProps,
  type SettingsLayoutViewMode,
  type SettingsSectionRenderCtx,
} from "./ptilo_settings_page_shared";
import {
  BentoCardVisual,
  renderAppearanceSection,
  renderCardsSection,
  renderDownloadSection,
  renderFushiMediaSection,
  renderNavigationSection,
  renderNetworkSection,
  renderPermissionsSection,
} from "./ptilo_settings_page_visuals";
import {
  RossiCloudSyncSettingsPanel,
  RossiOperationBindingSettingsPanel,
} from "./rossi/RossiSettingsPanels";

export {
  PTILO_SETTINGS_SECTIONS,
  type PtiloSettingSectionId,
  type PtiloSettingSectionSpec,
  type PtiloSettingsPageProps,
  type SettingsLayoutViewMode,
};

const SETTINGS_SEARCH_CATEGORIES: readonly VenireSettingSearchCategory<PtiloSettingSectionId>[] =
  PTILO_SETTINGS_SECTIONS.map((s) => ({
    id: s.id,
    title: s.title,
    subtitle: s.subtitle,
    icon: s.badge,
    keywords: s.keywords,
  }));

function createViewport(initial?: PtiloSettingSectionId) {
  return {
    selectedSection: signal<PtiloSettingSectionId>(initial ?? "appearance"),
    showDetailOnCompact: signal(Boolean(initial)),
    workspace: stageWorkspace(input => <SettingsPreviewBoard section={input.section} nodes={input.nodes} />),
  };
}

// The shell's theme provider can remount the whole page on a settings write.
// Retain only navigation and camera state for the current workspace. Explicit
// deep links own a separate viewport and must still open their requested pane.
const viewports = new WeakMap<PtiloSettingsPageProps["store"], {
  workspaceId: string;
  viewport: ReturnType<typeof createViewport>;
}>();

function pageViewport(props: PtiloSettingsPageProps) {
  if (props.initialSection) return createViewport(props.initialSection);
  const workspaceId = props.store.activeWorkspaceId();
  const last = viewports.get(props.store);
  if (last && last.workspaceId === workspaceId) return last.viewport;
  const viewport = createViewport();
  viewports.set(props.store, { workspaceId, viewport });
  return viewport;
}

function paneState({ selectedSection, showDetailOnCompact }: ReturnType<typeof createViewport>) {
  const searchQuery = signal("");
  const showDiagnosticsCenter = signal(false);
  const mediaUrlInput = signal("");
  const playingSource = signal("");
  const lastWriteError = signal<string | null>(null);
  return { selectedSection, showDetailOnCompact, searchQuery, showDiagnosticsCenter, mediaUrlInput, playingSource, lastWriteError };
}

function PtiloSettingsPageInner(props: PtiloSettingsPageProps & { pane: ReturnType<typeof paneState> }) {
  const store = props.store;
  const themeState = useVenireExpressiveTheme();
  const tc = () => themeState().colors;
  const viewportWidth = signal(props.compact ? 390 : 1280);
  const isCompact = () => props.compact ?? viewportWidth() < 640;
  const isTablet = () => !isCompact() && viewportWidth() < 1080;
  const { selectedSection, showDetailOnCompact, searchQuery, showDiagnosticsCenter, mediaUrlInput, playingSource, lastWriteError } = props.pane;
  const scheme = (): SettingsScheme => {
    const base = getSettingsScheme(store.isDark(), store.uiThemeStyle());
    const c = tc();
    return { ...base, primary: c.primary, primaryContainer: c.primaryContainer, onPrimaryContainer: c.onPrimaryContainer, surface: c.surface, surfaceContainerLow: c.surfaceContainerLow, surfaceContainer: c.surfaceContainer, surfaceContainerHigh: c.surfaceContainerHigh, onSurface: c.onSurface, onSurfaceVariant: c.onSurfaceVariant, outlineVariant: c.outlineVariant };
  };
  const collapsed = () => store.boolValue(SETTINGS_STAGE_SHELL_STORE_KEYS.bentoCollapsed.key, SETTINGS_STAGE_SHELL_STORE_KEYS.bentoCollapsed.defaultValue);
  const viewMode = (): SettingsLayoutViewMode =>
    parseSettingsStageViewMode(
      store.stringValue(
        SETTINGS_STAGE_SHELL_STORE_KEYS.layoutViewMode.key,
        SETTINGS_STAGE_SHELL_STORE_KEYS.layoutViewMode.defaultValue,
      ),
    );
  const writeSetting = (key: string, value: unknown) => {
    lastWriteError.set(null);
    void store.setSettingValue(key, value).catch((err) => {
      lastWriteError.set(err instanceof Error ? err.message : String(err));
    });
  };
  const toggleBool = (key: string, fallback = false) => writeSetting(key, !store.boolValue(key, fallback));
  const stageBridge: SettingsDynamicStageStoreBridge = {
    ...stageActions(),
    stringValue: (key, fallback) => store.stringValue(key, fallback),
    boolValue: (key, fallback) => store.boolValue(key, fallback),
    numberValue: (key, fallback) => store.numberValue(key, fallback),
    writeSetting,
    toggleBool,
  };
  const stepNumber = (key: string, fallback: number, delta: number, min: number, max: number) =>
    writeSetting(key, clampInt(store.numberValue(key, fallback) + delta, min, max));
  const selectSection = (id: PtiloSettingSectionId) => {
    if (id !== "fushiMedia") playingSource.set("");
    selectedSection.set(id);
    if (isCompact()) showDetailOnCompact.set(true);
  };
  const toggleDiagnosticsCenter = () => {
    const next = !showDiagnosticsCenter();
    showDiagnosticsCenter.set(next);
    if (next && isCompact()) showDetailOnCompact.set(true);
  };
  const searchHits = () => {
    const q = searchQuery().trim();
    if (!q) return [];
    return VenireSettingSearchEngine.search({
      query: q,
      categories: SETTINGS_SEARCH_CATEGORIES,
    });
  };
  const filteredSections = () => {
    const q = searchQuery().trim();
    if (!q) return PTILO_SETTINGS_SECTIONS;
    const seen = new Set<PtiloSettingSectionId>();
    const matched: PtiloSettingSectionSpec[] = [];
    for (const hit of searchHits()) {
      if (seen.has(hit.categoryId)) continue;
      seen.add(hit.categoryId);
      const spec = SECTION_BY_ID[hit.categoryId];
      if (spec) matched.push(spec);
    }
    return matched;
  };

  // --- nsh-m3 control wrappers (preserving Venire testIDs & store semantics) ---
  const Pill = (opt: { label: string; active: boolean; onPress: () => void; testID?: string }) => (
    <Button testID={opt.testID} label={opt.label} accessibilityLabel={opt.active ? `${opt.label}，已选中` : opt.label} accessibilityState={{ selected: opt.active }} variant={opt.active ? "tonal" : "outlined"} size="extraSmall" shape="round" leadingIcon={opt.active ? <VenireGlyph name="check" size={12} color={() => scheme().primary} /> : undefined} onPress={opt.onPress} />
  );

  const Chip = (opt: { label: string; active: boolean; onPress: () => void; testID?: string; glyph?: VenireGlyphName }) => (
    <M3Chip testID={opt.testID} variant="filter" label={opt.label} accessibilityLabel={opt.active ? `${opt.label}，已选中` : opt.label} accessibilityState={{ selected: opt.active }} selected={opt.active} leadingIcon={opt.glyph ? <VenireGlyph name={opt.glyph} size={12} color={() => (opt.active ? scheme().primary : scheme().onSurfaceVariant)} /> : undefined} onPress={opt.onPress} />
  );

  const Stepper = (opt: { label: string; valueText: string; value: number; min: number; max: number; step: number; onValue: (n: number) => void; onDec: () => void; onInc: () => void; testID?: string }) => {
    const sc = scheme();
    return (
      <View style={{ rowGap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
          <View style={{ flexShrink: 0 }} accessibilityState={{ disabled: opt.value <= opt.min }}>
            <IconButton testID={opt.testID ? `${opt.testID}-dec` : undefined} accessibilityLabel={`减少${opt.label}，当前 ${opt.valueText}`} variant="tonal" size="extraSmall" shape="round" onPress={opt.onDec}><Text style={{ fontSize: 13, fontWeight: "700", color: sc.onSurface }}>−</Text></IconButton>
          </View>
          <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 6, paddingHorizontal: 4 }}>
            <Text style={{ flex: 1, minWidth: 0, fontSize: 11.5, fontWeight: "600", color: sc.onSurfaceVariant }}>{opt.label}</Text>
            <Text testID={opt.testID ? `${opt.testID}-val` : undefined} style={{ flexShrink: 0, fontSize: 11.5, fontWeight: "800", color: sc.onSurface }}>{opt.valueText}</Text>
          </View>
          <View style={{ flexShrink: 0 }} accessibilityState={{ disabled: opt.value >= opt.max }}>
            <IconButton testID={opt.testID ? `${opt.testID}-inc` : undefined} accessibilityLabel={`增加${opt.label}，当前 ${opt.valueText}`} variant="tonal" size="extraSmall" shape="round" onPress={opt.onInc}><Text style={{ fontSize: 13, fontWeight: "700", color: sc.onSurface }}>+</Text></IconButton>
          </View>
        </View>
        <Slider value={clampInt(opt.value, opt.min, opt.max)} min={opt.min} max={opt.max} step={opt.step} size="extraSmall" valueIndicator accessibilityLabel={`${opt.label}，当前 ${opt.valueText}`} onChange={(e) => opt.onValue(clampInt(sliderNumber(e.value), opt.min, opt.max))} />
      </View>
    );
  };

  const Card = (opt: { pin?: string; glyph: VenireGlyphName; title: string; subtitle?: string; accent?: string; badge?: string; raised?: boolean; children: any }) => {
    const sc = scheme();
    const tint = opt.accent ?? sc.primary;
    const heading = (
      <View style={{ flexShrink: 1, flexGrow: 1, minWidth: 0, flexDirection: "row", alignItems: "center", columnGap: 8 }}>
        <View style={{ width: 24, height: 24, flexShrink: 0, borderRadius: 8, backgroundColor: withAlpha(tint, sc.isDark ? 0.2 : 0.14), alignItems: "center", justifyContent: "center" }}>
          <VenireGlyph name={opt.glyph} size={13.5} color={() => tint} />
        </View>
        <Text style={{ flex: 1, minWidth: 0, fontSize: 12.5, fontWeight: "800", color: sc.onSurface }}>{opt.title}</Text>
        {opt.badge ? <View style={{ flexShrink: 0 }}><Badge inline label={opt.badge} containerColor="primaryContainer" contentColor="onPrimaryContainer" /></View> : null}
      </View>
    );
    return (
      <M3Card variant="filled" radius={18} containerColor={opt.raised ? "surfaceContainerHigh" : "surfaceContainer"}>
        <View style={{ padding: 12, rowGap: 7, borderWidth: 1, borderRadius: 18, borderColor: withAlpha(tint, sc.isDark ? 0.24 : 0.2) }}>
          {opt.pin ? <PinSettingMenu only={opt.pin} heading={heading} /> : heading}
          {opt.children}
          {opt.subtitle ? <Text style={{ fontSize: 10.5, lineHeight: 14, color: sc.onSurfaceVariant }}>{opt.subtitle}</Text> : null}
        </View>
      </M3Card>
    );
  };

  const TwoColStage = (variant: "appearance" | "cards" | "network" | "download" | "navigation" | "permissions" | "fushiMedia", left: any, right: any) => (
    <SettingsDynamicStageFrame mode={viewMode} compact={isCompact()} variant={variant} left={left} right={right} />
  );

  const sectionCtx: SettingsSectionRenderCtx = {
    previewArtwork: () => props.previewArtwork,
    store,
    scheme,
    tc,
    writeSetting,
    toggleBool,
    stepNumber,
    selectSection,
    setLastWriteError: (err) => lastWriteError.set(err),
    mediaUrlInput, playingSource,
    setPlayingSource: v => playingSource.set(v),
    setMediaUrlInput: (v) => mediaUrlInput.set(v),
    onOpenTopBarCustomizer: props.onOpenTopBarCustomizer,
    Pill,
    Chip,
    Stepper,
    Card,
    TwoColStage,
  };

  const renderDetailBody = () => {
    const id = selectedSection();
    switch (id) {
      case "appearance": return renderAppearanceSection(sectionCtx);
      case "cards": return renderCardsSection(sectionCtx);
      case "network": return renderNetworkSection(sectionCtx);
      case "download": return renderDownloadSection(sectionCtx);
      case "fushiMedia": return renderFushiMediaSection(sectionCtx);
      case "navigation": return renderNavigationSection(sectionCtx);
      case "permissions": return renderPermissionsSection(sectionCtx);
      case "theme": return <PtiloSettingsThemeLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "aiTranslate": return <PtiloSettingsAiTranslateLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "diagnostics": return <PtiloSettingsDiagnosticsLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "reader": return (
        <View class="flex-col" style={{ rowGap: 16 }}>
          <PtiloSettingsReaderLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />
          <RossiOperationBindingSettingsPanel />
        </View>
      );
      case "quickReview": return <PtiloSettingsQuickReviewLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "stackReview": return <PtiloSettingsStackReviewLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "pulseHub": return <PtiloSettingsPulseHubLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "gestureCommands": return <PtiloSettingsGestureCommandsLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "browse": return <PtiloSettingsBrowseLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "mute": return <PtiloSettingsMuteLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "booruSources": return <PtiloSettingsBooruSourcesLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
      case "backup": return (
        <View class="flex-col" style={{ rowGap: 16 }}>
          <PtiloSettingsBackupLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />
          <RossiCloudSyncSettingsPanel />
        </View>
      );
      case "about": return <PtiloSettingsAboutLiveStage bridge={stageBridge} mode={viewMode} compact={isCompact()} />;
    }
  };

  // --- Navigation chrome ---
  const renderBentoHome = (mobile: boolean) => {
    const sc = scheme();
    const list = filteredSections();
    return (
      <View style={{ flex: 1, backgroundColor: railBg(sc) }}>
        <View style={{ paddingHorizontal: 12, paddingTop: mobile ? 10 : 14, paddingBottom: 8, rowGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
            <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              {mobile && (props.onBack || props.onDismiss || props.onCancel || props.onBackPress) ? (
                <View style={{ flexShrink: 0 }}>
                  <IconButton
                    testID="settings-home-back"
                    accessibilityLabel="返回"
                    variant="tonal"
                    size="extraSmall"
                    shape="round"
                    onPress={() => {
                      if (props.onBackPress?.()) return;
                      props.onBack?.();
                      props.onDismiss?.();
                      props.onCancel?.();
                    }}
                  >
                    <VenireGlyph name="arrowBack" size={15} color={() => sc.onSurface} />
                  </IconButton>
                </View>
              ) : null}
              <View style={{ width: 28, height: 28, flexShrink: 0, borderRadius: 9, backgroundColor: withAlpha(sc.primary, sc.isDark ? 0.24 : 0.16), alignItems: "center", justifyContent: "center" }}>
                <VenireGlyph name="settings" size={15} color={() => sc.primary} />
              </View>
              <Text testID="settings-home-title" style={{ flex: 1, minWidth: 0, fontSize: 20, fontWeight: "800", color: sc.onSurface }}>{tr("common.settings")}</Text>
            </View>
            {!mobile ? (
              <View style={{ flexShrink: 0 }} accessibilityState={{ expanded: true }}>
                <IconButton testID="settings-bento-collapse" accessibilityLabel="收起侧栏" variant="tonal" size="extraSmall" shape="square" onPress={() => writeSetting("settings.bentoCollapsed", true)}>
                  <VenireGlyph name="sidebar" size={14} color={() => sc.onSurfaceVariant} />
                </IconButton>
              </View>
            ) : null}
          </View>
          <VenireSettingSearchBar
            testID="settings-search-input"
            query={searchQuery()}
            hintText="搜索设置：主题、画框、WebDAV、手势"
            clearTooltip="清空设置搜索关键词"
            isDark={sc.isDark}
            onChanged={(v) => searchQuery.set(v)}
            onClear={() => searchQuery.set("")}
          />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
            <Text style={{ fontSize: 10.5, color: sc.onSurfaceVariant }}>
              {searchQuery().trim() ? `匹配 ${list.length} 项设置` : `共 ${PTILO_SETTINGS_SECTIONS.length} 项设置`}
            </Text>
            <View
              role="button"
              testID="settings-home-diagnostics-toggle"
              accessibilityLabel={showDiagnosticsCenter() ? "收起调试与性能诊断中心" : "展开调试与性能诊断中心"}
              accessibilityState={{ expanded: showDiagnosticsCenter() }}
              onPress={toggleDiagnosticsCenter}
              style={{ flexDirection: "row", alignItems: "center", columnGap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: showDiagnosticsCenter() ? sc.primaryContainer : sc.surfaceContainerHigh }}
            >
              <VenireGlyph name="bug" size={12} color={() => (showDiagnosticsCenter() ? sc.onPrimaryContainer : sc.onSurfaceVariant)} />
              <Text style={{ fontSize: 10.5, fontWeight: "700", color: showDiagnosticsCenter() ? sc.onPrimaryContainer : sc.onSurfaceVariant }}>
                {showDiagnosticsCenter() ? "收起诊断" : "诊断中心"}
              </Text>
            </View>
          </View>
        </View>
        <Scroll class="flex-1">
          {(() => {
            const tile = (sec: PtiloSettingSectionSpec, w: "100%" | "48%" | "47%", hero = false) => {
              const active = !mobile && selectedSection() === sec.id;
              const secAccent = resolveAccent(sec.accent, tc());
              return (
                <View role="button" testID={`settings-nav-${sec.id}`} accessibilityLabel={`${sec.title}，${sec.subtitle}${active ? "，当前选中" : ""}`} accessibilityState={{ selected: active }} onPress={() => selectSection(sec.id)} style={{ width: w, height: w === "100%" ? "100%" : undefined, minWidth: 0, padding: 10, borderRadius: 20, backgroundColor: sc.isDark ? resolveSectionBg(sec.cardBg, tc()) : cardBg(sc), borderWidth: active ? 1.5 : 1, borderColor: active ? withAlpha(secAccent, sc.isDark ? 0.78 : 0.65) : withAlpha(sc.outlineVariant, sc.isDark ? 0.32 : 0.42), rowGap: hero ? 8 : 6, justifyContent: "space-between" }}>
                  <BentoCardVisual section={sec} isDark={sc.isDark} colors={tc()} heroTall={hero} />
                  <View style={{ rowGap: 1, minWidth: 0 }}>
                    <Text style={{ fontSize: hero ? 14.5 : 13.5, fontWeight: "800", color: sc.onSurface }}>{sec.title}</Text>
                    <Text style={{ fontSize: 10, color: sc.onSurfaceVariant }}>{sec.subtitle}</Text>
                  </View>
                </View>
              );
            };
            if (!searchQuery().trim()) {
              return (
                <View style={{ paddingHorizontal: 10, paddingBottom: 20 }}>
                  <FreyaWidgetBoard boardKey="settings.home" title={tr("common.settings")} cellHeight={50} fixedCells
                    defaults={buildPtiloSettingsBoardDefaults(PTILO_SETTINGS_SECTIONS)}
                    titleFor={id => SECTION_BY_ID[id as PtiloSettingSectionId]?.title ?? id}
                    render={scope => {
                      const sec = SECTION_BY_ID[scope.id as PtiloSettingSectionId];
                      return sec ? tile(sec, "100%", scope.effectiveSpan.rows > 1) : null;
                    }} />
                </View>
              );
            }
            if (list.length === 0) {
              return (
                <View
                  testID="settings-search-empty"
                  accessibilityLabel={`未找到匹配“${searchQuery().trim()}”的设置项`}
                  style={{ marginHorizontal: 12, marginTop: 12, padding: 18, borderRadius: 18, backgroundColor: cardBg(sc), borderWidth: 1, borderColor: withAlpha(sc.outlineVariant, 0.4), alignItems: "center", rowGap: 8 }}
                >
                  <VenireGlyph name="search" size={20} color={() => sc.onSurfaceVariant} />
                  <Text style={{ fontSize: 13, fontWeight: "700", color: sc.onSurface }}>未找到匹配的设置项</Text>
                  <Text style={{ fontSize: 11, color: sc.onSurfaceVariant }}>可尝试其他关键词，或清空搜索查看全部设置。</Text>
                  <Button testID="settings-search-clear-btn" label="清空搜索" accessibilityLabel="清空设置搜索关键词" variant="tonal" size="extraSmall" shape="round" onPress={() => searchQuery.set("")} />
                </View>
              );
            }
            return (
              <View style={{ paddingHorizontal: 10, paddingBottom: 20, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {list.map((sec) => tile(sec, mobile ? "48%" : "47%"))}
              </View>
            );
          })()}
        </Scroll>
      </View>
    );
  };

  const renderCollapsedRail = () => {
    const sc = scheme();
    return (
      <NavigationRail expanded={false} arrangement="top" containerColor="surfaceContainerLow" accessibilityLabel="设置分类导航" header={<View accessibilityState={{ expanded: false }}><IconButton testID="settings-bento-expand" accessibilityLabel="展开设置首页" variant="tonal" size="small" shape="square" onPress={() => writeSetting("settings.bentoCollapsed", false)}><VenireGlyph name="sidebar" size={16} color={() => sc.onSurface} /></IconButton></View>}>
        <Scroll class="flex-1">
          {PTILO_SETTINGS_SECTIONS.map((sec) => {
            const active = selectedSection() === sec.id;
            return (
              <NavigationRailItem testID={`settings-rail-${sec.id}`} label={sec.title} accessibilityLabel={`${sec.title}，${sec.subtitle}${active ? "，当前选中" : ""}`} accessibilityState={{ selected: active }} selected={active} icon={<VenireGlyph name={sec.glyph} size={17} color={() => (active ? sc.onPrimaryContainer : sc.onSurfaceVariant)} />} onPress={() => selectSection(sec.id)} />
            );
          })}
        </Scroll>
      </NavigationRail>
    );
  };

  const renderDetailPane = (showBack: boolean) => {
    const sc = scheme();
    const spec = SECTION_BY_ID[selectedSection()];
    const vm = viewMode();
    return (
      <View style={{ flex: 1, backgroundColor: paneBg(sc) }}>
        <View style={{ paddingHorizontal: showBack ? 14 : 22, paddingTop: showBack ? 12 : 16, paddingBottom: 8, rowGap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <View style={{ flex: 1, minWidth: 152, flexDirection: "row", alignItems: "center", columnGap: 10 }}>
              {showBack ? (
                <View style={{ flexShrink: 0 }}>
                  <IconButton testID="settings-detail-back" accessibilityLabel="返回设置列表" variant="tonal" size="extraSmall" shape="round" onPress={() => showDetailOnCompact.set(false)}>
                    <VenireGlyph name="arrowBack" size={16} color={() => sc.onSurface} />
                  </IconButton>
                </View>
              ) : null}
              <View style={{ flex: 1, minWidth: 0, rowGap: 1 }}>
                <Text style={{ fontSize: showBack ? 19 : 23, fontWeight: "800", color: sc.onSurface }}>{spec.headerTitle ?? spec.title}</Text>
                <Text style={{ fontSize: 11, color: sc.onSurfaceVariant }}>{spec.subtitle}</Text>
              </View>
            </View>
            {!showBack ? (
              <View style={{ flexDirection: "row", flexShrink: 0, alignItems: "center", columnGap: 6 }}>
                {props.onOpenTopBarCustomizer ? (
                  <Pill testID="settings-header-customize-layout" label="定制布局" active={false} onPress={props.onOpenTopBarCustomizer} />
                ) : null}
                <Pill testID="settings-header-diagnostics-toggle" label={showDiagnosticsCenter() ? "收起诊断" : "诊断中心"} active={showDiagnosticsCenter()} onPress={toggleDiagnosticsCenter} />
                <Pill testID="settings-header-shape-morph" label="换形" active={store.boolValue("appearance.shapeMorphEnabled", true)} onPress={() => toggleBool("appearance.shapeMorphEnabled", true)} />

              </View>
            ) : null}
          </View>
          <View class="flex-row flex-wrap gap-[8px] items-start">
          <ButtonGroup variant="connected" size="extraSmall" accessibilityLabel={tr("board.detail")}>
            {SETTINGS_STAGE_VIEW_MODE_ORDER.map((m) => {
              const modeSelected = vm === m;
              const modeLabel = tr("board." + m);
              return (
                <ButtonGroupItem
                  testID={`settings-view-mode-${m}`}
                  label={modeLabel}
                  accessibilityLabel={modeLabel}
                  accessibilityState={{ selected: modeSelected }}
                  selected={modeSelected}
                  onPress={() => { if (!modeSelected) writeSetting(SETTINGS_STAGE_SHELL_STORE_KEYS.layoutViewMode.key, m); }}
                />
              );
            })}
          </ButtonGroup>
          <PinSettingMenu />
          </View>
          {lastWriteError() ? (
            <View
              testID="settings-write-error-banner"
              accessibilityLabel={`设置写入失败：${lastWriteError()}，请重试或忽略`}
              accessibilityState={{ expanded: true }}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8, backgroundColor: withAlpha(sc.error, sc.isDark ? 0.18 : 0.12), borderWidth: 1, borderColor: withAlpha(sc.error, sc.isDark ? 0.42 : 0.3), paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10 }}
            >
              <Text style={{ flex: 1, minWidth: 0, fontSize: 11, color: sc.error }}>{`写入失败：${lastWriteError()}，请重试或稍后再试。`}</Text>
              <View style={{ flexShrink: 0 }}>
                <Button testID="settings-write-error-dismiss" label="知道了" accessibilityLabel="关闭写入失败提示" variant="text" size="extraSmall" onPress={() => lastWriteError.set(null)} />
              </View>
            </View>
          ) : null}
        </View>
        <Scroll class="flex-1" testID="settings-detail-scroll">
          <View style={{ paddingHorizontal: showBack ? 14 : 22, paddingBottom: 24, rowGap: 10 }}>
            {showDiagnosticsCenter() ? (
              <View
                testID="settings-diagnostics-center-panel"
                style={{
                  height: showBack ? 420 : 460,
                  borderRadius: 20,
                  overflow: "hidden",
                  borderWidth: 1,
                  borderColor: withAlpha(sc.outlineVariant, sc.isDark ? 0.42 : 0.5),
                  backgroundColor: sc.surfaceContainerLow,
                }}
              >
                <VenireDiagnosticsCenterView appName="Ptilo" onBack={() => showDiagnosticsCenter.set(false)} />
              </View>
            ) : null}
            {renderDetailBody()}
          </View>
        </Scroll>
      </View>
    );
  };

  return (
    <View
      testID={props.testID ?? "ptilo-settings-page"}
      style={{ flex: 1, flexDirection: isCompact() ? "column" : "row", backgroundColor: tc().surface }}
      onLayout={(e) => {
        if (props.compact === undefined && e.bounds.size.width > 0 && Math.abs(e.bounds.size.width - viewportWidth()) > 4) {
          viewportWidth.set(e.bounds.size.width);
        }
      }}
    >
      {isCompact()
        ? (showDetailOnCompact() ? renderDetailPane(true) : renderBentoHome(true))
        : (
          <View style={{ flex: 1, flexDirection: "row" }}>
            {collapsed() ? renderCollapsedRail() : <View style={{ width: isTablet() ? 316 : 372, height: "100%" }}>{renderBentoHome(false)}</View>}
            {renderDetailPane(false)}
          </View>
        )}
    </View>
  );
}

export function PtiloSettingsPage(props: PtiloSettingsPageProps) {
  const viewport = pageViewport(props);
  const pane = paneState(viewport);
  const cfg = () => props.store.resolveThemeSeedConfig(accentColor());
  return (
    <VenireExpressiveThemeProvider
      preset={cfg().preset as VenirePalettePreset}
      customSeedColor={cfg().customSeedColor}
      amoledBlack={cfg().amoledBlack}
      appearanceOverride={cfg().isDark ? "dark" : "light"}
      containerColor="surface"
    >
      <StageWorkspace.Provider value={viewport.workspace}>
        <PtiloSettingsPageInner {...props} pane={pane} />
      </StageWorkspace.Provider>
    </VenireExpressiveThemeProvider>
  );
}
