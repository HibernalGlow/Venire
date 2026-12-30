/**
 * Flutter 1:1 parity port of `venire_gesture_commands`:
 * Re-exports all symbols from `./gesture_models`, and implements:
 * - `VenireGestureStrings` (`gesture_backend.dart`)
 * - `VenireGestureCommandStore` (`gesture_command_store.dart`)
 * - Unistroke resampling, normalization, 8-direction chain, closure ratio, & Protractor similarity matching
 */

export * from './gesture_models';

import {
  kVenireGestureScopeGlobal,
  type VenireGestureActionDef,
  VenireGestureActivationPreset,
  type VenireGestureBackend,
  VenireGestureClosureRequirement,
  VenireGestureCommandBinding,
  VenireGestureDispatchOutcome,
  VenireGestureDispatchResult,
  VenireGestureEngineConfig,
  VenireGestureOrientationMode,
  VenireGesturePoint,
  VenireGesturePreferences,
  type VenireGesturePreviewResult,
  VenireGestureRecognitionResult,
  VenireGestureStroke,
  VenireGestureTemplate,
} from './gesture_models';

/* ── 真实重采样 / 归一化 / 8 方向链 / Protractor 相似度匹配 ── */

export function computeGesturePathLength(points: readonly VenireGesturePoint[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return len;
}

export function computeGestureCentroid(points: readonly VenireGesturePoint[]): VenireGesturePoint {
  if (points.length === 0) return new VenireGesturePoint({ x: 0, y: 0 });
  let sx = 0;
  let sy = 0;
  for (const p of points) {
    sx += p.x;
    sy += p.y;
  }
  return new VenireGesturePoint({ x: sx / points.length, y: sy / points.length });
}

export function computeGestureIndicativeAngle(points: readonly VenireGesturePoint[]): number {
  if (points.length === 0) return 0;
  const c = computeGestureCentroid(points);
  return Math.atan2(c.y - points[0].y, c.x - points[0].x);
}

export function rotateGesturePointsBy(
  points: readonly VenireGesturePoint[],
  radians: number,
): VenireGesturePoint[] {
  const c = computeGestureCentroid(points);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return points.map((p) => {
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    return new VenireGesturePoint({
      x: dx * cos - dy * sin + c.x,
      y: dx * sin + dy * cos + c.y,
      timestampMs: p.timestampMs,
    });
  });
}

export function scaleGesturePointsToSquare(
  points: readonly VenireGesturePoint[],
  size = 250,
): VenireGesturePoint[] {
  if (points.length === 0) return [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const span = Math.max(maxX - minX, maxY - minY, 1e-6);
  const factor = size / span;
  return points.map(
    (p) =>
      new VenireGesturePoint({
        x: p.x * factor,
        y: p.y * factor,
        timestampMs: p.timestampMs,
      }),
  );
}

export function translateGesturePointsToOrigin(
  points: readonly VenireGesturePoint[],
): VenireGesturePoint[] {
  const c = computeGestureCentroid(points);
  return points.map(
    (p) =>
      new VenireGesturePoint({
        x: p.x - c.x,
        y: p.y - c.y,
        timestampMs: p.timestampMs,
      }),
  );
}

export function resampleGesturePoints(
  points: readonly VenireGesturePoint[],
  n = 32,
): VenireGesturePoint[] {
  if (points.length === 0 || n <= 0) return [];
  if (points.length === 1) {
    return Array.from({ length: n }, () => points[0]);
  }
  const totalLen = computeGesturePathLength(points);
  if (totalLen < 1e-6) {
    return Array.from({ length: n }, () => points[0]);
  }
  const interval = totalLen / (n - 1);
  let accum = 0;
  const src = [...points];
  const out: VenireGesturePoint[] = [src[0]];
  for (let i = 1; i < src.length; i++) {
    const prev = src[i - 1];
    const curr = src[i];
    const d = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    if (accum + d >= interval) {
      const t = (interval - accum) / d;
      const q = new VenireGesturePoint({
        x: prev.x + t * (curr.x - prev.x),
        y: prev.y + t * (curr.y - prev.y),
        timestampMs: Math.round(prev.timestampMs + t * (curr.timestampMs - prev.timestampMs)),
      });
      out.push(q);
      src.splice(i, 0, q);
      accum = 0;
    } else {
      accum += d;
    }
  }
  while (out.length < n) {
    out.push(src[src.length - 1]);
  }
  return out.slice(0, n);
}

export function normalizeGestureStroke(
  stroke: VenireGestureStroke,
  options?: { numPoints?: number; squareSize?: number; rotationInvariant?: boolean },
): VenireGesturePoint[] {
  const numPoints = options?.numPoints ?? 32;
  const squareSize = options?.squareSize ?? 250;
  let pts = resampleGesturePoints(stroke.points, numPoints);
  if (options?.rotationInvariant) {
    pts = rotateGesturePointsBy(pts, -computeGestureIndicativeAngle(pts));
  }
  pts = scaleGesturePointsToSquare(pts, squareSize);
  return translateGesturePointsToOrigin(pts);
}

export function computeGestureClosureRatio(points: readonly VenireGesturePoint[]): number {
  if (points.length < 2) return 0;
  const pathLen = computeGesturePathLength(points);
  if (pathLen < 1e-6) return 0;
  const start = points[0];
  const end = points[points.length - 1];
  return Math.hypot(end.x - start.x, end.y - start.y) / pathLen;
}

const DIRECTION_NAMES_8 = [
  'Right',
  'DownRight',
  'Down',
  'DownLeft',
  'Left',
  'UpLeft',
  'Up',
  'UpRight',
] as const;

export function computeGestureDirectionChain(points: readonly VenireGesturePoint[]): string[] {
  const resampled = resampleGesturePoints(points, 12);
  const chain: string[] = [];
  for (let i = 1; i < resampled.length; i++) {
    const dx = resampled[i].x - resampled[i - 1].x;
    const dy = resampled[i].y - resampled[i - 1].y;
    if (Math.hypot(dx, dy) < 1e-4) continue;
    const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    const octant = Math.round(deg / 45) % 8;
    const dir = DIRECTION_NAMES_8[octant];
    if (chain[chain.length - 1] !== dir) chain.push(dir);
  }
  return chain;
}

export function computeGestureCosineSimilarity(
  a: readonly VenireGesturePoint[],
  b: readonly VenireGesturePoint[],
  maxAngleRad = Math.PI,
): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let cross = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i].x * b[i].x + a[i].y * b[i].y;
    cross += a[i].x * b[i].y - a[i].y * b[i].x;
    normA += a[i].x * a[i].x + a[i].y * a[i].y;
    normB += b[i].x * b[i].x + b[i].y * b[i].y;
  }
  const denom = Math.sqrt(normA * normB);
  if (denom < 1e-9) return 0;
  const rawAngle = Math.atan2(cross, dot);
  const clampedAngle = Math.max(-maxAngleRad, Math.min(maxAngleRad, rawAngle));
  const cos = (dot * Math.cos(clampedAngle) + cross * Math.sin(clampedAngle)) / denom;
  return Math.max(0, Math.min(1, cos));
}

