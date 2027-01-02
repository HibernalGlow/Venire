import { View } from "nsh";
import { TopBarConfiguredActions, type TopBarConfiguredActionSpec } from "../src/topBarZoneAdapter";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { VenireSidebar } from "../../packages/venire-ui/src/components/sidebar/VenireSidebar";
import { VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { VenireNavigationEntrySpec, VenireNavigationLayoutDraft } from "../../packages/venire-ui/src/components/chrome/navigation_dock_parity_part3";
import { VenireNavigationCustomizationDialog, VenireNavigationCustomizationLabels } from "../../packages/venire-ui/src/components/chrome/navigation_dock_parity_part4";
import { Tree_PtiloSettingsBentoHome_build as PtiloSettingsBentoHome } from "../../packages/venire-ui/src/components/settings/ptilo_settings_bento_home";
import { VENIRE_PALETTE_PRESETS, type VenirePalettePreset, useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { decodeStringList } from "../src/freyaSharedStoreHelpers";
import { PTILO_SETTINGS_SECTIONS, SECTION_BY_ID, type PtiloSettingSectionId, type PtiloSettingsPageProps } from "./ptilo_settings_page_shared";

type Store = PtiloSettingsPageProps["store"];
type Navigation = {
  store: Store;
  selected: () => PtiloSettingSectionId;
  select: (id: PtiloSettingSectionId) => void;
};

const orderKey = "settings.sidebarOrder";
const defaults = PTILO_SETTINGS_SECTIONS.map(section => section.id);

// A Flutter preference may contain old or repeated section names. Keep every
// current destination reachable, including sections added since the last save.
export function sidebarOrder(raw: string) {
  const saved = decodeStringList(raw).filter((id): id is PtiloSettingSectionId =>
    defaults.some(current => id === current));
  return [...new Set([...saved, ...defaults])];
}

const SETTINGS_RAIL_FAMILIES = ["blue", "yellow", "red", "cyan", "violet", "green"] as const;

export function SettingsRail(props: Navigation & { expand: () => void; customize: () => void }) {
  const store = props.store;
  const rail = () => {
    const sections = sidebarOrder(store.stringValue(orderKey, ""));
    return <VenireSidebar
      destinations={sections.map((id, idx) => ({
        id, label: SECTION_BY_ID[id].title, glyph: SECTION_BY_ID[id].glyph,
        family: SETTINGS_RAIL_FAMILIES[idx % SETTINGS_RAIL_FAMILIES.length],
        group: "", testID: "settings-rail-" + id,
      }))}
      selectedId={props.selected}
      onSelect={id => props.select(id as PtiloSettingSectionId)}
      expanded={() => false} compactWidth={76} expandedWidth={372}
      togglePlacement="top" toggleTestID="settings-bento-expand" onToggleExpand={props.expand}
      customizeLabel={tr("settings.sidebar_order")} customizeTestID="settings-rail-customize"
      onCustomize={props.customize} workspaces={[]} activeWorkspaceId={store.activeWorkspaceId}
      onSelectWorkspace={() => {}} isDark={store.isDark} themeMode={store.uiThemeStyle}
      reducedMotion={() => store.boolValue("appearance.reducedMotion", false)} />;
  };
  return <>{rail()}</>;
}

export function SettingsSidebarOrder(props: { store: Store; close: () => void }) {
  const theme = useVenireExpressiveTheme();
  const labels = new VenireNavigationCustomizationLabels({
    ...VenireNavigationCustomizationLabels.defaults(),
    title: tr("settings.sidebar_order"), hint: tr("settings.sidebar_hint"),
    mainSection: tr("common.settings"), reset: tr("board.reset"), cancel: tr("common.cancel"),
    save: tr("common.save"), saveFailed: tr("settings.sidebar_failed"),
  });
  return <View testID="settings-sidebar-order" class="absolute inset-0 items-center justify-center p-[16px]"
    style={{ backgroundColor: "rgba(0,0,0,0.42)" }}>
    <VenireNavigationCustomizationDialog labels={labels} orderOnly
      availableEntries={PTILO_SETTINGS_SECTIONS.map(s => new VenireNavigationEntrySpec({
        id: s.id, label: s.title, icon: <VenireGlyph name={s.glyph} size={18} color={() => theme().colors.onSurfaceVariant} />,
      }))}
      desktop={new VenireNavigationLayoutDraft({ main: sidebarOrder(props.store.stringValue(orderKey, "")), actions: [] })}
      defaultDesktop={new VenireNavigationLayoutDraft({ main: defaults, actions: [] })}
      minMainPages={defaults.length} showActionsSection={false} onDismiss={props.close}
      onSave={async draft => {
        try { await props.store.setSettingValue(orderKey, draft.main); return true; }
        catch { return false; }
      }} />
  </View>;
}

export function SettingsHome(props: Navigation & { mobile: boolean }) {
  const { boolValue: flag, numberValue: num, stringValue: value } = props.store;
  // The mosaic computes its illustrations at mount. Refresh only its contents
  // when preferences change so the parent keeps the current scroll offset.
  const mosaic = () => {
    props.store.snapshot();
    props.store.kvCache();
    const preset = props.store.themePreset() as VenirePalettePreset;
    return <PtiloSettingsBentoHome
      selectedSection={props.selected()} showSelectionHighlight={!props.mobile}
      onSelectSection={id => props.select(id as PtiloSettingSectionId)}
      presetName={VENIRE_PALETTE_PRESETS[preset]?.label} isDark={props.store.isDark()}
      blackTheme={flag("appearance.blackTheme", false)}
      cornerDp={num("cards.cardCornerRadiusDp", 8)} spacingDp={num("cards.cardGridSpacingDp", 12)}
      aspectLabel={value("cards.cardAspectMode", "").toUpperCase() === "SQUARE" ? "1:1" : undefined}
      readerModeLabel={value("reader.pageMode", "paged") === "scroll" ? tr("settings.reader_scroll") : undefined}
      enabledExternalSources={Number(flag("booru.enableDanbooru", true)) + Number(flag("booru.enableGelbooru", true))}
      rtl={value("reader.direction", flag("reader.rightToLeft", false) ? "rtl" : "ltr") === "rtl"}
      fontSizeSp={num("reader.fontSizeSp", num("novelReader.fontSizeSp", 17))}
      autoAdvance={flag("quickReview.autoNextBatch", flag("ptiloExtensions.completeBatchAdvances", true))}
      bubblesOn={flag("navigation.quickReviewInBubble", true)}
      stackEnabled={value("quickReview.presentation", value("quickReview.layout", "")) === "stack"}
      pulseEnabled={flag("pulseHub.enabled", flag("navigation.pulseHubEnabled", false))}
      pulseAuto={flag("navigation.pulseHubAutoCarousel", true)}
      pulseInterval={num("pulseHub.rotateSeconds", num("navigation.pulseHubCarouselIntervalSeconds", 6))}
      directConnect={flag("network.directConnect", flag("network.direct_connect", true))}
      secureDns={flag("network.useSecureDns", flag("network.secure_dns", true))}
      playerBackend={value("media.playerBackend", "rossi") === "fushi" ? "fushi" : "rossi"}
      concurrentDownloads={num("download.concurrent", 3)}
      ugoiraFormat={value("download.ugoiraFormat", value("download.ugoiraSaveFormat", "GIF"))}
      activeFilterCount={Number(flag("browsing.filterRankBookmarked", false)) +
        Number(flag("browsing.filterRecmdBookmarked", false)) + Number(flag("browsing.searchFilterBookmarked", false)) +
        Number(flag("bookmark.filterComment", flag("browsing.filterComment", false)))} />;
  };
  return <>{mosaic()}</>;
}

export function SettingsBrandActions(props: Pick<PtiloSettingsPageProps,
  "store" | "account" | "onOpenProfile" | "onOpenTopBarCustomizer" | "onOpenWorkspaces">) {
  const actions: TopBarConfiguredActionSpec[] = [];
  if (props.onOpenWorkspaces) {
    actions.push({
      id: "workspaces",
      testID: "settings-home-workspaces",
      label: tr("sidebar.manage_workspaces"),
      defaultPlacement: "visible",
      onPress: props.onOpenWorkspaces,
      renderIcon: () => <VenireGlyph name="workspaces" size={15} />,
    });
  }
  if (props.onOpenTopBarCustomizer) {
    actions.push({
      id: "customize",
      testID: "settings-home-customize",
      label: tr("rossi.customize_bar"),
      defaultPlacement: "visible",
      onPress: props.onOpenTopBarCustomizer,
      renderIcon: () => <VenireGlyph name="tune" size={15} />,
    });
  }
  if (actions.length === 0) return null;
  return (
    <TopBarConfiguredActions
      testID="settings-topbar-actions"
      zoneConfig={() => props.store.resolveTopBarConfigForPage("settings")}
      ruleSource="topBarActions"
      size={() => 34}
      spacing={2}
      showCustomizeInOverflow={Boolean(props.onOpenTopBarCustomizer)}
      onOpenCustomize={props.onOpenTopBarCustomizer}
      actions={actions}
    />
  );
}
