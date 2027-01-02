import { cleanup, computed, context, linkedSignal, Scroll, signal, Text, untracked, View, type JSX, type ScrollEvent, type ScrollProps } from "nsh";
import { IconButton } from "nsh-m3";
import { VenireDesktopTitleRow } from "../../packages/venire-ui/src/components/chrome/venire_window_chrome_parity";
import { StateFacade } from "venire-state-nshm";
import {
  formatPtiloSyncSemanticsLabel,
  PtiloSyncActionGlyph,
  type PtiloSyncPhase,
} from "../../packages/site-shell/src/shell/ptilo_sync_action";
import { buildVenireTransitionStyle, configureVenireLayoutSpring, resolveVenireMotionTierFromSettings, useVenireMotion, useVenireMotionRole, VenireMotionScope } from "../../packages/venire-ui/src/components/expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireFloatingDock } from "../../packages/venire-ui/src/components/expressive/VenireFloatingDock";
import {
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_OUTER_HEIGHT_PX,
  resolveMobileDockBottomOffset,
  resolveMobileDockMotionSpec,
  VenireEnergyFloatingDock,
  type VenireEnergyFloatingDockProps,
} from "../../packages/venire-ui/src/components/mobile";
import type { AppMobileSafeAreaState } from "./appMobileShell";
import type { FreyaSharedStore } from "./freyaSharedStore";

/** 1:1 port of Flutter `PtiloWorkspaceEntryPlacement` (`ptilo_workspace_entry_placement.dart`). */
export type WorkspaceEntryPlacement = "HEADER" | "DOCK" | "BOTH" | "HIDDEN";
export const K_WORKSPACE_ENTRY_PLACEMENT_MOBILE = "navigation.workspaceEntryPlacementMobile";
export const K_WORKSPACE_ENTRY_PLACEMENT_DESKTOP = "navigation.workspaceEntryPlacementDesktop";

export function parseWorkspaceEntryPlacement(raw?: string | null): WorkspaceEntryPlacement {
  const normalized = (raw ?? "").trim().toUpperCase();
  switch (normalized) {
    case "HEADER":
    case "TITLE":
    case "TITLE_BAR":
    case "SIDEBAR":
      return "HEADER";
    case "DOCK":
    case "BOTTOM_DOCK":
    case "DOCK_RIGHT":
      return "DOCK";
    case "BOTH":
    case "ALL":
      return "BOTH";
    case "HIDDEN":
    case "NONE":
    case "OFF":
      return "HIDDEN";
    default:
      return "HEADER";
  }
}

export function showsHeaderWorkspaceEntry(placement: WorkspaceEntryPlacement): boolean {
  return placement === "HEADER" || placement === "BOTH";
}

export function showsDockWorkspaceEntry(placement: WorkspaceEntryPlacement): boolean {
  return placement === "DOCK" || placement === "BOTH";
}

export interface MobileWorkspaceSwitcherConfig {
  readonly name: () => string;
  readonly short: () => string;
  readonly accent: () => string;
  readonly isDark: () => boolean;
  readonly onPress: () => void;
}

export interface MobileTopBarSyncConfig {
  readonly phase: () => PtiloSyncPhase;
  readonly pendingCount: () => number;
  readonly errorMessage?: () => string | null;
  readonly onPress: () => void;
}

interface ChromeView { top_hidden: boolean; dock_hidden: boolean }
interface SiteViewport {
  reset: () => void;
  topHidden: () => boolean;
  dockHidden: () => boolean;
  onDetailScroll: import("../../packages/venire-ui/src/components/detail/detail_gestures").DetailScrollListener;
  contentBottomPadding: () => number;
  onScroll: (event: ScrollEvent) => void;
  workspaceSwitcher: () => MobileWorkspaceSwitcherConfig | undefined;
  syncAction: () => MobileTopBarSyncConfig | undefined;
}

// Only the primary vertical scroll owner opts in. Embedded grids, horizontal
// tabs, modals and the detail reader keep their own independent scroll events.
export const SiteChrome = context<SiteViewport | null>(null);

interface MobileSiteProps {
  backgroundColor: () => string;
  shell: AppMobileSafeAreaState;
  store: FreyaSharedStore;
  route: () => string;
  dock: VenireEnergyFloatingDockProps;
  workspaceSwitcher?: MobileWorkspaceSwitcherConfig;
  syncAction?: MobileTopBarSyncConfig;
  bubbleTop?: (hidden: boolean) => JSX.Element;
  bubbleFloating?: (hidden: boolean) => JSX.Element;
  bubbleHidesDock?: (hidden: boolean) => boolean;
  children?: JSX.Element;
}