export function matchGestureStroke(
  stroke: VenireGestureStroke,
  templates: readonly VenireGestureTemplate[],
  minScoreThreshold = 0.78,
): VenireGestureRecognitionResult {
  const chain = computeGestureDirectionChain(stroke.points);
  if (stroke.length < 3 || computeGesturePathLength(stroke.points) < 1e-3) {
    return VenireGestureRecognitionResult.noMatch({
      rejectionReason: 'StrokeTooShort',
      directionChain: chain,
    });
  }
  const closureRatio = computeGestureClosureRatio(stroke.points);
  const normSensitive = normalizeGestureStroke(stroke, { rotationInvariant: false });
  const normInvariant = normalizeGestureStroke(stroke, { rotationInvariant: true });

  let bestTpl: VenireGestureTemplate | null = null;
  let bestScore = 0;
  let runnerUpScore = 0;

  for (const tpl of templates) {
    if (tpl.stroke.length < 2) continue;
    if (tpl.closureRequirement === VenireGestureClosureRequirement.closedOnly && closureRatio > 0.35) {
      continue;
    }
    if (tpl.closureRequirement === VenireGestureClosureRequirement.openOnly && closureRatio < 0.25) {
      continue;
    }
    const isInv = tpl.orientationMode.isInvariant;
    const tplNorm = normalizeGestureStroke(tpl.stroke, { rotationInvariant: isInv });
    const maxRad = (tpl.orientationMode.maxAngleDegrees * Math.PI) / 180;
    const score = computeGestureCosineSimilarity(
      isInv ? normInvariant : normSensitive,
      tplNorm,
      maxRad,
    );
    if (score > bestScore) {
      runnerUpScore = bestScore;
      bestScore = score;
      bestTpl = tpl;
    } else if (score > runnerUpScore) {
      runnerUpScore = score;
    }
  }

  if (!bestTpl || bestScore < minScoreThreshold) {
    return VenireGestureRecognitionResult.noMatch({
      rejectionReason: 'BelowThreshold',
      bestScore,
      bestCandidateId: bestTpl?.id ?? null,
      directionChain: chain,
    });
  }

  return VenireGestureRecognitionResult.matched({
    templateId: bestTpl.id,
    displayName: bestTpl.displayName,
    symbol: bestTpl.symbol,
    score: bestScore,
    channel: 'Protractor',
    directionChain: chain,
    runnerUpScore,
  });
}

