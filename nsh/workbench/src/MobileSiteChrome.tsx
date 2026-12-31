import { cleanup, computed, context, linkedSignal, Scroll, signal, Text, untracked, View, type JSX, type ScrollEvent, type ScrollProps } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { hexToRgba } from "../../packages/venire-ui/src/components/chrome/chrome_tokens";
import { buildVenireTransitionStyle, configureVenireLayoutSpring, resolveVenireMotionTierFromSettings, useVenireMotion, useVenireMotionRole, VenireMotionScope } from "../../packages/venire-ui/src/components/expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { AppGlyphs, VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { VenireEnergyFloatingDock, type VenireEnergyFloatingDockProps } from "../../packages/venire-ui/src/components/mobile";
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

interface ChromeView { top_hidden: boolean; dock_hidden: boolean }
interface SiteViewport {
  reset: () => void;
  topHidden: () => boolean;
  onScroll: (event: ScrollEvent) => void;
  workspaceSwitcher: () => MobileWorkspaceSwitcherConfig | undefined;
  registerTitle: () => () => void;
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
  bubbleTop?: (hidden: boolean) => JSX.Element;
  bubbleFloating?: (hidden: boolean) => JSX.Element;
  bubbleHidesDock?: (hidden: boolean) => boolean;
  children?: JSX.Element;
}

function MobileWorkspaceTitleButton(props: MobileWorkspaceSwitcherConfig) {
  const accent = () => props.accent();
  const dark = () => props.isDark();
  const short = () => props.short();
  return (
    <View
      testID="mobile-title-workspace-switcher"
      role="button"
      accessibilityLabel={`切换工作区（当前 ${short()}）`}
      accessibilityState={{ selected: false, disabled: false }}
      onPress={props.onPress}
      class="flex-row items-center rounded-full"
      style={{
        height: 34,
        paddingLeft: 5,
        paddingRight: 8,
        columnGap: 4,
        backgroundColor: hexToRgba(accent(), dark() ? 0.22 : 0.14),
        borderWidth: 1,
        borderColor: hexToRgba(accent(), dark() ? 0.42 : 0.28),
      }}
    >
      <View
        class="items-center justify-center rounded-full"
        style={{
          width: 22,
          height: 22,
          backgroundColor: hexToRgba(accent(), dark() ? 0.26 : 0.18),
          borderWidth: 1,
          borderColor: hexToRgba(accent(), dark() ? 0.55 : 0.4),
        }}
      >
        <Text
          class="text-[10px] leading-[12px] font-extrabold"
          style={{ color: accent() }}
        >
          {short()}
        </Text>
      </View>
      <VenireGlyph name={AppGlyphs.unfold} size={13} color={accent} />
    </View>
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

function MobileSiteFrame(props: MobileSiteProps) {
  const { shell, store } = props;
  const titleCount = signal(0);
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
  const viewport: SiteViewport = {
    reset: () => {
      const current = view();
      const next = resetView();
      if (!equal(current, next)) view.set(next);
    },
    topHidden: () => view().top_hidden,
    onScroll: event => {
      if (!keyboardClosed() || !(top() || dock())) return;
      const raw = StateFacade.scrollChrome(
        handle, event.offset.y, Math.max(0, event.contentSize.height - event.size.height),
      );
      if (!raw) return;
      // NSH transitions animate transform/opacity. LayoutAnimation owns the
      // measured header height and dock clearance, only on actual transitions.
      const { tier, systemReducedMotion } = motion();
      configureVenireLayoutSpring("navTab", tier, systemReducedMotion);
      view.set(JSON.parse(raw).data);
    },
    workspaceSwitcher: headerSwitcher,
    registerTitle: () => {
      titleCount.update(n => n + 1);
      return () => titleCount.update(n => Math.max(0, n - 1));
    },
  };
  const dockHidden = () => view().dock_hidden || !!props.bubbleHidesDock?.(viewport.topHidden());
  return (
    <SiteChrome.Provider value={viewport}>
      <View class="flex-1 flex-col relative overflow-hidden" style={{ backgroundColor: props.backgroundColor() }}>
        <View class="flex-1" style={{
          paddingTop: shell.safeTop(),
          paddingBottom: keyboardClosed() && dockHidden() ? shell.safeBottom() : shell.contentBottomPadding(),
          paddingLeft: shell.safeLeft(), paddingRight: shell.safeRight(),
        }}>
          {headerSwitcher() && titleCount() === 0 ? (
            <SiteTitle hideWorkspaceSwitcher>
              <View class="flex-row items-center" style={{ paddingHorizontal: 12, paddingTop: 9, paddingBottom: 6 }}>
                <MobileWorkspaceTitleButton {...headerSwitcher()!} />
              </View>
            </SiteTitle>
          ) : null}
          {props.bubbleTop?.(viewport.topHidden())}
          {props.children}
        </View>
        {keyboardClosed() ? props.bubbleFloating?.(viewport.topHidden()) : null}
        {keyboardClosed() ? (
          <VenireEnergyFloatingDock
            {...props.dock}
            onPressWorkspace={showsDockWorkspaceEntry(placement()) ? props.dock.onPressWorkspace : undefined}
            hidden={dockHidden}
          />
        ) : null}
      </View>
    </SiteChrome.Provider>
  );
}

/** Nested pages can replace a scroll owner without changing the shell route. */
export function SiteScroll(props: Pick<ScrollProps, "class" | "style" | "testID" | "accessibilityLabel" | "children" | "contentStyle">) {
  const chrome = SiteChrome();
  if (chrome) untracked(chrome.reset);
  return (
    <Scroll class={props.class} style={props.style} testID={props.testID}
      accessibilityLabel={props.accessibilityLabel} contentStyle={props.contentStyle}
      onScroll={chrome?.onScroll}>
      {props.children}
    </Scroll>
  );
}

/** Collapse the measured title without unmounting its controls or the feed. */
export function SiteTitle(props: {
  children?: JSX.Element;
  divider?: boolean;
  hideWorkspaceSwitcher?: boolean;
}) {
  const chrome = SiteChrome();
  if (!chrome) return props.children;
  const theme = useVenireExpressiveTheme();
  const switcher = () => (props.hideWorkspaceSwitcher ? undefined : chrome.workspaceSwitcher());
  if (!props.hideWorkspaceSwitcher) cleanup(chrome.registerTitle());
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
        borderBottomWidth: props.divider ? 1 : 0,
        borderBottomColor: theme().colors.outlineVariant,
        ...buildVenireTransitionStyle(motion(), "transform, opacity"),
      }}>
        {switcher() ? (
          <View class="flex-row items-start" style={{ minWidth: 0 }}>
            <View style={{ flexShrink: 0, paddingLeft: 12, paddingTop: 9, paddingBottom: 9 }}>
              <MobileWorkspaceTitleButton {...switcher()!} />
            </View>
            <View class="flex-1" style={{ minWidth: 0 }}>
              {props.children}
            </View>
          </View>
        ) : props.children}
      </View>
    </View>
  );
}
