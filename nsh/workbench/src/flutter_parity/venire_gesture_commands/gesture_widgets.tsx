/**
 * Flutter 1:1 parity port of `venire_gesture_commands` host & recording UI:
 * - `VenireGestureTrailPainter` (`gesture_command_host.dart`)
 * - `VenireGestureCommandHost` (`gesture_command_host.dart`)
 * - `VenireGestureRecorderPad` (`gesture_recorder_pad.dart`)
 * - `VenireGestureSettingsPane` (`gesture_settings_pane.dart`)
 */

import { Canvas, signal, Text, View, type JSX } from "nsh";
import { TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  gestureDirectionSymbol,
  kVenireGestureScopeGlobal,
  VenireGestureDispatchOutcome,
  VenireGesturePoint,
  VenireGestureStroke,
  venireGestureActivationPresetToMode,
  type VenireGestureActivationMode,
  type VenireGestureCommandBinding,
  type VenireGestureDispatchResult,
  type VenireGestureHudSnapshot,
  type VenireGestureOverlayStyle,
  type VenireGesturePreviewResult,
  type VenireGestureRecognitionResult,
  type VenireGestureTemplate,
  type VenireOffset,
} from "./gesture_models";
import {
  ACTIVATION_PRESETS,
  DEFAULT_GESTURE_STRINGS_ZH,
  gestureDistance,
  gestureSegmentedRadius,
  resolveGestureTriggerMode,
  withGestureAlphaHex,
  type VenireGestureCanvasLike,
  type VenireGestureCommandStoreLike,
  type VenireGestureStringsLike,
} from "./gesture_widget_types";

export type { VenireGestureCanvasLike, VenireGestureCommandStoreLike, VenireGestureStringsLike };

const TOUCH_SLOP = 18;
const HOST_MIN_SAMPLE_DIST = 4.0;
const PAD_MIN_SAMPLE_DIST = 3.0;

/** 平滑二次贝塞尔发光手势轨迹画笔（1:1 复刻 Flutter `VenireGestureTrailPainter`）。 */
export class VenireGestureTrailPainter {
  readonly points: readonly VenireOffset[];
  readonly strokeColor: string;
  readonly glowColor: string;
  readonly strokeWidth: number;
  readonly glowWidth: number;

  constructor(params: {
    points: readonly VenireOffset[];
    strokeColor: string;
    glowColor: string;
    strokeWidth?: number;
    glowWidth?: number;
  }) {
    this.points = params.points;
    this.strokeColor = params.strokeColor;
    this.glowColor = params.glowColor;
    this.strokeWidth = params.strokeWidth ?? 4.0;
    this.glowWidth = params.glowWidth ?? 12.0;
  }

  private tracePath(canvas: VenireGestureCanvasLike): void {
    const pts = this.points;
    canvas.beginPath();
    canvas.moveTo(pts[0].dx, pts[0].dy);
    for (let i = 1; i < pts.length; i += 1) {
      const prev = pts[i - 1];
      const curr = pts[i];
      canvas.quadraticCurveTo(prev.dx, prev.dy, (prev.dx + curr.dx) * 0.5, (prev.dy + curr.dy) * 0.5);
    }
    const last = pts[pts.length - 1];
    canvas.lineTo(last.dx, last.dy);
  }

  paint(canvas: VenireGestureCanvasLike, _size?: { width: number; height: number }): void {
    if (this.points.length < 2) return;
    canvas.lineCap = "round";
    canvas.lineJoin = "round";
    this.tracePath(canvas);
    canvas.strokeStyle = this.glowColor;
    canvas.lineWidth = this.glowWidth;
    canvas.stroke();
    this.tracePath(canvas);
    canvas.strokeStyle = this.strokeColor;
    canvas.lineWidth = this.strokeWidth;
    canvas.stroke();
  }

  shouldRepaint(oldDelegate: VenireGestureTrailPainter): boolean {
    return (
      oldDelegate.points !== this.points ||
      oldDelegate.strokeColor !== this.strokeColor ||
      oldDelegate.glowColor !== this.glowColor ||
      oldDelegate.strokeWidth !== this.strokeWidth ||
      oldDelegate.glowWidth !== this.glowWidth
    );
  }
}