/* ── VenireGestureStrings (`gesture_backend.dart`) ── */

export interface VenireGestureStringsFields {
  readonly title: string;
  readonly importExport: string;
  readonly resetDefaults: string;
  readonly enableGlobalTitle: string;
  readonly enableGlobalSubtitle: string;
  readonly showLiveHudTitle: string;
  readonly showLiveHudSubtitle: string;
  readonly activationSectionTitle: string;
  readonly presetCrossPlatformTitle: string;
  readonly presetCrossPlatformSubtitle: string;
  readonly presetSecondaryMouseTitle: string;
  readonly presetSecondaryMouseSubtitle: string;
  readonly presetAltLeftTitle: string;
  readonly presetAltLeftSubtitle: string;
  readonly presetLongPressTitle: string;
  readonly presetLongPressSubtitle: string;
  readonly selectedBadge: string;
  readonly selectBadge: string;
  readonly recorderCardTitle: string;
  readonly testModeLabel: string;
  readonly recordModeLabel: string;
  readonly testPlaceholder: string;
  readonly recordPlaceholder: string;
  readonly customNameLabel: string;
  readonly customSymbolLabel: string;
  readonly orientationSensitiveLabel: string;
  readonly orientationInvariantLabel: string;
  readonly saveGestureLabel: string;
  readonly defaultCustomName: string;
  readonly bindingsSectionTitle: string;
  readonly builtInPrefix: string;
  readonly customPrefix: string;
  readonly unboundLabel: string;
  readonly bindButton: string;
  readonly rebindButton: string;
  readonly deleteCustomTooltip: string;
  readonly rebindDialogTitle: (symbol: string, name: string) => string;
  readonly unbindAction: string;
  readonly cancel: string;
  readonly jsonDialogTitle: string;
  readonly jsonDialogHint: string;
  readonly jsonExportStatus: string;
  readonly jsonImportSuccess: string;
  readonly jsonImportFailed: string;
  readonly jsonImportButton: string;
  readonly close: string;
  readonly drawingLabel: string;
  readonly unboundHudSubtitle: string;
  readonly noMatchPrefix: string;
}

export class VenireGestureStrings implements VenireGestureStringsFields {
  readonly title!: string;
  readonly importExport!: string;
  readonly resetDefaults!: string;
  readonly enableGlobalTitle!: string;
  readonly enableGlobalSubtitle!: string;
  readonly showLiveHudTitle!: string;
  readonly showLiveHudSubtitle!: string;
  readonly activationSectionTitle!: string;
  readonly presetCrossPlatformTitle!: string;
  readonly presetCrossPlatformSubtitle!: string;
  readonly presetSecondaryMouseTitle!: string;
  readonly presetSecondaryMouseSubtitle!: string;
  readonly presetAltLeftTitle!: string;
  readonly presetAltLeftSubtitle!: string;
  readonly presetLongPressTitle!: string;
  readonly presetLongPressSubtitle!: string;
  readonly selectedBadge!: string;
  readonly selectBadge!: string;
  readonly recorderCardTitle!: string;
  readonly testModeLabel!: string;
  readonly recordModeLabel!: string;
  readonly testPlaceholder!: string;
  readonly recordPlaceholder!: string;
  readonly customNameLabel!: string;
  readonly customSymbolLabel!: string;
  readonly orientationSensitiveLabel!: string;
  readonly orientationInvariantLabel!: string;
  readonly saveGestureLabel!: string;
  readonly defaultCustomName!: string;
  readonly bindingsSectionTitle!: string;
  readonly builtInPrefix!: string;
  readonly customPrefix!: string;
  readonly unboundLabel!: string;
  readonly bindButton!: string;
  readonly rebindButton!: string;
  readonly deleteCustomTooltip!: string;
  readonly rebindDialogTitle!: (symbol: string, name: string) => string;
  readonly unbindAction!: string;
  readonly cancel!: string;
  readonly jsonDialogTitle!: string;
  readonly jsonDialogHint!: string;
  readonly jsonExportStatus!: string;
  readonly jsonImportSuccess!: string;
  readonly jsonImportFailed!: string;
  readonly jsonImportButton!: string;
  readonly close!: string;
  readonly drawingLabel!: string;
  readonly unboundHudSubtitle!: string;
  readonly noMatchPrefix!: string;

