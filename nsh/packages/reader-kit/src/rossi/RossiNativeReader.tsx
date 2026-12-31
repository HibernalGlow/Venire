import {
  Animated, cleanup, createAnimatedValue, effect, Image, gpuView, keymap, reduceMotion, untracked,
  signal, Text, View,
} from "nsh";
import { Button, Card, Chip, TextField } from "nsh-m3";
import { platform } from "os";
import { OperationBinding, Reader } from "venire-reader";
import { imageEnhancement } from "./rossi_image_enhancement";
import { RossiReaderTopBar } from "./RossiReaderTopBar";
import { RossiReaderBottomBar } from "./RossiReaderBottomBar";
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
  wheelEventToInputDescriptor,
  type InputDescriptor,
  type OperationBindingEntry,
} from "./rossi_operation_binding";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import {
  DEFAULT_READER_TRANSLATE_STATE,
  DEFAULT_READER_UPSCALE_STATE,
  applyReaderScale,
  openReaderSession,
  type ReaderEvents,
  type ReaderPageEvent,
  type ReaderSettings,
  type ReaderTranslateState,
  type ReaderUpscaleState,
  type RossiSourceDescriptor,
  type TranslateDisplayMode,
} from "./rossi_native_session";
import type { RossiReaderFitMode, RossiReaderLayoutMode, RossiReaderPanelId } from "./rossi_reader_contract";

export type { RossiSourceDescriptor } from "./rossi_native_session";

export interface RossiNativeReaderProps {
  readonly rossiPreferences?: {
    readonly bindingsJson?: string;
    readonly radialJson?: string;
    readonly bindingsRuntime?: boolean;
    readonly readMode?: number;
    readonly doublePageMode?: boolean;
    readonly invertWheelDirection?: boolean;
  };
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

const Viewport = gpuView<{
  session: number;
  panX: number;
  panY: number;
  pinchScale: number;
  scrollY: number;
  loupeX: number;
  loupeY: number;
  loupeSize: number;
  transitionMs: number;
}, ReaderEvents>("venire-reader/viewport", {
  props: ["session", "panX", "panY", "pinchScale", "scrollY", "loupeX", "loupeY", "loupeSize", "transitionMs"],
  events: ["pageChanged", "loadState", "zoomChanged", "error", "settingsChanged", "orderChanged", "upscaleChanged"],
});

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
  const fitLabel = () => native()?.fit ?? "original";
  const layoutLabel = () => native()?.mode ?? "paged";
  const directionLabel = () => native()?.direction ?? "ltr";
  const pinchLabel = signal(1);
  const visible = signal(true);
  const topPinned = signal(false);
  const bottomPinned = signal(false);
  const showTop = () => visible() || topPinned();
  const showBottom = () => visible() || bottomPinned();
  const thumbnails = signal(false);
  const loupe = signal(false);
  const radialOpen = signal(false);
  const nineGridPreview = signal(false);

  const bindingBridge = () => resolveOperationBindingBridge(OperationBinding);
  const preferences = props.rossiPreferences;
  const bridge = bindingBridge();
  const saved = bridge && preferences?.bindingsJson
    ? migrateBindingBundle(bridge, preferences.bindingsJson).document : undefined;
  const existing = readActiveBindings();
  const bindings = saved?.bindings ?? (!preferences && existing.length ? existing : undefined)
    ?? (bridge ? loadDefaultBundle(bridge)?.bindings : undefined) ?? [];
  publishActiveBindings(bindings);
  const activeBindings = () => preferences?.bindingsRuntime === false ? [] : readActiveBindings();

