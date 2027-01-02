import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { SystemMaterialSettings } from "./SystemMaterialSettings";
import { supportsSidebarMaterial } from "../src/sidebarMaterial";
import { SiteScroll, SiteTitle } from "../src/MobileSiteChrome";
import { stageActions } from "../src/settingsStageActions";
import { PinSettingMenu } from "../src/PinSettingMenu";
import { SettingsStageEmblem, StageWorkspace, stageWorkspace } from "../../packages/venire-ui/src/components/settings/SettingsLiveScene";
import { SettingsPreviewBoard } from "../src/SettingsPreviewBoard";
import { PtiloPageBadge } from "../../packages/site-shell/src/shell/ptilo_page_badge";
import { SettingsBrandActions, SettingsHome, SettingsRail, SettingsSidebarOrder } from "./ptilo_settings_navigation";
/**
 * Standalone Ptilo Settings Page (`PtiloSettingsPage`) — migrated to `nsh-m3@0.3.3`
 * Material 3 Expressive primitives while preserving the 20 Dart settings sections,
 * Expressive Bento live-stage layouts, and `FreyaSharedStore` (`~/.freya/`) single source of truth.
 */
import { configureVenireLayoutSpring, useVenireMotion } from "../../packages/venire-ui/src/components/expressive/expressive_motion";
import { accentColor, signal, Text, View } from "nsh";
import { Badge, Button, ButtonGroup, ButtonGroupItem, Card as M3Card, Chip as M3Chip, IconButton, Slider } from "nsh-m3";
import { VenireExpressiveThemeProvider, useVenireExpressiveTheme, type VenirePalettePreset } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { getSettingsScheme, withAlpha, type SettingsScheme } from "../../packages/venire-ui/src/components/settings/settings_tokens";
import {
  SETTINGS_STAGE_SHELL_STORE_KEYS,
  SETTINGS_STAGE_VIEW_MODE_ORDER,
  parseSettingsStageViewMode,
} from "../../packages/venire-ui/src/components/settings/settings_dynamic_stage_contract";
import {
  PtiloSettingsAiTranslateLiveStage,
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
  VenireSettingSearchResultsList,
  type VenireSettingSearchCategory,
} from "../../packages/venire-ui/src/components/settings/settings_kit_search_parity";
import { canReloadDesktop } from "../src/devReload";
import { SettingsDiagnostics } from "./ptilo_settings_diagnostics";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  PTILO_SETTINGS_SECTIONS,
  SECTION_BY_ID,
  clampInt,
  paneBg,
  railBg,
  sliderNumber,
  type PtiloSettingSectionId,
  type PtiloSettingSectionSpec,
  type PtiloSettingsPageProps,
  type SettingsLayoutViewMode,
  type SettingsSectionRenderCtx,
} from "./ptilo_settings_page_shared";
import {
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
import { syncRossiNetworkFromSettingsStore } from "../src/rossiSyncState";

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
    keywords: s.id === "diagnostics" && canReloadDesktop()
      ? [...s.keywords, "tsx", "reload", "重载", "重新加载", "热更新"]
      : s.keywords,
  }));

