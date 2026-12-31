import { cleanup, computed, effect, signal, untracked, Scroll, Text, View, type JSX } from "nsh";
import { Button, Icon, IconButton } from "nsh-m3";
import { APPS, ARROW_BACK, CLOSE, EXPAND_MORE, MORE_HORIZ, OPEN_IN_FULL, PICTURE_IN_PICTURE } from "nsh-m3/icons/rounded";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { buildVenireTransitionStyle, useVenireMotionRole } from "../../packages/venire-ui/src/components/expressive/expressive_motion";
import { VenireBubbleInlineEntry, VenireSidebarWorkspaceBubbles, type WorkspaceBubbleItem } from "../../packages/venire-ui/src/components/bubbles";
import { BubbleDragOverlay, BubbleDragScope, BubbleDragTarget, createBubbleDrag } from "../../packages/venire-ui/src/components/bubbles/BubbleDrag";
import { BubbleImageResolver } from "../../packages/venire-ui/src/components/bubbles/VenireWorkspaceBubbleAvatar";
import { resolveCachedImageUrl } from "./ptiloBackend";
import type { AppBubblesController } from "./appBubblesController";
import type { AppMobileSafeAreaState } from "./appMobileShell";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { AppBubbleIsland } from "./AppBubbleIsland";
import { AppBubblePages } from "./AppBubblePages";

interface ShellOptions {
  bubbles: AppBubblesController;
  store: FreyaSharedStore;
  enabled: () => boolean;
  shell: AppMobileSafeAreaState;
  compact: () => boolean;
  width: () => number;
  height: () => number;
  isDark: () => boolean;
  sidebarExpanded: () => boolean;
}

function title(item?: WorkspaceBubbleItem) {
  return item?.specialPanelKind ? tr("bubble." + item.specialPanelKind) : item?.displayTitle ?? "";
}

function Action(props: { icon: string; label: string; onPress: () => void }) {
  return <IconButton size="small" accessibilityLabel={props.label} onPress={props.onPress}>
    <Icon source={props.icon} size={20} color="onSurface" />
  </IconButton>;
}

