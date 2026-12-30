/**
 * Flutter 1:1 parity port of `gesture_models.dart` and `VenireGestureBackend`.
 */

export const kVenireGestureScopeGlobal = 'global';

export const VenireBuiltInGestureIds = {
  circleCw: 'gesture.circle_cw',
  circleCcw: 'gesture.circle_ccw',
  chevronRight: 'gesture.chevron_right',
  chevronLeft: 'gesture.chevron_left',
  caretUp: 'gesture.caret_up',
  vDown: 'gesture.v_down',
  check: 'gesture.check',
  swipeLeft: 'gesture.swipe_left',
  swipeRight: 'gesture.swipe_right',
  swipeUp: 'gesture.swipe_up',
  swipeDown: 'gesture.swipe_down',
  lDownRight: 'gesture.l_down_right',
  lUpRight: 'gesture.l_up_right',
  zShape: 'gesture.z_shape',
} as const;

export type VenireBuiltInGestureId =
  (typeof VenireBuiltInGestureIds)[keyof typeof VenireBuiltInGestureIds];

export interface VenireOffset {
  readonly dx: number;
  readonly dy: number;
}

export function gestureDirectionSymbol(directionName: string): string {
  switch (directionName) {
    case 'Right':
    case 'RIGHT':
      return '→';
    case 'DownRight':
    case 'DOWN_RIGHT':
      return '↘';
    case 'Down':
    case 'DOWN':
      return '↓';
    case 'DownLeft':
    case 'DOWN_LEFT':
      return '↙';
    case 'Left':
    case 'LEFT':
      return '←';
    case 'UpLeft':
    case 'UP_LEFT':
      return '↖';
    case 'Up':
    case 'UP':
      return '↑';
    case 'UpRight':
    case 'UP_RIGHT':
      return '↗';
    default:
      return directionName;
  }
}

export class VenireGesturePoint {
  readonly x: number;
  readonly y: number;
  readonly timestampMs: number;
  constructor(params: { x: number; y: number; timestampMs?: number }) {
    this.x = params.x;
    this.y = params.y;
    this.timestampMs = params.timestampMs ?? 0;
  }
  static fromJson(json: Record<string, unknown>): VenireGesturePoint {
    return new VenireGesturePoint({
      x: typeof json.x === 'number' ? json.x : Number(json.x) || 0,
      y: typeof json.y === 'number' ? json.y : Number(json.y) || 0,
      timestampMs:
        typeof json.timestampMs === 'number'
          ? Math.trunc(json.timestampMs)
          : Number.parseInt(String(json.timestampMs ?? 0), 10) || 0,
    });
  }
  toOffset(): VenireOffset { return { dx: this.x, dy: this.y }; }
  toJson(): Record<string, unknown> { return { x: this.x, y: this.y, timestampMs: this.timestampMs }; }
}

export class VenireGestureStroke {
  readonly points: readonly VenireGesturePoint[];
  constructor(points: readonly VenireGesturePoint[] = []) {
    this.points = Object.freeze([...points]);
  }
  static fromJson(json: Record<string, unknown>): VenireGestureStroke {
    const raw = Array.isArray(json.points) ? json.points : [];
    const pts: VenireGesturePoint[] = [];
    for (const p of raw) {
      if (p && typeof p === 'object') pts.push(VenireGesturePoint.fromJson(p as Record<string, unknown>));
    }
    return new VenireGestureStroke(pts);
  }
  get length(): number { return this.points.length; }
  get isEmpty(): boolean { return this.points.length === 0; }
  toJson(): Record<string, unknown> { return { points: this.points.map((p) => p.toJson()) }; }
}

