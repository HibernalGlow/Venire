/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_swimlane/lib/src/`:
 * - `dwell.dart` -> {@link WorkspaceDwell}
 * - `lane_focus.dart` -> {@link WorkspaceLaneFocusGeometry}
 * - `lane_interaction.dart` -> {@link WorkspaceLaneInteraction}
 *
 * Pure logic module with zero UI or framework dependencies.
 */

function clampNumber(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function toReadonlyMap(
  source: ReadonlyMap<string, number> | Readonly<Record<string, number>>,
): ReadonlyMap<string, number> {
  if (source instanceof Map) {
    return new Map(source);
  }
  return new Map(Object.entries(source));
}

function mixHash(seed: number, value: number): number {
  let h = (seed ^ value) | 0;
  h = Math.imul(h, 0x01000193);
  return h | 0;
}

// ---------------------------------------------------------------------------
// dwell.dart -> WorkspaceDwell
// ---------------------------------------------------------------------------

export interface WorkspaceDwellEnterOptions {
  readonly nowMs: number;
  readonly delayMs: number;
}

/**
 * 驻留到点触发一次的纯逻辑计时器（60ms 静置窗口 + 可配置 delay）。
 *
 * 1:1 parity port of `WorkspaceDwell` (`dwell.dart`).
 */
export class WorkspaceDwell {
  static readonly settleMs = 60;

  private _pendingId: string | null = null;
  private _armedMs = 0;
  private _deadlineMs = 0;
  private _delayMs = 0;
  private _suppressed = false;

  get pendingId(): string | null {
    return this._pendingId;
  }

  get isPending(): boolean {
    return this._pendingId !== null;
  }

  get isSuppressed(): boolean {
    return this._suppressed;
  }

  enter(id: string, options: WorkspaceDwellEnterOptions): void {
    if (this._pendingId === id) return;
    this._pendingId = id;
    this._delayMs = Math.max(1, Math.trunc(options.delayMs));
    this._retime(options.nowMs);
  }

  noteMotion(nowMs: number): void {
    if (this._pendingId === null) return;
    this._retime(nowMs);
  }

  private _retime(nowMs: number): void {
    this._armedMs = nowMs + WorkspaceDwell.settleMs;
    this._deadlineMs = this._armedMs + this._delayMs;
  }

  isArmed(nowMs: number): boolean {
    return !this._suppressed && this._pendingId !== null && nowMs >= this._armedMs;
  }

  leave(id: string): void {
    if (this._pendingId === id) {
      this._pendingId = null;
    }
  }

  cancel(): void {
    this._pendingId = null;
  }

  setSuppressed(value: boolean): void {
    if (this._suppressed === value) return;
    this._suppressed = value;
    if (value) {
      this._pendingId = null;
    }
  }

  isDue(nowMs: number): boolean {
    return !this._suppressed && this._pendingId !== null && nowMs >= this._deadlineMs;
  }

  takeDue(nowMs: number): string | null {
    if (!this.isDue(nowMs)) return null;
    const id = this._pendingId;
    this._pendingId = null;
    return id;
  }

  remainingMs(nowMs: number): number | null {
    return this._pendingId === null ? null : Math.max(0, this._deadlineMs - nowMs);
  }
}

// ---------------------------------------------------------------------------
// lane_focus.dart -> WorkspaceLaneFocusGeometry
// ---------------------------------------------------------------------------

/**
 * Structural shape matching `WorkspaceStripSlot` (`strip_metrics.dart`).
 */
export interface WorkspaceStripSlotLike {
  readonly laneId: string | null;
  readonly width: number;
}

/**
 * Structural shape matching `WorkspaceStripMetrics` (`strip_metrics.dart`).
 */
export interface WorkspaceStripMetricsLike {
  readonly slots: readonly WorkspaceStripSlotLike[];
  readonly contentWidth: number;
}

export interface WorkspaceLaneFocusGeometryInit {
  readonly start: ReadonlyMap<string, number> | Readonly<Record<string, number>>;
  readonly width: ReadonlyMap<string, number> | Readonly<Record<string, number>>;
  readonly contentWidth: number;
}

export interface WorkspaceLaneFocusOffsetOptions {
  readonly laneId: string;
  readonly viewportWidth: number;
  readonly currentOffset: number;
  readonly anchorLaneId?: string | null;
  readonly readerLaneId?: string | null;
  readonly readerPeekWidth?: number;
  readonly keepReaderVisible?: boolean;
}

export interface WorkspaceLaneRevealOffsetOptions {
  readonly laneId: string;
  readonly viewportWidth: number;
}

/**
 * 条带滚动位置与最小水平移动聚焦计算（纯逻辑）。
 *
 * 1:1 parity port of `WorkspaceLaneFocusGeometry` (`lane_focus.dart`).
 */
export class WorkspaceLaneFocusGeometry {
  readonly start: ReadonlyMap<string, number>;
  readonly width: ReadonlyMap<string, number>;
  readonly contentWidth: number;

  constructor(init: WorkspaceLaneFocusGeometryInit) {
    this.start = toReadonlyMap(init.start);
    this.width = toReadonlyMap(init.width);
    this.contentWidth = init.contentWidth;
  }

  static fromMetrics(metrics: WorkspaceStripMetricsLike): WorkspaceLaneFocusGeometry {
    const starts = new Map<string, number>();
    const widths = new Map<string, number>();
    let cursor = 0.0;
    for (const slot of metrics.slots) {
      cursor += slot.width;
      const laneId = slot.laneId;
      if (laneId === null) continue;
      starts.set(laneId, cursor - slot.width);
      widths.set(laneId, slot.width);
    }
    return new WorkspaceLaneFocusGeometry({
      start: starts,
      width: widths,
      contentWidth: metrics.contentWidth,
    });
  }

  containsLane(laneId: string): boolean {
    return this.width.has(laneId);
  }

  endOf(laneId: string): number {
    return (this.start.get(laneId) ?? 0) + (this.width.get(laneId) ?? 0);
  }

  maxOffset(viewportWidth: number): number {
    return Math.max(0, this.contentWidth - viewportWidth);
  }

  clampOffset(offset: number, viewportWidth: number): number {
    return clampNumber(offset, 0, this.maxOffset(viewportWidth));
  }

  /**
   * 激活 `laneId` 时条带应处的最小水平偏移。
   *
   * `anchorLaneId`（兼容别名 `readerLaneId`）指定需保留窄缝的主泳道（如阅读器或详情页）。
   */
  focusOffset(options: WorkspaceLaneFocusOffsetOptions): number {
    const {
      laneId,
      viewportWidth,
      currentOffset,
      anchorLaneId = null,
      readerLaneId = null,
      readerPeekWidth = 0,
      keepReaderVisible = false,
    } = options;

    if (viewportWidth <= 0) return 0;
    const laneWidth = this.width.get(laneId);
    if (laneWidth === undefined) {
      return this.clampOffset(currentOffset, viewportWidth);
    }

    const current = this.clampOffset(currentOffset, viewportWidth);
    const laneStart = this.start.get(laneId)!;
    const laneEnd = laneStart + laneWidth;
    const limit = this.maxOffset(viewportWidth);

    let target: number;
    if (laneWidth >= viewportWidth) {
      const alignStart = laneStart;
      const alignEnd = laneEnd - viewportWidth;
      target =
        Math.abs(alignStart - current) <= Math.abs(alignEnd - current)
          ? alignStart
          : alignEnd;
    } else if (current <= laneStart && laneEnd <= current + viewportWidth) {
      target = current;
    } else if (laneStart < current) {
      target = laneStart;
    } else {
      target = laneEnd - viewportWidth;
    }

    const primaryId = anchorLaneId ?? readerLaneId;
    if (
      keepReaderVisible &&
      primaryId !== null &&
      primaryId !== laneId &&
      this.containsLane(primaryId)
    ) {
      const primaryWidth = this.width.get(primaryId)!;
      const peek = Math.min(
        readerPeekWidth,
        Math.min(primaryWidth, viewportWidth / 2),
      );
      const primaryStart = this.start.get(primaryId)!;
      const primaryEnd = primaryStart + primaryWidth;
      let candidate = target;
      if (primaryEnd <= laneStart) {
        candidate = Math.min(target, primaryEnd - peek);
      } else if (primaryStart >= laneEnd) {
        candidate = Math.max(target, primaryStart - (viewportWidth - peek));
      }
      if (
        laneWidth <= viewportWidth &&
        candidate <= laneStart &&
        laneEnd <= candidate + viewportWidth
      ) {
        target = candidate;
      }
    }

    return clampNumber(target, 0, limit);
  }

  revealOffset(options: WorkspaceLaneRevealOffsetOptions): number {
    const { laneId, viewportWidth } = options;
    if (viewportWidth <= 0) return 0;
    const laneWidth = this.width.get(laneId);
    if (laneWidth === undefined) return 0;
    const laneStart = this.start.get(laneId)!;
    const laneEnd = laneStart + laneWidth;
    const target =
      laneWidth >= viewportWidth ? laneStart : laneEnd - viewportWidth;
    return this.clampOffset(target, viewportWidth);
  }
}

// ---------------------------------------------------------------------------
// lane_interaction.dart -> WorkspaceLaneInteraction
// ---------------------------------------------------------------------------

export interface WorkspaceLaneInteractionInit {
  readonly inputTargetOnHover?: boolean;
  readonly autoReveal?: boolean;
  readonly hoverDelayMs?: number | null;
}

export interface WorkspaceLaneInteractionPatch {
  readonly inputTargetOnHover?: boolean;
  readonly autoReveal?: boolean;
  readonly hoverDelayMs?: () => number | null;
}

export interface WorkspaceLaneInteractionJson {
  readonly inputTargetOnHover: boolean;
  readonly autoReveal: boolean;
  readonly hoverDelayMs: number | null;
}

export interface WorkspaceLaneInteractionFromJsonOptions {
  readonly defaultAutoReveal?: boolean;
}

/**
 * 纯值对象：只保存泳道选择与定位偏好，不定义键位映射。
 *
 * 1:1 parity port of `WorkspaceLaneInteraction` (`lane_interaction.dart`).
 */
export class WorkspaceLaneInteraction {
  readonly inputTargetOnHover: boolean;
  readonly autoReveal: boolean;
  readonly hoverDelayMs: number | null;

  constructor(init: WorkspaceLaneInteractionInit = {}) {
    const hoverDelayMs = init.hoverDelayMs ?? null;
    if (hoverDelayMs !== null && (!Number.isInteger(hoverDelayMs) || hoverDelayMs <= 0)) {
      throw new RangeError(
        `WorkspaceLaneInteraction.hoverDelayMs must be a positive integer or null, got ${hoverDelayMs}`,
      );
    }
    this.inputTargetOnHover = init.inputTargetOnHover ?? true;
    this.autoReveal = init.autoReveal ?? true;
    this.hoverDelayMs = hoverDelayMs;
  }

  copyWith(patch: WorkspaceLaneInteractionPatch = {}): WorkspaceLaneInteraction {
    return new WorkspaceLaneInteraction({
      inputTargetOnHover: patch.inputTargetOnHover ?? this.inputTargetOnHover,
      autoReveal: patch.autoReveal ?? this.autoReveal,
      hoverDelayMs:
        patch.hoverDelayMs !== undefined ? patch.hoverDelayMs() : this.hoverDelayMs,
    });
  }

  toJson(): WorkspaceLaneInteractionJson {
    return {
      inputTargetOnHover: this.inputTargetOnHover,
      autoReveal: this.autoReveal,
      hoverDelayMs: this.hoverDelayMs,
    };
  }

  static fromJson(
    json: Record<string, unknown>,
    options: WorkspaceLaneInteractionFromJsonOptions = {},
  ): WorkspaceLaneInteraction {
    const defaultAutoReveal = options.defaultAutoReveal ?? true;
    const delay = json['hoverDelayMs'];
    return new WorkspaceLaneInteraction({
      inputTargetOnHover:
        typeof json['inputTargetOnHover'] === 'boolean'
          ? json['inputTargetOnHover']
          : true,
      autoReveal:
        typeof json['autoReveal'] === 'boolean'
          ? json['autoReveal']
          : defaultAutoReveal,
      hoverDelayMs:
        typeof delay === 'number' && Number.isInteger(delay) && delay > 0
          ? delay
          : null,
    });
  }

  equals(other: unknown): boolean {
    return (
      other instanceof WorkspaceLaneInteraction &&
      other.inputTargetOnHover === this.inputTargetOnHover &&
      other.autoReveal === this.autoReveal &&
      other.hoverDelayMs === this.hoverDelayMs
    );
  }

  get hashCode(): number {
    let h = 0x811c9dc5 | 0;
    h = mixHash(h, this.inputTargetOnHover ? 1 : 0);
    h = mixHash(h, this.autoReveal ? 1 : 0);
    h = mixHash(h, this.hoverDelayMs === null ? -1 : this.hoverDelayMs);
    return h;
  }
}