/**
 * 1:1 port of Flutter `PtiloSyncActionGlyph` slot in `PtiloMobileBrandTopBar`.
 * Reads sync status from `SiteChrome` (mirroring `PtiloSyncStatusScope`) so it
 * appears in the top workspace bar on main pages and never on the detail page.
 */
export function createSiteTopBarSyncActionSpec(
  sync: MobileTopBarSyncConfig,
  options: { readonly testID?: string; readonly iconSize?: number } = {},
) {
  return {
    id: "sync",
    testID: options.testID ?? "mobile-topbar-sync-btn",
    label: "云同步",
    accessibilityLabel: sync.errorMessage?.()
      ? `${formatPtiloSyncSemanticsLabel({ phase: sync.phase(), pendingCount: sync.pendingCount() })}（${sync.errorMessage!()}）`
      : formatPtiloSyncSemanticsLabel({ phase: sync.phase(), pendingCount: sync.pendingCount() }),
    loading: sync.phase() === "syncing",
    defaultPlacement: "visible" as const,
    onPress: sync.onPress,
    renderIcon: () => (
      <PtiloSyncActionGlyph
        phase={sync.phase()}
        pendingCount={sync.pendingCount()}
        size={options.iconSize ?? 17}
      />
    ),
  };
}

export function SiteTopBarSyncButton(props: {
  readonly size?: number | "extraSmall" | "small";
  readonly shape?: "round" | "square";
  readonly testID?: string;
} = {}) {
  const chrome = SiteChrome();
  const sync = () => chrome?.syncAction();
  return sync() ? (
    <IconButton
      testID={props.testID ?? "mobile-topbar-sync-btn"}
      variant="tonal"
      shape={props.shape}
      size={props.size ?? 34}
      accessibilityLabel={
        sync()!.errorMessage?.()
          ? `${formatPtiloSyncSemanticsLabel({ phase: sync()!.phase(), pendingCount: sync()!.pendingCount() })}（${sync()!.errorMessage!()}）`
          : formatPtiloSyncSemanticsLabel({ phase: sync()!.phase(), pendingCount: sync()!.pendingCount() })
      }
      accessibilityState={{ busy: sync()!.phase() === "syncing" }}
      onPress={sync()!.onPress}
    >
      <PtiloSyncActionGlyph
        phase={sync()!.phase()}
        pendingCount={sync()!.pendingCount()}
        size={17}
      />
    </IconButton>
  ) : null;
}

/**
 * 1:1 port of Flutter `PtiloWorkspaceTitleAnchor` (`ptilo_workspace_switcher.dart`).
 * Wraps the home page's own title node in-place so tapping the title opens the
 * workspace/site switcher without adding extra buttons or shifting the layout.
 */
export function SiteTitleWorkspaceAnchor(props: {
  children?: JSX.Element;
  testID?: string;
  class?: string;
  style?: Record<string, unknown>;
}) {
  const chrome = SiteChrome();
  const switcher = () => chrome?.workspaceSwitcher();
  return switcher() ? (
    <View
      testID={props.testID ?? "mobile-title-workspace-switcher"}
      role="button"
      accessibilityLabel={`切换工作区（当前 ${switcher()!.short()}）`}
      accessibilityState={{ selected: false, disabled: false }}
      onPress={switcher()!.onPress}
      class={props.class}
      style={props.style}
    >
      {props.children}
    </View>
  ) : props.class || props.style ? (
    <View class={props.class} style={props.style}>
      {props.children}
    </View>
  ) : (
    <>{props.children}</>
  );
}

export function MobileSiteChrome(props: MobileSiteProps) {
  const tier = () => resolveVenireMotionTierFromSettings({
    rawTier: props.store.stringValue("appearance.motionTier", ""),
    legacyReducedMotion: props.store.boolValue("appearance.reducedMotion", false),
  });
  return (
    <VenireMotionScope tier={tier()}>
      <MobileSiteFrame {...props}>
        {props.children}
      </MobileSiteFrame>
    </VenireMotionScope>
  );
}

