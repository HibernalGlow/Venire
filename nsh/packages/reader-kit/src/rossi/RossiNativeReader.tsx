import {
  Animated, cleanup, createAnimatedValue, gpuView, keymap, reduceMotion, Storage, untracked,
  signal, Text, View,
} from "nsh";
import { Button, Card, Chip, TextField } from "nsh-m3";
import { OperationBinding, Reader } from "venire-reader";
import { RossiReaderTopBar } from "./RossiReaderTopBar";
import { RossiReaderBottomBar } from "./RossiReaderBottomBar";
import { RossiRadialMenuOverlay } from "./RossiRadialMenuOverlay";
import {
  DEFAULT_NINE_GRID_LABELS,
  NINE_GRID_AREAS,
  ROSSI_OPERATION_BINDINGS_STORAGE_KEY,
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
import { applyReaderScale, openReaderSession, type ReaderEvents, type ReaderPageEvent, type ReaderSettings, type RossiSourceDescriptor } from "./rossi_native_session";
import type { RossiReaderFitMode, RossiReaderLayoutMode, RossiReaderPanelId } from "./rossi_reader_contract";

export type { RossiSourceDescriptor } from "./rossi_native_session";

export interface RossiNativeReaderProps {
  readonly sourceDescriptor: RossiSourceDescriptor;
  readonly onClose: () => void;
  readonly title?: string;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  readonly safeAreaTop?: number;
  readonly safeAreaBottom?: number;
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
  events: ["pageChanged", "loadState", "zoomChanged", "error", "settingsChanged", "orderChanged"],
});

export function RossiNativeReader(props: RossiNativeReaderProps) {
  registerReaderLabels();
  const source = props.sourceDescriptor;
  const title = (source.kind === "local" ? source.path.split("/").pop() : source.kind === "ptilo" ? source.artworkId : `${source.comicId}/${source.chapterId}`)?.trim() || undefined;
  const width = signal(props.viewportWidth ?? 1280);
  const height = signal(props.viewportHeight ?? 800);
  const page = signal(0);
  const sourcePage = signal(0);
  const order = signal<readonly number[]>([]);
  const count = signal(0);
  const zoom = signal(1);
  const native = signal<ReaderSettings | undefined>(undefined);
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
  const initialBindings = (() => {
    const existing = readActiveBindings();
    if (existing.length > 0) return existing;
    const bridge = bindingBridge();
    const defaults = bridge ? loadDefaultBundle(bridge)?.bindings ?? [] : [];
    if (defaults.length > 0) publishActiveBindings(defaults);
    return defaults;
  })();
  const localBindings = signal<readonly OperationBindingEntry[]>(initialBindings);
  const activeBindings = (): readonly OperationBindingEntry[] => {
    const shared = readActiveBindings();
    return shared.length > 0 ? shared : localBindings();
  };

  untracked(() => {
    void Storage.getItem(ROSSI_OPERATION_BINDINGS_STORAGE_KEY).then((saved) => {
      if (!saved) return;
      try {
        const parsed = JSON.parse(saved) as { bindings?: OperationBindingEntry[] };
        if (Array.isArray(parsed.bindings) && parsed.bindings.length > 0) {
          localBindings.set(parsed.bindings);
          publishActiveBindings(parsed.bindings);
        }
      } catch {
        // Ignore corrupt persisted bundle and keep factory defaults.
      }
    });
  });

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
    page.set(0);
    sourcePage.set(0);
    order.set([]);
    count.set(0);
    zoom.set(1);
    native.set(undefined);
    visible.set(true);
    reset();
    try {
      const handle = openReaderSession(Reader, source);
      if (handle) session.set(handle);
      else error.set(readerLabel("failed"));
    } catch (e) {
      error.set(String(e));
    }
  };
  untracked(open);
  cleanup(() => session()?.dispose());

  const close = () => {
    if (closing) return;
    closing = true;
    session()?.dispose();
    props.onClose();
  };
  const dismiss = () => {
    if (radialOpen()) radialOpen.set(false);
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
    if (!dispatchInput({ device: "mouse", area, button: 0, action: "click" })) {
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
              } else if (e.state === "error" && !error()) error.set(readerLabel("failed"));
            }}
            onZoomChanged={e => { if (session()?.owns(e.session)) zoom.set(e.zoom); }}
            onError={e => {
              if (!session()?.owns(e.session)) return;
              loading.set(false);
              error.set(e.message || readerLabel("failed"));
            }}>
            <View class="absolute inset-0" testID="rossi-native-gestures"
              pan={loupe() ? { x: loupeX, y: loupeY } : { x, y }} pinch={{ scale: pinch }}
              onPinchEnd={e => pinchLabel.set(e.scale)}
              onPress={e => handleNineGridTap(
                e.position.x / Math.max(1, width()),
                e.position.y / Math.max(1, height()),
              )}
              onWheel={e => { dispatchInput(wheelEventToInputDescriptor(e)); }}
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
                          selected={nineGridPreview()} onPress={() => nineGridPreview.update(v => !v)} />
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
                onPageChange={goTo} onNext={next} onPrevious={prev}
                onOpenOverview={showJump}
                onToggleThumbnailStrip={toggleThumbnails}
                onToggleRtl={toggleDirection}
                bookmarked={props.bookmarked?.(sourcePage())}
                onToggleBookmark={props.onToggleBookmark ? () => props.onToggleBookmark?.(sourcePage()) : undefined}
                onOpenDetail={props.onOpenDetail ? () => props.onOpenDetail?.(sourcePage()) : undefined}
                onOpenSettings={settings} />
            </View>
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
                const act = getNineGridActionMap(activeBindings(), "mouse")[area];
                return (
                  <View
                    role="button"
                    accessibilityLabel={`${DEFAULT_NINE_GRID_LABELS[area]}：${actionDisplayLabel(act)}`}
                    onPress={() => handleNineGridTap((col + 0.5) / 3, (row + 0.5) / 3)}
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
          return bridge ? loadRadialSlots(bridge) : [];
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
                <Button variant="text" label={readerLabel("back")} onPress={close} />
                <Button label={readerLabel("retry")} onPress={open} />
              </View>
            </View>
          </Card>
        </View>
      ) : null}
    </View>
  );
}