export class VenireGestureOrientationMode {
  readonly isInvariant: boolean;
  readonly maxAngleDegrees: number;
  private constructor(isInvariant: boolean, maxAngleDegrees: number) {
    this.isInvariant = isInvariant;
    this.maxAngleDegrees = maxAngleDegrees;
  }
  static sensitive(maxAngleDegrees = 30.0): VenireGestureOrientationMode {
    return new VenireGestureOrientationMode(false, maxAngleDegrees);
  }
  static invariant(): VenireGestureOrientationMode {
    return new VenireGestureOrientationMode(true, 180.0);
  }
  static fromJson(raw: unknown): VenireGestureOrientationMode {
    if (raw && typeof raw === 'object') {
      const map = raw as Record<string, unknown>;
      if (String(map.type ?? '') === 'invariant') return VenireGestureOrientationMode.invariant();
      const maxAngle = typeof map.maxAngleDegrees === 'number' ? map.maxAngleDegrees : 30.0;
      return VenireGestureOrientationMode.sensitive(maxAngle);
    }
    return VenireGestureOrientationMode.sensitive();
  }
  toJson(): Record<string, unknown> {
    return this.isInvariant
      ? { type: 'invariant' }
      : { type: 'sensitive', maxAngleDegrees: this.maxAngleDegrees };
  }
}

export enum VenireGestureClosureRequirement {
  any = 'any',
  closedOnly = 'closed',
  openOnly = 'open',
}

export function venireGestureClosureRequirementFromWire(
  raw: string | null | undefined,
): VenireGestureClosureRequirement {
  if (raw === 'closed') return VenireGestureClosureRequirement.closedOnly;
  if (raw === 'open') return VenireGestureClosureRequirement.openOnly;
  return VenireGestureClosureRequirement.any;
}

export class VenireGestureTemplate {
  readonly id: string;
  readonly displayName: string;
  readonly symbol: string;
  readonly stroke: VenireGestureStroke;
  readonly orientationMode: VenireGestureOrientationMode;
  readonly closureRequirement: VenireGestureClosureRequirement;
  readonly isBuiltIn: boolean;
  constructor(params: {
    id: string;
    displayName: string;
    symbol: string;
    stroke?: VenireGestureStroke;
    orientationMode?: VenireGestureOrientationMode;
    closureRequirement?: VenireGestureClosureRequirement;
    isBuiltIn?: boolean;
  }) {
    this.id = params.id;
    this.displayName = params.displayName;
    this.symbol = params.symbol;
    this.stroke = params.stroke ?? new VenireGestureStroke([]);
    this.orientationMode = params.orientationMode ?? VenireGestureOrientationMode.sensitive();
    this.closureRequirement = params.closureRequirement ?? VenireGestureClosureRequirement.any;
    this.isBuiltIn = params.isBuiltIn ?? true;
  }
  static fromJson(json: Record<string, unknown>): VenireGestureTemplate {
    const strokeRaw = json.stroke;
    return new VenireGestureTemplate({
      id: typeof json.id === 'string' ? json.id : '',
      displayName: typeof json.displayName === 'string' ? json.displayName : '',
      symbol: typeof json.symbol === 'string' ? json.symbol : '',
      stroke: strokeRaw && typeof strokeRaw === 'object'
        ? VenireGestureStroke.fromJson(strokeRaw as Record<string, unknown>)
        : new VenireGestureStroke([]),
      orientationMode: VenireGestureOrientationMode.fromJson(json.orientationMode),
      closureRequirement: venireGestureClosureRequirementFromWire(
        typeof json.closureRequirement === 'string' ? json.closureRequirement : null,
      ),
      isBuiltIn: typeof json.isBuiltIn === 'boolean' ? json.isBuiltIn : true,
    });
  }
  toJson(): Record<string, unknown> {
    return {
      id: this.id,
      displayName: this.displayName,
      symbol: this.symbol,
      stroke: this.stroke.toJson(),
      orientationMode: this.orientationMode.toJson(),
      closureRequirement: this.closureRequirement,
      isBuiltIn: this.isBuiltIn,
    };
  }
}

export class VenireGestureCommandBinding {
  readonly id: string;
  readonly gestureId: string;
  readonly actionId: string;
  readonly scope: string;
  readonly label: string;
  readonly enabled: boolean;
  constructor(params: {
    id: string;
    gestureId: string;
    actionId: string;
    scope?: string;
    label?: string;
    enabled?: boolean;
  }) {
    this.id = params.id;
    this.gestureId = params.gestureId;
    this.actionId = params.actionId;
    this.scope = params.scope ?? kVenireGestureScopeGlobal;
    this.label = params.label ?? '';
    this.enabled = params.enabled ?? true;
  }
  static fromJson(json: Record<string, unknown>): VenireGestureCommandBinding {
    return new VenireGestureCommandBinding({
      id: typeof json.id === 'string' ? json.id : '',
      gestureId: typeof json.gestureId === 'string' ? json.gestureId : '',
      actionId: typeof json.actionId === 'string' ? json.actionId : '',
      scope: typeof json.scope === 'string' ? json.scope : kVenireGestureScopeGlobal,
      label: typeof json.label === 'string' ? json.label : '',
      enabled: typeof json.enabled === 'boolean' ? json.enabled : true,
    });
  }
  toJson(): Record<string, unknown> {
    return {
      id: this.id,
      gestureId: this.gestureId,
      actionId: this.actionId,
      scope: this.scope,
      label: this.label,
      enabled: this.enabled,
    };
  }
}