export function createBubbleShell(options: ShellOptions) {
  const { bubbles: b, store, enabled, shell, compact, width, height, isDark, sidebarExpanded } = options;
  const drag = createBubbleDrag({ width, height, classify: b.classify, dismiss: b.dismiss, cycle: b.cycle });
  cleanup(() => { drag.cancel(); b.dispose(); });
  const restore = computed(() => store.boolValue("navigation.restoreBubblesOnStartup", true));
  const mode = computed(() => store.stringValue("navigation.singleBubbleWindowMode", "FULLSCREEN"));
  effect(() => {
    if (!b.loaded()) return;
    const persist = restore(), window = mode();
    untracked(() => b.configure(persist, window));
  });
  const visible = () => enabled() && b.items().length > 0 && store.boolValue("navigation.showWorkspaceBubble", true);
  const focused = () => enabled() && b.activeBubbleId() !== null;
  const expanded = () => enabled() && b.barState() === "expanded" && b.items().length > 0;
  const floating = () => b.windowMode() === "floating";
  const listLabel = () => tr("bubble.list", { count: b.items().length });
  const Slot = (props: { edge: "up" | "down"; dock?: boolean }) => {
    const theme = useVenireExpressiveTheme();
    const slotItems = () => props.dock && b.activeItem() ? [b.activeItem()!] : b.items().slice(0, props.dock ? 1 : 2);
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
  const chrome = {
    bubbleTop: (hidden: boolean) => visible() && !focused() && b.resolvePlacement(hidden).showInTopBar ?
      <View class="flex-row justify-end px-[12px]"><Slot edge="down" /></View> : null,
    bubbleFloating: (hidden: boolean) => visible() && !focused() && b.resolvePlacement(hidden).showFloatingCapsule ?
      <View class="absolute right-[14px]" style={{bottom: shell.dockBottomOffset() + 72}}><Slot edge="up" /></View> : null,
    bubbleHidesDock: (hidden: boolean) => visible() && b.resolvePlacement(hidden).hideBottomDock,
  };
  const dockSlot = () => visible() && !focused() && b.resolvePlacement().showInBottomDock ? <Slot edge="up" dock /> : null;
  const Rail = () => <If when={visible()}>
    {b.barState() === "stashed" ? <Action label={listLabel()} icon={APPS} onPress={b.toggleBarExpanded} /> :
      <VenireSidebarWorkspaceBubbles items={b.items()} activeWorkspaceId={b.activeBubbleId}
          barState={b.barState} sidebarExpanded={sidebarExpanded} isDark={isDark}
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
    const theme = useVenireExpressiveTheme();
    const motion = useVenireMotionRole("navWorkspace");
    const top = () => compact() ? shell.safeTop() : 0;
    const bottom = () => compact() ? shell.safeBottom() : 0;
    const anchor = () => compact() ? 0 : sidebarExpanded() ? 220 : 64;
    const inset = () => floating() ? (compact() ? 8 : 16) : 0;
    const vertical = () => floating() ? (compact() ? 8 : 12) : 0;
    const pull = signal(0);
    const progress = () => floating() && motion().enableSpatialTransform ? pull() : 0;
    const canShow = computed(() => enabled() && b.view().mountedIds.length > 0);
    const openTop = () => compact() && (focused() || b.resolvePlacement().showInTopBar);
    return <>
      {focused() && floating() ? <View class="absolute inset-0" style={{left:anchor(),backgroundColor:"rgba(0,0,0,0.36)"}}
        onPress={b.navigateBackInWorkspace} /> : null}
      <If when={canShow()}>
        <View class="absolute overflow-hidden" accessibilityElementsHidden={!focused()}
          style={{ left: anchor() + inset(), top: top() + vertical(), right: inset(), bottom: bottom() + vertical(),
            transform: progress() ? [{ translateY: progress() * 18 }, { scale: 1 - progress() * 0.04 }] : undefined,
            pointerEvents: focused() ? "auto" : "none", display: focused() ? "flex" : "none",
            backgroundColor: theme().colors.surface, borderRadius: floating() ? 24 : 0, borderWidth: floating() ? 1 : 0, borderColor: theme().colors.outlineVariant,
            ...buildVenireTransitionStyle(motion(), "border-radius") }}
          onKeyDown={e => { if (e.key === "Escape" && focused()) b.navigateBackInWorkspace(); }}>
          <View class="flex-row items-center px-[6px] h-[52px] gap-[4px]" style={{backgroundColor:theme().colors.surfaceContainerLow}}>
            <Action label={tr("bubble.back")} icon={ARROW_BACK} onPress={b.navigateBackInWorkspace} />
            {compact() ? <View class="flex-1 items-center justify-center">
              <AppBubbleIsland bubbles={b} title={() => title(b.activeItem())} isDark={isDark} onPull={v => pull.set(v)} />
            </View> : <>
              <Text class="flex-1 truncate font-bold text-[15px]" style={{color:theme().colors.onSurface}}>{title(b.activeItem())}</Text>
              <Action label={listLabel()} icon={APPS} onPress={b.toggleBarExpanded} />
            </>}
            <Action label={tr(floating() ? "bubble.full" : "bubble.float")} icon={floating() ? OPEN_IN_FULL : PICTURE_IN_PICTURE} onPress={b.toggleFloating} />
            <Action label={tr("bubble.collapse")} icon={EXPAND_MORE} onPress={() => b.setWindowMode("collapsed")} />
            <Action label={tr("bubble.close", {name: title(b.activeItem())})} icon={CLOSE} onPress={() => b.dismiss(b.activeBubbleId()!)} />
          </View>
          <AppBubblePages {...props} compact={compact} bubbles={b} />
        </View>
      </If>
      {expanded() ? <View class="absolute inset-0">
        <View class="absolute inset-0" onPress={() => b.setBarState("collapsed")} />
        <View class="absolute p-[8px] gap-[6px]" style={{
          left: compact() ? 12 : anchor() + 6, width: Math.min(334, width() - 24),
          top: openTop() ? top() + 6 : undefined, bottom: openTop() ? undefined : bottom() + 12,
          maxHeight: Math.max(120, height() - top() - bottom() - 36),
          backgroundColor: theme().colors.surfaceContainerHigh, borderRadius: 24, borderWidth: 1, borderColor: theme().colors.outlineVariant,
        }} onKeyDown={e => { if (e.key === "Escape") b.navigateBackInWorkspace(); }}>
          <View class="flex-row items-center px-[8px]">
            <Text class="flex-1 font-bold" style={{color:theme().colors.onSurface}}>{listLabel()}</Text>
            <Button variant="text" size="small" label={tr("bubble.stash")} onPress={() => b.setBarState("stashed")} />
            <Action label={tr("bubble.collapse")} icon={EXPAND_MORE} onPress={() => b.setBarState("collapsed")} />
          </View>
          <Scroll style={{ maxHeight: Math.max(80, height() - top() - bottom() - 140) }}>
            <View class="gap-[6px]">
              {b.items().slice(0, b.view().overflowOpen ? undefined : 5).map(item =>
                <BubbleDragTarget item={item} edge={!compact() ? "left" : openTop() ? "down" : "up"}>
                  <VenireBubbleInlineEntry item={item} instanceOrdinal={item.ordinal ?? undefined}
                    sidebarExpanded={() => true} isDark={isDark} selected={() => b.activeBubbleId() === item.workspaceId}
                    onSelect={b.select} onDismiss={b.dismiss} onNavigate={b.cycle} />
                </BubbleDragTarget>)}
            </View>
          </Scroll>
          {b.items().length > 5 ? <Button variant="tonal" label={tr(b.view().overflowOpen ? "bubble.collapse" : "bubble.more")}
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
    if (enabled() && b.lastError()) return "failure";
    return manualPhase();
  };
  const triggerSync = () => {
    if (manualPhase() === "syncing") return;
    if (successTimer) { clearTimeout(successTimer); successTimer = null; }
    manualPhase.set("syncing");
    void b.retry().then(() => {
      if (b.lastError()) {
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
    errorMessage: () => (enabled() ? b.lastError() : null),
    onPress: triggerSync,
  };
  return { Scope, Stage, Rail, chrome, dockSlot, syncAction,
    back: () => (expanded() || focused()) && b.navigateBackInWorkspace(),
    collapse: () => { if (focused() || expanded()) b.setWindowMode("collapsed"); },
    openSpecial: (panel: "search" | "settings" | "quickReview", fallback: (id: string) => void) => {
      if (enabled() && store.boolValue("navigation." + panel + "InBubble", false)) b.openSpecialPanel(panel);
      else fallback(panel);
    },
  };
}
