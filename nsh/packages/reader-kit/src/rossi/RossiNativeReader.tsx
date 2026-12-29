import {
  Animated, cleanup, createAnimatedValue, gpuView, keymap, reduceMotion, untracked,
  signal, Text, View,
} from "nsh";
import { Button, Card, Chip, TextField } from "nsh-m3";
import { Reader } from "venire-reader";
import { RossiReaderTopBar } from "./RossiReaderTopBar";
import { RossiReaderBottomBar } from "./RossiReaderBottomBar";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import { applyReaderScale, openReaderSession, type ReaderEvents, type ReaderPageEvent, type RossiSourceDescriptor } from "./rossi_native_session";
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
  events: ["pageChanged", "loadState", "zoomChanged", "error"],
});

export function RossiNativeReader(props: RossiNativeReaderProps) {
  registerReaderLabels();
  const source = props.sourceDescriptor;
  const title = source.kind === "local" ? source.path.split("/").pop() : source.artworkId;
  const width = signal(props.viewportWidth ?? 1280);
  const height = signal(props.viewportHeight ?? 800);
  const page = signal(0);
  const count = signal(0);
  const zoom = signal(1);
  const fitLabel = signal<RossiReaderFitMode>("original");
  const layoutLabel = signal<RossiReaderLayoutMode | "double">("paged");
  const directionLabel = signal<"ltr" | "rtl">("ltr");
  const pinchLabel = signal(1);
  const visible = signal(true);
  const thumbnails = signal(false);
  const loupe = signal(false);
  const panel = signal<RossiReaderPanelId | null>(null);
  const popup = signal<"jump" | "settings" | null>(null);
  const jump = signal("");
  const loading = signal(true);
  const error = signal<string | null>(null);
  const session = signal<ReturnType<typeof openReaderSession>>(null);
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
  const open = () => {
    session()?.dispose();
    session.set(null);
    popup.set(null);
    panel.set(null);
    loupe.set(false);
    error.set(null);
    loading.set(true);
    page.set(0);
    count.set(0);
    zoom.set(1);
    fitLabel.set("original");
    layoutLabel.set("paged");
    directionLabel.set("ltr");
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
    session()?.dispose();
    props.onClose();
  };
  const dismiss = () => {
    if (popup()) popup.set(null);
    else if (panel()) panel.set(null);
    else if (loupe()) loupe.set(false);
    else close();
  };
  const toggle = () => {
    popup.set(null);
    panel.set(null);
    visible.update(v => !v);
  };
  const goTo = (index: number) => session()?.run(r => { reset(); r.goTo(index); });
  const next = () => session()?.run(r => { reset(); r.next(); });
  const prev = () => session()?.run(r => { reset(); r.prev(); });
  const selectLayout = (mode: RossiReaderLayoutMode | "double") => session()?.run(r => {
    reset();
    r.setMode(mode);
    layoutLabel.set(mode);
  });
  const toggleDirection = () => session()?.run(r => {
    const direction = directionLabel() === "ltr" ? "rtl" : "ltr";
    r.setDirection(direction);
    directionLabel.set(direction);
  });
  const selectScale = (fit: RossiReaderFitMode, scale = 1) => session()?.run(r => {
    reset();
    // The Rust column layout always fits its width. Explicit scale commands
    // must leave that layout before requesting a physical 1:1 presentation.
    if (layoutLabel() === "vertical") selectLayout("paged");
    applyReaderScale(r, fit, scale);
    zoom.set(scale);
    fitLabel.set(fit);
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
    jump.set("");
    panel.set(null);
    popup.set("jump");
  };
  const settings = () => {
    panel.set(null);
    popup.set(popup() === "settings" ? null : "settings");
  };
  const jumpValid = () => /^\d+$/.test(jump()) && Number(jump()) >= 1 && Number(jump()) <= count();
  const submit = () => {
    if (!jumpValid()) return;
    goTo(Number(jump()) - 1);
    popup.set(null);
  };
  function receivePage(event: ReaderPageEvent) {
    session()?.receive(event, (index, total, changed) => {
      page.set(index);
      count.set(total);
      if (changed) props.onPageChange?.(index);
    });
  }

  keymap.bind("escape", dismiss);
  keymap.bind("pagedown", next);
  keymap.bind("pageup", prev);
  keymap.bind("mod+g", () => { visible.set(true); showJump(); });
  keymap.bind("mod+0", () => zoomTo(1));

  return (
    <View class="flex-1" testID="rossi-native-reader"
      onLayout={e => { width.set(e.bounds.size.width); height.set(e.bounds.size.height); }}>
      {session() ? (
          <Viewport class="flex-1" session={session()!.session}
            panX={x} panY={y} pinchScale={pinch} scrollY={0}
            loupeX={Animated.add(loupeX, width() / 2)} loupeY={Animated.add(loupeY, height() / 2)}
            loupeSize={loupe() ? 160 : 0} transitionMs={reduceMotion() ? 110 : 190}
            onPageChanged={receivePage}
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
              onPress={toggle} accessibilityLabel={readerLabel(visible() ? "hide" : "show")} />
            <View class="absolute top-0 inset-x-0 transition-opacity"
              style={{ paddingTop: props.safeAreaTop ?? 0, opacity: visible() ? 1 : 0,
                transitionDuration: reduceMotion() ? 110 : 190,
                pointerEvents: visible() ? "auto" : "none" }}>
              <RossiReaderTopBar title={props.title ?? title ?? readerLabel("reading")}
                subtitle={scaleText()} zoom={zoom() * pinchLabel()}
                fitMode={layoutLabel() === "vertical" ? "fit_width" : fitLabel()}
                currentPage={page()} totalPages={count()} availableWidth={width()}
                layoutMode={layoutLabel() === "vertical" ? "vertical" : "paged"}
                doublePage={layoutLabel() === "double"} rtl={directionLabel() === "rtl"}
                sortOrder="natural" activePanel={panel()}
                onBack={close} onOpenJump={showJump} onZoomTo={zoomTo}
                onTogglePanel={id => { popup.set(null); panel.set(id); }}
                onLayoutModeChange={selectLayout}
                onToggleDoublePage={() => selectLayout(layoutLabel() === "double" ? "paged" : "double")}
                onToggleRtl={toggleDirection}
                onRotateStep={() => session()?.run(r => r.rotate(90))}
                onResetRotation={() => session()?.run(r => r.rotate(-90))}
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
                      <Chip label={readerLabel("loupe")} variant="filter" selected={loupe()}
                        onPress={() => { loupe.update(value => !value); popup.set(null); loupeX.set(0); loupeY.set(0); }} />
                    )}
                    <Button variant="text" label={readerLabel("cancel")} onPress={() => popup.set(null)} />
                  </View>
                </Card>
              ) : null}
            </View>
            <View class="absolute bottom-0 inset-x-0 transition-opacity"
              style={{ opacity: visible() ? 1 : 0,
                transitionDuration: reduceMotion() ? 110 : 190,
                pointerEvents: visible() ? "auto" : "none" }}>
              <RossiReaderBottomBar pages={source.kind === "ptilo" ? source.pages : []}
                nativePageCount={count()} currentPage={page()} viewportWidth={width()}
                rtl={directionLabel() === "rtl"} safeAreaBottom={props.safeAreaBottom} showThumbnailStrip={thumbnails()}
                onPageChange={goTo} onNext={next} onPrevious={prev}
                onOpenOverview={showJump}
                onToggleThumbnailStrip={() => thumbnails.update(value => !value)}
                onToggleRtl={toggleDirection}
                bookmarked={props.bookmarked?.(page())}
                onToggleBookmark={props.onToggleBookmark ? () => props.onToggleBookmark?.(page()) : undefined}
                onOpenDetail={props.onOpenDetail ? () => props.onOpenDetail?.(page()) : undefined}
                onOpenSettings={settings} />
            </View>
          </Viewport>
      ) : null}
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