  constructor(fields: VenireGestureStringsFields) {
    Object.assign(this, fields);
  }

  static forLocale(locale?: string | null): VenireGestureStrings {
    const lang = (locale ?? 'zh').slice(0, 2).toLowerCase();
    return lang === 'en' ? VenireGestureStrings.en : VenireGestureStrings.zh;
  }

  presetTitle(preset: VenireGestureActivationPreset): string {
    switch (preset) {
      case VenireGestureActivationPreset.secondaryMouseOnly: return this.presetSecondaryMouseTitle;
      case VenireGestureActivationPreset.altLeftDrag: return this.presetAltLeftTitle;
      case VenireGestureActivationPreset.longPressDrag: return this.presetLongPressTitle;
      default: return this.presetCrossPlatformTitle;
    }
  }

  presetSubtitle(preset: VenireGestureActivationPreset): string {
    switch (preset) {
      case VenireGestureActivationPreset.secondaryMouseOnly: return this.presetSecondaryMouseSubtitle;
      case VenireGestureActivationPreset.altLeftDrag: return this.presetAltLeftSubtitle;
      case VenireGestureActivationPreset.longPressDrag: return this.presetLongPressSubtitle;
      default: return this.presetCrossPlatformSubtitle;
    }
  }

  static readonly zh = new VenireGestureStrings({
    title: '手势命令', importExport: '导入导出', resetDefaults: '恢复默认',
    enableGlobalTitle: '启用全局手势命令', enableGlobalSubtitle: '在桌面端或移动端通过手绘轨迹直接触发快捷命令',
    showLiveHudTitle: '显示绘制预览胶囊', showLiveHudSubtitle: '绘制轨迹时顶部实时预览命中的手势符号、命令名与置信度',
    activationSectionTitle: '触发方式（无冲突设计）',
    presetCrossPlatformTitle: '智能跨平台（推荐）', presetCrossPlatformSubtitle: '桌面右键拖拽 / Alt+左键拖拽 · 触屏长按 220ms 后绘制',
    presetSecondaryMouseTitle: '仅鼠标右键拖拽', presetSecondaryMouseSubtitle: '短按仍正常弹出右键菜单，拖拽触发手势',
    presetAltLeftTitle: 'Alt / Option + 左键拖拽', presetAltLeftSubtitle: '适合 MacBook 触控板，无需右键拖拽',
    presetLongPressTitle: '触屏长按后绘制', presetLongPressSubtitle: '按住 220ms 震动反馈后直接划出手势，不干扰滚动',
    selectedBadge: '当前', selectBadge: '选择', recorderCardTitle: '手势测试与自定义录制',
    testModeLabel: '测试', recordModeLabel: '录制',
    testPlaceholder: '在此画 ○、>、V、←、✓ 等验证实时识别与分数',
    recordPlaceholder: '在此一笔画录制新自定义手势（松手后下方保存）',
    customNameLabel: '手势名称', customSymbolLabel: '符号',
    orientationSensitiveLabel: '方向敏感（区分旋转）', orientationInvariantLabel: '旋转无关',
    saveGestureLabel: '保存手势', defaultCustomName: '自定义手势',
    bindingsSectionTitle: '手势与命令绑定（点击重绑）',
    builtInPrefix: '内置模板', customPrefix: '自定义模板', unboundLabel: '未绑定',
    bindButton: '绑定', rebindButton: '重绑', deleteCustomTooltip: '删除自定义手势',
    rebindDialogTitle: (symbol, name) => `为「${symbol} ${name}」绑定命令`,
    unbindAction: '解除绑定', cancel: '取消',
    jsonDialogTitle: '手势配置 JSON 导入 / 导出',
    jsonDialogHint: '复制下方 JSON 可分享自定义手势模板与绑定，或粘贴已有 JSON 点击导入恢复。',
    jsonExportStatus: '已导出当前配置（也会随云同步与备份自动保存）',
    jsonImportSuccess: '导入成功，已实时生效', jsonImportFailed: 'JSON 格式无效，未修改当前配置',
    jsonImportButton: '导入覆盖', close: '关闭', drawingLabel: '绘制中...',
    unboundHudSubtitle: '未绑定', noMatchPrefix: '未命中',
  });

