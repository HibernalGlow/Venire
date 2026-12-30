/**
 * 1:1 TypeScript port of `flutter/packages/venire_ui_parity/lib/src/`:
 * `parity_trace_schema.dart`, `parity_diff_engine.dart`,
 * `layout_health_audit.dart`, `flutter_parity_recorder.dart`.
 */

const _round4 = (v: number): number => Math.round(v * 10000) / 10000;
const _cjkRegExp = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/;
const _moreTooltipRegExp = /(更多|more\s+actions|more\s+options|^more$)/i;

// --- 1. parity_trace_schema.dart ---

/** 归一化矩形（相对视口宽高 [0.0, 1.0]）。 */
export class NormalizedRect {
  public readonly left: number; public readonly top: number; public readonly width: number; public readonly height: number;
  constructor(p: { left: number; top: number; width: number; height: number }) { this.left = p.left; this.top = p.top; this.width = p.width; this.height = p.height; }
  get right(): number { return this.left + this.width; } get bottom(): number { return this.top + this.height; }
  get centerX(): number { return this.left + this.width / 2; } get centerY(): number { return this.top + this.height / 2; }
  toJson(): Record<string, unknown> { return { left: _round4(this.left), top: _round4(this.top), width: _round4(this.width), height: _round4(this.height) }; }
  static fromJson(j: Record<string, unknown>): NormalizedRect { return new NormalizedRect({ left: Number(j.left), top: Number(j.top), width: Number(j.width), height: Number(j.height) }); }
}

/** 单个关键语义/交互节点在某虚拟时间点的布局与视觉快照。 */
export class NodeGeometrySnapshot {
  public readonly id: string; public readonly visible: boolean; public readonly bounds?: NormalizedRect;
  public readonly opacity: number; public readonly cornerRadius?: number; public readonly semanticLabel?: string;
  constructor(p: { id: string; visible: boolean; bounds?: NormalizedRect; opacity?: number; cornerRadius?: number; semanticLabel?: string }) {
    this.id = p.id; this.visible = p.visible; this.bounds = p.bounds; this.opacity = p.opacity ?? 1.0; this.cornerRadius = p.cornerRadius; this.semanticLabel = p.semanticLabel;
  }
  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = { id: this.id, visible: this.visible, opacity: _round4(this.opacity) };
    if (this.bounds !== undefined) out.bounds = this.bounds.toJson(); if (this.cornerRadius !== undefined) out.corner_radius = _round4(this.cornerRadius); if (this.semanticLabel !== undefined) out.semantic_label = this.semanticLabel;
    return out;
  }
  static fromJson(j: Record<string, unknown>): NodeGeometrySnapshot {
    return new NodeGeometrySnapshot({
      id: String(j.id), visible: Boolean(j.visible),
      bounds: j.bounds == null ? undefined : NormalizedRect.fromJson(j.bounds as Record<string, unknown>),
      opacity: j.opacity == null ? 1.0 : Number(j.opacity),
      cornerRadius: j.corner_radius == null ? undefined : Number(j.corner_radius),
      semanticLabel: j.semantic_label == null ? undefined : String(j.semantic_label),
    });
  }
}

/** 交互动作记录（Interaction Trace）。 */
export class ParityAction {
  public readonly type: string; public readonly target?: string; public readonly durationMs?: number;
  public readonly from?: readonly number[]; public readonly to?: readonly number[]; public readonly metadata: Readonly<Record<string, unknown>>;
  constructor(p: { type: string; target?: string; durationMs?: number; from?: readonly number[]; to?: readonly number[]; metadata?: Record<string, unknown> }) {
    this.type = p.type; this.target = p.target; this.durationMs = p.durationMs; this.from = p.from; this.to = p.to; this.metadata = p.metadata ?? {};
  }
  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = { type: this.type };
    if (this.target !== undefined) out.target = this.target; if (this.durationMs !== undefined) out.duration_ms = this.durationMs;
    if (this.from !== undefined) out.from = this.from.map(_round4); if (this.to !== undefined) out.to = this.to.map(_round4); if (Object.keys(this.metadata).length > 0) out.metadata = this.metadata;
    return out;
  }
  static fromJson(j: Record<string, unknown>): ParityAction {
    return new ParityAction({
      type: String(j.type), target: j.target == null ? undefined : String(j.target),
      durationMs: j.duration_ms == null ? undefined : Math.trunc(Number(j.duration_ms)),
      from: Array.isArray(j.from) ? j.from.map(Number) : undefined,
      to: Array.isArray(j.to) ? j.to.map(Number) : undefined,
      metadata: j.metadata && typeof j.metadata === 'object' ? (j.metadata as Record<string, unknown>) : {},
    });
  }
}

