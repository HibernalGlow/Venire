import {
  Animated, cleanup, createAnimatedValue, effect, Image, gpuView, nativeComponent, keymap, reduceMotion, untracked,
  signal, Text, View, pixelRatio, type PixelSize,
} from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { platform } from "os";
import { OperationBinding, Reader, ReaderPreview } from "venire-reader";
import { createReaderPreviewRequests } from "./rossi_preview_requests";
import { RossiPageOverview, type OverviewChapters } from "./RossiPageOverview";
import { useVenireMotionRole } from "../../../venire-ui/src/components/expressive/expressive_motion";
import { createImageBuffer, type ImageSpread, type PageImage } from "./rossi_image_buffer";
import { readerImageBox, type ReaderImageRequest } from "./rossi_pixel_layout";
import { imageEnhancement } from "./rossi_image_enhancement";
import { RossiReaderTopBar } from "./RossiReaderTopBar";
import { RossiReaderSettingsPopover } from "./RossiReaderSettingsPopover";
import { RossiReaderBottomBar } from "./RossiReaderBottomBar";
import {
  RossiReaderEdgeProgressBar,
  RossiReaderPageInfoBadge,
  RossiReaderPreTranslateProgress,
  RossiReaderSlideshowProgress,
} from "./RossiReaderOverlayHud";
import {
  ROSSI_HOVER_TRIGGER_HEIGHT,
  createRossiHoverRevealController,
  isHoverRevealLockReleased,
} from "./rossi_hover_reveal";
import { RossiRadialMenuOverlay } from "./RossiRadialMenuOverlay";
import {
  DEFAULT_NINE_GRID_LABELS,
  NINE_GRID_AREAS,
  migrateBindingBundle,
  actionDisplayLabel,
  dispatchResolvedAction,
  getNineGridActionMap,
  keyEventToInputDescriptor,
  loadActionCatalog,
  loadDefaultBundle,
  loadRadialSlots,
  publishActiveBindings,
  readActiveBindings,
  resolveBindingForInput,
  resolveNineGridCell,
  resolveOperationBindingBridge,
  readActiveWheelPaging,
  type InputDescriptor,
  type OperationBindingEntry,
} from "./rossi_operation_binding";
import { fitPreference, layoutPreference, preferredDirection, preferredMode, readerPreferenceWriter, type ReaderPreferencePatch } from "./rossi_reader_preferences";
import { createWheelDispatcher } from "./rossi_wheel";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import {
  DEFAULT_READER_TRANSLATE_STATE,
  DEFAULT_READER_UPSCALE_STATE,
  applyReaderScale,
  openReaderSession,
  type ReaderEvents, type ReaderViewportProps,
  type ReaderPageEvent,
  type ReaderSettings,
  type ReaderTranslateState,
  type ReaderUpscaleState,
  type RossiReaderPreferences,
  type RossiSourceDescriptor,
  type TranslateDisplayMode,
} from "./rossi_native_session";
import {
  createRossiJumpHistory,
  recordRossiJump,
  stepRossiJumpBack,
  stepRossiJumpForward,
  type RossiJumpHistoryState,
  type RossiReaderFitMode,
  type RossiReaderLayoutMode,
  type RossiReaderPanelId,
} from "./rossi_reader_contract";

export type { RossiSourceDescriptor } from "./rossi_native_session";

export interface RossiNativeReaderProps {
  readonly rossiPreferences?: RossiReaderPreferences;
  readonly onSavePreferences: (patch: ReaderPreferencePatch) => boolean;
  readonly overviewChapters?: OverviewChapters;
  readonly sourceDescriptor: RossiSourceDescriptor;
  readonly onClose: () => void;
  readonly title?: string;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  readonly safeAreaTop?: number;
  readonly safeAreaBottom?: number;
  readonly isMediaPage?: (index: number) => boolean;
  readonly resolveImage?: (src: string) => Promise<string>;
  readonly onJumpReady?: (jump: (index: number) => void) => void;
  readonly onPageChange?: (pageIndex: number) => void;
  readonly bookmarked?: (pageIndex: number) => boolean;
  readonly onToggleBookmark?: (pageIndex: number) => void;
  readonly onOpenDetail?: (pageIndex: number) => void;
}

const Viewport = gpuView<ReaderViewportProps, ReaderEvents>("venire-reader/viewport", {
  props: ["session", "panX", "panY", "pinchScale", "scrollY", "loupeX", "loupeY", "loupeSize", "transitionMs"],
  events: ["pageChanged", "loadState", "zoomChanged", "error", "settingsChanged", "orderChanged", "upscaleChanged"],
});

const ArchivePage = nativeComponent<
  {request: ReaderImageRequest},
  {dimensions: PixelSize; settled: boolean}
>("dev.venire/archive-page", {props: ["request"], events: ["dimensions", "settled"]});