  static readonly en = new VenireGestureStrings({
    title: 'Gesture Commands', importExport: 'Import / Export', resetDefaults: 'Reset Defaults',
    enableGlobalTitle: 'Enable global gesture commands', enableGlobalSubtitle: 'Trigger commands directly with unistroke gestures on desktop or mobile',
    showLiveHudTitle: 'Show live preview capsule', showLiveHudSubtitle: 'Preview matched gesture symbol, action name, and confidence while drawing',
    activationSectionTitle: 'Activation Mode (Conflict-Free)',
    presetCrossPlatformTitle: 'Smart Cross-Platform (Recommended)', presetCrossPlatformSubtitle: 'Desktop right-drag / Alt+left-drag · Touch hold 220ms then draw',
    presetSecondaryMouseTitle: 'Right-click drag only', presetSecondaryMouseSubtitle: 'Short right-clicks still open context menus; dragging triggers gestures',
    presetAltLeftTitle: 'Alt / Option + left-drag', presetAltLeftSubtitle: 'Trackpad-friendly mode without requiring secondary button drag',
    presetLongPressTitle: 'Touch long-press then drag', presetLongPressSubtitle: 'Hold 220ms for haptic feedback then draw without fighting scrolling',
    selectedBadge: 'Active', selectBadge: 'Select', recorderCardTitle: 'Test Pad & Custom Recording',
    testModeLabel: 'Test', recordModeLabel: 'Record',
    testPlaceholder: 'Draw ○, >, V, ←, ✓ here to test recognition & score',
    recordPlaceholder: 'Draw a single stroke to record a custom gesture',
    customNameLabel: 'Gesture name', customSymbolLabel: 'Symbol',
    orientationSensitiveLabel: 'Orientation sensitive', orientationInvariantLabel: 'Rotation invariant',
    saveGestureLabel: 'Save Gesture', defaultCustomName: 'Custom Gesture',
    bindingsSectionTitle: 'Gesture Bindings (Tap to Rebind)',
    builtInPrefix: 'Built-in', customPrefix: 'Custom', unboundLabel: 'Unbound',
    bindButton: 'Bind', rebindButton: 'Rebind', deleteCustomTooltip: 'Delete custom gesture',
    rebindDialogTitle: (symbol, name) => `Bind command for "${symbol} ${name}"`,
    unbindAction: 'Unbind', cancel: 'Cancel',
    jsonDialogTitle: 'Gesture Config JSON Import / Export',
    jsonDialogHint: 'Copy the JSON below to share custom templates and bindings, or paste JSON to import.',
    jsonExportStatus: 'Current configuration exported.',
    jsonImportSuccess: 'Imported and applied.', jsonImportFailed: 'Invalid JSON format. Configuration unchanged.',
    jsonImportButton: 'Import & Apply', close: 'Close', drawingLabel: 'Drawing...',
    unboundHudSubtitle: 'Unbound', noMatchPrefix: 'No match',
  });
}

/* ── VenireGestureCommandStore (`gesture_command_store.dart`) ── */

type Listener = () => void;

export class VenireGestureCommandStore {
  readonly backend: VenireGestureBackend;
  readonly actions: readonly VenireGestureActionDef[];
  private readonly _defaultEngineConfig: VenireGestureEngineConfig;
  private readonly _listeners = new Set<Listener>();
  private readonly _recognitionListeners = new Set<(r: VenireGestureRecognitionResult | null) => void>();

  private _preferences: VenireGesturePreferences;
  private _builtInTemplates: readonly VenireGestureTemplate[] = [];
  private _lastRecognition: VenireGestureRecognitionResult | null = null;
  private _hydrated = false;