/** 虚拟时钟采样检查点（融合 State / Layout / Animation / Visual 四层轨迹）。 */
export class ParityCheckpoint {
  public readonly timeMs: number; public readonly state: string; public readonly progress?: number; public readonly overshootDetected: boolean;
  public readonly nodes: readonly NodeGeometrySnapshot[]; public readonly presentNodes: readonly string[]; public readonly absentNodes: readonly string[];
  public readonly metrics: Readonly<Record<string, number>>; public readonly visualHash?: string; public readonly screenshotPath?: string;
  constructor(p: {
    timeMs: number; state: string; progress?: number; overshootDetected?: boolean;
    nodes?: readonly NodeGeometrySnapshot[]; presentNodes?: readonly string[]; absentNodes?: readonly string[];
    metrics?: Record<string, number>; visualHash?: string; screenshotPath?: string;
  }) {
    this.timeMs = p.timeMs; this.state = p.state; this.progress = p.progress; this.overshootDetected = p.overshootDetected ?? false; this.nodes = p.nodes ?? [];
    this.presentNodes = p.presentNodes ?? []; this.absentNodes = p.absentNodes ?? []; this.metrics = p.metrics ?? {}; this.visualHash = p.visualHash; this.screenshotPath = p.screenshotPath;
  }
  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = { time_ms: this.timeMs, state: this.state };
    if (this.progress !== undefined) out.progress = _round4(this.progress); if (this.overshootDetected) out.overshoot_detected = true;
    if (this.nodes.length > 0) out.nodes = this.nodes.map((n) => n.toJson()); if (this.presentNodes.length > 0) out.present_nodes = [...this.presentNodes]; if (this.absentNodes.length > 0) out.absent_nodes = [...this.absentNodes];
    const entries = Object.entries(this.metrics);
    if (entries.length > 0) out.metrics = Object.fromEntries(entries.map(([k, v]) => [k, _round4(v)]));
    if (this.visualHash !== undefined) out.visual_hash = this.visualHash; if (this.screenshotPath !== undefined) out.screenshot_path = this.screenshotPath;
    return out;
  }
  static fromJson(j: Record<string, unknown>): ParityCheckpoint {
    const raw = j.metrics && typeof j.metrics === 'object' ? (j.metrics as Record<string, unknown>) : {};
    const metrics: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw)) metrics[k] = Number(v);
    return new ParityCheckpoint({
      timeMs: Math.trunc(Number(j.time_ms)), state: String(j.state),
      progress: j.progress == null ? undefined : Number(j.progress),
      overshootDetected: Boolean(j.overshoot_detected ?? false),
      nodes: Array.isArray(j.nodes) ? j.nodes.map((e) => NodeGeometrySnapshot.fromJson(e as Record<string, unknown>)) : [],
      presentNodes: Array.isArray(j.present_nodes) ? j.present_nodes.map(String) : [],
      absentNodes: Array.isArray(j.absent_nodes) ? j.absent_nodes.map(String) : [],
      metrics,
      visualHash: j.visual_hash == null ? undefined : String(j.visual_hash),
      screenshotPath: j.screenshot_path == null ? undefined : String(j.screenshot_path),
    });
  }
}

/** 框架无关的完整场景行为轨迹。 */
export class ParityTrace {
  public readonly schemaVersion: number; public readonly scenario: string; public readonly framework: string;
  public readonly viewportWidth: number; public readonly viewportHeight: number; public readonly exploratory: boolean;
  public readonly actions: readonly ParityAction[]; public readonly checkpoints: readonly ParityCheckpoint[];
  public readonly notes?: string;
  constructor(p: {
    scenario: string; framework: string; viewportWidth: number; viewportHeight: number;
    actions: readonly ParityAction[]; checkpoints: readonly ParityCheckpoint[];
    exploratory?: boolean; schemaVersion?: number; notes?: string;
  }) {
    this.schemaVersion = p.schemaVersion ?? 1; this.scenario = p.scenario; this.framework = p.framework;
    this.viewportWidth = p.viewportWidth; this.viewportHeight = p.viewportHeight; this.exploratory = p.exploratory ?? false;
    this.actions = p.actions; this.checkpoints = p.checkpoints; this.notes = p.notes;
  }
  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = {
      schema_version: this.schemaVersion, scenario: this.scenario, framework: this.framework,
      viewport: { width: _round4(this.viewportWidth), height: _round4(this.viewportHeight) },
      exploratory: this.exploratory,
      actions: this.actions.map((a) => a.toJson()),
      checkpoints: this.checkpoints.map((c) => c.toJson()),
    };
    if (this.notes !== undefined) out.notes = this.notes; return out;
  }
  toPrettyJson(): string { return JSON.stringify(this.toJson(), null, 2); }
  static fromJson(j: Record<string, unknown>): ParityTrace {
    const vp = j.viewport && typeof j.viewport === 'object' ? (j.viewport as Record<string, unknown>) : {};
    return new ParityTrace({
      schemaVersion: j.schema_version == null ? 1 : Math.trunc(Number(j.schema_version)),
      scenario: String(j.scenario), framework: String(j.framework),
      viewportWidth: vp.width == null ? 1280 : Number(vp.width), viewportHeight: vp.height == null ? 800 : Number(vp.height),
      exploratory: Boolean(j.exploratory ?? false), notes: j.notes == null ? undefined : String(j.notes),
      actions: Array.isArray(j.actions) ? j.actions.map((e) => ParityAction.fromJson(e as Record<string, unknown>)) : [],
      checkpoints: Array.isArray(j.checkpoints) ? j.checkpoints.map((e) => ParityCheckpoint.fromJson(e as Record<string, unknown>)) : [],
    });
  }
}

// --- 2. parity_diff_engine.dart ---

export const ParityDiffCategory = {
  stateTransition: 'stateTransition', nodePresence: 'nodePresence', layoutGeometry: 'layoutGeometry', animationTiming: 'animationTiming',
  animationOvershoot: 'animationOvershoot', metricDeviation: 'metricDeviation', visualKeyframe: 'visualKeyframe',
} as const;
export type ParityDiffCategory = (typeof ParityDiffCategory)[keyof typeof ParityDiffCategory];
export const ParitySeverity = { error: 'error', warning: 'warning' } as const;
export type ParitySeverity = (typeof ParitySeverity)[keyof typeof ParitySeverity];

