/**
 * 1:1 Flutter -> NSH port of `showPtiloDockCustomizationDialog`
 * (`vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart`)
 * wired directly to `FreyaSharedStore` (`~/.freya/`).
 */

import { MaterialPreferences } from "./systemMaterial";
import { supportsSidebarMaterial } from "./sidebarMaterial";
import { cleanup, Text, View } from "nsh";
import { Divider, Slider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import {
  VenireNavigationCustomizationDialog,
  VenireNavigationCustomizationLabels,
  VenireNavigationEntryKind,
  VenireNavigationEntrySpec,
  VenireNavigationLayers,
  VenireNavigationLayoutDraft,
  dedupeVenireNavigationDraft,
  navigationDestinationLayers,
  resolveVenireActionEntryIds,
  resolveVenireMainEntryIds,
} from "../../packages/venire-ui/src/components/chrome/navigation_dock_parity";
import { FREYA_PTILO_DEFAULTS } from "../../packages/venire-ui/src/tokens/freya_defaults";
import type { FreyaSharedStore } from "./freyaSharedStore";
import {
  DEFAULT_HIDDEN_TAB_IDS,
  decodeJsonObject,
  decodeStringList,
  defaultPtiloTabLayers,
  readNested,
} from "./freyaSharedStoreHelpers";
import { canonicalSiteKeyForWorkspace } from "./directSiteCatalog";
import { createSidebarGroupEditor, SidebarGroupEditor } from "./SidebarGroupEditor";
import { sidebarGroupsKey } from "./sidebarGroups";
import { resolveSidebarRouteLabel } from "./siteSwitchCoordinator";
import { buildQuillSidebarDestinations } from "./quillContract";
import { buildRossiSidebarDestinations } from "./rossiContract";
import { buildXSidebarDestinations } from "./xContract";

export const PTILO_NAV_ACTION_TOGGLE_UI_MODE = "action_toggle_ui_mode";
export const PTILO_NAV_ACTION_QUICK_HUB = "action_quick_hub";
export const PTILO_NAV_ACTION_CUSTOMIZE = "action_customize_navigation";

export const DEFAULT_DESKTOP_ACTION_IDS: readonly string[] = [
  PTILO_NAV_ACTION_TOGGLE_UI_MODE,
  PTILO_NAV_ACTION_QUICK_HUB,
  PTILO_NAV_ACTION_CUSTOMIZE,
];

export interface AppNavCustomizationHostProps {
  readonly open: () => boolean;
  readonly onClose: () => void;
  readonly store: FreyaSharedStore;
  readonly initialTab?: () => "desktop" | "mobile";
  readonly isTelegramWorkspace?: () => boolean;
  readonly isRossiWorkspace?: () => boolean;
  readonly isXWorkspace?: () => boolean;
  readonly skwirEnabled?: () => boolean;
}

function isEnglishLocale(store: FreyaSharedStore): boolean {
  const loc = store.resolvedLocale();
  return typeof loc === "string" && loc.toLowerCase().startsWith("en");
}

function buildCustomizationLabels(en: boolean): VenireNavigationCustomizationLabels {
  if (en) return VenireNavigationCustomizationLabels.defaults();
  return new VenireNavigationCustomizationLabels({
    title: "导航定制",
    hint: "拖动调整顺序，点击隐藏或移动快捷动作。",
    desktopTab: "桌面侧栏",
    mobileTab: "移动端 Dock",
    mainSection: "主导航区",
    actionsSection: "底部快捷区",
    actionsHint: "仅放置快捷动作，可全部隐藏。",
    available: "待添加",
    actionTag: "动作",
    moveToActions: "移到底部快捷区",
    moveToMain: "移到主导航区",
    hide: "隐藏",
    reset: "重置默认",
    cancel: "取消",
    save: "保存",
    saveFailed: "无法保存导航设置，请重试。",
    done: "完成",
    shuffle: "换形",
    layeredIcons: "图标叠色",
    editLayers: "背景形状",
    back: "底层",
    front: "前景",
    single: "单形",
    doubleShape: "叠形",
    randomOnSelect: "选中时随机换形",
  });
}

function SidebarMaterialFooter(props: {
  readonly store: FreyaSharedStore;
  readonly en: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const material = MaterialPreferences();
  if (!material) return null;
  const materialEnabled = () => material.view().profile.enabled && material.view().zones.sidebar.mode !== "opaque";
  const opacity = () => material.view().effective.sidebar;
  const write = (key: string, value: unknown) => {
    void props.store.setSettingValue(key, value).catch(error => console.warn("[sidebar material]", error));
  };
  const sample = (value: number | readonly number[]) => {
    const raw = typeof value === "number" ? value : value[0];
    const opacity = Math.max(0, Math.min(100, Math.round(raw / 5) * 5));
    return { brightness: material.current(), target: "sidebar" as const, opacity };
  };
  cleanup(material.flush);

  return (
    <View testID="nav-sidebar-material-footer" style={{ rowGap: 8, paddingTop: 4 }}>
      <Divider />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 12,
        }}
      >
        <Text style={{ fontSize: 14, color: theme().colors.onSurface }}>
          {props.en ? "Sidebar system material" : "侧栏系统材质"}
        </Text>
        <Switch
          testID="nav-sidebar-material-switch"
          checked={materialEnabled()}
          onChange={({ checked }) => {
            material.edit(material.current(), { op: "sidebar", enabled: checked }, write);
          }}
        />
      </View>
      {materialEnabled() ? (
        <View style={{ rowGap: 4 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              {props.en ? "Background opacity" : "背景不透明度"}
            </Text>
            <Text
              testID="nav-sidebar-material-opacity-value"
              style={{ fontSize: 12, fontWeight: "600", color: theme().colors.onSurfaceVariant }}
            >
              {`${Math.round(opacity())}%`}
            </Text>
          </View>
          <Slider
            testID="nav-sidebar-material-opacity-slider"
            min={0}
            max={100}
            step={5}
            size="extraSmall"
            value={opacity()}
            onChange={e => material.changeOpacity(sample(e.value), write)}
            onChangeEnd={e => material.finishOpacity(sample(e.value), write)}
          />
        </View>
      ) : null}
    </View>
  );
}

function AppNavCustomizationModalContent(props: {
  readonly onClose: () => void;
  readonly store: FreyaSharedStore;
  readonly initialTab: "desktop" | "mobile";
  readonly isTelegramWorkspace: boolean;
  readonly isRossiWorkspace: boolean;
  readonly isXWorkspace: boolean;
  readonly skwirEnabled: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  const en = isEnglishLocale(props.store);
  const ws = props.store.activeWorkspace();
  const siteCtx = props.store.activeSiteContext(ws);
  const isSpecialWorkspace = props.isTelegramWorkspace || props.isRossiWorkspace || props.isXWorkspace;
  const usesSiteScoped =
    !isSpecialWorkspace && ws.id.trim().length > 0 && ws.id.trim().toLowerCase() !== "ptilo";

  const makeGlyphIcon = (name: VenireGlyphName) => (
    <VenireGlyph name={name} size={18} color={() => theme().colors.onSurfaceVariant} />
  );

  const toEnergyFamily = (family?: string) =>
    family === "amber"
      ? ("yellow" as const)
      : family === "teal"
        ? ("cyan" as const)
        : family === "blue" || family === "red" || family === "yellow" || family === "green" || family === "violet" || family === "cyan"
          ? family
          : ("blue" as const);

  const specialPages = props.isTelegramWorkspace
    ? buildQuillSidebarDestinations()
    : props.isXWorkspace
      ? buildXSidebarDestinations()
      : props.isRossiWorkspace
        ? buildRossiSidebarDestinations(props.skwirEnabled)
        : null;
  const pages = specialPages ?? props.store.sidebarCatalog(ws).map(entry => ({
    ...entry, label: resolveSidebarRouteLabel(siteCtx, entry.id, entry.label),
    layers: defaultPtiloTabLayers(entry.id),
  }));
  const pageEntries = pages.map(entry => new VenireNavigationEntrySpec({
    id: entry.id,
    label: entry.label,
    icon: makeGlyphIcon(entry.glyph),
    group: entry.group,
    defaultLayers: navigationDestinationLayers(entry),
    energyFamily: toEnergyFamily(entry.family),
    kind: VenireNavigationEntryKind.page,
  }));
  const groupsKey = sidebarGroupsKey(ws);
  const savedGroups = props.store.stringValue(groupsKey, "");
  const groups = createSidebarGroupEditor(pages, savedGroups);

  const actionEntries: VenireNavigationEntrySpec[] = isSpecialWorkspace
    ? []
    : [
        new VenireNavigationEntrySpec({
          id: PTILO_NAV_ACTION_TOGGLE_UI_MODE,
          label: en ? "Switch to Mobile UI" : "切换移动端 UI",
          icon: makeGlyphIcon("devices"),
          defaultLayers: VenireNavigationLayers.forId(PTILO_NAV_ACTION_TOGGLE_UI_MODE),
          energyFamily: "violet",
          kind: VenireNavigationEntryKind.action,
        }),
        new VenireNavigationEntrySpec({
          id: PTILO_NAV_ACTION_QUICK_HUB,
          label: en ? "Quick Hub" : "快捷中枢",
          icon: makeGlyphIcon("connections"),
          defaultLayers: VenireNavigationLayers.forId(PTILO_NAV_ACTION_QUICK_HUB),
          energyFamily: "blue",
          kind: VenireNavigationEntryKind.action,
        }),
        new VenireNavigationEntrySpec({
          id: PTILO_NAV_ACTION_CUSTOMIZE,
          label: en ? "Customize" : "定制",
          icon: makeGlyphIcon("sliders"),
          defaultLayers: VenireNavigationLayers.forId(PTILO_NAV_ACTION_CUSTOMIZE),
          energyFamily: "green",
          kind: VenireNavigationEntryKind.action,
        }),
      ];

  const availableEntries: VenireNavigationEntrySpec[] = [...pageEntries, ...actionEntries];
  const allowedPageIds = pageEntries.map((e) => e.id);
  const defaultDesktopMain = specialPages ? allowedPageIds
    : usesSiteScoped ? allowedPageIds.filter(id => !DEFAULT_HIDDEN_TAB_IDS.has(id))
    : FREYA_PTILO_DEFAULTS.navigation.dockTabOrder.filter(id => allowedPageIds.includes(id));
  const defaultMobileMain = FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder.filter((id) =>
    allowedPageIds.includes(id),
  );
  const fallbackMobileMain = defaultMobileMain.length > 0 ? defaultMobileMain : defaultDesktopMain.slice(0, 4);

  const readKey = (key: string): unknown =>
    readNested(props.store.snapshot(), key) ?? props.store.kvCache()[key];

  const allSiteLayouts = decodeJsonObject(readKey("navigation.siteDockLayouts")) ?? {};
  const canonical = canonicalSiteKeyForWorkspace(ws);
  const layoutKey = allSiteLayouts[canonical] != null ? canonical : ws.id;
  const siteLayout = usesSiteScoped ? decodeJsonObject(allSiteLayouts[layoutKey]) : null;

  const layeredIcons = props.store.boolValue("navigation.layeredIcons", false);
  const globalLayers = VenireNavigationLayers.decode(decodeJsonObject(readKey("navigation.tabLayers")));
  const initialLayers = usesSiteScoped
    ? (() => {
        const siteLayers = VenireNavigationLayers.decode(decodeJsonObject(siteLayout?.tabLayers));
        return Object.keys(siteLayers).length > 0 ? siteLayers : globalLayers;
      })()
    : globalLayers;

  const storedDesktopOrder = usesSiteScoped
    ? decodeStringList(siteLayout?.dockTabOrder)
    : decodeStringList(readKey("navigation.dockTabOrder"));
  const storedDesktopHidden = new Set(
    usesSiteScoped
      ? decodeStringList(siteLayout?.dockHiddenTabs)
      : decodeStringList(readKey("navigation.dockHiddenTabs")),
  );
  const storedDesktopActions = usesSiteScoped
    ? siteLayout?.desktopActionIds !== undefined
      ? decodeStringList(siteLayout?.desktopActionIds)
      : null
    : props.store.hasKey("navigation.desktopActionIds")
      ? decodeStringList(readKey("navigation.desktopActionIds"))
      : null;

  const storedMobileOrder = usesSiteScoped
    ? decodeStringList(siteLayout?.mobileDockTabOrder)
    : decodeStringList(readKey("navigation.mobileDockTabOrder"));
  const storedMobileHidden = new Set(
    usesSiteScoped
      ? decodeStringList(siteLayout?.mobileDockHiddenTabs)
      : decodeStringList(readKey("navigation.mobileDockHiddenTabs")),
  );
  const storedMobileActions = usesSiteScoped
    ? siteLayout?.mobileActionIds !== undefined
      ? decodeStringList(siteLayout?.mobileActionIds)
      : null
    : props.store.hasKey("navigation.mobileActionIds")
      ? decodeStringList(readKey("navigation.mobileActionIds"))
      : null;

  const desktopBase = dedupeVenireNavigationDraft({
    main: resolveVenireMainEntryIds({
      stored: specialPages ? allowedPageIds : storedDesktopOrder.filter((id) => !storedDesktopHidden.has(id)),
      allowed: availableEntries,
      fallback: specialPages ? allowedPageIds : props.store.resolveDesktopDestinations(ws, false).map(row => row.id),
    }),
    actions: resolveVenireActionEntryIds({
      stored: storedDesktopActions,
      allowed: availableEntries,
      fallback: DEFAULT_DESKTOP_ACTION_IDS,
    }),
  });
  const initialDesktop = desktopBase.copyWith({ layers: initialLayers, layeredIcons });

  const mobileBase = dedupeVenireNavigationDraft({
    main: resolveVenireMainEntryIds({
      stored: storedMobileOrder.filter((id) => !storedMobileHidden.has(id)),
      allowed: availableEntries,
      fallback: fallbackMobileMain,
    }),
    actions: resolveVenireActionEntryIds({
      stored: storedMobileActions,
      allowed: availableEntries,
      fallback: [],
    }),
  });
  const initialMobile = mobileBase.copyWith({ layers: initialLayers, layeredIcons });

  const defaultDesktop = new VenireNavigationLayoutDraft({
    main: defaultDesktopMain,
    actions: isSpecialWorkspace ? [] : DEFAULT_DESKTOP_ACTION_IDS,
    layers: {},
    layeredIcons: false,
  });
  const defaultMobile = new VenireNavigationLayoutDraft({
    main: fallbackMobileMain,
    actions: [],
    layers: {},
    layeredIcons: false,
  });

  const saveLayout = async (
    nextDesktop: VenireNavigationLayoutDraft,
    nextMobile: VenireNavigationLayoutDraft | null,
  ): Promise<boolean> => {
    try {
      const mobileDraft = nextMobile ?? initialMobile;
      const encodedLayers: Record<string, Record<string, boolean | string>> = {};
      for (const [id, layer] of Object.entries(nextDesktop.layers)) {
        if (layer) encodedLayers[id] = layer.toJson();
      }
      const desktopMainSet = new Set(nextDesktop.main);
      const mobileMainSet = new Set(mobileDraft.main);
      const desktopHidden = allowedPageIds.filter((id) => !desktopMainSet.has(id));
      const mobileHidden = allowedPageIds.filter((id) => !mobileMainSet.has(id));

      await props.store.setSettingValue("navigation.layeredIcons", nextDesktop.layeredIcons);

      if (usesSiteScoped) {
        const nextAll = {
          ...allSiteLayouts,
          [layoutKey]: {
            ...siteLayout,
            dockTabOrder: [...nextDesktop.main],
            dockHiddenTabs: desktopHidden,
            desktopActionIds: [...nextDesktop.actions],
            mobileDockTabOrder: [...mobileDraft.main],
            mobileDockHiddenTabs: mobileHidden,
            mobileActionIds: [...mobileDraft.actions],
            tabLayers: encodedLayers,
          },
        };
        await props.store.setSettingValue("navigation.siteDockLayouts", JSON.stringify(nextAll));
      } else if (!isSpecialWorkspace) {
        await Promise.all([
          props.store.setSettingValue("navigation.dockTabOrder", [...nextDesktop.main]),
          props.store.setSettingValue("navigation.dockHiddenTabs", desktopHidden),
          props.store.setSettingValue("navigation.desktopActionIds", [...nextDesktop.actions]),
          props.store.setSettingValue("navigation.mobileDockTabOrder", [...mobileDraft.main]),
          props.store.setSettingValue("navigation.mobileDockHiddenTabs", mobileHidden),
          props.store.setSettingValue("navigation.mobileActionIds", [...mobileDraft.actions]),
          props.store.setSettingValue("navigation.tabLayers", JSON.stringify(encodedLayers)),
        ]);
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleSave = async (
    desktop: VenireNavigationLayoutDraft,
    mobile: VenireNavigationLayoutDraft | null,
  ) => {
    const value = groups.value();
    if (!desktop.equals(initialDesktop) || !initialMobile.equals(mobile)) {
      if (!await saveLayout(desktop, mobile)) return false;
    }
    if (value !== savedGroups) {
      try {
        await props.store.setSettingValue(groupsKey, value);
      } catch {
        return false;
      }
    }
    return true;
  };

  const showMaterialFooter = supportsSidebarMaterial();

  return (
    <View
      testID="nav-customization-modal-overlay"
      focusable={true}
      onKeyDown={(e) => {
        if (e.key === "Escape") props.onClose();
      }}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <View
        testID="nav-customization-backdrop"
        onPress={props.onClose}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.45)",
        }}
      />
      <VenireNavigationCustomizationDialog
        availableEntries={availableEntries}
        desktop={initialDesktop}
        mobile={initialMobile}
        defaultDesktop={defaultDesktop}
        defaultMobile={defaultMobile}
        initialTab={props.initialTab}
        showActionsSection={!isSpecialWorkspace}
        labels={buildCustomizationLabels(en)}
        desktopGroups={{
          render: (main, saving) => <SidebarGroupEditor editor={groups} main={main} saving={saving} />,
          reset: groups.reset,
          confirm: groups.confirm,
        }}
        footer={showMaterialFooter ? <SidebarMaterialFooter store={props.store} en={en} /> : undefined}
        onSave={handleSave}
        onDismiss={props.onClose}
      />
    </View>
  );
}

export function AppNavCustomizationHost(props: AppNavCustomizationHostProps) {
  // Use a persistent absolute container (matching VenireWorkspaceSwitcherStage)
  // rather than a Fragment starting from `null`, so GPUI reliably lays out and
  // shows the overlay when `open()` flips from false to true.
  return (
    <View
      testID="nav-customization-host"
      class="absolute inset-0"
      style={{
        display: props.open() ? "flex" : "none",
        zIndex: 65,
      }}
    >
      {props.open() ? (
        <AppNavCustomizationModalContent
          onClose={props.onClose}
          store={props.store}
          initialTab={props.initialTab?.() ?? "desktop"}
          isTelegramWorkspace={props.isTelegramWorkspace?.() ?? false}
          isRossiWorkspace={props.isRossiWorkspace?.() ?? false}
          isXWorkspace={props.isXWorkspace?.() ?? false}
          skwirEnabled={props.skwirEnabled?.() ?? true}
        />
      ) : null}
    </View>
  );
}