  constructor(params: {
    backend: VenireGestureBackend;
    actions: readonly VenireGestureActionDef[];
    defaultEngineConfig?: VenireGestureEngineConfig;
    initialPreferences?: VenireGesturePreferences;
  }) {
    this.backend = params.backend;
    this.actions = Object.freeze([...params.actions]);
    this._defaultEngineConfig = params.defaultEngineConfig ?? new VenireGestureEngineConfig();
    this._preferences = params.initialPreferences ?? new VenireGesturePreferences({ engineConfig: this._defaultEngineConfig });
  }

  get preferences(): VenireGesturePreferences { return this._preferences; }
  get enabled(): boolean { return this._preferences.enabled; }
  get showLiveHud(): boolean { return this._preferences.showLiveHud; }
  get activationPreset(): VenireGestureActivationPreset { return this._preferences.activationPreset; }
  get engineConfig(): VenireGestureEngineConfig { return this._preferences.engineConfig; }
  get lastRecognition(): VenireGestureRecognitionResult | null { return this._lastRecognition; }
  get hydrated(): boolean { return this._hydrated; }

  get allTemplates(): readonly VenireGestureTemplate[] {
    const seen = new Set<string>();
    const out: VenireGestureTemplate[] = [];
    for (const t of this._builtInTemplates) {
      if (t.isBuiltIn && !seen.has(t.id)) { seen.add(t.id); out.push(t); }
    }
    for (const t of this._preferences.engineConfig.customTemplates) {
      if (!seen.has(t.id)) { seen.add(t.id); out.push(t); }
    }
    return Object.freeze(out);
  }

  actionById(actionId: string): VenireGestureActionDef | null {
    return this.actions.find((a) => a.actionId === actionId) ?? null;
  }

  bindingFor(gestureId: string, scope = kVenireGestureScopeGlobal): VenireGestureCommandBinding | null {
    return this._preferences.engineConfig.bindings.find(
      (b) => b.enabled && b.gestureId === gestureId && b.scope === scope,
    ) ?? null;
  }

  get bindingSummaryBySymbol(): Record<string, string> {
    const byId = new Map(this.allTemplates.map((t) => [t.id, t]));
    const out: Record<string, string> = {};
    for (const b of this._preferences.engineConfig.bindings) {
      if (!b.enabled || b.scope !== kVenireGestureScopeGlobal) continue;
      const tpl = byId.get(b.gestureId);
      const sym = tpl && tpl.symbol.length > 0 ? tpl.symbol : b.gestureId;
      out[sym] = this.actionById(b.actionId)?.label ?? (b.label.length > 0 ? b.label : b.actionId);
    }
    return out;
  }

  addListener(listener: Listener): void { this._listeners.add(listener); }
  removeListener(listener: Listener): void { this._listeners.delete(listener); }
  addRecognitionListener(listener: (r: VenireGestureRecognitionResult | null) => void): void {
    this._recognitionListeners.add(listener);
  }
  removeRecognitionListener(listener: (r: VenireGestureRecognitionResult | null) => void): void {
    this._recognitionListeners.delete(listener);
  }
  private notifyListeners(): void { for (const l of this._listeners) l(); }
  private setLastRecognition(r: VenireGestureRecognitionResult | null): void {
    this._lastRecognition = r;
    for (const l of this._recognitionListeners) l(r);
  }

  async hydrate(): Promise<void> {
    try {
      const loadedPrefs = await this.backend.loadPreferences();
      if (loadedPrefs !== null) {
        this._preferences = loadedPrefs;
      } else {
        await this.backend.savePreferences(this._preferences);
      }
      const templates = await this.backend.listTemplates();
      if (templates.length > 0) this._builtInTemplates = templates.filter((t) => t.isBuiltIn);
      this._hydrated = true;
      this.notifyListeners();
    } catch {
      // 保留当前内存默认值，确保离线或回环桩模式仍可用。
    }
  }

  setEnabled(value: boolean): Promise<void> { return this._update((cur) => cur.copyWith({ enabled: value })); }
  setShowLiveHud(value: boolean): Promise<void> { return this._update((cur) => cur.copyWith({ showLiveHud: value })); }
  setActivationPreset(preset: VenireGestureActivationPreset): Promise<void> {
    return this._update((cur) => cur.copyWith({ activationPreset: preset }));
  }

  rebindGesture(gestureId: string, action: VenireGestureActionDef | null, scope = kVenireGestureScopeGlobal): Promise<void> {
    return this._update((current) => {
      const filtered = current.engineConfig.bindings.filter(
        (b) => !(b.gestureId === gestureId && b.scope === scope),
      );
      if (action !== null) {
        filtered.push(new VenireGestureCommandBinding({
          id: `bind_${gestureId}_${action.actionId}`,
          gestureId, actionId: action.actionId, scope, label: action.label,
        }));
      }
      return current.copyWith({ engineConfig: current.engineConfig.copyWith({ bindings: filtered }) });
    });
  }