function MobileThemedFloatingDock(props: VenireEnergyFloatingDockProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const effectiveTier = () => (props.motionTier ? props.motionTier() : motion().tier);
  const isReduced = () => motion().systemReducedMotion || Boolean(props.reducedMotion?.());
  const tabMotionSpec = () => resolveMobileDockMotionSpec("tab", effectiveTier(), isReduced());
  const hidden = () => props.hidden?.() ?? false;
  const bottomPad = () =>
    resolveMobileDockBottomOffset(
      props.safeAreaBottom,
      props.bottomInset ?? MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
    );
  const orbShort = () => (props.workspaceShort ? props.workspaceShort() : "PT");

  return theme().isEnergy ? (
    <VenireEnergyFloatingDock {...props} />
  ) : (
    <View
      testID="mobile-expressive-floating-dock-host"
      class="absolute left-0 right-0 flex-row items-center justify-center px-[14px] gap-[8px]"
      accessibilityElementsHidden={hidden()}
      style={{
        bottom: bottomPad(),
        opacity: hidden() ? 0 : 1,
        pointerEvents: hidden() ? "none" : "box-none",
        transform: [{ translateY: hidden() ? bottomPad() + MOBILE_DOCK_OUTER_HEIGHT_PX : 0 }],
        ...buildVenireTransitionStyle(tabMotionSpec(), "transform, opacity"),
      }}
    >
      <VenireFloatingDock
        destinations={props.destinations}
        selectedId={props.activeId()}
        onSelect={props.onSelect}
        labelMode="selectedOnly"
        layeredIcons={props.layeredIcons}
        backgroundShapes={props.backgroundShapes}
        overlapShapes={props.overlapShapes}
        randomShapes={props.randomShapes}
        activeWorkspaceId={props.activeWorkspaceId}
        safeAreaBottom={0}
      />
      {props.bubbleSlot?.()}
      {props.onPressWorkspace ? (
        <View
          role="button"
          accessibilityLabel={`切换工作区（当前 ${orbShort()}）`}
          accessibilityState={{ selected: false, disabled: false }}
          onPress={() => {
            if (!resolveMobileDockMotionSpec("workspaceOrb", effectiveTier(), isReduced()).isInstant) {
              configureVenireLayoutSpring("navWorkspace", effectiveTier(), isReduced());
            }
            props.onPressWorkspace?.();
          }}
          class="w-[56px] h-[56px] rounded-full items-center justify-center"
          style={{
            backgroundColor: theme().colors.primaryContainer,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
          }}
        >
          <Text
            class="text-[13px] leading-[16px] font-extrabold"
            style={{ color: theme().colors.onPrimaryContainer }}
          >
            {orbShort()}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function MobileSiteFrame(props: MobileSiteProps) {
  const { shell, store } = props;
  const handle = StateFacade.scrollChromeCreate();
  cleanup(() => StateFacade.scrollChromeDispose(handle));
  const motion = useVenireMotion();
  // Cached preference snapshots can update for unrelated writes. Only reset
  // when a navigation or chrome preference actually changes.
  const top = computed(() => store.boolValue("navigation.topBarHideOnScroll", true));
  const dock = computed(() => store.boolValue("navigation.bottomBarHideOnScroll",
    store.boolValue("navigation.autoHideBottomBar", true)));
  const route = computed(props.route);
  const keyboardClosed = computed(shell.dockVisible);
  const resetView = (): ChromeView => {
    const raw = StateFacade.scrollChromeReset(handle, keyboardClosed() && top(), keyboardClosed() && dock());
    return JSON.parse(raw).data;
  };
  const equal = (a: ChromeView, b: ChromeView) =>
    a.top_hidden === b.top_hidden && a.dock_hidden === b.dock_hidden;
  const view = linkedSignal(() => {
    route();
    return resetView();
  }, { equals: equal });
  const placement = computed(() =>
    parseWorkspaceEntryPlacement(store.stringValue(K_WORKSPACE_ENTRY_PLACEMENT_MOBILE, "")),
  );
  const headerSwitcher = () =>
    showsHeaderWorkspaceEntry(placement()) ? props.workspaceSwitcher : undefined;
  const applyScroll = (raw: string) => {
    if (!raw) return;
    const { tier, systemReducedMotion } = motion();
    configureVenireLayoutSpring("navTab", tier, systemReducedMotion);
    view.set(JSON.parse(raw).data);
  };
  const viewport: SiteViewport = {
    reset: () => {
      const current = view();
      const next = resetView();
      if (!equal(current, next)) view.set(next);
    },
    topHidden: () => view().top_hidden,
    dockHidden: () => view().dock_hidden,
    onDetailScroll: (previous, offset, extent, expansion) => {
      if (!keyboardClosed() || !(top() || dock())) return;
      applyScroll(StateFacade.scrollChromeDetail(handle, previous, offset, extent, expansion));
    },
    contentBottomPadding: () => (keyboardClosed() ? shell.contentBottomPadding() : 0),
    onScroll: event => {
      if (!keyboardClosed() || !(top() || dock())) return;
      const raw = StateFacade.scrollChrome(
        handle, event.offset.y, Math.max(0, event.contentSize.height - event.size.height),
      );
      applyScroll(raw);
    },
    workspaceSwitcher: headerSwitcher,
    syncAction: () => props.syncAction,
  };
  const dockHidden = () => view().dock_hidden || !!props.bubbleHidesDock?.(viewport.topHidden());
  return (
    <SiteChrome.Provider value={viewport}>
      <View class="flex-1 flex-col relative overflow-hidden" style={{ backgroundColor: props.backgroundColor() }}>
        <View class="flex-1" style={{
          paddingTop: shell.safeTop(),
          paddingBottom: keyboardClosed() ? 0 : shell.contentBottomPadding(),
          paddingLeft: shell.safeLeft(), paddingRight: shell.safeRight(),
        }}>
          {props.bubbleTop?.(viewport.topHidden())}
          {props.children}
        </View>
        {keyboardClosed() ? props.bubbleFloating?.(viewport.topHidden()) : null}
        {keyboardClosed() ? (
          <MobileThemedFloatingDock
            {...props.dock}
            activeWorkspaceId={props.store.activeWorkspaceId}
            onPressWorkspace={showsDockWorkspaceEntry(placement()) ? props.dock.onPressWorkspace : undefined}
            hidden={dockHidden}
          />
        ) : null}
      </View>
    </SiteChrome.Provider>
  );
}

/** Nested pages can replace a scroll owner without changing the shell route. */
export function SiteScroll(props: Pick<ScrollProps, "class" | "style" | "testID" | "accessibilityLabel" | "children" | "contentStyle" | "contentOffset" |
  "refreshing" | "onRefresh" | "onScrollDragStart" | "onWheel" | "onScrollEnd" | "onMomentumEnd" | "onLayout"> & {
  scrollRef?: ScrollProps["ref"];
  /** Returning false excludes a synthetic or hidden scroll from the active chrome. */
  onScroll?: (event: ScrollEvent) => unknown;
}) {
  const chrome = SiteChrome();
  if (chrome) untracked(chrome.reset);
  const contentStyle = () => {
    const base = props.contentStyle;
    const dockPad = chrome ? chrome.contentBottomPadding() : 0;
    if (dockPad <= 0) return base;
    const existing =
      base &&
      typeof base === "object" &&
      "paddingBottom" in base &&
      typeof (base as { paddingBottom?: unknown }).paddingBottom === "number"
        ? (base as { paddingBottom: number }).paddingBottom
        : 0;
    return {
      ...(base as Record<string, unknown> | undefined),
      paddingBottom: Math.max(existing, dockPad),
    };
  };
  return (
    <Scroll class={props.class} style={props.style} testID={props.testID}
      accessibilityLabel={props.accessibilityLabel} contentStyle={contentStyle()}
      contentOffset={props.contentOffset}
      refreshing={props.refreshing} onRefresh={props.onRefresh}
      ref={props.scrollRef} onLayout={props.onLayout} onScrollDragStart={props.onScrollDragStart}
      onWheel={props.onWheel} onScrollEnd={props.onScrollEnd} onMomentumEnd={props.onMomentumEnd}
      onScroll={props.onScroll ? event => { if (props.onScroll?.(event) !== false) chrome?.onScroll(event); } : chrome?.onScroll}>
      {props.children}
    </Scroll>
  );
}

/** Collapse the measured title without unmounting its controls or the feed. */
export function SiteTitle(props: { children?: JSX.Element }) {
  const chrome = SiteChrome();
  if (!chrome) return <VenireDesktopTitleRow>{props.children}</VenireDesktopTitleRow>;
  const hidden = chrome.topHidden;
  const height = signal(0);
  const motion = useVenireMotionRole("navTab");
  return (
    <View accessibilityElementsHidden={hidden()} style={{
      overflow: hidden() ? "hidden" : "visible", flexShrink: 0, pointerEvents: hidden() ? "none" : "auto",
      height: hidden() ? 0 : height() || undefined,
    }}>
      <View onLayout={event => height.set(event.bounds.size.height)} style={{
        flexShrink: 0, opacity: hidden() ? 0 : 1,
        transform: [{ translateY: hidden() && motion().enableSpatialTransform ? -height() : 0 }],
        ...buildVenireTransitionStyle(motion(), "transform, opacity"),
      }}>
        {props.children}
      </View>
    </View>
  );
}