function createViewport(initial?: PtiloSettingSectionId) {
  return {
    selectedSection: signal<PtiloSettingSectionId>(initial ?? "cards"),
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
  const showSidebarOrder = signal(false);
  const mediaUrlInput = signal("");
  const playingSource = signal("");
  const lastWriteError = signal<string | null>(null);
  return { selectedSection, showDetailOnCompact, searchQuery, showSidebarOrder, mediaUrlInput, playingSource, lastWriteError };
}

function PtiloSettingsPageInner(props: PtiloSettingsPageProps & { pane: ReturnType<typeof paneState> }) {
  const material = SystemMaterial();
  const store = props.store;
  const themeState = useVenireExpressiveTheme();
  const tc = () => themeState().colors;
  const viewportWidth = signal(props.compact ? 390 : 1280);
  const isCompact = () => props.compact ?? viewportWidth() < 640;
  const isTablet = () => !isCompact() && viewportWidth() < 1080;
  const { selectedSection, showDetailOnCompact, searchQuery, showSidebarOrder, mediaUrlInput, playingSource, lastWriteError } = props.pane;
  const scheme = (): SettingsScheme => {
    const base = getSettingsScheme(store.isDark(), store.uiThemeStyle());
    const c = tc();
    return { ...base, primary: c.primary, primaryContainer: c.primaryContainer, onPrimaryContainer: c.onPrimaryContainer, surface: c.surface, surfaceContainerLow: c.surfaceContainerLow, surfaceContainer: c.surfaceContainer, surfaceContainerHigh: c.surfaceContainerHigh, onSurface: c.onSurface, onSurfaceVariant: c.onSurfaceVariant, outlineVariant: c.outlineVariant };
  };
  const workspace = StageWorkspace();
  const motion = useVenireMotion();
  const collapse = () => {
    configureVenireLayoutSpring("navWorkspace", motion().tier,
      motion().systemReducedMotion || store.boolValue("appearance.reducedMotion", false));
    writeSetting(SETTINGS_STAGE_SHELL_STORE_KEYS.bentoCollapsed.key, true);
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
    void store.setSettingValue(key, value).then(() => {
      if (key.startsWith("network.")) syncRossiNetworkFromSettingsStore(store);
    }).catch((err) => {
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
  const searchHits = () => {
    const q = searchQuery().trim();
    if (!q) return [];
    return VenireSettingSearchEngine.search({
      query: q,
      categories: SETTINGS_SEARCH_CATEGORIES,
    });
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
        <SettingsStageEmblem section={selectedSection()} name={opt.glyph} seedKey={opt.pin ?? opt.title} />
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
    onOpenNavCustomizer: props.onOpenNavCustomizer,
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
      case "diagnostics": return null; // The center owns its header and scroll container.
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
    return (
      <View style={{ flex: 1, backgroundColor: material.content(railBg(sc)) }}>
        <SiteTitle>
          <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8, rowGap: 10 }}>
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
                <PtiloPageBadge pageId="settings" size={26} />
                <Text testID="settings-home-title" style={{ flex: 1, minWidth: 0, fontSize: 28, fontWeight: "800", color: sc.onSurface }}>{tr("common.settings")}</Text>
              </View>
              {mobile ? <SettingsBrandActions store={store} account={props.account}
                onOpenProfile={props.onOpenProfile} onOpenWorkspaces={props.onOpenWorkspaces}
                onOpenTopBarCustomizer={props.onOpenTopBarCustomizer} /> : (
                <View style={{ flexShrink: 0 }} accessibilityState={{ expanded: true }}>
                  <IconButton testID="settings-bento-collapse" accessibilityLabel={tr("sidebar.collapse_rail")} variant="text" size="small" shape="round" onPress={collapse}>
                    <VenireGlyph name="sidebar" size={20} color={() => sc.onSurfaceVariant} />
                  </IconButton>
                </View>
              )}
            </View>
            <VenireSettingSearchBar
              testID="settings-search-input"
              query={searchQuery()}
              hintText={tr("settings.search_hint")}
              clearTooltip={tr("settings.search_clear")}
              isDark={sc.isDark}
              onChanged={searchQuery.set}
              onSubmitted={() => {
                const hit = searchHits()[0];
                if (hit) selectSection(hit.categoryId);
              }}
            />
          </View>
        </SiteTitle>
        {searchQuery().trim() ? (
          <VenireSettingSearchResultsList testID="settings-search-results" hits={searchHits()}
            isDark={sc.isDark} emptyText={tr("settings.search_empty")}
            onSelectHit={hit => selectSection(hit.categoryId)} />
        ) : (
          <SiteScroll class="flex-1" testID="settings-bento-home">
            <SettingsHome store={store} selected={selectedSection} mobile={mobile} select={selectSection} />
          </SiteScroll>
        )}
      </View>
    );
  };

  const renderDetailPane = (showBack: boolean) => {
    const sc = scheme();
    const spec = SECTION_BY_ID[selectedSection()];
    if (spec.id === "diagnostics") {
      return <View style={{ flex: 1, minWidth: 0, backgroundColor: material.content(paneBg(sc)) }}>
        <SettingsDiagnostics store={store} write={writeSetting} rpc={props.diagnosticsRpc}
          onBack={showBack ? () => showDetailOnCompact.set(false) : undefined} />
        {lastWriteError() ? <Text style={{ color: sc.error }}>{lastWriteError()}</Text> : null}
      </View>;
    }
    const vm = viewMode();
    const scene = workspace?.state(spec.id);
    const supportsPreview = spec.id !== "about" && spec.id !== "fushiMedia";
    return (
      <View style={{ flex: 1, backgroundColor: material.content(paneBg(sc)) }}>
        <SiteTitle>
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
                  <Text style={{ fontSize: showBack ? 22 : 28, fontWeight: "800", color: sc.onSurface }}>{spec.headerTitle ?? spec.title}</Text>
                  <Text style={{ fontSize: 11, color: sc.onSurfaceVariant }}>{spec.id === "cards" ? tr("settings.cards_summary") : spec.subtitle}</Text>
                </View>
              </View>
            </View>
            {supportsPreview ? <View class="flex-row flex-wrap gap-[8px] items-center justify-end" style={{ paddingTop: 12 }}>
            {scene && !scene.editing() ? (
              <ButtonGroup variant="connected" size="extraSmall" accessibilityLabel={tr("board.edit")}>
                {vm !== "canvas" ? (
                  <ButtonGroupItem
                    testID="settings-header-customize-layout"
                    label={tr("board.edit")}
                    leadingIcon={<VenireGlyph name="sliders" size={14} color={() => sc.onSurfaceVariant} />}
                    onPress={() => scene.editing.set(true)}
                  />
                ) : null}
                <ButtonGroupItem
                  testID="settings-header-shape-morph"
                  label={tr("settings.shuffle")}
                  onPress={() => scene.shapeSeed.update(seed => seed + 1)}
                />
              </ButtonGroup>
            ) : null}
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
                    onPress={() => { if (!modeSelected) {
                      if (m === "canvas") scene?.editing.set(false);
                      writeSetting(SETTINGS_STAGE_SHELL_STORE_KEYS.layoutViewMode.key, m);
                    } }}
                  />
                );
              })}
            </ButtonGroup>
            </View> : null}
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
        </SiteTitle>
        <SiteScroll class="flex-1" testID="settings-detail-scroll">
          <View style={{ paddingHorizontal: showBack ? 14 : 22, paddingBottom: 24, rowGap: 10 }}>
            {spec.id === "appearance" && supportsSidebarMaterial() ? <SystemMaterialSettings ctx={sectionCtx} /> : null}
            {renderDetailBody()}
          </View>
        </SiteScroll>
      </View>
    );
  };

  return (
    <View
      testID={props.testID ?? "ptilo-settings-page"}
      style={{ flex: 1, flexDirection: isCompact() ? "column" : "row", backgroundColor: material.content(tc().surface) }}
      onLayout={(e) => {
        if (e.bounds.size.width > 0 && Math.abs(e.bounds.size.width - viewportWidth()) > 4) {
          viewportWidth.set(e.bounds.size.width);
        }
      }}
    >
      {isCompact()
        ? (showDetailOnCompact() ? renderDetailPane(true) : renderBentoHome(true))
        : (
          <View style={{ flex: 1, flexDirection: "row" }}>
            <View testID="settings-category-pane" style={{ width: collapsed() ? 76 : isTablet() ? 316 : 372, height: "100%", flexShrink: 0, overflow: "hidden" }}>
              {collapsed() ? <SettingsRail store={store} selected={selectedSection} select={selectSection}
                expand={() => writeSetting("settings.bentoCollapsed", false)} customize={() => showSidebarOrder.set(true)} />
                : renderBentoHome(false)}
            </View>
            {renderDetailPane(false)}
            {showSidebarOrder() ? <SettingsSidebarOrder store={store} close={() => showSidebarOrder.set(false)} /> : null}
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
      containerColor={null}
    >
      <StageWorkspace.Provider value={viewport.workspace}>
        <PtiloSettingsPageInner {...props} pane={pane} />
      </StageWorkspace.Provider>
    </VenireExpressiveThemeProvider>
  );
}