  async saveCustomTemplate(params: {
    name: string; symbol: string; stroke: VenireGestureStroke;
    orientationSensitive: boolean; bindAction?: VenireGestureActionDef | null; defaultName?: string;
  }): Promise<VenireGestureTemplate> {
    const cleanName = params.name.trim().length === 0 ? (params.defaultName ?? '自定义手势') : params.name.trim();
    const cleanSymbol = params.symbol.trim().length === 0 ? '✦' : params.symbol.trim();
    const id = `custom.${Date.now()}`;
    const template = new VenireGestureTemplate({
      id, displayName: cleanName, symbol: cleanSymbol, stroke: params.stroke,
      orientationMode: params.orientationSensitive
        ? VenireGestureOrientationMode.sensitive(28.0)
        : VenireGestureOrientationMode.invariant(),
      closureRequirement: VenireGestureClosureRequirement.any,
      isBuiltIn: false,
    });
    await this._update((current) => {
      const nextTemplates = [...current.engineConfig.customTemplates, template];
      const nextBindings = [...current.engineConfig.bindings];
      if (params.bindAction) {
        nextBindings.push(new VenireGestureCommandBinding({
          id: `bind_${id}_${params.bindAction.actionId}`,
          gestureId: id, actionId: params.bindAction.actionId,
          scope: kVenireGestureScopeGlobal, label: params.bindAction.label,
        }));
      }
      return current.copyWith({
        engineConfig: current.engineConfig.copyWith({ customTemplates: nextTemplates, bindings: nextBindings }),
      });
    });
    return template;
  }

  deleteCustomTemplate(templateId: string): Promise<void> {
    return this._update((current) => current.copyWith({
      engineConfig: current.engineConfig.copyWith({
        customTemplates: current.engineConfig.customTemplates.filter((t) => t.id !== templateId),
        bindings: current.engineConfig.bindings.filter((b) => b.gestureId !== templateId),
      }),
    }));
  }

  resetDefaults(): Promise<void> {
    return this._update((current) => new VenireGesturePreferences({
      enabled: current.enabled, showLiveHud: current.showLiveHud,
      activationPreset: current.activationPreset, engineConfig: this._defaultEngineConfig,
    }));
  }

  exportJson(): string { return JSON.stringify(this._preferences.toJson(), null, 2); }

  async importJson(raw: string): Promise<boolean> {
    try {
      const decoded = JSON.parse(raw);
      if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) return false;
      const parsed = VenireGesturePreferences.fromJson(decoded as Record<string, unknown>);
      this._preferences = parsed;
      this.notifyListeners();
      await this.backend.savePreferences(parsed);
      return true;
    } catch {
      return false;
    }
  }

  async previewStroke(stroke: VenireGestureStroke, activeScopes: readonly string[] = [kVenireGestureScopeGlobal]): Promise<VenireGesturePreviewResult> {
    const res = await this.backend.preview(stroke, activeScopes);
    this.setLastRecognition(res.recognition);
    return res;
  }

  async recognizeAndDispatch(
    stroke: VenireGestureStroke,
    onDispatchAction: (actionId: string, binding: VenireGestureCommandBinding) => boolean | Promise<boolean>,
    activeScopes: readonly string[] = [kVenireGestureScopeGlobal],
  ): Promise<VenireGestureDispatchResult> {
    const result = await this.backend.recognize(stroke, activeScopes);
    this.setLastRecognition(result.recognition);
    if (result.outcome === VenireGestureDispatchOutcome.executed && result.binding !== null) {
      const handled = await onDispatchAction(result.binding.actionId, result.binding);
      return new VenireGestureDispatchResult({
        outcome: result.outcome, recognition: result.recognition,
        binding: result.binding, handled, activeScopes: result.activeScopes,
      });
    }
    return result;
  }

  dispose(): void {
    this._listeners.clear();
    this._recognitionListeners.clear();
  }

  private async _update(transform: (current: VenireGesturePreferences) => VenireGesturePreferences): Promise<void> {
    this._preferences = transform(this._preferences);
    this.notifyListeners();
    await this.backend.savePreferences(this._preferences);
  }
}