export class VenireGestureEngineConfig {
  readonly formatVersion: number;
  readonly customTemplates: readonly VenireGestureTemplate[];
  readonly bindings: readonly VenireGestureCommandBinding[];
  readonly minScoreThreshold: number;
  constructor(params?: {
    formatVersion?: number;
    customTemplates?: readonly VenireGestureTemplate[];
    bindings?: readonly VenireGestureCommandBinding[];
    minScoreThreshold?: number;
  }) {
    this.formatVersion = params?.formatVersion ?? 1;
    this.customTemplates = Object.freeze([...(params?.customTemplates ?? [])]);
    this.bindings = Object.freeze([...(params?.bindings ?? [])]);
    this.minScoreThreshold = params?.minScoreThreshold ?? 0.78;
  }
  static fromJson(json: Record<string, unknown>): VenireGestureEngineConfig {
    const rawTemplates = Array.isArray(json.customTemplates) ? json.customTemplates : [];
    const rawBindings = Array.isArray(json.bindings) ? json.bindings : [];
    return new VenireGestureEngineConfig({
      formatVersion: typeof json.formatVersion === 'number' ? Math.trunc(json.formatVersion) : 1,
      customTemplates: rawTemplates
        .filter((t): t is Record<string, unknown> => !!t && typeof t === 'object')
        .map((t) => VenireGestureTemplate.fromJson(t)),
      bindings: rawBindings
        .filter((b): b is Record<string, unknown> => !!b && typeof b === 'object')
        .map((b) => VenireGestureCommandBinding.fromJson(b)),
      minScoreThreshold: typeof json.minScoreThreshold === 'number' ? json.minScoreThreshold : 0.78,
    });
  }
  copyWith(patch: {
    formatVersion?: number;
    customTemplates?: readonly VenireGestureTemplate[];
    bindings?: readonly VenireGestureCommandBinding[];
    minScoreThreshold?: number;
  }): VenireGestureEngineConfig {
    return new VenireGestureEngineConfig({
      formatVersion: patch.formatVersion ?? this.formatVersion,
      customTemplates: patch.customTemplates ?? this.customTemplates,
      bindings: patch.bindings ?? this.bindings,
      minScoreThreshold: patch.minScoreThreshold ?? this.minScoreThreshold,
    });
  }
  toJson(): Record<string, unknown> {
    return {
      formatVersion: this.formatVersion,
      customTemplates: this.customTemplates.map((t) => t.toJson()),
      bindings: this.bindings.map((b) => b.toJson()),
      minScoreThreshold: this.minScoreThreshold,
    };
  }
}

export interface VenireGestureActionDef {
  readonly actionId: string;
  readonly label: string;
  readonly description: string;
  readonly icon?: unknown;
}

export type VenireGestureActivationMode =
  | { readonly kind: 'secondaryMouseDrag' }
  | { readonly kind: 'tertiaryMouseDrag' }
  | { readonly kind: 'altPrimaryDrag' }
  | { readonly kind: 'primaryDrag' }
  | { readonly kind: 'longPressThenDrag'; readonly holdTimeoutMs: number }
  | { readonly kind: 'combined'; readonly modes: readonly VenireGestureActivationMode[] };

export const SecondaryMouseDragActivation = (): VenireGestureActivationMode => ({ kind: 'secondaryMouseDrag' });
export const TertiaryMouseDragActivation = (): VenireGestureActivationMode => ({ kind: 'tertiaryMouseDrag' });
export const AltPrimaryDragActivation = (): VenireGestureActivationMode => ({ kind: 'altPrimaryDrag' });
export const PrimaryDragActivation = (): VenireGestureActivationMode => ({ kind: 'primaryDrag' });
export const LongPressThenDragActivation = (holdTimeoutMs = 220): VenireGestureActivationMode => ({
  kind: 'longPressThenDrag',
  holdTimeoutMs,
});
export const CombinedGestureActivation = (
  modes: readonly VenireGestureActivationMode[],
): VenireGestureActivationMode => ({ kind: 'combined', modes: Object.freeze([...modes]) });