export function RossiNativeReader(props: RossiNativeReaderProps) {
  registerReaderLabels();
  const source = props.sourceDescriptor;
  const title = (source.kind === "local" ? source.path.split("/").pop() : source.kind === "ptilo" ? source.artworkId : `${source.comicId}/${source.chapterId}`)?.trim() || undefined;
  const width = signal(props.viewportWidth ?? 1280);
  const height = signal(props.viewportHeight ?? 800);
  const initialCount = source.kind === "local" ? 0 : source.pages.length;
  const initialPage = Math.max(0, Math.min(source.page ?? 0, Math.max(0, initialCount - 1)));
  const page = signal(initialPage);
  const sourcePage = signal(initialPage);
  const order = signal<readonly number[]>([]);
  const count = signal(initialCount);
  const zoom = signal(1);
  const native = signal<ReaderSettings | undefined>(undefined);
  const upscale = signal<ReaderUpscaleState>(DEFAULT_READER_UPSCALE_STATE);
  const translate = signal<ReaderTranslateState>(DEFAULT_READER_TRANSLATE_STATE);
  const saveFailed = signal(false);
  const {preferences, save, toggle: flip} = readerPreferenceWriter(props.rossiPreferences, props.onSavePreferences, v => saveFailed.set(v));
  const fitLabel = () => native()?.fit ?? preferences.readerFitMode ?? "original";
  const layoutLabel = () => native()?.mode ?? preferredMode(preferences);
  const directionLabel = () => native()?.direction ?? preferredDirection(preferences);
  const pinchLabel = signal(1);
  const visible = signal(true);
  const topPinned = signal(preferences.topBarPinned ?? false);
  const bottomPinned = signal(preferences.bottomBarPinned ?? false);
  const showTop = () => visible() || topPinned();
  const showBottom = () => visible() || bottomPinned();
  const topHovered = signal(false);
  const bottomHovered = signal(false);
  const sliderRolling = signal(false);
  const hoverRevealEnabled = signal(preferences.hoverRevealEnabled ?? (platform() !== "ios" && platform() !== "android"));
  const topRevealed = () => showTop() || topHovered();
  const bottomRevealed = () => showBottom() || bottomHovered();
  const showEdgeProgress = signal(preferences.showBottomProgressBar ?? true);
  const showPageBadge = signal(preferences.pageInfoShowPage ?? true);
  const upscaleAuto = signal(preferences.upscaleAutoEnabled ?? false), upscaleThreshold = signal(preferences.upscaleResolutionThreshold ?? "720P");
  const upscaleConditional = signal(preferences.upscaleConditionalEnabled ?? false), translateStage = signal(preferences.translatePreprocessStage ?? "translate");
  const translateAuto = signal(preferences.translateAutoPage ?? false), translateSkipInpaint = signal(preferences.translateSkipInpaint ?? false);
  const jumpHistory = signal<RossiJumpHistoryState>(createRossiJumpHistory());
  const thumbnails = signal(preferences.showThumbnailStrip ?? true);
  const loupe = signal(preferences.magnifierEnabled ?? false);
  const radialOpen = signal(false);
  const nineGridPreview = signal(false);

  const bindingBridge = () => resolveOperationBindingBridge(OperationBinding);
  const mediaMotion = useVenireMotionRole("mediaChrome");
  const turnDuration = () => preferences?.noAnimation || reduceMotion() ? 0 : mediaMotion().durationMs;
  const bridge = bindingBridge();
  const saved = bridge && preferences?.bindingsJson
    ? migrateBindingBundle(bridge, preferences.bindingsJson).document : undefined;
  const existing = readActiveBindings();
  const bindings = saved?.bindings ?? (!props.rossiPreferences && existing.length ? existing : undefined)
    ?? (bridge ? loadDefaultBundle(bridge)?.bindings : undefined) ?? [];
  publishActiveBindings(bindings, props.rossiPreferences ? preferences.wheelPaging : readActiveWheelPaging());
  const dispatchWheel = createWheelDispatcher();
  const activeBindings = () => preferences?.bindingsRuntime === false ? [] : readActiveBindings();

  const panel = signal<RossiReaderPanelId | null>(null);
  const popup = signal<"overview" | "settings" | null>(null);
  const overview = () => popup() === "overview";
  const requestPreview = createReaderPreviewRequests(source, props.resolveImage,
    (id, index) => ReaderPreview.thumbnailUri(id, index));
  const previewReady = signal(false);
  const loading = signal(true);
  const error = signal<string | null>(null);
  const session = signal<ReturnType<typeof openReaderSession<typeof Reader>>>(null);
  const x = createAnimatedValue(0);
  const y = createAnimatedValue(0);
  const pinch = createAnimatedValue(1);
  const loupeX = createAnimatedValue(0);
  const loupeY = createAnimatedValue(0);
  const reset = () => {
    pinch.set(1);
    pinchLabel.set(1);
    x.set(0);
    y.set(0);
  };
  // GPUI projects imagePages while AppKit uses the GPU event stream.
  type Snapshot = ReaderPageEvent & ReaderSettings & {
    imagePages?: number[]; order: number[]; slideshowIntervalMs: number; slideshowPaused: boolean;
  };
  const spread = signal<readonly number[]>([]);
  const layers = signal<readonly ImageSpread[]>([]);
  const ready = signal(false);
  const selection = signal(0);
  const enhanced = imageEnhancement(Reader, () => {
    const handle = session();
    const id = handle?.session;
    selection();
    native();
    zoom();
    order();
    sourcePage();
    if (!id || !handle.owns(id) || !ready() || !spread().length || props.isMediaPage?.(sourcePage())) return;
    return { session: id, width: width() * pinchLabel(), height: height() * pinchLabel() };
  }, state => upscale.set(state));
  const images = createImageBuffer(
    next => layers.set(next),
    () => {
      ready.set(true);
      loading.set(false);
      error.set(null);
      syncProjection();
    },
    () => {
      loading.set(false);
      error.set(readerLabel("failed"));
    },
  );
  function settleImage(item: PageImage, ok: boolean) {
    if (session()?.owns(native()?.session ?? 0)) images.settled(item, ok);
  }
  const localReader = Reader as typeof Reader & {
    prepareLocal(session: number): Promise<boolean>;
    localPageUri(session: number, index: number): Promise<string>;
  };
  function syncProjection(force = false) {
    const view: Snapshot = JSON.parse(Reader.getViewModel()).data;
    const pages = view?.imagePages;
    if (!pages?.length || !session()?.owns(view.session)) return;
    previewReady.set(true);
    native.set({...view, intervalMs: view.slideshowIntervalMs, paused: view.slideshowPaused});
    zoom.set(view.zoom);
    order.set(view.order);
    if (props.isMediaPage?.(view.sourcePage)) {
      ready.set(false);
      spread.set([]);
      images.reset();
      receivePage(view);
      return;
    }
    const same = !force && pages.join(",") === spread().join(",");
    if (same && ready()) {
      receivePage(view);
      return;
    }
    page.set(view.page);
    count.set(view.pageCount);
    sourcePage.set(view.sourcePage);
    if (same) return;
    spread.set(pages);
    ready.set(false);
    loading.set(true);
    error.set(null);
    void images.request(
      pages.filter(index => !props.isMediaPage?.(index)),
      async index => {
        if (source.kind === "local") return localReader.localPageUri(view.session, index);
        if (typeof Reader.imagePageUri === "function") return Reader.imagePageUri(view.session, index);
        const src = source.pages[index].src;
        return props.resolveImage ? props.resolveImage(src) : src;
      },
      () => !!session()?.owns(view.session),
    );
  }
  function retry() {
    if (!spread().length || !session()?.owns(native()?.session ?? 0)) return open();
    // Retry the failed image request without tearing down the visible spread.
    syncProjection(true);
  }
  let closing = false;
  const open = () => {
    closing = false;
    session()?.dispose();
    session.set(null);
    previewReady.set(false);
    popup.set(null);
    panel.set(null);
    error.set(null);
    loading.set(true);
    page.set(initialPage);
    sourcePage.set(initialPage);
    order.set([]);
    count.set(initialCount);
    zoom.set(1);
    native.set(undefined);
    upscale.set(DEFAULT_READER_UPSCALE_STATE);
    translate.set(DEFAULT_READER_TRANSLATE_STATE);
    jumpHistory.set(createRossiJumpHistory());
    visible.set(true);
    reset();
    try {
      spread.set([]);
      images.reset();
      ready.set(false);
      const handle = openReaderSession(Reader, source, syncProjection, preferences);
      if (handle) {
        session.set(handle);
        const pagesReady = () => {
          const sort = preferences.readerPageOrderMode;
          if (sort && sort !== "original") handle.run(r => r.setSort(sort));
          else syncProjection();
        };
        if (source.kind === "local" && typeof localReader.prepareLocal === "function") {
          void localReader.prepareLocal(handle.session).then(ok => {
            if (!handle.owns(handle.session)) return;
            if (!ok) throw Error(readerLabel("failed"));
            pagesReady();
          }).catch(() => {
            if (!handle.owns(handle.session)) return;
            loading.set(false);
            error.set(readerLabel("failed"));
          });
        } else pagesReady();
        syncEnhancementState();
        if (typeof Reader.restoreEnhancement === "function") {
          void Reader.restoreEnhancement(handle.session).then(restored => {
            if (!restored || !handle.owns(handle.session)) return;
            syncEnhancementState();
            selection.update(v => v + 1);
          });
        }
      }
      else error.set(readerLabel("failed"));
    } catch (e) {
      error.set(String(e));
    }
  };
  function syncEnhancementState() {
    try {
      const raw = Reader.getViewModel?.();
      if (!raw) return;
      const parsed = JSON.parse(raw) as { data?: { upscale?: ReaderUpscaleState; translate?: ReaderTranslateState } };
      if (parsed?.data?.upscale) upscale.set(parsed.data.upscale);
      if (parsed?.data?.translate) translate.set(parsed.data.translate);
    } catch {
      // Headless or mock host without getViewModel keeps local reactive state.
    }
  }
  function dispatchEnhancement(event: Record<string, unknown>, fallback?: () => void) {
    const handle = session();
    if (!handle?.owns(handle.session)) return;
    try {
      if (typeof Reader.dispatch === "function") {
        const res = JSON.parse(Reader.dispatch(JSON.stringify(event))) as { ok?: boolean };
        if (res?.ok) {
          syncEnhancementState();
          selection.update(v => v + 1);
          return;
        }
      }
    } catch {
      // Fall back to local signal update if native bridge is mocked.
    }
    fallback?.();
  }
  const hoverCtrl = createRossiHoverRevealController({
    isEnabled: () => hoverRevealEnabled() && platform() !== "ios" && platform() !== "android",
    isLockedOpen: () => visible() || sliderRolling() || panel() !== null || popup() !== null,
    onTopHoveredChange: hovered => topHovered.set(hovered),
    onBottomHoveredChange: hovered => bottomHovered.set(hovered),
  });
  let prevHoverLock = { menuVisible: visible(), sliderRolling: sliderRolling() };
  effect(() => {
    const nextLock = { menuVisible: visible(), sliderRolling: sliderRolling() };
    if (isHoverRevealLockReleased(prevHoverLock, nextLock)) {
      hoverCtrl.reconcileLockRelease();
    }
    prevHoverLock = nextLock;
  });
  untracked(open);
  cleanup(() => { hoverCtrl.dispose(); session()?.dispose(); });

  const close = () => {
    if (closing) return;
    closing = true;
    session()?.dispose();
    props.onClose();
  };
  const dismiss = () => {
    if (nineGridPreview()) nineGridPreview.set(false);
    else if (radialOpen()) radialOpen.set(false);
    else if (popup()) popup.set(null);
    else if (panel()) panel.set(null);
    else if (loupe()) { loupe.set(false); save({magnifierEnabled: false}); }
    else close();
  };
  const toggle = () => {
    popup.set(null);
    panel.set(null);
    visible.update(v => !v);
  };
  const toggleThumbnails = () => flip("showThumbnailStrip", thumbnails);
  const toggleTop = () => flip("topBarPinned", topPinned);
  const toggleBottom = () => flip("bottomBarPinned", bottomPinned);
  const goTo = (index: number) => session()?.run(r => { reset(); r.goTo(index); });
  const jumpTo = (index: number) => {
    jumpHistory.update(h => recordRossiJump(h, page(), index, count()));
    goTo(index);
  };
  const stepJumpBack = () => {
    const res = stepRossiJumpBack(jumpHistory(), page(), count());
    if (res.targetPage === null) return;
    jumpHistory.set(res.history);
    goTo(res.targetPage);
  };
  const stepJumpForward = () => {
    const res = stepRossiJumpForward(jumpHistory(), page(), count());
    if (res.targetPage === null) return;
    jumpHistory.set(res.history);
    goTo(res.targetPage);
  };
  const next = () => session()?.run(r => { reset(); r.next(); });
  const prev = () => session()?.run(r => { reset(); r.prev(); });
  props.onJumpReady?.(goTo);
  effect(() => {
    const settings = native();
    if (overview() || !ready() || !settings?.intervalMs || settings.paused || page() + 1 >= count()) return;
    const timer = setTimeout(next, settings.intervalMs);
    cleanup(() => clearTimeout(timer));
  });
  const selectLayout = (mode: RossiReaderLayoutMode | "double") => session()?.run(r => {
    reset();
    r.setMode(mode);
    save(layoutPreference(mode, directionLabel()));
  });
  const toggleDirection = () => session()?.run(r => {
    if (layoutLabel() === "vertical") return;
    const direction = directionLabel() === "ltr" ? "rtl" : "ltr";
    r.setDirection(direction);
    save({readMode: direction === "rtl" ? 2 : 1});
  });
  const selectScale = (fit: RossiReaderFitMode, scale?: number) => session()?.run(r => {
    reset();
    // The Rust column layout always fits its width. Explicit scale commands
    // must leave that layout before requesting a physical 1:1 presentation.
    const mode = layoutLabel();
    if (mode === "vertical") r.setMode("paged");
    applyReaderScale(r, fit, scale);
    if (scale === undefined) save(fitPreference(fit, mode, directionLabel(), preferences));
  });
  const zoomTo = (scale: number) => selectScale("original", scale);
  const centered = () => layoutLabel() !== "vertical" && fitLabel() === "contain" && zoom() * pinchLabel() <= 1;
  const scaleText = () => {
    if (loading()) return readerLabel("loading");
    if (layoutLabel() === "vertical") return readerLabel("width");
    if (pinchLabel() !== 1) return `${Math.round(zoom() * pinchLabel() * 100)}%`;
    switch (fitLabel()) {
      case "contain": return readerLabel("contain");
      case "fit_width": return readerLabel("width");
      case "fit_height": return readerLabel("height");
      case "original": return zoom() === 1 ? readerLabel("original") : `${Math.round(zoom() * 100)}%`;
    }
  };
  const showOverview = () => {
    if (count() <= 0 || !session()) return;
    visible.set(true);
    panel.set(null);
    popup.set("overview");
  };
  const settings = () => {
    visible.set(true);
    panel.set(null);
    popup.set(popup() === "settings" ? null : "settings");
  };

  const activeContexts = (): readonly string[] => {
    if (popup() || radialOpen()) return ["modal", "reader", "global"];
    if (panel()) return ["panel", "reader", "global"];
    return ["reader", "global"];
  };
  const bindingHandlers = () => ({
    onBack: close,
    onNextPage: next,
    onPrevPage: prev,
    onFirstPage: () => goTo(0),
    onLastPage: () => { if (count() > 0) goTo(count() - 1); },
    onToggleControls: toggle,
    onZoomIn: () => zoomTo(Math.min(8, zoom() * 1.25)),
    onZoomOut: () => zoomTo(Math.max(0.5, zoom() / 1.25)),
    onFitWindow: () => selectScale("contain"),
    onActualSize: () => selectScale("original"),
    onResetView: () => selectScale("original"),
    onToggleReadingDirection: toggleDirection,
    onToggleBookMode: () => selectLayout(layoutLabel() === "double" ? "paged" : "double"),
    onRotateClockwise: () => session()?.run(r => r.rotate(90)),
    onRotate180: () => session()?.run(r => r.rotate(180)),
    onOpenSettings: settings,
    onToggleRadialMenu: () => radialOpen.update(v => !v),
    onToggleBookmark: props.onToggleBookmark ? () => props.onToggleBookmark?.(sourcePage()) : undefined,
    onOpenDetail: props.onOpenDetail ? () => props.onOpenDetail?.(sourcePage()) : undefined,
  });
  const dispatchInput = (descriptor: InputDescriptor | null): boolean => {
    if (!descriptor) return false;
    const bridge = bindingBridge();
    const list = activeBindings();
    if (!bridge || list.length === 0) return false;
    const match = resolveBindingForInput(
      bridge,
      list,
      descriptor,
      activeContexts(),
      directionLabel() === "rtl" ? "rtl" : "ltr",
    );
    return dispatchResolvedAction(match, bindingHandlers());
  };
  const touchGrid = platform() === "ios" || platform() === "android";
  const handleNineGridTap = (normX: number, normY: number) => {
    const bridge = bindingBridge();
    const list = activeBindings();
    if (!bridge || list.length === 0) {
      toggle();
      return;
    }
    const area = resolveNineGridCell(bridge, normX, normY);
    if (!area) {
      toggle();
      return;
    }
    if (!dispatchInput(touchGrid
      ? { device: "touch", area, gesture: "tap", fingers: 1 }
      : { device: "mouse", area, button: 0, action: "click" })) {
      toggle();
    }
  };

  function receivePage(event: ReaderPageEvent) {
    session()?.receive(event, (index, total, changed, originalIndex) => {
      previewReady.set(true);
      page.set(index);
      count.set(total);
      sourcePage.set(originalIndex);
      if (changed) props.onPageChange?.(originalIndex);
    });
  }

  function projectedImage(item: () => PageImage, slots: number) {
    const pixels = signal<PixelSize | undefined>(undefined);
    const slot = signal<{width: number; height: number} | undefined>(undefined);
    const request = (): ReaderImageRequest => ({
      src: item().src, width: slot()?.width ?? width() / slots, height: slot()?.height ?? height(),
      rotation: native()?.rotation ?? 0,
      fit: layoutLabel() === "vertical" ? "fit_width" : fitLabel(),
      zoom: zoom(), pinch: pinchLabel(), density: pixelRatio(),
    });
    const box = () => readerImageBox(request(), pixels());
    const index = item().index;
    // Keep the last enhanced image while the next spread decodes. Publishing
    // its load acknowledgement must not rebuild the Image that just loaded.
    const uri = signal<string | undefined>(undefined);
    const loaded = signal<string | undefined>(undefined);
    effect(() => {
      // Drop an unacknowledged enhancement on departure so a quick return
      // can load it again. A decoded one can stay on screen until promotion.
      const next = ready() ? enhanced.src(index) : loaded();
      if (next !== untracked(() => uri())) {
        loaded.set(undefined);
        uri.set(next);
      }
    });
    const showEnhanced = () => !upscale().originalPreview && !!loaded() && loaded() === uri()
      && (!ready() || enhanced.presented(index));
    function enhancedLayer(src?: string) {
      if (!src) return null;
      const settle = (ok: boolean) => {
        if (src !== uri() || !ready()) return;
        loaded.set(ok ? src : undefined);
        enhanced.loaded(index, src, ok);
      };
      return <Image src={src} testID={`rossi-enhanced-page-${index}`}
        fadeDuration={0} style={{...box(), objectFit: "fill", opacity: showEnhanced() ? 1 : 0}}
        onLoad={() => settle(true)} onError={() => settle(false)} />;
    }
    return (
      <View class="flex-1 overflow-hidden" onLayout={e => {
        const size = e.bounds.size;
        if (size.width > 0 && size.height > 0) slot.set(size);
      }}>
        <View class="absolute inset-0" style={{
          transform: [{translateX: x}, {translateY: y}, {scale: Animated.multiply(pinch, zoom())},
            {rotate: (native()?.rotation ?? 0) + "deg"}]}}>
          {item().src.startsWith("venire-page://") ? (
            <ArchivePage testID={`rossi-reader-page-${index}`}
              request={request()} onDimensions={size => pixels.set(size)}
              style={{...box(), opacity: showEnhanced() ? 0 : 1}}
              onSettled={ok => settleImage(item(), ok)} />
          ) : (
            <Image src={item().src} testID={`rossi-reader-page-${index}`}
              fadeDuration={0} style={{...box(), objectFit: "fill", opacity: showEnhanced() ? 0 : 1}}
              onLoad={e => { pixels.set(e.size); settleImage(item(), true); }}
              onError={() => settleImage(item(), false)} />
          )}
          {enhancedLayer(uri())}
        </View>
      </View>
    );
  }

  keymap.bind("escape", dismiss);
  keymap.bind("pagedown", () => { if (!overview()) next(); });
  keymap.bind("pageup", () => { if (!overview()) prev(); });
  keymap.bind("mod+g", () => { visible.set(true); showOverview(); });
  keymap.bind("mod+0", () => selectScale("original"));

  return (
    <View class="flex-1" testID="rossi-native-reader" focusable
      onKeyDown={e => { if (!overview()) dispatchInput(keyEventToInputDescriptor(e)); }}
      onLayout={e => { width.set(e.bounds.size.width); height.set(e.bounds.size.height); }}>
      {session() ? (
          <Viewport class="flex-1" session={session()!.session}
            panX={x} panY={y} pinchScale={pinch} scrollY={0}
            loupeX={Animated.add(loupeX, width() / 2)} loupeY={Animated.add(loupeY, height() / 2)}
            loupeSize={loupe() ? 160 : 0} transitionMs={turnDuration()}
            onPageChanged={receivePage}
            onUpscaleChanged={e => {
              if (session()?.owns(e.session) && sourcePage() === e.sourcePage) upscale.set(e.upscale);
            }}
            onSettingsChanged={e => {
              if (!session()?.owns(e.session)) return;
              native.set(e);
              zoom.set(e.zoom);
            }}
            onOrderChanged={e => {
              if (session()?.owns(e.session)) order.set(e.order);
            }}
            onLoadState={e => {
              if (!session()?.owns(e.session)) return;
              loading.set(e.state === "loading");
              if (e.state === "ready") {
                error.set(null);
                receivePage(e);
                syncEnhancementState();
              } else if (e.state === "error" && !error()) error.set(readerLabel("failed"));
            }}
            onZoomChanged={e => { if (session()?.owns(e.session)) zoom.set(e.zoom); }}
            onError={e => {
              if (!session()?.owns(e.session)) return;
              loading.set(false);
              error.set(e.message || readerLabel("failed"));
            }}>
            <If when={spread().length > 0}>
              <View class="absolute inset-0 overflow-hidden" testID="rossi-image-viewport"
                style={{backgroundColor: "#121212", pointerEvents: "none"}}>
                {/* Each preserves both native Image identities across promotion.
                    Only the front spread paints, including when motion is off. */}
                <Each of={layers()}>
                  {(layer, slot) => (
                    <View class="absolute inset-0 flex-row" style={{opacity: slot() === 0 ? 1 : 0}}>
                      <Each of={layer().items}>
                        {item => projectedImage(item, layer().items.length)}
                      </Each>
                    </View>
                  )}
                </Each>
              </View>
            </If>
            <View class="absolute inset-0" testID="rossi-native-gestures"
              pan={loupe() ? { x: loupeX, y: loupeY } : centered() ? undefined : { x, y }} pinch={{ scale: pinch }}
              onPinchEnd={e => { pinchLabel.set(e.scale); if (centered()) { x.set(0); y.set(0); } }}
              onPress={e => handleNineGridTap(
                e.position.x / Math.max(1, width()),
                e.position.y / Math.max(1, height()),
              )}
              onWheel={e => {
                const handle = session();
                if (!handle?.owns(handle.session)) return;
                dispatchWheel(e, handle.session, bridge, activeBindings(), activeContexts(),
                  directionLabel() === "rtl" ? "rtl" : "ltr", preferences?.invertWheelDirection,
                  readActiveWheelPaging(), bindingHandlers);
              }}
              onAuxClick={e => {
                if (e.button === "right") {
                  if (!dispatchInput({ device: "mouse", button: 2, action: "press" })) {
                    radialOpen.update(v => !v);
                  }
                }
              }}
              accessibilityLabel={readerLabel(visible() ? "hide" : "show")} />
            {!touchGrid && hoverRevealEnabled() && !topRevealed() ? (
              <View testID="rossi-hover-top-trigger" class="absolute top-0 inset-x-0"
                style={{ height: ROSSI_HOVER_TRIGGER_HEIGHT }}
                onMouseEnter={() => hoverCtrl.enterTopTrigger()}
                onMouseLeave={() => hoverCtrl.exitTopTrigger()} />
            ) : null}
            {!touchGrid && hoverRevealEnabled() && !bottomRevealed() ? (
              <View testID="rossi-hover-bottom-trigger" class="absolute bottom-0 inset-x-0"
                style={{ height: ROSSI_HOVER_TRIGGER_HEIGHT }}
                onMouseEnter={() => hoverCtrl.enterBottomTrigger()}
                onMouseLeave={() => hoverCtrl.exitBottomTrigger()} />
            ) : null}
            <RossiReaderPreTranslateProgress
              phase={translate().chapterPhase}
              doneCount={translate().chapterDone}
              totalCount={translate().chapterTotal}
              visible={!topRevealed()}
              safeAreaTop={props.safeAreaTop}
              onPause={() => dispatchEnhancement(
                { type: "pause_chapter_pre_translate" },
                () => translate.update(tr => ({ ...tr, chapterPhase: "paused" })),
              )}
              onResume={() => dispatchEnhancement(
                { type: "start_chapter_pre_translate" },
                () => translate.update(tr => ({ ...tr, chapterPhase: "running", chapterTotal: Math.max(1, count()) })),
              )}
              onStop={() => dispatchEnhancement(
                { type: "stop_chapter_pre_translate" },
                () => translate.update(tr => ({ ...tr, chapterPhase: "idle", chapterDone: 0 })),
              )}
            />
            <View class="absolute top-0 inset-x-0 transition-opacity"
              onMouseEnter={() => hoverCtrl.enterTopBar()}
              onMouseLeave={() => hoverCtrl.exitTopBar()}
              style={{ paddingTop: props.safeAreaTop ?? 0, opacity: topRevealed() ? 1 : 0,
                transitionDuration: reduceMotion() ? 110 : 190,
                pointerEvents: topRevealed() ? "auto" : "none" }}>
              <RossiReaderTopBar title={props.title?.trim() || title || readerLabel("reading")}
                subtitle={scaleText()} zoom={zoom() * pinchLabel()}
                fitMode={layoutLabel() === "vertical" ? "fit_width" : fitLabel()}
                currentPage={page()} totalPages={count()} availableWidth={width()}
                layoutMode={layoutLabel() === "vertical" ? "vertical" : "paged"}
                doublePage={layoutLabel() === "double"} rtl={directionLabel() === "rtl"}
                nativeSettings={native()} activePanel={panel()}
                upscale={upscale()} translate={translate()} topPinned={topPinned()}
                rotationDeg={native()?.rotation ?? 0}
                onSetSort={sort => session()?.run(r => { r.setSort(sort); save({readerPageOrderMode: sort}); })}
                slideshowIntervalMs={preferences.slideshowIntervalMs}
                onSetSlideshow={ms => session()?.run(r => { r.setSlideshow(ms); if (ms) save({slideshowIntervalMs: ms}); })}
                onPauseSlideshow={paused => session()?.run(r => r.pauseSlideshow(paused))}
                onBack={close} onOpenJump={showOverview} onZoomTo={zoomTo}
                onTogglePanel={id => { popup.set(null); panel.set(id); }}
                onLayoutModeChange={selectLayout}
                onToggleDoublePage={() => selectLayout(layoutLabel() === "double" ? "paged" : "double")}
                onToggleRtl={toggleDirection}
                onRotateStep={() => session()?.run(r => r.rotate(90))}
                onResetRotation={() => session()?.run(r => r.rotate(-(native()?.rotation ?? 0)))}
                onFitModeChange={selectScale}
                onToggleUpscale={() => dispatchEnhancement({ type: "set_upscale", enabled: !upscale().bookEnabled })}
                onToggleForceUpscale={() => dispatchEnhancement({ type: "set_force_upscale", enabled: !upscale().forceUpscale })}
                onToggleDenoise={() => dispatchEnhancement({ type: "set_denoise", enabled: !upscale().denoiseEnabled })}
                onToggleOriginalPreview={() => dispatchEnhancement({ type: "set_original_preview", enabled: !upscale().originalPreview })}
                onSelectUpscaleModel={modelId => dispatchEnhancement({ type: "set_upscale_model", model_id: modelId })}
                upscaleAutoEnabled={upscale().autoEnabled ?? upscaleAuto()}
                upscaleResolutionThreshold={upscale().resolutionThreshold ?? upscaleThreshold()}
                upscaleConditionalEnabled={upscale().conditionalEnabled ?? upscaleConditional()}
                onSetUpscaleAuto={v => { dispatchEnhancement({ type: "set_upscale_auto", enabled: v }, () => upscale.update(u => ({ ...u, autoEnabled: v }))); if (save({ upscaleAutoEnabled: v })) upscaleAuto.set(v); }}
                onSetUpscaleThreshold={v => { dispatchEnhancement({ type: "set_upscale_resolution_threshold", threshold: v }, () => upscale.update(u => ({ ...u, resolutionThreshold: v }))); if (save({ upscaleResolutionThreshold: v })) upscaleThreshold.set(v); }}
                onSetUpscaleConditional={v => { dispatchEnhancement({ type: "set_upscale_conditional", enabled: v }, () => upscale.update(u => ({ ...u, conditionalEnabled: v }))); if (save({ upscaleConditionalEnabled: v })) upscaleConditional.set(v); }}
                onTogglePageTranslation={() => dispatchEnhancement(
                  { type: "toggle_page_translation" },
                  () => translate.update(tr => {
                    const nextOn = !tr.pageEnabled;
                    return { ...tr, pageEnabled: nextOn, phase: !nextOn ? "idle" : (upscale().originalPreview ? "blocked_by_original_preview" : "showing") };
                  }),
                )}
                onSetTranslationDisplayMode={(mode: TranslateDisplayMode) => dispatchEnhancement(
                  { type: "set_translation_display_mode", mode },
                  () => translate.update(tr => ({ ...tr, displayMode: mode })),
                )}
                onToggleBilingualPanel={() => dispatchEnhancement(
                  { type: "set_bilingual_panel", open: !translate().bilingualOpen },
                  () => translate.update(tr => ({ ...tr, bilingualOpen: !tr.bilingualOpen })),
                )}
                translatePreprocessStage={translate().preprocessStage ?? translateStage()}
                translateAutoPage={translate().autoTranslatePage ?? translateAuto()}
                translateSkipInpaint={translate().skipInpaint ?? translateSkipInpaint()}
                onSetTranslatePreprocessStage={v => { dispatchEnhancement({ type: "set_translate_preprocess_stage", stage: v }, () => translate.update(tr => ({ ...tr, preprocessStage: v }))); if (save({ translatePreprocessStage: v })) translateStage.set(v); }}
                onSetTranslateAutoPage={v => { dispatchEnhancement({ type: "set_translate_auto_page", enabled: v }, () => translate.update(tr => ({ ...tr, autoTranslatePage: v }))); if (save({ translateAutoPage: v })) translateAuto.set(v); }}
                onSetTranslateSkipInpaint={v => { dispatchEnhancement({ type: "set_translate_skip_inpaint", enabled: v }, () => translate.update(tr => ({ ...tr, skipInpaint: v }))); if (save({ translateSkipInpaint: v })) translateSkipInpaint.set(v); }}
                onStartChapterPreTranslate={() => dispatchEnhancement(
                  { type: "start_chapter_pre_translate" },
                  () => translate.update(tr => ({ ...tr, chapterPhase: "running", chapterTotal: Math.max(1, count()) })),
                )}
                onPauseChapterPreTranslate={() => dispatchEnhancement(
                  { type: "pause_chapter_pre_translate" },
                  () => translate.update(tr => ({ ...tr, chapterPhase: "paused" })),
                )}
                onStopChapterPreTranslate={() => dispatchEnhancement(
                  { type: "stop_chapter_pre_translate" },
                  () => translate.update(tr => ({ ...tr, chapterPhase: "idle", chapterDone: 0 })),
                )}
                onTogglePinTop={toggleTop}
                onOpenMore={settings} onOpenSettings={settings} />
              {popup() === "settings" ? (
                <RossiReaderSettingsPopover
                  topPinned={topPinned()} bottomPinned={bottomPinned()} showThumbnails={thumbnails()}
                  showEdgeProgress={showEdgeProgress()} showPageBadge={showPageBadge()}
                  hoverRevealEnabled={hoverRevealEnabled()} showHoverReveal={!touchGrid}
                  loupeEnabled={loupe()} nineGridPreview={nineGridPreview()} radialOpen={radialOpen()}
                  onToggleTopPin={toggleTop} onToggleBottomPin={toggleBottom} onToggleThumbnails={toggleThumbnails}
                  onToggleEdgeProgress={() => flip("showBottomProgressBar", showEdgeProgress)}
                  onTogglePageBadge={() => flip("pageInfoShowPage", showPageBadge)}
                  onToggleHoverReveal={() => { flip("hoverRevealEnabled", hoverRevealEnabled); if (!hoverRevealEnabled()) hoverCtrl.reset(); }}
                  onToggleLoupe={() => { flip("magnifierEnabled", loupe); popup.set(null); loupeX.set(0); loupeY.set(0); }}
                  onOpenNineGrid={() => { popup.set(null); nineGridPreview.set(true); }}
                  onOpenRadialMenu={() => { radialOpen.set(true); popup.set(null); }}
                  onClose={() => popup.set(null)}
                />
              ) : null}
            </View>
            <RossiReaderPageInfoBadge
              currentPage={page()}
              totalPages={count()}
              rtl={native()?.direction === "rtl"}
              vertical={layoutLabel() === "vertical"}
              visible={showPageBadge() && !bottomRevealed()}
              safeAreaBottom={props.safeAreaBottom}
            />
            <RossiReaderSlideshowProgress
              currentPage={page()}
              totalPages={count()}
              isRunning={(native()?.intervalMs ?? 0) > 0 && !native()?.paused}
              isPaused={(native()?.intervalMs ?? 0) > 0 && Boolean(native()?.paused)}
              showLabel={width() >= 420}
              safeAreaBottom={props.safeAreaBottom}
            />
            <RossiReaderEdgeProgressBar
              currentPage={page()}
              totalPages={count()}
              rtl={native()?.direction === "rtl"}
              visible={showEdgeProgress()}
            />
            <View class="absolute bottom-0 inset-x-0 transition-opacity"
              onMouseEnter={() => hoverCtrl.enterBottomBar()}
              onMouseLeave={() => hoverCtrl.exitBottomBar()}
              style={{ opacity: bottomRevealed() ? 1 : 0,
                transitionDuration: reduceMotion() ? 110 : 190,
                pointerEvents: bottomRevealed() ? "auto" : "none" }}>
              <RossiReaderBottomBar saveFailed={saveFailed()} thumbnailStripOriginalAspectRatio={preferences?.thumbnailStripOriginalAspectRatio}
                pages={source.kind === "local" ? [] : source.pages}
                order={order()}
                nativePageCount={count()} currentPage={page()} viewportWidth={width()}
                rtl={directionLabel() === "rtl"} safeAreaBottom={props.safeAreaBottom} showThumbnailStrip={thumbnails() && bottomRevealed() && !overview() && previewReady()}
                bottomPinned={bottomPinned()}
                jumpHistory={jumpHistory()}
                onJumpHistoryBack={stepJumpBack}
                onJumpHistoryForward={stepJumpForward}
                onSliderRollingChange={rolling => sliderRolling.set(rolling)}
                onPageChange={jumpTo} onNext={next} onPrevious={prev}
                previewSession={session()?.session} requestPreview={requestPreview}
                releaseStrip={touchGrid ? ReaderPreview.release : undefined}
                onOpenOverview={showOverview}
                onToggleThumbnailStrip={toggleThumbnails}
                onTogglePinBottom={toggleBottom}
                onToggleRtl={toggleDirection}
                bookmarked={props.bookmarked?.(sourcePage())}
                onToggleBookmark={props.onToggleBookmark ? () => props.onToggleBookmark?.(sourcePage()) : undefined}
                onOpenDetail={props.onOpenDetail ? () => props.onOpenDetail?.(sourcePage()) : undefined}
                onOpenSettings={settings} />
            </View>
            {translate().pageEnabled && translate().phase === "showing" && translate().displayMode === "overlay" && (translate().blocks?.length ?? 0) > 0 ? (
              <View
                testID="rossi-translation-overlay"
                class="absolute inset-0"
                style={{ pointerEvents: "none" }}
              >
                {(translate().blocks ?? []).map(block => (
                  <View
                    style={{
                      position: "absolute",
                      left: `${Math.round(block.x * 100)}%`,
                      top: `${Math.round(block.y * 100)}%`,
                      width: `${Math.max(8, Math.round(block.width * 100))}%`,
                      minHeight: `${Math.max(4, Math.round(block.height * 100))}%`,
                      padding: 4,
                    }}
                  >
                    <Card variant="filled" radius={8} containerColor="surfaceContainerHighest">
                      <View class="px-[6px] py-[4px]">
                        <Text class="text-[12px] font-medium">{block.translatedText}</Text>
                      </View>
                    </Card>
                  </View>
                ))}
              </View>
            ) : null}
            {translate().bilingualOpen ? (
              <View
                testID="rossi-bilingual-panel"
                style={{ position: "absolute", right: 12, top: 88, bottom: 96, width: 280 }}
              >
                <Card variant="filled" radius={20} containerColor="surfaceContainerHighest" style={{ flex: 1 }}>
                  <View class="flex-1 flex-col gap-[8px] p-[12px]">
                    <View class="flex-row items-center justify-between">
                      <Text class="text-[13px] font-semibold">{readerLabel("translateBilingual")}</Text>
                      <Button
                        variant="text"
                        size="small"
                        label={readerLabel("done")}
                        onPress={() => dispatchEnhancement(
                          { type: "set_bilingual_panel", open: false },
                          () => translate.update(tr => ({ ...tr, bilingualOpen: false })),
                        )}
                      />
                    </View>
                    {(translate().blocks?.length ?? 0) === 0 ? (
                      <Text class="text-[12px]">
                        {translate().pageEnabled ? readerLabel("loading") : readerLabel("translatePage")}
                      </Text>
                    ) : (
                      (translate().blocks ?? []).map(block => (
                        <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
                          <View class="flex-col gap-[4px] p-[8px]">
                            <Text class="text-[11px]">{block.sourceText}</Text>
                            <Text class="text-[12px] font-semibold">{block.translatedText}</Text>
                          </View>
                        </Card>
                      ))
                    )}
                  </View>
                </Card>
              </View>
            ) : null}
          </Viewport>
      ) : null}
      {overview() && session() ? (
        <RossiPageOverview session={session()!.session} request={requestPreview}
          width={width()} height={height()} mobile={touchGrid} bottom={props.safeAreaBottom ?? 0}
          total={count()} order={order()} page={page()} chapters={props.overviewChapters}
          close={() => popup.set(null)} select={index => { popup.set(null); jumpTo(index); }} />
      ) : null}
      {nineGridPreview() ? (
        <View
          testID="rossi-nine-grid-overlay"
          class="absolute inset-0 flex-col"
          style={{ zIndex: 50, pointerEvents: "auto" }}
        >
          {[0, 1, 2].map(row => (
            <View class="flex-1 flex-row">
              {[0, 1, 2].map(col => {
                const area = NINE_GRID_AREAS[row * 3 + col];
                const act = getNineGridActionMap(activeBindings(), touchGrid ? "touch" : "mouse")[area];
                return (
                  <View
                    role="button"
                    accessibilityLabel={`${DEFAULT_NINE_GRID_LABELS[area]}：${actionDisplayLabel(act)}`}
                    testID={`rossi-nine-grid-${area}`}
                    onPress={() => {
                      nineGridPreview.set(false);
                      handleNineGridTap((col + 0.5) / 3, (row + 0.5) / 3);
                    }}
                    class="flex-1 items-center justify-center"
                    style={{
                      borderWidth: 1,
                      borderColor: "rgba(255,255,255,0.28)",
                      backgroundColor: area === "middle-center" ? "rgba(49,134,255,0.18)" : "rgba(0,0,0,0.16)",
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700", color: "#FFFFFF" }}>
                      {DEFAULT_NINE_GRID_LABELS[area]}
                    </Text>
                    <Text style={{ fontSize: 10, color: "rgba(255,255,255,0.86)" }}>
                      {actionDisplayLabel(act)}
                    </Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      ) : null}
      <RossiRadialMenuOverlay
        open={radialOpen()}
        slots={(() => {
          const bridge = bindingBridge();
          return bridge ? loadRadialSlots(bridge, preferences?.radialJson ?? "") : [];
        })()}
        catalog={(() => {
          const bridge = bindingBridge();
          return bridge ? loadActionCatalog(bridge) : [];
        })()}
        onSelectSlot={slot => {
          radialOpen.set(false);
          const dispatched = slot.itemId
            ? dispatchInput({ device: "radial", menuId: slot.menuId, itemId: slot.itemId })
            : false;
          if (!dispatched && slot.legacyAction) {
            dispatchResolvedAction(
              { matched: true, action: slot.legacyAction },
              bindingHandlers(),
            );
          }
        }}
        onClose={() => radialOpen.set(false)}
      />
      {error() ? (
        <View class="absolute inset-0 items-center justify-center p-4">
          <Card variant="filled" containerColor="surfaceContainerHighest">
            <View class="gap-3 p-4">
              <Text>{error()}</Text>
              <View class="flex-row gap-2">
                <Button testID="reader-error-back" variant="text" label={readerLabel("back")} onPress={close} />
                <Button testID="reader-error-retry" label={readerLabel("retry")} onPress={retry} />
              </View>
            </View>
          </Card>
        </View>
      ) : null}
    </View>
  );
}