/** 单条可定位的行为差异记录。 */
export class ParityDiffIssue {
  public readonly scenario: string; public readonly checkpointIndex: number; public readonly timeMs: number; public readonly category: ParityDiffCategory;
  public readonly severity: ParitySeverity; public readonly message: string; public readonly expected?: string; public readonly actual?: string;
  constructor(p: { scenario: string; checkpointIndex: number; timeMs: number; category: ParityDiffCategory; severity: ParitySeverity; message: string; expected?: string; actual?: string }) {
    this.scenario = p.scenario; this.checkpointIndex = p.checkpointIndex; this.timeMs = p.timeMs; this.category = p.category; this.severity = p.severity; this.message = p.message; this.expected = p.expected; this.actual = p.actual;
  }
  toJson(): Record<string, unknown> {
    const out: Record<string, unknown> = {
      scenario: this.scenario, checkpoint_index: this.checkpointIndex, time_ms: this.timeMs,
      category: this.category, severity: this.severity, message: this.message,
    };
    if (this.expected !== undefined) out.expected = this.expected; if (this.actual !== undefined) out.actual = this.actual;
    return out;
  }
}

/** 单个场景的比对结果。 */
export class ScenarioParityResult {
  public readonly scenario: string; public readonly baselineFramework: string; public readonly actualFramework: string;
  public readonly exploratory: boolean; public readonly checkpointsCompared: number; public readonly issues: readonly ParityDiffIssue[];
  constructor(p: { scenario: string; baselineFramework: string; actualFramework: string; exploratory: boolean; checkpointsCompared: number; issues: readonly ParityDiffIssue[] }) {
    this.scenario = p.scenario; this.baselineFramework = p.baselineFramework; this.actualFramework = p.actualFramework; this.exploratory = p.exploratory; this.checkpointsCompared = p.checkpointsCompared; this.issues = p.issues;
  }
  get passed(): boolean { return this.issues.every((i) => i.severity !== ParitySeverity.error); } get errorCount(): number { return this.issues.filter((i) => i.severity === ParitySeverity.error).length; } get warningCount(): number { return this.issues.filter((i) => i.severity === ParitySeverity.warning).length; }
}

/** 容差配置。 */
export class ParityDiffTolerances {
  public readonly maxNormalizedPositionDelta: number; public readonly maxNormalizedSizeDelta: number;
  public readonly maxOpacityDelta: number; public readonly maxProgressDelta: number;
  public readonly maxMetricRelativeDelta: number; public readonly forbidOvershoot: boolean;
  constructor(p: Partial<ParityDiffTolerances> = {}) {
    this.maxNormalizedPositionDelta = p.maxNormalizedPositionDelta ?? 0.04; this.maxNormalizedSizeDelta = p.maxNormalizedSizeDelta ?? 0.05; this.maxOpacityDelta = p.maxOpacityDelta ?? 0.08;
    this.maxProgressDelta = p.maxProgressDelta ?? 0.12; this.maxMetricRelativeDelta = p.maxMetricRelativeDelta ?? 0.10; this.forbidOvershoot = p.forbidOvershoot ?? true;
  }
}