export const VenireGestureActivationModeCrossPlatformDefault: VenireGestureActivationMode =
  CombinedGestureActivation([
    SecondaryMouseDragActivation(),
    AltPrimaryDragActivation(),
    LongPressThenDragActivation(220),
  ]);

export enum VenireGestureActivationPreset {
  crossPlatformDefault = 'CROSS_PLATFORM_DEFAULT',
  secondaryMouseOnly = 'SECONDARY_MOUSE_ONLY',
  altLeftDrag = 'ALT_LEFT_DRAG',
  longPressDrag = 'LONG_PRESS_DRAG',
}

export function venireGestureActivationPresetToMode(
  preset: VenireGestureActivationPreset,
): VenireGestureActivationMode {
  switch (preset) {
    case VenireGestureActivationPreset.secondaryMouseOnly: return SecondaryMouseDragActivation();
    case VenireGestureActivationPreset.altLeftDrag: return AltPrimaryDragActivation();
    case VenireGestureActivationPreset.longPressDrag: return LongPressThenDragActivation(220);
    default: return VenireGestureActivationModeCrossPlatformDefault;
  }
}

export function venireGestureActivationPresetFromWire(
  raw: string | null | undefined,
): VenireGestureActivationPreset {
  switch (raw) {
    case 'SECONDARY_MOUSE_ONLY':
    case 'secondaryMouseOnly':
      return VenireGestureActivationPreset.secondaryMouseOnly;
    case 'ALT_LEFT_DRAG':
    case 'altLeftDrag':
      return VenireGestureActivationPreset.altLeftDrag;
    case 'LONG_PRESS_DRAG':
    case 'longPressDrag':
      return VenireGestureActivationPreset.longPressDrag;
    default:
      return VenireGestureActivationPreset.crossPlatformDefault;
  }
}

export class VenireGesturePreferences {
  readonly enabled: boolean;
  readonly showLiveHud: boolean;
  readonly activationPreset: VenireGestureActivationPreset;
  readonly engineConfig: VenireGestureEngineConfig;
  constructor(params?: {
    enabled?: boolean;
    showLiveHud?: boolean;
    activationPreset?: VenireGestureActivationPreset;
    engineConfig?: VenireGestureEngineConfig;
  }) {
    this.enabled = params?.enabled ?? true;
    this.showLiveHud = params?.showLiveHud ?? true;
    this.activationPreset = params?.activationPreset ?? VenireGestureActivationPreset.crossPlatformDefault;
    this.engineConfig = params?.engineConfig ?? new VenireGestureEngineConfig();
  }
  static fromJson(json: Record<string, unknown>): VenireGesturePreferences {
    const rawEngine = json.engineConfig;
    return new VenireGesturePreferences({
      enabled: typeof json.enabled === 'boolean' ? json.enabled : true,
      showLiveHud: typeof json.showLiveHud === 'boolean' ? json.showLiveHud : true,
      activationPreset: venireGestureActivationPresetFromWire(
        typeof json.activationPreset === 'string' ? json.activationPreset : null,
      ),
      engineConfig: rawEngine && typeof rawEngine === 'object'
        ? VenireGestureEngineConfig.fromJson(rawEngine as Record<string, unknown>)
        : new VenireGestureEngineConfig(),
    });
  }
  copyWith(patch: {
    enabled?: boolean;
    showLiveHud?: boolean;
    activationPreset?: VenireGestureActivationPreset;
    engineConfig?: VenireGestureEngineConfig;
  }): VenireGesturePreferences {
    return new VenireGesturePreferences({
      enabled: patch.enabled ?? this.enabled,
      showLiveHud: patch.showLiveHud ?? this.showLiveHud,
      activationPreset: patch.activationPreset ?? this.activationPreset,
      engineConfig: patch.engineConfig ?? this.engineConfig,
    });
  }
  toJson(): Record<string, unknown> {
    return {
      enabled: this.enabled,
      showLiveHud: this.showLiveHud,
      activationPreset: this.activationPreset,
      engineConfig: this.engineConfig.toJson(),
    };
  }
}

