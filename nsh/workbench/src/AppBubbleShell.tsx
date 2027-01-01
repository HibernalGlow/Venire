import { SystemMaterial } from "../../packages/venire-ui/src/components/chrome/system_material";
import { cleanup, computed, effect, signal, untracked, Scroll, Text, View, type JSX } from "nsh";
import { Button, Icon, IconButton } from "nsh-m3";
import { APPS, ARROW_BACK, CLOSE, EXPAND_MORE, MORE_HORIZ, OPEN_IN_FULL, PICTURE_IN_PICTURE, TAB } from "nsh-m3/icons/rounded";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { buildVenireTransitionStyle, useVenireMotionRole } from "../../packages/venire-ui/src/components/expressive/expressive_motion";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../../packages/venire-ui/src/components/expressive/VenireSuperellipseButtons";
import { VenireBubbleInlineEntry, VenireSidebarWorkspaceBubbles, type WorkspaceBubbleItem } from "../../packages/venire-ui/src/components/bubbles";
import { BubbleDragOverlay, BubbleDragScope, BubbleDragTarget, createBubbleDrag } from "../../packages/venire-ui/src/components/bubbles/BubbleDrag";
import { BubbleImageResolver } from "../../packages/venire-ui/src/components/bubbles/VenireWorkspaceBubbleAvatar";
import { resolveCachedImageUrl } from "./ptiloBackend";
import type { AppBubblesController } from "./appBubblesController";
import type { AppMobileSafeAreaState } from "./appMobileShell";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { AppBubbleIsland } from "./AppBubbleIsland";
import { AppBubblePages } from "./AppBubblePages";
import { RossiDiscoverWorkspace } from "../pages/rossi/RossiDiscoverWorkspace";
import { workspaceBubbleControls, type RossiBubbleSource } from "./workspaceBubbleControls";

interface ShellOptions {
  rossi: RossiBubbleSource;
  bubbles: AppBubblesController;
  store: FreyaSharedStore;
  enabled: () => boolean;
  shell: AppMobileSafeAreaState;
  compact: () => boolean;
  width: () => number;
  height: () => number;
  isDark: () => boolean;
  sidebarExpanded: () => boolean;
  translucent?: () => boolean;
}

function title(item?: WorkspaceBubbleItem) {
  return item?.specialPanelKind ? tr("bubble." + item.specialPanelKind) : item?.displayTitle ?? "";
}

function Action(props: { testID?: string; icon: string; label: string; onPress: () => void }) {
  return <IconButton testID={props.testID} size="small" accessibilityLabel={props.label} onPress={props.onPress}>
    <Icon source={props.icon} size={20} color="onSurface" />
  </IconButton>;
}