/** 跨框架 Behavioral UI Parity 比对引擎。 */
export class ParityDiffEngine {
  public readonly tolerances: ParityDiffTolerances;
  constructor(p: { tolerances?: ParityDiffTolerances } = {}) { this.tolerances = p.tolerances ?? new ParityDiffTolerances(); }
  compare(baseline: ParityTrace, actual: ParityTrace): ScenarioParityResult {
    const issues: ParityDiffIssue[] = [];
    const scenario = baseline.scenario;
    const add = (i: number, timeMs: number, category: ParityDiffCategory, severity: ParitySeverity, message: string, expected?: string, actualVal?: string): void => {
      issues.push(new ParityDiffIssue({ scenario, checkpointIndex: i, timeMs, category, severity, message, expected, actual: actualVal }));
    };
    if (baseline.checkpoints.length !== actual.checkpoints.length) {
      add(-1, 0, ParityDiffCategory.animationTiming, ParitySeverity.error, '检查点数量不一致，虚拟时钟采样步长未对齐', `${baseline.checkpoints.length} checkpoints`, `${actual.checkpoints.length} checkpoints`);
    }
    const count = Math.min(baseline.checkpoints.length, actual.checkpoints.length);
    for (let i = 0; i < count; i++) {
      const exp = baseline.checkpoints[i]!; const act = actual.checkpoints[i]!;
      if (exp.state !== act.state) add(i, act.timeMs, ParityDiffCategory.stateTransition, ParitySeverity.error, `t=${act.timeMs}ms 状态转换不一致`, exp.state, act.state);
      if (this.tolerances.forbidOvershoot && !exp.overshootDetected && act.overshootDetected) {
        add(i, act.timeMs, ParityDiffCategory.animationOvershoot, ParitySeverity.error, '检测到动画过冲（Overshoot），违背原版 Ptilo 临界阻尼约束', 'overshoot_detected=false', 'overshoot_detected=true');
      }
      if (exp.progress !== undefined && act.progress !== undefined && Math.abs(exp.progress - act.progress) > this.tolerances.maxProgressDelta) {
        add(i, act.timeMs, ParityDiffCategory.animationTiming, ParitySeverity.error, `动画进度偏差超过容差 (${this.tolerances.maxProgressDelta})`, exp.progress.toFixed(3), act.progress.toFixed(3));
      }
      const actPresent = new Set(act.presentNodes); const actAbsent = new Set(act.absentNodes);
      for (const id of exp.presentNodes) if (!actPresent.has(id)) add(i, act.timeMs, ParityDiffCategory.nodePresence, ParitySeverity.error, `预期可见的逻辑节点缺失: ${id}`, `present:${id}`, 'missing');
      for (const id of exp.absentNodes) if (actPresent.has(id) && !actAbsent.has(id)) add(i, act.timeMs, ParityDiffCategory.nodePresence, ParitySeverity.error, `预期隐藏/销毁的逻辑节点仍残留可见: ${id}`, `absent:${id}`, `present:${id}`);
      const actualById = new Map(act.nodes.map((n) => [n.id, n]));
      for (const expNode of exp.nodes) {
        const actNode = actualById.get(expNode.id);
        if (!actNode) { add(i, act.timeMs, ParityDiffCategory.layoutGeometry, ParitySeverity.error, `几何快照缺少节点: ${expNode.id}`, `node:${expNode.id}`, 'null'); continue; }
        if (expNode.visible !== actNode.visible) add(i, act.timeMs, ParityDiffCategory.nodePresence, ParitySeverity.error, `节点 ${expNode.id} 可见性不一致`, `${expNode.visible}`, `${actNode.visible}`);
        if (expNode.bounds && actNode.bounds) {
          const eb = expNode.bounds; const ab = actNode.bounds;
          const posDelta = Math.max(Math.abs(eb.left - ab.left), Math.abs(eb.top - ab.top));
          const sizeDelta = Math.max(Math.abs(eb.width - ab.width), Math.abs(eb.height - ab.height));
          if (posDelta > this.tolerances.maxNormalizedPositionDelta) add(i, act.timeMs, ParityDiffCategory.layoutGeometry, ParitySeverity.warning, `节点 ${expNode.id} 归一化位置偏移 ${posDelta.toFixed(3)}`, `(${eb.left}, ${eb.top})`, `(${ab.left}, ${ab.top})`);
          if (sizeDelta > this.tolerances.maxNormalizedSizeDelta) add(i, act.timeMs, ParityDiffCategory.layoutGeometry, ParitySeverity.warning, `节点 ${expNode.id} 归一化尺寸偏移 ${sizeDelta.toFixed(3)}`, `${eb.width}x${eb.height}`, `${ab.width}x${ab.height}`);
        }
      }
      for (const [k, expVal] of Object.entries(exp.metrics)) {
        const actVal = act.metrics[k];
        if (actVal === undefined) { add(i, act.timeMs, ParityDiffCategory.metricDeviation, ParitySeverity.warning, `缺少指标 ${k}`, `${expVal}`, 'null'); continue; }
        const relDelta = Math.abs(expVal - actVal) / (Math.abs(expVal) < 1e-6 ? 1.0 : Math.abs(expVal));
        if (relDelta > this.tolerances.maxMetricRelativeDelta) add(i, act.timeMs, ParityDiffCategory.metricDeviation, ParitySeverity.error, `指标 ${k} 偏离 ${(relDelta * 100).toFixed(1)}%`, `${expVal}`, `${actVal}`);
      }
    }
    return new ScenarioParityResult({ scenario, baselineFramework: baseline.framework, actualFramework: actual.framework, exploratory: baseline.exploratory || actual.exploratory, checkpointsCompared: count, issues });
  }
  renderMarkdownReport(results: readonly ScenarioParityResult[]): string {
    const passedCount = results.filter((r) => r.passed).length;
    const lines = ['# Venire Behavioral UI Parity 报告', '', `- **场景总数**：${results.length}（通过 ${passedCount} / 失败 ${results.length - passedCount}）`, '', '| 场景 | 类型 | 基准 → 目标 | 检查点 | Error | Warning | 状态 |', '| :--- | :--- | :--- | ---: | ---: | ---: | :--- |'];
    for (const r of results) lines.push(`| \`${r.scenario}\` | ${r.exploratory ? '对抗探索' : '核心交互'} | ${r.baselineFramework} → ${r.actualFramework} | ${r.checkpointsCompared} | ${r.errorCount} | ${r.warningCount} | **${r.passed ? 'PASS' : 'FAIL'}** |`);
    const withIssues = results.filter((r) => r.issues.length > 0);
    if (withIssues.length > 0) {
      lines.push('', '## 差异明细');
      for (const r of withIssues) {
        lines.push('', `### \`${r.scenario}\``);
        for (const issue of r.issues) lines.push(`- **[${issue.severity.toUpperCase()} · ${issue.category}]** \`cp#${issue.checkpointIndex} @ ${issue.timeMs}ms\`：${issue.message}${issue.expected !== undefined ? `（预期 \`${issue.expected}\`，实际 \`${issue.actual}\`）` : ''}`);
      }
    }
    return `${lines.join('\n')}\n`;
  }
}

// --- 3. layout_health_audit.dart ---

export interface ParitySize { readonly width: number; readonly height: number; }
export interface ParityOffset { readonly dx: number; readonly dy: number; }
export interface ParityRect { readonly left: number; readonly top: number; readonly width: number; readonly height: number; }
export type ParityRenderKind = 'paragraph' | 'flex' | 'wrap' | 'decoratedBox' | 'image' | 'customPaint' | 'physicalModel' | 'physicalShape' | 'box';
export interface ParityRenderObject {
  readonly kind: ParityRenderKind; readonly hasSize: boolean; readonly size: ParitySize;
  readonly direction?: 'horizontal' | 'vertical'; readonly parent?: ParityRenderObject | null;
  readonly children?: readonly ParityRenderObject[]; readonly text?: string;
  readonly lineCount?: number; readonly localToGlobalOrigin?: ParityOffset;
}
export interface ParityElement {
  readonly widgetType: string; readonly key?: string; readonly tooltipMessage?: string;
  readonly renderObject?: ParityRenderObject | null; readonly parent?: ParityElement | null;
  readonly children?: readonly ParityElement[];
}
export interface ParityFinder { evaluate(): readonly ParityElement[]; readonly first?: ParityElement; }
export interface ParityGesture { moveBy(delta: ParityOffset): Promise<void>; up(): Promise<void>; }
export interface ParityWidgetTester {
  readonly rootElement: ParityElement | null;
  pump(durationMs?: number): Promise<void>; tap(finder: ParityFinder): Promise<void>;
  longPress(finder: ParityFinder): Promise<void>; getCenter(finder: ParityFinder): ParityOffset;
  getRect(finder: ParityFinder): ParityRect; startGesture(start: ParityOffset): Promise<ParityGesture>;
}

const _originOf = (ro: ParityRenderObject): ParityOffset => ro.localToGlobalOrigin ?? { dx: 0, dy: 0 };
const _rectOf = (ro: ParityRenderObject): ParityRect => { const o = _originOf(ro); return { left: o.dx, top: o.dy, width: ro.size.width, height: ro.size.height }; };
const _rectCenter = (r: ParityRect): ParityOffset => ({ dx: r.left + r.width / 2, dy: r.top + r.height / 2 });
const _expandToInclude = (a: ParityRect, b: ParityRect): ParityRect => {
  const left = Math.min(a.left, b.left); const top = Math.min(a.top, b.top);
  return { left, top, width: Math.max(a.left + a.width, b.left + b.width) - left, height: Math.max(a.top + a.height, b.top + b.height) - top };
};
const _isUnderAllowedKey = (el: ParityElement, allowKeys: ReadonlySet<string>): boolean => {
  for (let cur = el.parent; allowKeys.size > 0 && cur; cur = cur.parent) if (cur.key && allowKeys.has(cur.key)) return true;
  return false;
};
const _summarizeAncestors = (el: ParityElement): string => {
  const names: string[] = [];
  for (let cur = el.parent; cur && names.length < 5; cur = cur.parent) if (!cur.widgetType.startsWith('_')) names.push(cur.widgetType);
  return names.reverse().join(' > ');
};
const _containsDescendant = (ancestor: ParityRenderObject, target: ParityRenderObject): boolean => {
  for (let cur: ParityRenderObject | null | undefined = target; cur; cur = cur.parent) if (cur === ancestor) return true;
  return false;
};
const _findNearestHorizontalFlex = (node: ParityRenderObject): ParityRenderObject | null => {
  let cur = node.parent;
  for (let hops = 0; cur && hops < 6; cur = cur.parent, hops++) if (cur.kind === 'flex' && cur.direction === 'horizontal') return cur;
  return null;
};
const _leafKinds = new Set<ParityRenderKind>(['paragraph', 'decoratedBox', 'image', 'customPaint', 'physicalModel', 'physicalShape']);
const _measureOccupiedWidth = (root: ParityRenderObject): number => {
  let minLeft = Infinity; let maxRight = -Infinity;
  const walk = (n: ParityRenderObject): void => {
    if (n.hasSize && n.size.width > 0 && _leafKinds.has(n.kind) && n.size.width < root.size.width - 2.0) {
      const o = _originOf(n); minLeft = Math.min(minLeft, o.dx); maxRight = Math.max(maxRight, o.dx + n.size.width);
    }
    for (const c of n.children ?? []) walk(c);
  };
  walk(root);
  return !Number.isFinite(minLeft) || !Number.isFinite(maxRight) || maxRight <= minLeft ? root.size.width : Math.max(0, Math.min(root.size.width, maxRight - minLeft));
};
const _containsHorizontalControlRow = (node: ParityRenderObject): boolean => {
  if (node.kind === 'flex' && node.direction === 'horizontal' && (node.children?.length ?? 0) >= 2 && node.hasSize && node.size.height <= 60) return true;
  return (node.children ?? []).some(_containsHorizontalControlRow);
};
const _containsMultiRowStack = (node: ParityRenderObject): boolean => {
  const kids = node.children ?? [];
  if (node.kind === 'flex' && node.direction === 'vertical' && kids.length >= 2 && kids.filter((c) => c.hasSize && c.size.height >= 24).length >= 2) return true;
  if (node.kind === 'wrap' && kids.length >= 2) {
    let firstY: number | undefined;
    for (const c of kids) if (c.hasSize && c.size.height >= 20) {
      const y = _originOf(c).dy;
      if (firstY === undefined) firstY = y; else if (Math.abs(y - firstY) >= 20) return true;
    }
  }
  return kids.some(_containsMultiRowStack);
};

/** 运行时检测到的窄列挤压折行或同行垂直膨胀违规记录。 */
export class SquishedTextViolation {
  public readonly text: string; public readonly size: ParitySize; public readonly lineCount: number; public readonly charsPerLine: number; public readonly reason: string; public readonly widgetChain: string;
  constructor(p: { text: string; size: ParitySize; lineCount: number; charsPerLine: number; reason: string; widgetChain: string }) { this.text = p.text; this.size = p.size; this.lineCount = p.lineCount; this.charsPerLine = p.charsPerLine; this.reason = p.reason; this.widgetChain = p.widgetChain; }
  toString(): string {
    return `[${this.reason}] "${this.text.replace(/\n/g, ' ')}" (${this.size.width.toFixed(1)}×${this.size.height.toFixed(1)}dp, ${this.lineCount} lines, ${this.charsPerLine.toFixed(1)} chars/line)\n  at: ${this.widgetChain}`;
  }
}

export function auditSquishedText(tester: ParityWidgetTester, opts: { allowKeys?: ReadonlySet<string> } = {}): SquishedTextViolation[] {
  const allowKeys = opts.allowKeys ?? new Set<string>();
  const violations: SquishedTextViolation[] = [];
  const visit = (el: ParityElement): void => {
    const ro = el.renderObject;
    if (ro && ro.kind === 'paragraph' && ro.hasSize && ro.size.width > 0 && ro.size.height > 0) {
      const plain = (ro.text ?? '').trim();
      if (plain.length >= 8 && !_isUnderAllowedKey(el, allowKeys)) {
        const lineCount = ro.lineCount ?? Math.max(1, plain.split('\n').length);
        const charsPerLine = lineCount > 0 ? plain.length / lineCount : plain.length;
        const minChars = _cjkRegExp.test(plain) ? 6.0 : 12.0;
        let reason: string | null = lineCount >= 4 && (charsPerLine < minChars || (ro.size.width < 120 && ro.size.height / ro.size.width > 1.5)) ? 'SQUISHED_NARROW_COLUMN' : null;
        if (!reason && lineCount >= 3) {
          const parentRow = _findNearestHorizontalFlex(ro);
          const siblings = parentRow?.children ?? [];
          if (parentRow && siblings.length >= 2) {
            let maxOther = 0;
            for (const c of siblings) if (!_containsDescendant(c, ro) && c.hasSize && c.size.height > maxOther) maxOther = c.size.height;
            if (maxOther >= 16 && ro.size.height >= maxOther * 2.2) reason = 'ROW_VERTICAL_INFLATION';
          }
        }
        if (reason) violations.push(new SquishedTextViolation({ text: plain.length > 40 ? `${plain.slice(0, 40)}…` : plain, size: ro.size, lineCount, charsPerLine, reason, widgetChain: _summarizeAncestors(el) }));
      }
    }
    for (const c of el.children ?? []) visit(c);
  };
  if (tester.rootElement) visit(tester.rootElement);
  return violations;
}

export function expectNoSquishedText(tester: ParityWidgetTester, opts: { allowKeys?: ReadonlySet<string>; contextLabel?: string } = {}): void { const v = auditSquishedText(tester, opts); if (v.length > 0) throw new Error(`${opts.contextLabel ? `[${opts.contextLabel}] ` : ''}检测到文本挤压畸变：\n${v.map((i) => i.toString()).join('\n')}`); }

/** 运行时检测到的顶部工具栏/控制行布局畸变记录。 */
export class ToolbarLayoutViolation {
  public readonly reason: string; public readonly detail: string; public readonly bounds: ParityRect; public readonly widgetChain: string;
  constructor(p: { reason: string; detail: string; bounds: ParityRect; widgetChain: string }) { this.reason = p.reason; this.detail = p.detail; this.bounds = p.bounds; this.widgetChain = p.widgetChain; }
  toString(): string { return `[${this.reason}] ${this.detail} (${this.bounds.width.toFixed(1)}×${this.bounds.height.toFixed(1)}dp)\n  at: ${this.widgetChain}`; }
}

export function auditToolbarLayout(tester: ParityWidgetTester, opts: { allowKeys?: ReadonlySet<string>; minMergeGap?: number } = {}): ToolbarLayoutViolation[] {
  const allowKeys = opts.allowKeys ?? new Set<string>();
  const minMergeGap = opts.minMergeGap ?? 8.0;
  const violations: ToolbarLayoutViolation[] = [];
  const triggers: { rect: ParityRect; label: string; chain: string }[] = [];
  const visit = (el: ParityElement): void => {
    const ro = el.renderObject;
    if (el.widgetType === 'Tooltip' && ro && ro.hasSize && ro.size.width >= 20 && ro.size.height >= 20 && !_isUnderAllowedKey(el, allowKeys)) {
      const msg = (el.tooltipMessage ?? '').trim();
      if (msg.length > 0 && _moreTooltipRegExp.test(msg)) {
        const rect = _rectOf(ro); const c = _rectCenter(rect);
        if (!triggers.some((e) => Math.hypot(_rectCenter(e.rect).dx - c.dx, _rectCenter(e.rect).dy - c.dy) < 8.0)) triggers.push({ rect, label: msg, chain: _summarizeAncestors(el) });
      }
    }
    if (ro && ro.kind === 'flex' && ro.hasSize && ro.size.width > 0 && ro.size.height > 0 && !_isUnderAllowedKey(el, allowKeys)) {
      const kids = ro.children ?? [];
      if (ro.direction === 'vertical' && ro.size.width >= 200 && ro.size.height >= 64 && ro.size.height <= 160) {
        const rows = kids.filter((c) => c.hasSize && c.size.height >= 24 && c.size.height <= 60 && c.size.width > 0);
        if (rows.length >= 2 && rows.filter(_containsHorizontalControlRow).length >= 2) {
          const widths = rows.map(_measureOccupiedWidth);
          for (let i = 0; i < widths.length - 1; i++) {
            const w1 = widths[i]!; const w2 = widths[i + 1]!;
            if (w1 > 0 && w2 > 0 && w1 + w2 + minMergeGap <= ro.size.width) {
              violations.push(new ToolbarLayoutViolation({
                reason: 'UNNECESSARY_ROW_SPLIT',
                detail: `Row ${i + 1} (${w1.toFixed(1)}dp) + Row ${i + 2} (${w2.toFixed(1)}dp) + ${minMergeGap.toFixed(0)}dp gap <= ${ro.size.width.toFixed(1)}dp container (~${(ro.size.width - Math.max(w1, w2)).toFixed(0)}dp wasted)`,
                bounds: _rectOf(ro), widgetChain: _summarizeAncestors(el),
              }));
              break;
            }
          }
        }
      }
      if (ro.direction === 'horizontal' && kids.length >= 2 && ro.size.height >= 64 && ro.size.height <= 180) {
        const vis = kids.filter((c) => c.hasSize && c.size.width > 0 && c.size.height > 0);
        const multi = vis.find((c) => c.size.height >= 64 && _containsMultiRowStack(c));
        if (multi) {
          const mTop = _originOf(multi).dy; const mBot = mTop + multi.size.height;
          for (const sib of vis) {
            if (sib === multi || sib.size.height < 20 || sib.size.height > 56 || multi.size.height < sib.size.height * 1.6) continue;
            const topGap = _originOf(sib).dy - mTop; const botGap = mBot - (_originOf(sib).dy + sib.size.height);
            if (topGap >= 10 && botGap >= 10) {
              violations.push(new ToolbarLayoutViolation({
                reason: 'CROSS_ROW_VERTICAL_DRIFT',
                detail: `Sibling (${sib.size.height.toFixed(1)}dp) floats vertically centered (+${topGap.toFixed(1)}dp / -${botGap.toFixed(1)}dp) beside multi-row child (${multi.size.height.toFixed(1)}dp)`,
                bounds: _rectOf(ro), widgetChain: _summarizeAncestors(el),
              }));
              break;
            }
          }
        }
      }
    }
    for (const c of el.children ?? []) visit(c);
  };
  if (tester.rootElement) visit(tester.rootElement);
  for (let i = 0; i < triggers.length; i++) {
    for (let j = i + 1; j < triggers.length; j++) {
      const a = triggers[i]!; const b = triggers[j]!;
      const dy = Math.abs(_rectCenter(a.rect).dy - _rectCenter(b.rect).dy);
      const dx = Math.max(0, Math.max(a.rect.left - (b.rect.left + b.rect.width), b.rect.left - (a.rect.left + a.rect.width)));
      if (dy <= 56 && dx <= 120) {
        violations.push(new ToolbarLayoutViolation({
          reason: 'DUPLICATE_OVERFLOW_MENU',
          detail: `Two adjacent overflow triggers ("${a.label}" & "${b.label}") within dx=${dx.toFixed(1)}dp, dy=${dy.toFixed(1)}dp`,
          bounds: _expandToInclude(a.rect, b.rect), widgetChain: a.chain,
        }));
      }
    }
  }
  return violations;
}

export function expectNoToolbarLayoutIssues(tester: ParityWidgetTester, opts: { allowKeys?: ReadonlySet<string>; minMergeGap?: number; contextLabel?: string } = {}): void { const v = auditToolbarLayout(tester, opts); if (v.length > 0) throw new Error(`${opts.contextLabel ? `[${opts.contextLabel}] ` : ''}检测到工具栏换行不一致或空间浪费：\n${v.map((i) => i.toString()).join('\n')}`); }
export function expectHealthyLayout(tester: ParityWidgetTester, opts: { allowKeys?: ReadonlySet<string>; minMergeGap?: number; contextLabel?: string } = {}): void { expectNoSquishedText(tester, opts); expectNoToolbarLayoutIssues(tester, opts); }

// --- 4. flutter_parity_recorder.dart ---

/** 确定性虚拟时钟行为录制器。 */
export class FlutterBehavioralParityRecorder {
  public readonly tester: ParityWidgetTester; public readonly scenario: string; public readonly viewport: ParitySize; public readonly exploratory: boolean; public readonly notes?: string;
  private readonly _actions: ParityAction[] = []; private readonly _checkpoints: ParityCheckpoint[] = []; private _virtualTimeMs = 0;

  constructor(p: { tester: ParityWidgetTester; scenario: string; viewport: ParitySize; exploratory?: boolean; notes?: string }) {
    this.tester = p.tester; this.scenario = p.scenario; this.viewport = p.viewport;
    this.exploratory = p.exploratory ?? false; this.notes = p.notes;
  }
  get virtualTimeMs(): number { return this._virtualTimeMs; }
  recordAction(action: ParityAction): void { this._actions.push(action); }
  async advanceClock(durationMs: number): Promise<void> { await this.tester.pump(durationMs); this._virtualTimeMs += durationMs; }
  async tapTarget(targetId: string, finder: ParityFinder): Promise<void> { this._actions.push(new ParityAction({ type: 'tap', target: targetId })); await this.tester.tap(finder); await this.tester.pump(); }
  async longPressTarget(targetId: string, finder: ParityFinder): Promise<void> { this._actions.push(new ParityAction({ type: 'long_press', target: targetId })); await this.tester.longPress(finder); await this.tester.pump(); }
  async dragTarget(targetId: string, finder: ParityFinder, offset: ParityOffset, opts: { steps?: number; stepDurationMs?: number } = {}): Promise<void> {
    const steps = opts.steps ?? 5; const stepDurationMs = opts.stepDurationMs ?? 20;
    const start = this.tester.getCenter(finder);
    this._actions.push(new ParityAction({
      type: 'drag', target: targetId,
      from: [start.dx / this.viewport.width, start.dy / this.viewport.height],
      to: [(start.dx + offset.dx) / this.viewport.width, (start.dy + offset.dy) / this.viewport.height],
      durationMs: steps * stepDurationMs,
    }));
    const g = await this.tester.startGesture(start);
    const d = { dx: offset.dx / steps, dy: offset.dy / steps };
    for (let i = 0; i < steps; i++) { await g.moveBy(d); await this.advanceClock(stepDurationMs); }
    await g.up(); await this.tester.pump();
  }
  async dragHalfwayAndReverse(targetId: string, finder: ParityFinder, halfOffset: ParityOffset, opts: { halfSteps?: number; stepDurationMs?: number } = {}): Promise<void> {
    const halfSteps = opts.halfSteps ?? 4; const stepDurationMs = opts.stepDurationMs ?? 20;
    const start = this.tester.getCenter(finder);
    this._actions.push(new ParityAction({
      type: 'drag_and_reverse', target: targetId,
      from: [start.dx / this.viewport.width, start.dy / this.viewport.height],
      to: [(start.dx + halfOffset.dx) / this.viewport.width, (start.dy + halfOffset.dy) / this.viewport.height],
      durationMs: halfSteps * 2 * stepDurationMs,
    }));
    const g = await this.tester.startGesture(start);
    const fwd = { dx: halfOffset.dx / halfSteps, dy: halfOffset.dy / halfSteps };
    const bwd = { dx: -fwd.dx, dy: -fwd.dy };
    for (let i = 0; i < halfSteps; i++) { await g.moveBy(fwd); await this.advanceClock(stepDurationMs); }
    for (let i = 0; i < halfSteps; i++) { await g.moveBy(bwd); await this.advanceClock(stepDurationMs); }
    await g.up(); await this.tester.pump();
  }
  async sampleAnimationLifecycle(p: {
    totalDurationMs: number; stateForProgress: (progress: number) => string;
    trackedNodes: Readonly<Record<string, ParityFinder>>;
    metricsBuilder?: (progress: number) => Record<string, number>;
    overshootDetector?: (progress: number) => boolean;
    sampleFractions?: readonly number[];
  }): Promise<void> {
    const fractions = p.sampleFractions ?? [0.0, 0.25, 0.5, 0.75, 1.0];
    let prev = 0.0;
    for (const f of fractions) {
      const deltaMs = Math.round((f - prev) * p.totalDurationMs);
      if (deltaMs > 0) await this.advanceClock(deltaMs); else await this.tester.pump();
      prev = f;
      this.captureCheckpoint({
        state: p.stateForProgress(f), progress: f,
        overshootDetected: p.overshootDetector ? p.overshootDetector(f) : false,
        trackedNodes: p.trackedNodes, metrics: p.metricsBuilder ? p.metricsBuilder(f) : {},
      });
    }
  }
  captureCheckpoint(p: { state: string; progress?: number; overshootDetected?: boolean; trackedNodes?: Readonly<Record<string, ParityFinder>>; metrics?: Record<string, number> }): void {
    const nodes: NodeGeometrySnapshot[] = []; const present: string[] = []; const absent: string[] = [];
    for (const [id, finder] of Object.entries(p.trackedNodes ?? {})) {
      if (finder.evaluate().length === 0) { absent.push(id); nodes.push(new NodeGeometrySnapshot({ id, visible: false })); }
      else {
        present.push(id);
        let r: ParityRect | undefined;
        try { r = this.tester.getRect(finder); } catch { r = undefined; }
        nodes.push(new NodeGeometrySnapshot({
          id, visible: true,
          bounds: r ? new NormalizedRect({ left: r.left / this.viewport.width, top: r.top / this.viewport.height, width: r.width / this.viewport.width, height: r.height / this.viewport.height }) : undefined,
        }));
      }
    }
    this._checkpoints.push(new ParityCheckpoint({
      timeMs: this._virtualTimeMs, state: p.state, progress: p.progress,
      overshootDetected: p.overshootDetected ?? false,
      nodes, presentNodes: present, absentNodes: absent, metrics: p.metrics ?? {},
    }));
  }
  buildTrace(): ParityTrace {
    return new ParityTrace({
      scenario: this.scenario, framework: 'flutter',
      viewportWidth: this.viewport.width, viewportHeight: this.viewport.height,
      exploratory: this.exploratory, notes: this.notes,
      actions: [...this._actions], checkpoints: [...this._checkpoints],
    });
  }
  writeTraceToFile(filePath: string, writer?: (path: string, content: string) => void): string {
    const payload = `${this.buildTrace().toPrettyJson()}\n`;
    if (writer) { writer(filePath, payload); return filePath; }
    const req = (globalThis as { require?: (m: string) => Record<string, unknown> }).require;
    if (!req) throw new Error('writeTraceToFile requires a writer callback outside Node.js');
    const fsMod = req('node:fs') as { mkdirSync: (d: string, o: { recursive: boolean }) => void; writeFileSync: (p: string, d: string) => void };
    const pathMod = req('node:path') as { dirname: (p: string) => string };
    fsMod.mkdirSync(pathMod.dirname(filePath), { recursive: true }); fsMod.writeFileSync(filePath, payload); return filePath;
  }
}