export class VenireGestureRecognitionResult {
  readonly isMatched: boolean;
  readonly templateId: string | null;
  readonly displayName: string | null;
  readonly symbol: string | null;
  readonly score: number;
  readonly channel: string | null;
  readonly rejectionReason: string | null;
  readonly bestScore: number;
  readonly bestCandidateId: string | null;
  readonly directionChain: readonly string[];
  readonly runnerUpScore: number;
  private constructor(init: {
    isMatched: boolean; templateId: string | null; displayName: string | null;
    symbol: string | null; score: number; channel: string | null;
    rejectionReason: string | null; bestScore: number; bestCandidateId: string | null;
    directionChain: readonly string[]; runnerUpScore: number;
  }) {
    this.isMatched = init.isMatched;
    this.templateId = init.templateId;
    this.displayName = init.displayName;
    this.symbol = init.symbol;
    this.score = init.score;
    this.channel = init.channel;
    this.rejectionReason = init.rejectionReason;
    this.bestScore = init.bestScore;
    this.bestCandidateId = init.bestCandidateId;
    this.directionChain = Object.freeze([...init.directionChain]);
    this.runnerUpScore = init.runnerUpScore;
  }
  static matched(params: {
    templateId: string; displayName: string; symbol: string; score: number;
    channel?: string; directionChain?: readonly string[]; runnerUpScore?: number;
  }): VenireGestureRecognitionResult {
    return new VenireGestureRecognitionResult({
      isMatched: true, templateId: params.templateId, displayName: params.displayName,
      symbol: params.symbol, score: params.score, channel: params.channel ?? 'Protractor',
      rejectionReason: null, bestScore: params.score, bestCandidateId: params.templateId,
      directionChain: params.directionChain ?? [], runnerUpScore: params.runnerUpScore ?? 0.0,
    });
  }
  static noMatch(params: {
    rejectionReason: string; bestScore?: number; bestCandidateId?: string | null;
    directionChain?: readonly string[];
  }): VenireGestureRecognitionResult {
    const bs = params.bestScore ?? 0.0;
    return new VenireGestureRecognitionResult({
      isMatched: false, templateId: null, displayName: null, symbol: null,
      score: bs, channel: null, rejectionReason: params.rejectionReason,
      bestScore: bs, bestCandidateId: params.bestCandidateId ?? null,
      directionChain: params.directionChain ?? [], runnerUpScore: 0.0,
    });
  }
  static fromJson(json: Record<string, unknown>): VenireGestureRecognitionResult {
    const matched = json.status === 'matched' || json.matched === true;
    const chain = Array.isArray(json.directionChain) ? json.directionChain.map((e) => String(e)) : [];
    if (matched) {
      return VenireGestureRecognitionResult.matched({
        templateId: typeof json.templateId === 'string' ? json.templateId : '',
        displayName: typeof json.displayName === 'string' ? json.displayName : '',
        symbol: typeof json.symbol === 'string' ? json.symbol : '',
        score: typeof json.score === 'number' ? json.score : 0.0,
        channel: typeof json.channel === 'string' ? json.channel : 'Protractor',
        directionChain: chain,
        runnerUpScore: typeof json.runnerUpScore === 'number' ? json.runnerUpScore : 0.0,
      });
    }
    return VenireGestureRecognitionResult.noMatch({
      rejectionReason: String(json.reason ?? json.rejectionReason ?? 'BelowThreshold'),
      bestScore: typeof json.bestScore === 'number' ? json.bestScore : (typeof json.score === 'number' ? json.score : 0.0),
      bestCandidateId: typeof json.bestCandidateId === 'string' ? json.bestCandidateId : null,
      directionChain: chain,
    });
  }
  get directionSymbols(): string {
    return this.directionChain.map(gestureDirectionSymbol).join(' ');
  }
}

