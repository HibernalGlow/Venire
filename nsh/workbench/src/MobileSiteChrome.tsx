import { computed, context, effect, Scroll, signal, View, type JSX, type ScrollEvent, type ScrollProps } from "nsh";
import { StateFacade } from "venire-state-nshm";
import { buildVenireTransitionStyle, resolveVenireMotionTierFromSettings, useVenireMotionRole, VenireMotionScope } from "../../packages/venire-ui/src/components/expressive/expressive_motion";
import { VenireEnergyFloatingDock, type VenireEnergyFloatingDockProps } from "../../packages/venire-ui/src/components/mobile";
import type { AppMobileSafeAreaState } from "./appMobileShell";
import type { FreyaSharedStore } from "./freyaSharedStore";

interface ChromeView { top_hidden: boolean; dock_hidden: boolean }
interface SiteViewport {
  reset: () => void;
  topHidden: () => boolean;
  onScroll: (event: ScrollEvent) => void;
}

// Only the primary vertical scroll owner opts in. Embedded grids, horizontal
// tabs, modals and the detail reader keep their own independent scroll events.
export const SiteChrome = context<SiteViewport | null>(null);

interface MobileSiteProps {
  shell: AppMobileSafeAreaState;
  store: FreyaSharedStore;
  route: () => string;
  dock: VenireEnergyFloatingDockProps;
  bubbleTop?: (hidden: boolean) => JSX.Element;
  bubbleFloating?: (hidden: boolean) => JSX.Element;
  bubbleHidesDock?: (hidden: boolean) => boolean;
  children?: JSX.Element;
}

export function MobileSiteChrome(props: MobileSiteProps) {
  const tier = () => resolveVenireMotionTierFromSettings({
    rawTier: props.store.stringValue("appearance.motionTier", ""),
    legacyReducedMotion: props.store.boolValue("appearance.reducedMotion", false),
  });
  return (
    <VenireMotionScope tier={tier()}>
      <MobileSiteFrame shell={props.shell} store={props.store} route={props.route} dock={props.dock}>
        {props.children}
      </MobileSiteFrame>
    </VenireMotionScope>
  );
}

function MobileSiteFrame(props: MobileSiteProps) {
  const { shell, store } = props;
  const shown = { top_hidden: false, dock_hidden: false };
  const view = signal<ChromeView>(shown);
  const available = typeof StateFacade.scrollChrome === "function";
  function dispatch(event: object) {
    if (!available) return;
    const raw = StateFacade.scrollChrome(JSON.stringify(event));
    if (raw) view.set(JSON.parse(raw).data);
  }
  // Cached preference snapshots can update for unrelated writes. Only reset
  // when a navigation or chrome preference actually changes.
  const top = computed(() => store.boolValue("navigation.topBarHideOnScroll", true));
  const dock = computed(() => store.boolValue("navigation.bottomBarHideOnScroll",
    store.boolValue("navigation.autoHideBottomBar", true)));
  const route = computed(props.route);
  const keyboardClosed = computed(shell.dockVisible);
  const reset = () => {
    dispatch({ kind: "reset", top: keyboardClosed() && top(), dock: keyboardClosed() && dock() });
  };
  effect(() => { route(); reset(); });
  const viewport: SiteViewport = {
    reset,
    topHidden: () => view().top_hidden,
    onScroll: event => dispatch({
      kind: "scroll", offset: event.offset.y,
      extent: Math.max(0, event.contentSize.height - event.size.height),
    }),
  };
  const dockHidden = () => view().dock_hidden || !!props.bubbleHidesDock?.(viewport.topHidden());
  const motion = useVenireMotionRole("navTab");
  return (
    <SiteChrome.Provider value={viewport}>
      <View class="flex-1 flex-col relative overflow-hidden">
        <View class="flex-1" style={{
          paddingTop: shell.safeTop(),
          paddingBottom: dockHidden() ? shell.safeBottom() : shell.contentBottomPadding(),
          paddingLeft: shell.safeLeft(), paddingRight: shell.safeRight(),
          ...buildVenireTransitionStyle(motion(), "padding-bottom"),
        }}>
          {props.bubbleTop?.(viewport.topHidden())}
          {props.children}
        </View>
        {keyboardClosed() ? props.bubbleFloating?.(viewport.topHidden()) : null}
        {keyboardClosed() ? <VenireEnergyFloatingDock {...props.dock} hidden={dockHidden} /> : null}
      </View>
    </SiteChrome.Provider>
  );
}

/** Nested pages can replace a scroll owner without changing the shell route. */
export function SiteScroll(props: Pick<ScrollProps, "class" | "style" | "testID" | "accessibilityLabel" | "children" | "contentStyle">) {
  const chrome = SiteChrome();
  if (chrome) effect(chrome.reset);
  return (
    <Scroll class={props.class} style={props.style} testID={props.testID}
      accessibilityLabel={props.accessibilityLabel} contentStyle={props.contentStyle}
      onScroll={chrome?.onScroll}>
      {props.children}
    </Scroll>
  );
}

/** Collapse the measured title without unmounting its controls or the feed. */
export function SiteTitle(props: { children?: JSX.Element }) {
  const chrome = SiteChrome();
  if (!chrome) return props.children;
  const hidden = chrome.topHidden;
  const height = signal(0);
  const motion = useVenireMotionRole("navTab");
  return (
    <View accessibilityElementsHidden={hidden()} style={{
      overflow: hidden() ? "hidden" : "visible", flexShrink: 0, pointerEvents: hidden() ? "none" : "auto",
      height: hidden() ? 0 : height() || undefined,
      ...buildVenireTransitionStyle(motion(), "height"),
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