  const panel = signal<RossiReaderPanelId | null>(null);
  const popup = signal<"jump" | "settings" | null>(null);
  const jump = signal("");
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
  // GPUI skips GpuView. Only hosts which explicitly project imagePages
  // render this layer. AppKit keeps its GPU session and event stream.
  type Snapshot = ReaderPageEvent & ReaderSettings & {
    imagePages?: number[]; order: number[]; slideshowIntervalMs: number; slideshowPaused: boolean;
  };
  const spread = signal<readonly number[]>([]);
  const images = signal<readonly { index: number; src: string }[]>([]);
  const ready = signal(false);
  const selection = signal(0);
  const enhanced = imageEnhancement(Reader, () => {
    const handle = session();
    const id = handle?.session;
    selection();
    zoom();
    order();
    sourcePage();
    if (!id || !handle.owns(id) || !ready() || !spread().length || props.isMediaPage?.(sourcePage())) return;
    return { session: id, width: width() * pinchLabel(), height: height() * pinchLabel() };
  }, state => upscale.set(state));
  let epoch = 0;
  const localReader = Reader as typeof Reader & {
    prepareLocal(session: number): Promise<boolean>;
    localPageUri(session: number, index: number): Promise<string>;
  };
  function syncProjection() {
    const view: Snapshot = JSON.parse(Reader.getViewModel()).data;
    const pages = view?.imagePages;
    if (!pages?.length || !session()?.owns(view.session)) return;
    native.set({...view, intervalMs: view.slideshowIntervalMs, paused: view.slideshowPaused});
    zoom.set(view.zoom);
    order.set(view.order);
    if (props.isMediaPage?.(view.sourcePage)) {
      ++epoch;
      ready.set(false);
      spread.set([]);
      images.set([]);
      receivePage(view);
      return;
    }
    const same = pages.join(",") === spread().join(",");
    if (!same) {
      spread.set(pages);
      ready.set(false);
      loading.set(true);
      images.set([]);
      const ticket = ++epoch;
      void Promise.all(pages.filter(index => !props.isMediaPage?.(index)).map(async index => {
        const path = source.kind === "local"
          ? await localReader.localPageUri(view.session, index)
          : props.resolveImage ? await props.resolveImage(source.pages[index].src) : source.pages[index].src;
        if (!path) throw Error(readerLabel("failed"));
        return {index, src: path.startsWith("/") ? "file://" + path : path};
      })).then(result => {
        if (ticket === epoch && session()?.owns(view.session)) images.set(result);
      }).catch(() => {
        if (ticket === epoch && session()?.owns(view.session)) {
          loading.set(false);
          error.set(readerLabel("failed"));
        }
      });
    }
    if (ready()) receivePage(view);
    else { page.set(view.page); count.set(view.pageCount); sourcePage.set(view.sourcePage); }
  }
  function loaded(index: number) {
    if (index !== sourcePage() || !session()?.owns(native()?.session ?? 0)) return;
    ready.set(true);
    loading.set(false);
    error.set(null);
    syncProjection();
  }
  let closing = false;
  const open = () => {
    closing = false;
    session()?.dispose();
    session.set(null);
    popup.set(null);
    panel.set(null);
    loupe.set(false);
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
    visible.set(true);
    reset();
    try {
      spread.set([]);
      images.set([]);
      ready.set(false);
      const handle = openReaderSession(Reader, source, syncProjection);
      if (handle) {
        session.set(handle);
        if (source.kind === "breezeComic" && preferences?.readMode != null) {
          const mode = preferences.readMode;
          handle.run(reader => {
            reader.setDirection(mode === 2 ? "rtl" : "ltr");
            reader.setMode(mode === 0 ? "vertical" : preferences.doublePageMode ? "double" : "paged");
          });
        }
        if (source.kind === "local" && typeof localReader.prepareLocal === "function") {
          void localReader.prepareLocal(handle.session).then(ok => {
            if (!handle.owns(handle.session)) return;
            if (!ok) throw Error(readerLabel("failed"));
            syncProjection();
          }).catch(() => {
            if (!handle.owns(handle.session)) return;
            loading.set(false);
            error.set(readerLabel("failed"));
          });
        } else {
          syncProjection();
        }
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
  untracked(open);
  cleanup(() => session()?.dispose());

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
    else if (loupe()) loupe.set(false);
    else close();
  };
  const toggle = () => {
    popup.set(null);
    panel.set(null);
    visible.update(v => !v);
  };
  const toggleThumbnails = () => thumbnails.update(v => !v);
  const goTo = (index: number) => session()?.run(r => { reset(); r.goTo(index); });
  const next = () => session()?.run(r => { reset(); r.next(); });
  const prev = () => session()?.run(r => { reset(); r.prev(); });
  props.onJumpReady?.(goTo);
  effect(() => {
    const settings = native();
    if (!ready() || !settings?.intervalMs || settings.paused || page() + 1 >= count()) return;
    const timer = setTimeout(next, settings.intervalMs);
    cleanup(() => clearTimeout(timer));
  });
  const selectLayout = (mode: RossiReaderLayoutMode | "double") => session()?.run(r => {
    reset();
    r.setMode(mode);
  });
  const toggleDirection = () => session()?.run(r => {
    const direction = directionLabel() === "ltr" ? "rtl" : "ltr";
    r.setDirection(direction);
  });
  const selectScale = (fit: RossiReaderFitMode, scale = 1) => session()?.run(r => {
    reset();
    // The Rust column layout always fits its width. Explicit scale commands
    // must leave that layout before requesting a physical 1:1 presentation.
    if (layoutLabel() === "vertical") r.setMode("paged");
    applyReaderScale(r, fit, scale);
  });
  const zoomTo = (scale: number) => selectScale("original", scale);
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
  const showJump = () => {
    visible.set(true);
    jump.set("");
    panel.set(null);
    popup.set("jump");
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
    onNextPage: next,
    onPrevPage: prev,
    onFirstPage: () => goTo(0),
    onLastPage: () => { if (count() > 0) goTo(count() - 1); },
    onToggleControls: toggle,
    onZoomIn: () => zoomTo(Math.min(8, zoom() * 1.25)),
    onZoomOut: () => zoomTo(Math.max(0.5, zoom() / 1.25)),
    onFitWindow: () => selectScale("contain"),
    onActualSize: () => zoomTo(1),
    onResetView: () => zoomTo(1),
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

  const jumpValid = () => /^\d+$/.test(jump()) && Number(jump()) >= 1 && Number(jump()) <= count();
  const submit = () => {
    if (!jumpValid()) return;
    goTo(Number(jump()) - 1);
    popup.set(null);
  };
  function receivePage(event: ReaderPageEvent) {
    session()?.receive(event, (index, total, changed, originalIndex) => {
      page.set(index);
      count.set(total);
      sourcePage.set(originalIndex);
      if (changed) props.onPageChange?.(originalIndex);
    });
  }

  function enhancedLayer(index: number, src?: string) {
    if (!src) return null;
    return <Image class="absolute inset-0" src={src} testID={`rossi-enhanced-page-${index}`}
      fadeDuration={0} style={{objectFit: "contain", opacity: !upscale().originalPreview && enhanced.presented(index) ? 1 : 0}}
      onLoad={() => enhanced.loaded(index, src, true)}
      onError={() => enhanced.loaded(index, src, false)} />;
  }

  keymap.bind("escape", dismiss);
  keymap.bind("pagedown", next);
  keymap.bind("pageup", prev);
  keymap.bind("mod+g", () => { visible.set(true); showJump(); });
  keymap.bind("mod+0", () => zoomTo(1));

  return (
    <View class="flex-1" testID="rossi-native-reader" focusable
      onKeyDown={e => { dispatchInput(keyEventToInputDescriptor(e)); }}
      onLayout={e => { width.set(e.bounds.size.width); height.set(e.bounds.size.height); }}>
      {session() ? (
          <Viewport class="flex-1" session={session()!.session}
            panX={x} panY={y} pinchScale={pinch} scrollY={0}
            loupeX={Animated.add(loupeX, width() / 2)} loupeY={Animated.add(loupeY, height() / 2)}
            loupeSize={loupe() ? 160 : 0} transitionMs={reduceMotion() ? 110 : 190}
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
            {spread().length ? (
              <View class="absolute inset-0 flex-row overflow-hidden" testID="rossi-image-viewport"
                style={{backgroundColor: "#121212", pointerEvents: "none"}}>
                {images().map(item => (
                  <View style={{flex: 1, height: "100%",
                    transform: [{translateX: x}, {translateY: y}, {scale: Animated.multiply(pinch, zoom())},
                      {rotate: (native()?.rotation ?? 0) + "deg"}]}}>
                    <Image src={item.src} testID={`rossi-reader-page-${item.index}`}
                      class="absolute inset-0" style={{objectFit: "contain",
                        opacity: !upscale().originalPreview && enhanced.presented(item.index) ? 0 : 1}}
                      onLoad={() => { if (images().includes(item)) loaded(item.index); }}
                      onError={() => {
                        if (!images().includes(item)) return;
                        loading.set(false);
                        error.set(readerLabel("failed"));
                      }} />
                    {enhancedLayer(item.index, enhanced.src(item.index))}
                  </View>
                ))}
              </View>
            ) : null}
            <View class="absolute inset-0" testID="rossi-native-gestures"
              pan={loupe() ? { x: loupeX, y: loupeY } : { x, y }} pinch={{ scale: pinch }}
              onPinchEnd={e => pinchLabel.set(e.scale)}
              onPress={e => handleNineGridTap(
                e.position.x / Math.max(1, width()),
                e.position.y / Math.max(1, height()),
              )}
              onWheel={e => { dispatchInput(wheelEventToInputDescriptor(e, preferences?.invertWheelDirection)); }}
              onAuxClick={e => {
                if (e.button === "right") {
                  if (!dispatchInput({ device: "mouse", button: 2, action: "press" })) {
                    radialOpen.update(v => !v);
                  }
                }
              }}
              accessibilityLabel={readerLabel(visible() ? "hide" : "show")} />
            <View class="absolute top-0 inset-x-0 transition-opacity"
              style={{ paddingTop: props.safeAreaTop ?? 0, opacity: showTop() ? 1 : 0,
                transitionDuration: reduceMotion() ? 110 : 190,
                pointerEvents: showTop() ? "auto" : "none" }}>
              <RossiReaderTopBar title={props.title?.trim() || title || readerLabel("reading")}
                subtitle={scaleText()} zoom={zoom() * pinchLabel()}
                fitMode={layoutLabel() === "vertical" ? "fit_width" : fitLabel()}
                currentPage={page()} totalPages={count()} availableWidth={width()}
                layoutMode={layoutLabel() === "vertical" ? "vertical" : "paged"}
                doublePage={layoutLabel() === "double"} rtl={directionLabel() === "rtl"}
                nativeSettings={native()} activePanel={panel()}
                upscale={upscale()} translate={translate()} topPinned={topPinned()}
                rotationDeg={native()?.rotation ?? 0}
                onSetSort={sort => session()?.run(r => r.setSort(sort))}
                onSetSlideshow={ms => session()?.run(r => r.setSlideshow(ms))}
                onPauseSlideshow={paused => session()?.run(r => r.pauseSlideshow(paused))}
                onBack={close} onOpenJump={showJump} onZoomTo={zoomTo}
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
                onTogglePinTop={() => topPinned.update(v => !v)}
                onOpenMore={settings} onOpenSettings={settings} />
              {popup() ? (
                <Card containerColor="surfaceContainerHighest" variant="filled" radius={16}>
                  <View class="flex-row items-center justify-center gap-2 p-2">
                    {popup() === "jump" ? (
                      <View class="flex-1 flex-row items-center gap-2">
                        <TextField style={{ flex: 1 }} label={readerLabel("jump")} value={jump()}
                          onChange={e => jump.set(e.value)} onSubmit={submit} />
                        <Button label={readerLabel("confirm")} disabled={!jumpValid()} onPress={submit} />
                      </View>
                    ) : (
                      <View class="flex-1 flex-row flex-wrap items-center gap-2">
                        <Chip testID="rossi-pin-top" label={readerLabel("pinTop")} variant="filter"
                          selected={topPinned()} onPress={() => topPinned.update(v => !v)} />
                        <Chip testID="rossi-pin-bottom" label={readerLabel("pinBottom")} variant="filter"
                          selected={bottomPinned()} onPress={() => bottomPinned.update(v => !v)} />
                        <Chip testID="rossi-toggle-thumbs" label={readerLabel("thumbs")} variant="filter" selected={thumbnails()}
                          onPress={toggleThumbnails} />
                        <Chip label={readerLabel("loupe")} variant="filter" selected={loupe()}
                          onPress={() => { loupe.update(value => !value); popup.set(null); loupeX.set(0); loupeY.set(0); }} />
                        <Chip testID="rossi-toggle-nine-grid-preview" label="九宫格预览" variant="filter"
                          selected={nineGridPreview()} onPress={() => { popup.set(null); nineGridPreview.set(true); }} />
                        <Chip testID="rossi-open-radial-menu" label="轮盘菜单" variant="filter"
                          selected={radialOpen()} onPress={() => { radialOpen.set(true); popup.set(null); }} />
                      </View>
                    )}
                    <Button variant="text" label={readerLabel(popup() === "jump" ? "cancel" : "done")} onPress={() => popup.set(null)} />
                  </View>
                </Card>
              ) : null}
            </View>
            <View class="absolute bottom-0 inset-x-0 transition-opacity"
              style={{ opacity: showBottom() ? 1 : 0,
                transitionDuration: reduceMotion() ? 110 : 190,
                pointerEvents: showBottom() ? "auto" : "none" }}>
              <RossiReaderBottomBar pages={source.kind === "local" ? [] : source.pages}
                order={order()}
                nativePageCount={count()} currentPage={page()} viewportWidth={width()}
                rtl={directionLabel() === "rtl"} safeAreaBottom={props.safeAreaBottom} showThumbnailStrip={thumbnails()}
                bottomPinned={bottomPinned()}
                onPageChange={goTo} onNext={next} onPrevious={prev}
                onOpenOverview={showJump}
                onToggleThumbnailStrip={toggleThumbnails}
                onTogglePinBottom={() => bottomPinned.update(v => !v)}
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
                <Button testID="reader-error-retry" label={readerLabel("retry")} onPress={open} />
              </View>
            </View>
          </Card>
        </View>
      ) : null}
    </View>
  );
}