export class VenireGesturePreviewResult {
  readonly recognition: VenireGestureRecognitionResult;
  readonly binding: VenireGestureCommandBinding | null;
  constructor(params: { recognition: VenireGestureRecognitionResult; binding?: VenireGestureCommandBinding | null }) {
    this.recognition = params.recognition;
    this.binding = params.binding ?? null;
  }
  static fromJson(json: Record<string, unknown>): VenireGesturePreviewResult {
    const recMap = json.recognition;
    const bindMap = json.binding;
    return new VenireGesturePreviewResult({
      recognition: recMap && typeof recMap === 'object'
        ? VenireGestureRecognitionResult.fromJson(recMap as Record<string, unknown>)
        : VenireGestureRecognitionResult.fromJson(json),
      binding: bindMap && typeof bindMap === 'object'
        ? VenireGestureCommandBinding.fromJson(bindMap as Record<string, unknown>)
        : null,
    });
  }
}

export enum VenireGestureDispatchOutcome {
  executed = 'executed',
  unboundGesture = 'unbound_gesture',
  notRecognized = 'not_recognized',
}

export class VenireGestureDispatchResult {
  readonly outcome: VenireGestureDispatchOutcome;
  readonly recognition: VenireGestureRecognitionResult;
  readonly binding: VenireGestureCommandBinding | null;
  readonly handled: boolean;
  readonly activeScopes: readonly string[];
  constructor(params: {
    outcome: VenireGestureDispatchOutcome; recognition: VenireGestureRecognitionResult;
    binding?: VenireGestureCommandBinding | null; handled?: boolean;
    activeScopes?: readonly string[];
  }) {
    this.outcome = params.outcome;
    this.recognition = params.recognition;
    this.binding = params.binding ?? null;
    this.handled = params.handled ?? false;
    this.activeScopes = Object.freeze(params.activeScopes ?? [kVenireGestureScopeGlobal]);
  }
  static fromJson(json: Record<string, unknown>): VenireGestureDispatchResult {
    const rawOutcome = typeof json.outcome === 'string' ? json.outcome : null;
    const recMap = json.recognition;
    const bindMap = json.binding;
    const recognition = recMap && typeof recMap === 'object'
      ? VenireGestureRecognitionResult.fromJson(recMap as Record<string, unknown>)
      : VenireGestureRecognitionResult.fromJson(json);
    const binding = bindMap && typeof bindMap === 'object'
      ? VenireGestureCommandBinding.fromJson(bindMap as Record<string, unknown>)
      : null;
    const outcome = rawOutcome === 'executed'
      ? VenireGestureDispatchOutcome.executed
      : rawOutcome === 'unbound_gesture'
        ? VenireGestureDispatchOutcome.unboundGesture
        : rawOutcome === 'not_recognized'
          ? VenireGestureDispatchOutcome.notRecognized
          : recognition.isMatched
            ? (binding !== null ? VenireGestureDispatchOutcome.executed : VenireGestureDispatchOutcome.unboundGesture)
            : VenireGestureDispatchOutcome.notRecognized;
    return new VenireGestureDispatchResult({
      outcome, recognition, binding,
      handled: typeof json.handled === 'boolean' ? json.handled : binding !== null,
      activeScopes: Array.isArray(json.activeScopes) ? json.activeScopes.map((e) => String(e)) : [kVenireGestureScopeGlobal],
    });
  }
}

export interface VenireGestureHudSnapshot {
  readonly isDrawing: boolean;
  readonly symbol: string;
  readonly title: string;
  readonly subtitle: string;
  readonly isRecognized: boolean;
}

export interface VenireGestureOverlayStyle {
  readonly strokeColor?: string;
  readonly glowColor?: string;
  readonly strokeWidth?: number;
  readonly glowWidth?: number;
  readonly showLiveHud?: boolean;
  readonly showDirectionChainOnUnbound?: boolean;
  readonly trailFadeDurationMs?: number;
  readonly resultHoldDurationMs?: number;
}

export interface VenireGestureBackend {
  listTemplates(): Promise<readonly VenireGestureTemplate[]>;
  loadPreferences(): Promise<VenireGesturePreferences | null>;
  savePreferences(preferences: VenireGesturePreferences): Promise<void>;
  preview(stroke: VenireGestureStroke, activeScopes?: readonly string[]): Promise<VenireGesturePreviewResult>;
  recognize(stroke: VenireGestureStroke, activeScopes?: readonly string[]): Promise<VenireGestureDispatchResult>;
}