export function createBubbleShell(options: ShellOptions) {
  const { bubbles: app, rossi, store, enabled, shell, compact, width, height, isDark, sidebarExpanded } = options;
  const b = workspaceBubbleControls(app, rossi, store);
  const drag = createBubbleDrag({ width, height, classify: b.classify, dismiss: b.dismiss, cycle: b.cycle });
  cleanup(() => { drag.cancel(); app.dispose(); });
  const restore = computed(() => store.boolValue("navigation.restoreBubblesOnStartup", true));
  const mode = computed(() => store.stringValue("navigation.singleBubbleWindowMode", "FULLSCREEN"));
  effect(() => {
    if (!app.loaded()) return;
    const persist = restore(), window = mode();
    untracked(() => app.configure(persist, window));
  });
  const ready = computed(() => b.rossi() && rossi.pages.ready());
  effect(() => {
    if (ready()) b.configureRossi(mode());
  });
  const visible = () => enabled() && b.items().length > 0 && store.boolValue("navigation.showWorkspaceBubble", true);
  const focused = () => enabled() && b.activeBubbleId() !== null;
  const expanded = () => enabled() && b.barState() === "expanded" && b.items().length > 0;
  const floating = () => b.windowMode() === "floating";
  const listLabel = () => tr("bubble.list", { count: b.items().length });
  const Slot = (props: { edge: "up" | "down"; dock?: boolean }) => {
    const theme = useVenireExpressiveTheme();
    const slotItems = () => props.dock && b.activeItem() ? [b.activeItem()!] : b.items().slice(0, props.dock || (b.rossi() && compact()) ? 1 : 2);
    return <View class="flex-row items-center rounded-full" style={{ backgroundColor: theme().colors.surfaceContainerHigh }}>
      {b.barState() !== "stashed" ? slotItems().map(item =>
        <BubbleDragTarget item={item} edge={props.edge}>
          <VenireBubbleInlineEntry item={item} instanceOrdinal={item.ordinal ?? undefined}
            sidebarExpanded={() => false} selected={() => b.activeBubbleId() === item.workspaceId}
            isDark={isDark} onSelect={b.select} onDismiss={b.dismiss} onNavigate={b.cycle} />
        </BubbleDragTarget>) : null}
      <Action label={listLabel()} icon={b.barState() === "stashed" ? APPS : MORE_HORIZ} onPress={b.toggleBarExpanded} />
    </View>;
  };
  const inlineTop = () => b.inline() && b.placement() === "inTopBar";
  const inlineSlot = () => visible() && !focused() && inlineTop() ? <Slot edge="down" /> : null;
  const desktopFloat = () => b.rossi() && !compact() && b.placement() === "floatingAboveDock";
  const chrome = {
    bubbleTop: (hidden: boolean) => visible() && !focused() && !b.inline() && b.resolvePlacement(hidden).showInTopBar ?
      <View class="flex-row justify-end px-[12px]"><Slot edge="down" /></View> : null,
    bubbleFloating: (hidden: boolean) => visible() && !focused() && b.resolvePlacement(hidden).showFloatingCapsule ?
      <View class="absolute right-[14px]" style={{bottom: shell.dockBottomOffset() + 72}}><Slot edge="up" /></View> : null,
    bubbleHidesDock: (hidden: boolean) => visible() && b.resolvePlacement(hidden).hideBottomDock,
  };
  const dockSlot = () => visible() && !focused() && b.resolvePlacement().showInBottomDock ? <Slot edge="up" dock /> : null;
  const Rail = () => <If when={visible() && !inlineTop() && !desktopFloat()}>
    {b.barState() === "stashed" ? <Action label={listLabel()} icon={APPS} onPress={b.toggleBarExpanded} /> :
      <VenireSidebarWorkspaceBubbles items={b.items()} activeWorkspaceId={b.activeBubbleId}
          barState={b.barState} sidebarExpanded={sidebarExpanded} isDark={isDark}
          translucent={Boolean(options.translucent?.())}
          onSelectWorkspace={b.select} onDismissWorkspace={b.dismiss} onNavigate={b.cycle}
          onToggleExpandedBar={b.toggleBarExpanded} />
      }
  </If>;
  function Scope(props: { children?: JSX.Element }) {
    return <BubbleImageResolver.Provider value={resolveCachedImageUrl}>
      <BubbleDragScope.Provider value={drag}>{props.children}</BubbleDragScope.Provider>
    </BubbleImageResolver.Provider>;
  }
  function Stage(props: Pick<Parameters<typeof AppBubblePages>[0], "pages" | "detail">) {
    const material = SystemMaterial();
    const theme = useVenireExpressiveTheme();
    const motion = useVenireMotionRole("navWorkspace");
    const top = () => compact() ? shell.safeTop() : 0;
    const bottom = () => compact() ? shell.safeBottom() : 0;
    const anchor = () => compact() ? 0 : sidebarExpanded() ? 220 : 64;
    const inset = () => floating() ? (compact() ? 8 : 16) : 0;
    const vertical = () => floating() ? (compact() ? 8 : 12) : 0;
    const headerHeight = 44;
    const pull = signal(0);
    const progress = () => floating() && motion().enableSpatialTransform ? pull() : 0;
    const canShow = computed(() => enabled() && b.hasMounted());
    const hasOwnHeader = computed(() => {
      if (b.rossi()) return true;
      const item = b.activeItem();
      if (!item) return false;
      return (
        item.kind === "artist" ||
        item.kind === "novel" ||
        item.customKind === "imageDetail" ||
        item.route === "search" ||
        item.route === "settings" ||
        item.route === "quickReview"
      );
    });
    // Mirror Flutter workspace_floating_stage.dart: fullscreen desktop renders zero outer title bar
    // for self-headed workspaces so each page's own UI blends seamlessly without double headers.
    const hideHeader = computed(() => !floating() && !compact() && hasOwnHeader());
    const openTop = () => inlineTop() || compact() && (focused() || b.resolvePlacement().showInTopBar);
    const windowActions = () => {
      const list: { testID?: string; label: string; icon: string; onPress: () => void }[] = [];
      if (!compact()) {
        list.push({ label: listLabel(), icon: APPS, onPress: b.toggleBarExpanded });
      }
      if (b.rossi()) {
        list.push({
          testID: "rossi-dock",
          label: tr("rossi.dock"),
          icon: TAB,
          onPress: () => {
            const id = b.activeBubbleId();
            if (id) rossi.pages.send({ op: "dock", id });
          },
        });
      }
      list.push({
        label: tr(floating() ? "bubble.full" : "bubble.float"),
        icon: floating() ? OPEN_IN_FULL : PICTURE_IN_PICTURE,
        onPress: b.toggleFloating,
      });
      list.push({
        label: tr("bubble.collapse"),
        icon: EXPAND_MORE,
        onPress: () => b.setWindowMode("collapsed"),
      });
      list.push({
        label: tr("bubble.close", { name: title(b.activeItem()) }),
        icon: CLOSE,
        onPress: () => b.dismiss(b.activeBubbleId()!),
      });
      return list;
    };
    return <>
      {desktopFloat() && visible() && !focused() ?
        <View class="absolute right-[14px] bottom-[14px]"><Slot edge="up" /></View> : null}
      {focused() && floating() ? <View class="absolute inset-0" style={{left:anchor(),backgroundColor:"rgba(0,0,0,0.36)"}}
        onPress={b.navigateBackInWorkspace} /> : null}
      <If when={canShow()}>
        <View testID="workspace-bubble-stage" class="absolute overflow-hidden flex-col" accessibilityElementsHidden={!focused()}
          style={{ left: anchor() + inset(), top: top() + vertical(), right: inset(), bottom: bottom() + vertical(),
            transform: progress() ? [{ translateY: progress() * 18 }, { scale: 1 - progress() * 0.04 }] : undefined,
            pointerEvents: focused() ? "auto" : "none", flexDirection:"column", paddingTop: hideHeader() ? 0 : headerHeight, display: focused() ? undefined : "none",
            backgroundColor: material.paint(floating() ? "overlay" : "content", theme().colors.surface), borderRadius: floating() ? 24 : 0, borderWidth: floating() ? 1 : 0, borderColor: theme().colors.outlineVariant,
            ...buildVenireTransitionStyle(motion(), "border-radius") }}
          onKeyDown={e => { if (e.key === "Escape" && focused()) b.navigateBackInWorkspace(); }}>
          {hideHeader() ? null : <View class="flex-row items-center px-[8px] gap-[6px]"
            style={{position:"absolute",top:0,left:0,right:0,height:headerHeight,minWidth:0,backgroundColor:"transparent"}}>
            <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
              <VenireSuperellipseConnectedItem
                index={0}
                count={1}
                size={32}
                outerRadius={16}
                label=""
                leadingIcon={<Icon source={ARROW_BACK} size={18} color="onSurface" />}
                accessibilityLabel={tr("bubble.back")}
                onPress={b.navigateBackInWorkspace}
              />
            </VenireSuperellipseConnectedGroup>
            {compact() ? <View class="flex-1 items-center justify-center" style={{minWidth:0}}>
              <AppBubbleIsland bubbles={b} title={() => title(b.activeItem())} isDark={isDark} onPull={v => pull.set(v)} />
            </View> : <View class="flex-1" style={{minWidth:0}} />}
            <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
              {windowActions().map((act, idx, arr) => (
                <VenireSuperellipseConnectedItem
                  testID={act.testID}
                  index={idx}
                  count={arr.length}
                  size={32}
                  outerRadius={16}
                  label=""
                  leadingIcon={<Icon source={act.icon} size={18} color="onSurface" />}
                  accessibilityLabel={act.label}
                  onPress={act.onPress}
                />
              ))}
            </VenireSuperellipseConnectedGroup>
          </View>}
          {b.rossi() ? <RossiDiscoverWorkspace detachedOnly pages={rossi.pages} detailHost={props.detail}
            compact={compact()} sharedStore={store} onOpenComic={rossi.pages.openComic} /> :
            <AppBubblePages {...props} compact={compact} bubbles={app} />}
        </View>
      </If>
      {expanded() ? <View testID="workspace-bubble-list" class="absolute inset-0">
        <View class="absolute inset-0" onPress={() => b.setBarState("collapsed")} />
        <View class="absolute flex-col p-[8px] gap-[6px]" style={{
          left: compact() ? 12 : anchor() + 6, width: Math.min(334, width() - 24),
          top: openTop() ? top() + 6 : undefined, bottom: openTop() ? undefined : bottom() + 12,
          maxHeight: Math.max(120, height() - top() - bottom() - 36),
          backgroundColor: material.paint("overlay", theme().colors.surfaceContainerHigh), borderRadius: 24, borderWidth: 1, borderColor: theme().colors.outlineVariant,
        }} onKeyDown={e => { if (e.key === "Escape") b.navigateBackInWorkspace(); }}>
          <View class="flex-row items-center px-[8px]">
            <Text class="flex-1 font-bold" style={{color:theme().colors.onSurface}}>{listLabel()}</Text>
            <Button variant="text" size="small" label={tr("bubble.stash")} onPress={() => b.setBarState("stashed")} />
            <Action label={tr("bubble.collapse")} icon={EXPAND_MORE} onPress={() => b.setBarState("collapsed")} />
          </View>
          <Scroll style={{ maxHeight: Math.max(80, height() - top() - bottom() - 140) }}>
            <View class="flex-col gap-[6px]">
              {b.items().slice(0, b.overflowOpen() ? undefined : 5).map(item =>
                <BubbleDragTarget item={item} edge={!compact() ? "left" : openTop() ? "down" : "up"}>
                  <VenireBubbleInlineEntry item={item} instanceOrdinal={item.ordinal ?? undefined}
                    sidebarExpanded={() => true} isDark={isDark} selected={() => b.activeBubbleId() === item.workspaceId}
                    onSelect={b.select} onDismiss={b.dismiss} onNavigate={b.cycle} />
                </BubbleDragTarget>)}
            </View>
          </Scroll>
          {b.items().length > 5 ? <Button variant="tonal" label={tr(b.overflowOpen() ? "bubble.collapse" : "bubble.more")}
            onPress={b.toggleOverflow} /> : null}
        </View>
      </View> : null}
      <BubbleDragOverlay isDark={isDark} />
    </>;
  }
  const manualPhase = signal<"idle" | "syncing" | "success">("idle");
  let successTimer: ReturnType<typeof setTimeout> | null = null;
  cleanup(() => { if (successTimer) clearTimeout(successTimer); });
  const syncPhase = (): "idle" | "syncing" | "success" | "failure" => {
    if (manualPhase() === "syncing") return "syncing";
    if (enabled() && !b.rossi() && app.lastError()) return "failure";
    return manualPhase();
  };
  const triggerSync = () => {
    if (b.rossi() || manualPhase() === "syncing") return;
    if (successTimer) { clearTimeout(successTimer); successTimer = null; }
    manualPhase.set("syncing");
    void app.retry().then(() => {
      if (app.lastError()) {
        manualPhase.set("idle");
        return;
      }
      manualPhase.set("success");
      successTimer = setTimeout(() => {
        manualPhase.set("idle");
        successTimer = null;
      }, 2000);
    }).catch(() => {
      manualPhase.set("idle");
    });
  };
  const syncAction = {
    phase: syncPhase,
    pendingCount: () => 0,
    errorMessage: () => (enabled() && !b.rossi() ? app.lastError() : null),
    onPress: triggerSync,
  };
  return { Scope, Stage, Rail, chrome, dockSlot, inlineSlot, syncAction,
    count: () => b.items().length, toggleBarExpanded: b.toggleBarExpanded,
    back: () => (expanded() || focused()) && b.navigateBackInWorkspace(),
    collapse: () => {
      drag.cancel();
      if (focused() || expanded()) b.setWindowMode("collapsed");
    },
    openSpecial: (panel: "search" | "settings" | "quickReview", fallback: (id: string) => void) => {
      if (enabled() && !b.rossi() && store.boolValue("navigation." + panel + "InBubble", false)) app.openSpecialPanel(panel);
      else fallback(panel);
    },
  };
}