export interface VenireGestureCommandHostProps {
  readonly store: VenireGestureCommandStoreLike;
  readonly onDispatchAction: (actionId: string, binding: VenireGestureCommandBinding) => boolean | Promise<boolean>;
  readonly children?: JSX.Element;
  readonly enabled?: boolean;
  readonly activeScopes?: readonly string[];
  readonly activationMode?: VenireGestureActivationMode;
  readonly style?: VenireGestureOverlayStyle;
  readonly onDispatchResult?: (result: VenireGestureDispatchResult) => void;
  readonly hudBuilder?: (snapshot: VenireGestureHudSnapshot) => JSX.Element;
  readonly strings?: VenireGestureStringsLike;
}

/** 通用无冲突手势命令宿主容器（1:1 复刻 Flutter `VenireGestureCommandHost`）。 */
export function VenireGestureCommandHost(props: VenireGestureCommandHostProps) {
  const theme = useVenireExpressiveTheme();
  const isDrawing = signal(false);
  const trailVersion = signal(0);
  const trailAlpha = signal(0);
  const hudSnapshot = signal<VenireGestureHudSnapshot | null>(null);

  let livePoints: VenireOffset[] = [];
  let rawPoints: VenireGesturePoint[] = [];
  let tracking = false;
  let downPos: VenireOffset | null = null;
  let downTimestampMs = 0;
  let pendingMode: VenireGestureActivationMode | null = null;
  let longPressTimer: ReturnType<typeof setTimeout> | null = null;
  let fadeTimer: ReturnType<typeof setTimeout> | null = null;
  let resultHoldTimer: ReturnType<typeof setTimeout> | null = null;
  let previewCounter = 0;
  let previewGeneration = 0;

  const activeScopes = () => props.activeScopes ?? [kVenireGestureScopeGlobal];
  const strings = () => props.strings ?? DEFAULT_GESTURE_STRINGS_ZH;
  const effectiveEnabled = () => props.enabled ?? props.store.enabled;
  const effectiveShowLiveHud = () => (props.style?.showLiveHud ?? true) && props.store.showLiveHud;
  const effectiveMode = () => props.activationMode ?? venireGestureActivationPresetToMode(props.store.activationPreset);

  const clearTimer = (t: ReturnType<typeof setTimeout> | null) => {
    if (t !== null) clearTimeout(t);
    return null;
  };

  const beginDrawing = (startPos: VenireOffset, currentPos: VenireOffset, timestampMs: number) => {
    resultHoldTimer = clearTimer(resultHoldTimer);
    fadeTimer = clearTimer(fadeTimer);
    rawPoints = [new VenireGesturePoint({ x: startPos.dx, y: startPos.dy, timestampMs: downTimestampMs })];
    livePoints = [startPos];
    if (currentPos.dx !== startPos.dx || currentPos.dy !== startPos.dy) {
      livePoints.push(currentPos);
      rawPoints.push(new VenireGesturePoint({ x: currentPos.dx, y: currentPos.dy, timestampMs }));
    }
    previewCounter = 0;
    previewGeneration += 1;
    isDrawing.set(true);
    trailAlpha.set(1);
    trailVersion.update((v) => v + 1);
  };

  const cancelTracking = () => {
    longPressTimer = clearTimer(longPressTimer);
    tracking = false;
    pendingMode = null;
    downPos = null;
    if (isDrawing()) {
      isDrawing.set(false);
      hudSnapshot.set(null);
      trailAlpha.set(0);
      livePoints = [];
      trailVersion.update((v) => v + 1);
    }
  };

  const buildPreviewHud = (preview: VenireGesturePreviewResult): VenireGestureHudSnapshot | null => {
    const rec = preview.recognition;
    const binding = preview.binding;
    if (rec.isMatched) {
      const title = binding && binding.label.length > 0 ? binding.label : (binding?.actionId ?? rec.displayName ?? "");
      return { isDrawing: true, symbol: rec.symbol ?? "", title, subtitle: `${Math.round(rec.score * 100)}%`, isRecognized: binding !== null };
    }
    if ((props.style?.showDirectionChainOnUnbound ?? true) && rec.directionChain.length > 0) {
      return { isDrawing: true, symbol: rec.directionChain.map(gestureDirectionSymbol).join(""), title: strings().drawingLabel, subtitle: "", isRecognized: false };
    }
    return null;
  };

  const buildResultHud = (result: VenireGestureDispatchResult): VenireGestureHudSnapshot | null => {
    const rec = result.recognition;
    if (result.outcome === VenireGestureDispatchOutcome.executed) {
      const title = result.binding && result.binding.label.length > 0 ? result.binding.label : (result.binding?.actionId ?? rec.displayName ?? "");
      return { isDrawing: false, symbol: rec.symbol ?? "", title, subtitle: `${Math.round(rec.score * 100)}%`, isRecognized: true };
    }
    if (result.outcome === VenireGestureDispatchOutcome.unboundGesture) {
      return { isDrawing: false, symbol: rec.symbol ?? "", title: rec.displayName ?? "", subtitle: strings().unboundHudSubtitle, isRecognized: false };
    }
    return null;
  };

  const requestLivePreview = async () => {
    const gen = ++previewGeneration;
    const res = await props.store.previewStroke(new VenireGestureStroke([...rawPoints]), activeScopes());
    if (!isDrawing() || gen !== previewGeneration) return;
    const hud = buildPreviewHud(res);
    if (hud !== null) hudSnapshot.set(hud);
  };

  const finishStroke = async (stroke: VenireGestureStroke) => {
    previewGeneration += 1;
    const result = await props.store.recognizeAndDispatch({ stroke, activeScopes: activeScopes(), onDispatchAction: props.onDispatchAction });
    props.onDispatchResult?.(result);
    if (effectiveShowLiveHud()) {
      const hud = buildResultHud(result);
      hudSnapshot.set(hud);
      resultHoldTimer = clearTimer(resultHoldTimer);
      if (hud !== null) {
        resultHoldTimer = setTimeout(() => {
          if (isDrawing()) return;
          hudSnapshot.set(null);
          livePoints = [];
          trailAlpha.set(0);
          trailVersion.update((v) => v + 1);
        }, props.style?.resultHoldDurationMs ?? 650);
        return;
      }
    }
    livePoints = [];
    trailAlpha.set(0);
    trailVersion.update((v) => v + 1);
  };

  const handlePointerDown = (dx: number, dy: number, isSecondary: boolean) => {
    if (!effectiveEnabled() || tracking) return;
    const matched = resolveGestureTriggerMode(effectiveMode(), isSecondary, false, true);
    if (matched === null) return;
    tracking = true;
    downPos = { dx, dy };
    downTimestampMs = Date.now();
    pendingMode = matched;
    if (matched.kind === "longPressThenDrag") {
      longPressTimer = clearTimer(longPressTimer);
      longPressTimer = setTimeout(() => {
        if (!tracking || isDrawing() || !downPos) return;
        beginDrawing(downPos, downPos, downTimestampMs);
      }, matched.holdTimeoutMs);
    }
  };

  const handlePointerMove = (dx: number, dy: number) => {
    if (!tracking || !downPos) return;
    const pos: VenireOffset = { dx, dy };
    const ts = Date.now();
    if (!isDrawing()) {
      const dist = gestureDistance(pos, downPos);
      if (pendingMode?.kind === "longPressThenDrag") {
        if (dist > TOUCH_SLOP) cancelTracking();
        return;
      }
      if (dist >= TOUCH_SLOP) beginDrawing(downPos, pos, ts);
      return;
    }
    const last = livePoints.length > 0 ? livePoints[livePoints.length - 1] : null;
    if (last === null || gestureDistance(pos, last) >= HOST_MIN_SAMPLE_DIST) {
      livePoints.push(pos);
      rawPoints.push(new VenireGesturePoint({ x: dx, y: dy, timestampMs: ts }));
      trailVersion.update((v) => v + 1);
      previewCounter += 1;
      if (effectiveShowLiveHud() && previewCounter % 4 === 0) void requestLivePreview();
    }
  };

  const handlePointerUp = () => {
    if (!tracking) return;
    longPressTimer = clearTimer(longPressTimer);
    tracking = false;
    pendingMode = null;
    downPos = null;
    if (!isDrawing()) return;
    const captured = [...rawPoints];
    isDrawing.set(false);
    fadeTimer = clearTimer(fadeTimer);
    fadeTimer = setTimeout(() => {
      if (!isDrawing()) {
        trailAlpha.set(0);
        trailVersion.update((v) => v + 1);
      }
    }, props.style?.trailFadeDurationMs ?? 220);
    void finishStroke(new VenireGestureStroke(captured));
  };

  const drawTrail = (ctx: any, sz: { width: number; height: number }) => {
    void trailVersion();
    const alpha = trailAlpha();
    if (alpha <= 0.01 || livePoints.length < 2) return;
    const c = theme().colors;
    new VenireGestureTrailPainter({
      points: livePoints,
      strokeColor: withGestureAlphaHex(props.style?.strokeColor ?? c.primary, alpha),
      glowColor: withGestureAlphaHex(props.style?.glowColor ?? withGestureAlphaHex(c.primary, 0.28), alpha),
      strokeWidth: props.style?.strokeWidth ?? 4.0,
      glowWidth: props.style?.glowWidth ?? 12.0,
    }).paint(ctx, sz);
  };

  const c = theme().colors;
  const snap = hudSnapshot();
  return (
    <View
      testID="venire-gesture-command-host"
      style={{ position: "relative", flex: 1 }}
      onTouchStart={(e) => handlePointerDown(e.locationX, e.locationY, false)}
      onTouchMove={(e) => handlePointerMove(e.locationX, e.locationY)}
      onTouchEnd={handlePointerUp}
      onTouchCancel={cancelTracking}
      onContextMenu={() => { if (effectiveEnabled() && !tracking) handlePointerDown(0, 0, true); }}
    >
      {props.children}
      <Canvas class="absolute inset-0" style={{ pointerEvents: "none" }} draw={drawTrail} />
      {effectiveShowLiveHud() && snap !== null ? (
        <View style={{ position: "absolute", top: 28, left: 16, right: 16, alignItems: "center", pointerEvents: "none" }}>
          {props.hudBuilder ? props.hudBuilder(snap) : (
            <View testID="venire_gesture_hud_capsule" style={{ flexDirection: "row", alignItems: "center", columnGap: 10, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: snap.isRecognized ? c.primaryContainer : c.surfaceContainerHigh }}>
              {snap.symbol.length > 0 ? (
                <Text style={{ fontSize: 16, fontWeight: "600", color: snap.isRecognized ? c.onPrimaryContainer : c.onSurface }}>{snap.symbol}</Text>
              ) : null}
              <Text style={{ fontSize: 13, color: snap.isRecognized ? c.onPrimaryContainer : c.onSurfaceVariant }}>{snap.title}</Text>
              {snap.subtitle.length > 0 ? <Text style={{ fontSize: 11, color: c.onSurfaceVariant }}>{snap.subtitle}</Text> : null}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

export interface VenireGestureRecorderPadProps {
  readonly store: VenireGestureCommandStoreLike;
  readonly height?: number;
  readonly placeholderText?: string;
  readonly onStrokeCaptured?: (stroke: VenireGestureStroke, result: VenireGestureRecognitionResult) => void;
  readonly strings?: VenireGestureStringsLike;
}

/** 可复用的手势测试与自定义手势录制画板（1:1 复刻 Flutter `VenireGestureRecorderPad`）。 */
export function VenireGestureRecorderPad(props: VenireGestureRecorderPadProps) {
  const theme = useVenireExpressiveTheme();
  const hasStroke = signal(false);
  const strokeVersion = signal(0);
  const lastResult = signal<VenireGestureRecognitionResult | null>(null);
  let points: VenireOffset[] = [];
  let raw: VenireGesturePoint[] = [];
  let active = false;
  const strings = () => props.strings ?? DEFAULT_GESTURE_STRINGS_ZH;
  const c = theme().colors;

  const onDown = (x: number, y: number) => {
    if (active) return;
    active = true;
    points = [{ dx: x, dy: y }];
    raw = [new VenireGesturePoint({ x, y, timestampMs: Date.now() })];
    strokeVersion.update((v) => v + 1);
    if (!hasStroke()) hasStroke.set(true);
  };
  const onMove = (x: number, y: number) => {
    if (!active) return;
    const pos: VenireOffset = { dx: x, dy: y };
    const prev = points.length > 0 ? points[points.length - 1] : null;
    if (prev === null || gestureDistance(pos, prev) >= PAD_MIN_SAMPLE_DIST) {
      points.push(pos);
      raw.push(new VenireGesturePoint({ x, y, timestampMs: Date.now() }));
      strokeVersion.update((v) => v + 1);
    }
  };
  const onUp = async () => {
    if (!active) return;
    active = false;
    const stroke = new VenireGestureStroke([...raw]);
    const preview = await props.store.previewStroke(stroke);
    lastResult.set(preview.recognition);
    props.onStrokeCaptured?.(stroke, preview.recognition);
  };
  const drawPadTrail = (ctx: any, sz: { width: number; height: number }) => {
    void strokeVersion();
    if (points.length < 2) return;
    new VenireGestureTrailPainter({ points, strokeColor: c.primary, glowColor: withGestureAlphaHex(c.primary, 0.25), strokeWidth: 4.0, glowWidth: 12.0 }).paint(ctx, sz);
  };

  const res = lastResult();
  return (
    <View style={{ flexDirection: "column", width: "100%" }}>
      <View
        testID="venire_gesture_recorder_pad"
        accessibilityLabel="手势绘制与录制画板"
        style={{ position: "relative", height: props.height ?? 210, backgroundColor: c.surfaceContainerLow, borderRadius: 20, borderWidth: 1, borderColor: c.outlineVariant, overflow: "hidden", alignItems: "center", justifyContent: "center" }}
        onTouchStart={(e) => onDown(e.locationX, e.locationY)}
        onTouchMove={(e) => onMove(e.locationX, e.locationY)}
        onTouchEnd={() => void onUp()}
        onTouchCancel={() => { active = false; }}
      >
        {!hasStroke() ? (
          <Text style={{ fontSize: 13, color: c.onSurfaceVariant, textAlign: "center", paddingHorizontal: 16 }}>
            {props.placeholderText ?? strings().testPlaceholder}
          </Text>
        ) : null}
        <Canvas class="absolute inset-0" style={{ pointerEvents: "none" }} draw={drawPadTrail} />
      </View>
      {res !== null ? (
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 4, marginTop: 8, columnGap: 8 }}>
          <Text style={{ flex: 1, fontSize: res.isMatched ? 13 : 12, fontWeight: res.isMatched ? "600" : "400", color: res.isMatched ? c.primary : c.onSurfaceVariant }}>
            {res.isMatched
              ? `${res.symbol ?? ""} ${res.displayName ?? ""} (${Math.round(res.score * 100)}%)`
              : `${strings().noMatchPrefix} (${res.rejectionReason ?? ""}, ${Math.round(res.bestScore * 100)}%)`}
          </Text>
          {res.directionSymbols.length > 0 ? <Text style={{ fontSize: 12, color: c.onSurfaceVariant }}>{res.directionSymbols}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

export interface VenireGestureSettingsPaneProps {
  readonly store: VenireGestureCommandStoreLike;
  readonly strings?: VenireGestureStringsLike;
  readonly trailingTestWidget?: JSX.Element;
  readonly layoutBuilder?: (sections: {
    readonly general: JSX.Element;
    readonly activation: JSX.Element;
    readonly recorder: JSX.Element;
    readonly bindings: JSX.Element;
    readonly strings: VenireGestureStringsLike;
  }) => JSX.Element;
}

/** 通用手势命令设置面板（1:1 复刻 Flutter `VenireGestureSettingsPane`）。 */
export function VenireGestureSettingsPane(props: VenireGestureSettingsPaneProps) {
  const theme = useVenireExpressiveTheme();
  const rev = signal(0);
  const recordMode = signal(false);
  const recordedStroke = signal<VenireGestureStroke | null>(null);
  const customName = signal("");
  const customSymbol = signal("✦");
  const orientationSensitive = signal(true);
  const rebindTarget = signal<VenireGestureTemplate | null>(null);
  const jsonDialogOpen = signal(false);
  const jsonDraft = signal("");
  const jsonStatus = signal<string | null>(null);

  const bump = () => rev.update((v) => v + 1);
  const strings = () => props.strings ?? DEFAULT_GESTURE_STRINGS_ZH;
  const c = theme().colors;
  void rev();
  const prefs = props.store.preferences;
  const templates = props.store.allTemplates;
  const s = strings();
  const defaultAction = props.store.actions.length > 0 ? props.store.actions[0] : null;

  const general = (
    <View style={{ flexDirection: "column", width: "100%", rowGap: 2 }}>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8, marginBottom: 4 }}>
        <View role="button" accessibilityLabel="打开手势配置 JSON 导入导出对话框" onTouchEnd={() => { jsonDraft.set(props.store.exportJson()); jsonStatus.set(s.jsonExportStatus); jsonDialogOpen.set(true); }} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
          <Text style={{ fontSize: 13, color: c.primary, fontWeight: "600" }}>{s.importExport}</Text>
        </View>
        <View role="button" accessibilityLabel="恢复默认手势配置" onTouchEnd={() => { void props.store.resetDefaults(); bump(); }} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
          <Text style={{ fontSize: 13, color: c.primary, fontWeight: "600" }}>{s.resetDefaults}</Text>
        </View>
      </View>
      <View role="button" accessibilityLabel={`${s.enableGlobalTitle}，当前${prefs.enabled ? "已开启" : "已关闭"}`} accessibilityState={{ checked: prefs.enabled }} onTouchEnd={() => { void props.store.setEnabled(!prefs.enabled); bump(); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.surfaceContainerLow, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 }}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: c.onSurface }}>{s.enableGlobalTitle}</Text>
          <Text style={{ fontSize: 12, color: c.onSurfaceVariant, marginTop: 2 }}>{s.enableGlobalSubtitle}</Text>
        </View>
        <Text style={{ fontSize: 12, fontWeight: "600", color: prefs.enabled ? c.primary : c.onSurfaceVariant }}>{prefs.enabled ? "开" : "关"}</Text>
      </View>
      <View role="button" accessibilityLabel={`${s.showLiveHudTitle}，当前${prefs.showLiveHud ? "已开启" : "已关闭"}`} accessibilityState={{ checked: prefs.showLiveHud }} onTouchEnd={() => { void props.store.setShowLiveHud(!prefs.showLiveHud); bump(); }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.surfaceContainerLow, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: c.onSurface }}>{s.showLiveHudTitle}</Text>
          <Text style={{ fontSize: 12, color: c.onSurfaceVariant, marginTop: 2 }}>{s.showLiveHudSubtitle}</Text>
        </View>
        <Text style={{ fontSize: 12, fontWeight: "600", color: prefs.showLiveHud ? c.primary : c.onSurfaceVariant }}>{prefs.showLiveHud ? "开" : "关"}</Text>
      </View>
    </View>
  );

  const activation = (
    <View style={{ flexDirection: "column", width: "100%", rowGap: 2 }}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: c.primary, marginLeft: 6, marginBottom: 4 }}>{s.activationSectionTitle}</Text>
      {ACTIVATION_PRESETS.map((preset, i) => {
        const selected = prefs.activationPreset === preset;
        const r = gestureSegmentedRadius(i, ACTIVATION_PRESETS.length);
        return (
          <View role="button" accessibilityLabel={`选择触发方式：${s.presetTitle(preset)}`} accessibilityState={{ selected }} onTouchEnd={() => { void props.store.setActivationPreset(preset); bump(); }} style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.surfaceContainerLow, borderTopLeftRadius: r.topLeft, borderTopRightRadius: r.topRight, borderBottomLeftRadius: r.bottomLeft, borderBottomRightRadius: r.bottomRight }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: c.onSurface }}>{s.presetTitle(preset)}</Text>
              <Text style={{ fontSize: 12, color: c.onSurfaceVariant, marginTop: 2 }}>{s.presetSubtitle(preset)}</Text>
            </View>
            <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: selected ? c.primary : c.surfaceContainerHighest }}>
              <Text style={{ fontSize: 11, color: selected ? c.onPrimary : c.onSurfaceVariant }}>{selected ? s.selectedBadge : s.selectBadge}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );

  const recorder = (
    <View style={{ flexDirection: "column", width: "100%", padding: 14, borderRadius: 24, backgroundColor: c.surfaceContainerHigh, rowGap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 }}>
        <Text style={{ fontSize: 14, fontWeight: "700", color: c.onSurface }}>{s.recorderCardTitle}</Text>
        <View role="button" accessibilityLabel="切换至手势测试模式" accessibilityState={{ selected: !recordMode() }} onTouchEnd={() => recordMode.set(false)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: !recordMode() ? c.primaryContainer : c.surfaceContainerLow }}>
          <Text style={{ fontSize: 12, color: !recordMode() ? c.onPrimaryContainer : c.onSurfaceVariant }}>{s.testModeLabel}</Text>
        </View>
        <View role="button" accessibilityLabel="切换至自定义手势录制模式" accessibilityState={{ selected: recordMode() }} onTouchEnd={() => recordMode.set(true)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: recordMode() ? c.primaryContainer : c.surfaceContainerLow }}>
          <Text style={{ fontSize: 12, color: recordMode() ? c.onPrimaryContainer : c.onSurfaceVariant }}>{s.recordModeLabel}</Text>
        </View>
      </View>
      <VenireGestureRecorderPad store={props.store} height={210} strings={s} placeholderText={recordMode() ? s.recordPlaceholder : s.testPlaceholder} onStrokeCaptured={(stroke) => { if (recordMode() && stroke.length >= 5) recordedStroke.set(stroke); }} />
      {recordMode() ? (
        <View style={{ flexDirection: "column", rowGap: 10 }}>
          <View style={{ flexDirection: "row", columnGap: 8 }}>
            <View style={{ flex: 2 }}><TextField variant="filled" size="compact" value={customName()} placeholder={s.customNameLabel} onChange={(e) => customName.set(e.value)} /></View>
            <View style={{ flex: 1 }}><TextField variant="filled" size="compact" value={customSymbol()} placeholder={s.customSymbolLabel} onChange={(e) => customSymbol.set(e.value.slice(0, 3))} /></View>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", columnGap: 8 }}>
            <View role="button" accessibilityLabel="切换方向敏感度" accessibilityState={{ selected: orientationSensitive() }} onTouchEnd={() => orientationSensitive.update((v) => !v)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: orientationSensitive() ? c.primaryContainer : c.surfaceContainerLow }}>
              <Text style={{ fontSize: 12, color: orientationSensitive() ? c.onPrimaryContainer : c.onSurfaceVariant }}>{orientationSensitive() ? s.orientationSensitiveLabel : s.orientationInvariantLabel}</Text>
            </View>
            <View role="button" accessibilityLabel="保存自定义手势模板" accessibilityState={{ disabled: recordedStroke() === null }} onTouchEnd={async () => { const st = recordedStroke(); if (!st) return; await props.store.saveCustomTemplate({ name: customName(), symbol: customSymbol(), stroke: st, orientationSensitive: orientationSensitive(), bindAction: defaultAction, defaultName: s.defaultCustomName }); recordedStroke.set(null); customName.set(""); recordMode.set(false); bump(); }} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: recordedStroke() ? c.primary : c.surfaceContainerHighest }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: recordedStroke() ? c.onPrimary : c.onSurfaceVariant }}>{s.saveGestureLabel}</Text>
            </View>
          </View>
        </View>
      ) : null}
      {props.trailingTestWidget ?? null}
    </View>
  );

  const bindings = (
    <View style={{ flexDirection: "column", width: "100%", rowGap: 2 }}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: c.primary, marginLeft: 6, marginBottom: 4 }}>{s.bindingsSectionTitle}</Text>
      {templates.map((tpl, i) => {
        const binding = props.store.bindingFor(tpl.id);
        const actionLabel = !binding ? s.unboundLabel : (props.store.actionById(binding.actionId)?.label ?? (binding.label.length > 0 ? binding.label : binding.actionId));
        const r = gestureSegmentedRadius(i, templates.length);
        return (
          <View role="button" accessibilityLabel={`为手势 ${tpl.displayName} 绑定或重绑命令，当前${actionLabel}`} onTouchEnd={() => rebindTarget.set(tpl)} style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.surfaceContainerLow, borderTopLeftRadius: r.topLeft, borderTopRightRadius: r.topRight, borderBottomLeftRadius: r.bottomLeft, borderBottomRightRadius: r.bottomRight, columnGap: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 999, backgroundColor: c.primaryContainer, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: c.onPrimaryContainer }}>{tpl.symbol.length > 0 ? tpl.symbol : "•"}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: c.onSurface }}>{tpl.displayName}</Text>
              <Text style={{ fontSize: 12, color: c.onSurfaceVariant }}>{`${tpl.isBuiltIn ? s.builtInPrefix : s.customPrefix} · ${actionLabel}`}</Text>
            </View>
            <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: c.surfaceContainerHighest }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: c.onSurface }}>{binding ? s.rebindButton : s.bindButton}</Text>
            </View>
            {!tpl.isBuiltIn ? (
              <View role="button" accessibilityLabel={`删除自定义手势 ${tpl.displayName}`} onTouchEnd={() => { void props.store.deleteCustomTemplate(tpl.id); bump(); }} style={{ width: 28, height: 28, borderRadius: 999, backgroundColor: c.surfaceContainerHighest, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 13, color: c.onSurface }}>×</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );

  const body = props.layoutBuilder
    ? props.layoutBuilder({ general, activation, recorder, bindings, strings: s })
    : (<View style={{ flexDirection: "column", width: "100%", rowGap: 16 }}>{general}{activation}{recorder}{bindings}</View>);

  const target = rebindTarget();
  return (
    <View style={{ position: "relative", width: "100%" }}>
      {body}
      {target !== null ? (
        <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(0,0,0,0.48)", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <View style={{ width: "100%", maxWidth: 440, borderRadius: 24, backgroundColor: c.surfaceContainerHigh, padding: 16, rowGap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: c.onSurface }}>{s.rebindDialogTitle(target.symbol, target.displayName)}</Text>
            {props.store.actions.map((action) => (
              <View role="button" accessibilityLabel={`绑定命令：${action.label}`} onTouchEnd={async () => { await props.store.rebindGesture(target.id, action); rebindTarget.set(null); bump(); }} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: c.surfaceContainerLow }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: c.onSurface }}>{action.label}</Text>
                {action.description.length > 0 ? <Text style={{ fontSize: 11, color: c.onSurfaceVariant }}>{action.description}</Text> : null}
              </View>
            ))}
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
              <View role="button" accessibilityLabel="解除该手势的命令绑定" onTouchEnd={async () => { await props.store.rebindGesture(target.id, null); rebindTarget.set(null); bump(); }} style={{ paddingHorizontal: 12, paddingVertical: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: "#FF443B" }}>{s.unbindAction}</Text>
              </View>
              <View role="button" accessibilityLabel="取消重绑对话框" onTouchEnd={() => rebindTarget.set(null)} style={{ paddingHorizontal: 12, paddingVertical: 6 }}>
                <Text style={{ fontSize: 13, color: c.onSurfaceVariant }}>{s.cancel}</Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}
      {jsonDialogOpen() ? (
        <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(0,0,0,0.48)", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <View style={{ width: "100%", maxWidth: 520, borderRadius: 24, backgroundColor: c.surfaceContainerHigh, padding: 16, rowGap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: c.onSurface }}>{s.jsonDialogTitle}</Text>
            <Text style={{ fontSize: 12, color: c.onSurfaceVariant }}>{s.jsonDialogHint}</Text>
            <TextField variant="filled" shape="large" multiline value={jsonDraft()} onChange={(e) => jsonDraft.set(e.value)} />
            {jsonStatus() ? <Text style={{ fontSize: 11, color: c.primary }}>{jsonStatus()}</Text> : null}
            <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: 8 }}>
              <View role="button" accessibilityLabel="关闭 JSON 导入导出对话框" onTouchEnd={() => jsonDialogOpen.set(false)} style={{ paddingHorizontal: 12, paddingVertical: 6 }}>
                <Text style={{ fontSize: 13, color: c.onSurfaceVariant }}>{s.close}</Text>
              </View>
              <View role="button" accessibilityLabel="导入并覆盖手势 JSON 配置" onTouchEnd={async () => { const ok = await props.store.importJson(jsonDraft()); jsonStatus.set(ok ? s.jsonImportSuccess : s.jsonImportFailed); if (ok) bump(); }} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: c.primary }}>
                <Text style={{ fontSize: 12, fontWeight: "600", color: c.onPrimary }}>{s.jsonImportButton}</Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
