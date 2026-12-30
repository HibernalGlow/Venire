// 1:1 port of flutter/packages/venire_swimlane/lib/src/:
//   workhole.dart, panel_bar.dart, layout_config.dart, reveal_zones.dart, strip_metrics.dart

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const clampPercent = (v: unknown, fb: number): number =>
  typeof v !== 'number' || Number.isNaN(v) ? fb : clamp(v, 0, 100);
const finiteNumberOr = (v: unknown, fb: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fb;
const positiveWidth = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;

// --- workhole.dart ---

/** Workhole 呈现档位；前 3 档对应吸附点，custom 表示用户拖拽过工作孔边缘。 */
export const WorkspaceWorkholeSize = {
  peek: 'peek',
  workbench: 'workbench',
  takeover: 'takeover',
  custom: 'custom',
  values: ['peek', 'workbench', 'takeover', 'custom'] as const,
  fromJson(
    value: unknown,
    fallback: WorkspaceWorkholeSize = WorkspaceWorkholeSize.workbench,
  ): WorkspaceWorkholeSize {
    if (typeof value !== 'string') return fallback;
    return WorkspaceWorkholeSize.values.includes(value as WorkspaceWorkholeSize)
      ? (value as WorkspaceWorkholeSize)
      : fallback;
  },
} as const;
export type WorkspaceWorkholeSize = (typeof WorkspaceWorkholeSize.values)[number];

// --- panel_bar.dart ---

/** 面板操作栏停靠模式。 */
export const PanelBarMode = {
  pinned: 'pinned',
  floating: 'floating',
  values: ['pinned', 'floating'] as const,
  parse: (value: unknown): PanelBarMode =>
    value === 'floating' ? PanelBarMode.floating : PanelBarMode.pinned,
  wireName: (mode: PanelBarMode): string => mode,
} as const;
export type PanelBarMode = (typeof PanelBarMode.values)[number];

/** 面板操作栏钉在泳道的哪条边。 */
export const PanelBarDock = {
  left: 'left',
  right: 'right',
  top: 'top',
  bottom: 'bottom',
  values: ['left', 'right', 'top', 'bottom'] as const,
  isHorizontal: (dock: PanelBarDock): boolean =>
    dock === PanelBarDock.top || dock === PanelBarDock.bottom,
  parse(value: unknown, options: { fallback: PanelBarDock }): PanelBarDock {
    return PanelBarDock.values.includes(value as PanelBarDock)
      ? (value as PanelBarDock)
      : options.fallback;
  },
  defaultDock: (): PanelBarDock => PanelBarDock.top,
} as const;
export type PanelBarDock = (typeof PanelBarDock.values)[number];

/** 纯 TS 矩形边界。 */
export class PanelBarBounds {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  constructor(p: { left: number; top: number; width: number; height: number }) {
    this.left = p.left;
    this.top = p.top;
    this.width = p.width;
    this.height = p.height;
  }
  get right(): number { return this.left + this.width; }
  get bottom(): number { return this.top + this.height; }
  containsPoint(x: number, y: number): boolean {
    return x >= this.left && x <= this.right && y >= this.top && y <= this.bottom;
  }
}

/** 面板操作栏布局记账。 */
export class PanelBarLayout {
  readonly mode: PanelBarMode;
  readonly dock: PanelBarDock;
  readonly positionX: number;
  readonly positionY: number;
  readonly constrained: boolean;

  constructor(p: {
    mode?: PanelBarMode;
    dock?: PanelBarDock;
    positionX?: number;
    positionY?: number;
    constrained?: boolean;
  } = {}) {
    this.mode = p.mode ?? PanelBarMode.pinned;
    this.dock = p.dock ?? PanelBarDock.top;
    this.positionX = p.positionX ?? 50;
    this.positionY = p.positionY ?? 50;
    this.constrained = p.constrained ?? true;
  }

  copyWith(patch: {
    mode?: PanelBarMode; dock?: PanelBarDock; positionX?: number; positionY?: number; constrained?: boolean;
  }): PanelBarLayout {
    return new PanelBarLayout({
      mode: patch.mode ?? this.mode,
      dock: patch.dock ?? this.dock,
      positionX: patch.positionX ?? this.positionX,
      positionY: patch.positionY ?? this.positionY,
      constrained: patch.constrained ?? this.constrained,
    });
  }

  get isTitleMounted(): boolean {
    return this.mode === PanelBarMode.pinned && this.dock === PanelBarDock.top;
  }

  toJson(): Record<string, unknown> {
    return {
      mode: PanelBarMode.wireName(this.mode),
      dock: this.dock,
      positionX: this.positionX,
      positionY: this.positionY,
      constrained: this.constrained,
    };
  }

  static fromJson(json: Record<string, unknown>): PanelBarLayout {
    return new PanelBarLayout({
      mode: PanelBarMode.parse(json['mode']),
      dock: PanelBarDock.parse(json['dock'], { fallback: PanelBarDock.defaultDock() }),
      positionX: clampPercent(json['positionX'], 50),
      positionY: clampPercent(json['positionY'], 50),
      constrained: typeof json['constrained'] === 'boolean' ? json['constrained'] : true,
    });
  }

  equals(other: PanelBarLayout): boolean {
    return (
      other.mode === this.mode && other.dock === this.dock &&
      other.positionX === this.positionX && other.positionY === this.positionY &&
      other.constrained === this.constrained
    );
  }
}

export const panelBarDockThreshold = 64;

export function panelBarDockCandidate(p: {
  lane: PanelBarBounds; x: number; y: number; threshold?: number;
}): PanelBarDock | null {
  const { lane, x, y, threshold = panelBarDockThreshold } = p;
  if (!lane.containsPoint(x, y)) return null;
  const distances: Record<PanelBarDock, number> = {
    left: x - lane.left,
    right: lane.right - x,
    top: y - lane.top,
    bottom: lane.bottom - y,
  };
  let best: PanelBarDock = PanelBarDock.left;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const dock of PanelBarDock.values) {
    if (distances[dock] < bestDistance) { bestDistance = distances[dock]; best = dock; }
  }
  return bestDistance <= threshold ? best : null;
}

export function panelBarFloatingOffset(p: {
  bounds: PanelBarBounds; positionX: number; positionY: number; barWidth: number; barHeight: number;
}): { left: number; top: number } {
  const { bounds, positionX, positionY, barWidth, barHeight } = p;
  const cx = bounds.left + (bounds.width * positionX) / 100;
  const cy = bounds.top + (bounds.height * positionY) / 100;
  return {
    left: clamp(cx - barWidth / 2, bounds.left, Math.max(bounds.left, bounds.right - barWidth)),
    top: clamp(cy - barHeight / 2, bounds.top, Math.max(bounds.top, bounds.bottom - barHeight)),
  };
}

export function panelBarPercentFromOffset(p: {
  bounds: PanelBarBounds; left: number; top: number; barWidth: number; barHeight: number;
}): { x: number; y: number } {
  const { bounds, left, top, barWidth, barHeight } = p;
  const pct = (v: number, total: number): number => (total <= 0 ? 50 : clamp((v / total) * 100, 0, 100));
  return {
    x: pct(left + barWidth / 2 - bounds.left, bounds.width),
    y: pct(top + barHeight / 2 - bounds.top, bounds.height),
  };
}

// --- layout_config.dart ---

/** 常用默认泳道 ID 常量。 */
export class LaneId {
  static readonly left = 'left';
  static readonly reader = 'reader';
  static readonly right = 'right';
  static readonly defaultOrder: readonly string[] = [LaneId.left, LaneId.reader, LaneId.right];
}

/** 单个泳道的几何配置。 */
export class LaneConfig {
  readonly width: number;
  readonly widthRatio: number | null;
  readonly minWidth: number;
  readonly maxWidth: number;
  readonly collapsed: boolean;
  readonly title: string;
  readonly panelBar: PanelBarLayout;

  constructor(p: {
    width: number; widthRatio?: number | null; minWidth?: number; maxWidth?: number;
    collapsed?: boolean; title: string; panelBar?: PanelBarLayout;
  }) {
    this.width = p.width;
    this.widthRatio = p.widthRatio ?? null;
    this.minWidth = p.minWidth ?? 220.0;
    this.maxWidth = p.maxWidth ?? 750.0;
    this.collapsed = p.collapsed ?? false;
    this.title = p.title;
    this.panelBar = p.panelBar ?? new PanelBarLayout();
  }

  resolveWidth(viewportWidth: number): number {
    const raw = this.widthRatio !== null && viewportWidth > 0 ? viewportWidth * this.widthRatio : this.width;
    return clamp(raw, this.minWidth, this.maxWidth);
  }

  copyWith(patch: {
    width?: number; widthRatio?: () => number | null; minWidth?: number; maxWidth?: number;
    collapsed?: boolean; title?: string; panelBar?: PanelBarLayout;
  }): LaneConfig {
    return new LaneConfig({
      width: patch.width ?? this.width,
      widthRatio: patch.widthRatio ? patch.widthRatio() : this.widthRatio,
      minWidth: patch.minWidth ?? this.minWidth,
      maxWidth: patch.maxWidth ?? this.maxWidth,
      collapsed: patch.collapsed ?? this.collapsed,
      title: patch.title ?? this.title,
      panelBar: patch.panelBar ?? this.panelBar,
    });
  }

  toJson(): Record<string, unknown> {
    return {
      width: this.width,
      ...(this.widthRatio !== null ? { widthRatio: this.widthRatio } : {}),
      minWidth: this.minWidth,
      maxWidth: this.maxWidth,
      collapsed: this.collapsed,
      title: this.title,
      panelBar: this.panelBar.toJson(),
    };
  }

  static fromJson(json: Record<string, unknown>, options: { fallback: LaneConfig }): LaneConfig {
    const fb = options.fallback;
    return new LaneConfig({
      width: typeof json['width'] === 'number' ? json['width'] : fb.width,
      widthRatio: typeof json['widthRatio'] === 'number' ? json['widthRatio'] : fb.widthRatio,
      minWidth: typeof json['minWidth'] === 'number' ? json['minWidth'] : fb.minWidth,
      maxWidth: typeof json['maxWidth'] === 'number' ? json['maxWidth'] : fb.maxWidth,
      collapsed: typeof json['collapsed'] === 'boolean' ? json['collapsed'] : fb.collapsed,
      title: typeof json['title'] === 'string' ? json['title'] : fb.title,
      panelBar: isPlainObject(json['panelBar']) ? PanelBarLayout.fromJson(json['panelBar']) : fb.panelBar,
    });
  }
}

/** 工作区整体布局配置（支持任意 elasticLaneId）。 */
export class WorkspaceLayoutConfig {
  static readonly collapsedLaneWidth = 44.0;
  readonly laneOrder: readonly string[];
  readonly lanes: Record<string, LaneConfig>;
  readonly elasticLaneId: string | null;
  readonly soloLaneId: string | null;
  readonly edgeLeftOpen: boolean;
  readonly edgeRightOpen: boolean;
  readonly edgeTopOpen: boolean;
  readonly edgeBottomOpen: boolean;
  readonly edgeLeftSize: WorkspaceWorkholeSize;
  readonly edgeRightSize: WorkspaceWorkholeSize;
  readonly edgeLeftWidth: number | null;
  readonly edgeRightWidth: number | null;

  constructor(p: {
    laneOrder: readonly string[]; lanes: Record<string, LaneConfig>;
    elasticLaneId?: string | null; soloLaneId?: string | null;
    edgeLeftOpen?: boolean; edgeRightOpen?: boolean; edgeTopOpen?: boolean; edgeBottomOpen?: boolean;
    edgeLeftSize?: WorkspaceWorkholeSize; edgeRightSize?: WorkspaceWorkholeSize;
    edgeLeftWidth?: number | null; edgeRightWidth?: number | null;
  }) {
    this.laneOrder = p.laneOrder;
    this.lanes = p.lanes;
    this.elasticLaneId = p.elasticLaneId === undefined ? LaneId.reader : p.elasticLaneId;
    this.soloLaneId = p.soloLaneId ?? null;
    this.edgeLeftOpen = p.edgeLeftOpen ?? false;
    this.edgeRightOpen = p.edgeRightOpen ?? false;
    this.edgeTopOpen = p.edgeTopOpen ?? false;
    this.edgeBottomOpen = p.edgeBottomOpen ?? false;
    this.edgeLeftSize = p.edgeLeftSize ?? WorkspaceWorkholeSize.workbench;
    this.edgeRightSize = p.edgeRightSize ?? WorkspaceWorkholeSize.workbench;
    this.edgeLeftWidth = p.edgeLeftWidth ?? null;
    this.edgeRightWidth = p.edgeRightWidth ?? null;
  }

  static defaults(o: {
    leftTitle?: string; readerTitle?: string; rightTitle?: string; elasticLaneId?: string;
  } = {}): WorkspaceLayoutConfig {
    return new WorkspaceLayoutConfig({
      laneOrder: LaneId.defaultOrder,
      elasticLaneId: o.elasticLaneId ?? LaneId.reader,
      lanes: {
        [LaneId.left]: new LaneConfig({ width: 380, minWidth: 300, maxWidth: 700, title: o.leftTitle ?? 'Bookshelf' }),
        [LaneId.reader]: new LaneConfig({ width: 650, widthRatio: 0.5, minWidth: 400, maxWidth: 2000, title: o.readerTitle ?? 'Reader' }),
        [LaneId.right]: new LaneConfig({ width: 360, minWidth: 280, maxWidth: 620, title: o.rightTitle ?? 'Discover & Tools' }),
      },
    });
  }

  copyWith(patch: {
    laneOrder?: readonly string[]; lanes?: Record<string, LaneConfig>;
    elasticLaneId?: () => string | null; soloLaneId?: () => string | null;
    edgeLeftOpen?: boolean; edgeRightOpen?: boolean; edgeTopOpen?: boolean; edgeBottomOpen?: boolean;
    edgeLeftSize?: WorkspaceWorkholeSize; edgeRightSize?: WorkspaceWorkholeSize;
    edgeLeftWidth?: () => number | null; edgeRightWidth?: () => number | null;
  }): WorkspaceLayoutConfig {
    return new WorkspaceLayoutConfig({
      laneOrder: patch.laneOrder ?? this.laneOrder,
      lanes: patch.lanes ?? this.lanes,
      elasticLaneId: patch.elasticLaneId ? patch.elasticLaneId() : this.elasticLaneId,
      soloLaneId: patch.soloLaneId ? patch.soloLaneId() : this.soloLaneId,
      edgeLeftOpen: patch.edgeLeftOpen ?? this.edgeLeftOpen,
      edgeRightOpen: patch.edgeRightOpen ?? this.edgeRightOpen,
      edgeTopOpen: patch.edgeTopOpen ?? this.edgeTopOpen,
      edgeBottomOpen: patch.edgeBottomOpen ?? this.edgeBottomOpen,
      edgeLeftSize: patch.edgeLeftSize ?? this.edgeLeftSize,
      edgeRightSize: patch.edgeRightSize ?? this.edgeRightSize,
      edgeLeftWidth: patch.edgeLeftWidth ? patch.edgeLeftWidth() : this.edgeLeftWidth,
      edgeRightWidth: patch.edgeRightWidth ? patch.edgeRightWidth() : this.edgeRightWidth,
    });
  }

  reorderLane(draggedLaneId: string, targetLaneId: string): WorkspaceLayoutConfig {
    if (draggedLaneId === targetLaneId) return this;
    const order = [...this.laneOrder];
    const from = order.indexOf(draggedLaneId);
    const to = order.indexOf(targetLaneId);
    if (from < 0 || to < 0) return this;
    order.splice(from, 1);
    order.splice(to, 0, draggedLaneId);
    return this.copyWith({ laneOrder: order });
  }

  moveLane(laneId: string, direction: number): WorkspaceLayoutConfig | null {
    const cur = this.laneOrder.indexOf(laneId);
    const dst = cur + direction;
    if (cur < 0 || dst < 0 || dst >= this.laneOrder.length) return null;
    const next = [...this.laneOrder];
    [next[cur], next[dst]] = [next[dst]!, next[cur]!];
    return this.copyWith({ laneOrder: next });
  }

  toJson(): Record<string, unknown> {
    const lanesJson: Record<string, unknown> = {};
    for (const [id, lane] of Object.entries(this.lanes)) lanesJson[id] = lane.toJson();
    return {
      laneOrder: [...this.laneOrder], lanes: lanesJson,
      elasticLaneId: this.elasticLaneId, soloLaneId: this.soloLaneId,
      edgeLeftOpen: this.edgeLeftOpen, edgeRightOpen: this.edgeRightOpen,
      edgeTopOpen: this.edgeTopOpen, edgeBottomOpen: this.edgeBottomOpen,
      edgeLeftSize: this.edgeLeftSize, edgeRightSize: this.edgeRightSize,
      ...(this.edgeLeftWidth !== null ? { edgeLeftWidth: this.edgeLeftWidth } : {}),
      ...(this.edgeRightWidth !== null ? { edgeRightWidth: this.edgeRightWidth } : {}),
    };
  }

  static fromJson(
    json: Record<string, unknown>,
    options: { fallback?: WorkspaceLayoutConfig } = {},
  ): WorkspaceLayoutConfig {
    const d = options.fallback ?? WorkspaceLayoutConfig.defaults();
    const persisted = Array.isArray(json['laneOrder'])
      ? json['laneOrder'].filter((v): v is string => typeof v === 'string')
      : [];
    const laneOrder = [
      ...persisted.filter((id) => id in d.lanes),
      ...d.laneOrder.filter((id) => !persisted.includes(id)),
    ];
    const rawLanes = isPlainObject(json['lanes']) ? json['lanes'] : null;
    const lanes: Record<string, LaneConfig> = {};
    for (const [id, fb] of Object.entries(d.lanes)) {
      const raw = rawLanes ? rawLanes[id] : null;
      lanes[id] = isPlainObject(raw) ? LaneConfig.fromJson(raw, { fallback: fb }) : fb;
    }
    const rawElastic = json['elasticLaneId'];
    const rawSolo = json['soloLaneId'];
    const flag = (k: string): boolean => (typeof json[k] === 'boolean' ? json[k] : false);
    return new WorkspaceLayoutConfig({
      laneOrder, lanes,
      elasticLaneId: typeof rawElastic === 'string' && rawElastic in lanes ? rawElastic : d.elasticLaneId,
      soloLaneId: typeof rawSolo === 'string' && rawSolo in lanes ? rawSolo : null,
      edgeLeftOpen: flag('edgeLeftOpen'), edgeRightOpen: flag('edgeRightOpen'),
      edgeTopOpen: flag('edgeTopOpen'), edgeBottomOpen: flag('edgeBottomOpen'),
      edgeLeftSize: WorkspaceWorkholeSize.fromJson(json['edgeLeftSize']),
      edgeRightSize: WorkspaceWorkholeSize.fromJson(json['edgeRightSize']),
      edgeLeftWidth: positiveWidth(json['edgeLeftWidth']),
      edgeRightWidth: positiveWidth(json['edgeRightWidth']),
    });
  }
}

// --- reveal_zones.dart ---

/** 视口边缘唤出区枚举。 */
export const RevealEdge = {
  left: 'left', right: 'right', top: 'top', bottom: 'bottom',
  values: ['left', 'right', 'top', 'bottom'] as const,
  tryParse: (value: unknown): RevealEdge | null =>
    RevealEdge.values.includes(value as RevealEdge) ? (value as RevealEdge) : null,
} as const;
export type RevealEdge = (typeof RevealEdge.values)[number];

/** 矩形四角缩放手柄。 */
export const RevealCorner = {
  nw: 'nw', ne: 'ne', sw: 'sw', se: 'se',
  values: ['nw', 'ne', 'sw', 'se'] as const,
  isNorth: (c: RevealCorner): boolean => c === RevealCorner.nw || c === RevealCorner.ne,
  isWest: (c: RevealCorner): boolean => c === RevealCorner.nw || c === RevealCorner.sw,
} as const;
export type RevealCorner = (typeof RevealCorner.values)[number];

export const RevealZoneLimits = { minExtent: 1, maxOrigin: 99, maxExtent: 100 } as const;

export function clampRevealPercent(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.round(Math.min(RevealZoneLimits.maxOrigin, Math.max(0, value)) * 10) / 10;
}

export class WorkspaceRevealZone {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  constructor(p: { x: number; y: number; width: number; height: number }) {
    this.x = p.x; this.y = p.y; this.width = p.width; this.height = p.height;
  }
  get right(): number { return this.x + this.width; }
  get bottom(): number { return this.y + this.height; }

  copyWith(patch: Partial<{ x: number; y: number; width: number; height: number }>): WorkspaceRevealZone {
    return new WorkspaceRevealZone({
      x: patch.x ?? this.x, y: patch.y ?? this.y,
      width: patch.width ?? this.width, height: patch.height ?? this.height,
    });
  }

  clamped(): WorkspaceRevealZone {
    const nx = clampRevealPercent(this.x);
    const ny = clampRevealPercent(this.y);
    return new WorkspaceRevealZone({
      x: nx, y: ny,
      width: clampRevealPercent(Math.min(RevealZoneLimits.maxExtent - nx, Math.max(RevealZoneLimits.minExtent, this.width))),
      height: clampRevealPercent(Math.min(RevealZoneLimits.maxExtent - ny, Math.max(RevealZoneLimits.minExtent, this.height))),
    });
  }

  contains(xPercent: number, yPercent: number): boolean {
    return xPercent >= this.x && xPercent <= this.right && yPercent >= this.y && yPercent <= this.bottom;
  }

  mirrored(o: { horizontal: boolean }): WorkspaceRevealZone {
    return o.horizontal
      ? this.copyWith({ x: Math.max(0, 100 - this.x - this.width) }).clamped()
      : this.copyWith({ y: Math.max(0, 100 - this.y - this.height) }).clamped();
  }

  toPixels(p: { viewportWidth: number; viewportHeight: number }): {
    left: number; top: number; width: number; height: number;
  } {
    return {
      left: (this.x / 100) * p.viewportWidth, top: (this.y / 100) * p.viewportHeight,
      width: (this.width / 100) * p.viewportWidth, height: (this.height / 100) * p.viewportHeight,
    };
  }

  toJson(): Record<string, unknown> { return { x: this.x, y: this.y, width: this.width, height: this.height }; }

  static fromJson(json: unknown, o: { fallback: WorkspaceRevealZone }): WorkspaceRevealZone {
    if (!isPlainObject(json)) return o.fallback;
    const fb = o.fallback;
    return new WorkspaceRevealZone({
      x: finiteNumberOr(json['x'], fb.x), y: finiteNumberOr(json['y'], fb.y),
      width: finiteNumberOr(json['width'], fb.width), height: finiteNumberOr(json['height'], fb.height),
    }).clamped();
  }

  equals(other: WorkspaceRevealZone): boolean {
    return other.x === this.x && other.y === this.y && other.width === this.width && other.height === this.height;
  }
  toString(): string { return `WorkspaceRevealZone(x: ${this.x}, y: ${this.y}, w: ${this.width}, h: ${this.height})`; }
}

export function drawnRevealZone(p: {
  fromX: number; fromY: number; toX: number; toY: number;
}): WorkspaceRevealZone {
  return new WorkspaceRevealZone({
    x: Math.min(p.fromX, p.toX), y: Math.min(p.fromY, p.toY),
    width: Math.max(RevealZoneLimits.minExtent, Math.abs(p.toX - p.fromX)),
    height: Math.max(RevealZoneLimits.minExtent, Math.abs(p.toY - p.fromY)),
  }).clamped();
}

export function resizedRevealZone(p: {
  zone: WorkspaceRevealZone; corner: RevealCorner; xPercent: number; yPercent: number;
}): WorkspaceRevealZone {
  const { zone, corner, xPercent, yPercent } = p;
  const x = RevealCorner.isWest(corner) ? Math.min(xPercent, zone.right - 1) : zone.x;
  const y = RevealCorner.isNorth(corner) ? Math.min(yPercent, zone.bottom - 1) : zone.y;
  const nextRight = RevealCorner.isWest(corner) ? zone.right : Math.max(xPercent, x + 1);
  const nextBottom = RevealCorner.isNorth(corner) ? zone.bottom : Math.max(yPercent, y + 1);
  return new WorkspaceRevealZone({
    x: clampRevealPercent(x), y: clampRevealPercent(y),
    width: Math.max(RevealZoneLimits.minExtent, Math.min(100 - x, nextRight - x)),
    height: Math.max(RevealZoneLimits.minExtent, Math.min(100 - y, nextBottom - y)),
  }).clamped();
}

export function updateRevealZonesWithLink(p: {
  zones: WorkspaceRevealZones; edge: RevealEdge; zone: WorkspaceRevealZone;
  horizontalLinked: boolean; verticalLinked: boolean;
}): WorkspaceRevealZones {
  const next = p.zones.withZone(p.edge, p.zone);
  const horizontal = p.edge === RevealEdge.left || p.edge === RevealEdge.right;
  if (horizontal && p.horizontalLinked) {
    const mirror = p.edge === RevealEdge.left ? RevealEdge.right : RevealEdge.left;
    return next.withZone(mirror, next.get(p.edge).mirrored({ horizontal: true }));
  }
  if (!horizontal && p.verticalLinked) {
    const mirror = p.edge === RevealEdge.top ? RevealEdge.bottom : RevealEdge.top;
    return next.withZone(mirror, next.get(p.edge).mirrored({ horizontal: false }));
  }
  return next;
}

export class WorkspaceRevealZones {
  readonly left: WorkspaceRevealZone;
  readonly right: WorkspaceRevealZone;
  readonly top: WorkspaceRevealZone;
  readonly bottom: WorkspaceRevealZone;

  constructor(p: {
    left: WorkspaceRevealZone; right: WorkspaceRevealZone;
    top: WorkspaceRevealZone; bottom: WorkspaceRevealZone;
  }) {
    this.left = p.left; this.right = p.right; this.top = p.top; this.bottom = p.bottom;
  }

  static readonly defaults = new WorkspaceRevealZones({
    left: new WorkspaceRevealZone({ x: 0, y: 10, width: 1, height: 80 }),
    right: new WorkspaceRevealZone({ x: 99, y: 10, width: 1, height: 80 }),
    top: new WorkspaceRevealZone({ x: 10, y: 0, width: 80, height: 1 }),
    bottom: new WorkspaceRevealZone({ x: 10, y: 99, width: 80, height: 1 }),
  });

  get(edge: RevealEdge): WorkspaceRevealZone { return this[edge]; }
  isAuthored(edge: RevealEdge): boolean { return !this.get(edge).equals(WorkspaceRevealZones.defaults.get(edge)); }

  withZone(edge: RevealEdge, zone: WorkspaceRevealZone): WorkspaceRevealZones {
    return this.copyWith({ [edge]: zone.clamped() });
  }

  copyWith(patch: Partial<{ left: WorkspaceRevealZone; right: WorkspaceRevealZone; top: WorkspaceRevealZone; bottom: WorkspaceRevealZone }>): WorkspaceRevealZones {
    return new WorkspaceRevealZones({
      left: patch.left ?? this.left, right: patch.right ?? this.right,
      top: patch.top ?? this.top, bottom: patch.bottom ?? this.bottom,
    });
  }

  edgeAt(p: { xPercent: number; yPercent: number }): RevealEdge | null {
    for (const edge of RevealEdge.values) {
      if (this.get(edge).contains(p.xPercent, p.yPercent)) return edge;
    }
    return null;
  }

  toJson(): Record<string, unknown> {
    return { left: this.left.toJson(), right: this.right.toJson(), top: this.top.toJson(), bottom: this.bottom.toJson() };
  }

  static fromJson(json: unknown): WorkspaceRevealZones {
    if (!isPlainObject(json)) return WorkspaceRevealZones.defaults;
    const d = WorkspaceRevealZones.defaults;
    return new WorkspaceRevealZones({
      left: WorkspaceRevealZone.fromJson(json['left'], { fallback: d.left }),
      right: WorkspaceRevealZone.fromJson(json['right'], { fallback: d.right }),
      top: WorkspaceRevealZone.fromJson(json['top'], { fallback: d.top }),
      bottom: WorkspaceRevealZone.fromJson(json['bottom'], { fallback: d.bottom }),
    });
  }

  equals(other: WorkspaceRevealZones): boolean {
    return other.left.equals(this.left) && other.right.equals(this.right) &&
      other.top.equals(this.top) && other.bottom.equals(this.bottom);
  }
}

// --- strip_metrics.dart ---

/** 泳道条带里的一个槽位：泳道或分隔手柄。 */
export class WorkspaceStripSlot {
  readonly laneId: string | null;
  readonly width: number;
  readonly collapsed: boolean;
  readonly beforeLaneId: string | null;
  readonly afterLaneId: string | null;

  private constructor(p: {
    laneId: string | null; width: number; collapsed: boolean;
    beforeLaneId: string | null; afterLaneId: string | null;
  }) {
    this.laneId = p.laneId; this.width = p.width; this.collapsed = p.collapsed;
    this.beforeLaneId = p.beforeLaneId; this.afterLaneId = p.afterLaneId;
  }

  static lane(id: string, width: number, o: { collapsed?: boolean } = {}): WorkspaceStripSlot {
    return new WorkspaceStripSlot({ laneId: id, width, collapsed: o.collapsed ?? false, beforeLaneId: null, afterLaneId: null });
  }
  static resizer(width: number, o: { before: string; after?: string | null }): WorkspaceStripSlot {
    return new WorkspaceStripSlot({ laneId: null, width, collapsed: false, beforeLaneId: o.before, afterLaneId: o.after ?? null });
  }
  get isResizer(): boolean { return this.laneId === null; }
  get isEdgeResizer(): boolean { return this.isResizer && this.afterLaneId === null; }
  toString(): string {
    if (this.isResizer) {
      return this.afterLaneId !== null
        ? `resizer(${this.width}px, ${this.beforeLaneId}→${this.afterLaneId})`
        : `resizer(${this.width}px, ${this.beforeLaneId}→edge)`;
    }
    return `${this.laneId}(${this.width}px${this.collapsed ? ', collapsed' : ''})`;
  }
}

/** 水平泳道条带的宽度分配结果（纯计算）。 */
export class WorkspaceStripMetrics {
  static readonly defaultPadding = 8.0;
  static readonly defaultResizerWidth = 10.0;
  static readonly fitTolerance = 0.5;
  static readonly maxLaneViewportFactor = 0.85;
  readonly slots: readonly WorkspaceStripSlot[];
  readonly contentWidth: number;
  readonly needsScroll: boolean;

  constructor(p: { slots: readonly WorkspaceStripSlot[]; contentWidth: number; needsScroll: boolean }) {
    this.slots = p.slots; this.contentWidth = p.contentWidth; this.needsScroll = p.needsScroll;
  }

  private static fitToViewport(lane: LaneConfig, viewportWidth: number): number {
    const resolved = lane.resolveWidth(viewportWidth);
    if (viewportWidth <= 0) return resolved;
    const cap = viewportWidth * WorkspaceStripMetrics.maxLaneViewportFactor;
    return clamp(resolved, lane.minWidth < cap ? lane.minWidth : cap, cap);
  }

  static resolve(p: {
    layout: WorkspaceLayoutConfig; viewportWidth: number; availableWidth: number; resizerWidth: number;
    elasticLaneId?: string | null; soloLaneId?: string | null; activeLaneId?: string | null;
    showLaneNavigatorInSolo?: boolean;
  }): WorkspaceStripMetrics {
    const { layout, viewportWidth, availableWidth, resizerWidth, soloLaneId = null, activeLaneId = null, showLaneNavigatorInSolo = false } = p;
    const effectiveElasticId = p.elasticLaneId ?? layout.elasticLaneId;
    const widths = new Map<string, number>();
    const collapsed = new Map<string, boolean>();
    const railsArmed = soloLaneId !== null && showLaneNavigatorInSolo && layout.lanes[soloLaneId]?.collapsed !== true;

    for (const laneId of layout.laneOrder) {
      const lane = layout.lanes[laneId];
      if (!lane) continue;
      const isSolo = laneId === soloLaneId;
      const isCollapsed = lane.collapsed || (railsArmed && laneId !== activeLaneId && laneId !== soloLaneId);
      widths.set(laneId, isCollapsed ? WorkspaceLayoutConfig.collapsedLaneWidth : isSolo ? availableWidth : WorkspaceStripMetrics.fitToViewport(lane, viewportWidth));
      collapsed.set(laneId, isCollapsed);
    }

    if (railsArmed && soloLaneId !== null) {
      const soloWidth = widths.get(soloLaneId);
      if (soloWidth !== undefined) {
        let railTotal = 0;
        for (const [id, w] of widths.entries()) if (id !== soloLaneId && collapsed.get(id) === true) railTotal += w;
        widths.set(soloLaneId, Math.max(WorkspaceLayoutConfig.collapsedLaneWidth, soloWidth - railTotal));
      }
    }

    let resizerCount = 0;
    let prev: string | null = null;
    for (const laneId of layout.laneOrder) {
      if (!widths.has(laneId)) continue;
      if (prev !== null && collapsed.get(laneId) !== true && collapsed.get(prev) === false) resizerCount++;
      prev = laneId;
    }
    if (prev !== null && collapsed.get(prev) === false && prev !== soloLaneId) resizerCount++;

    let contentWidth = resizerWidth * resizerCount;
    for (const w of widths.values()) contentWidth += w;

    const spare = availableWidth - contentWidth;
    const elasticWidth = effectiveElasticId === null ? undefined : widths.get(effectiveElasticId);
    if (
      effectiveElasticId !== null && (elasticWidth ?? 0) > 0 && collapsed.get(effectiveElasticId) === false &&
      spare >= -WorkspaceStripMetrics.fitTolerance && elasticWidth! + spare > 0
    ) {
      widths.set(effectiveElasticId, elasticWidth! + spare);
      contentWidth = availableWidth;
    }

    const slots: WorkspaceStripSlot[] = [];
    let last: string | null = null;
    for (const laneId of layout.laneOrder) {
      const w = widths.get(laneId);
      if (w === undefined) continue;
      const c = collapsed.get(laneId) === true;
      if (last !== null && !c && collapsed.get(last) === false) slots.push(WorkspaceStripSlot.resizer(resizerWidth, { before: last, after: laneId }));
      slots.push(WorkspaceStripSlot.lane(laneId, w, { collapsed: c }));
      last = laneId;
    }
    if (last !== null && collapsed.get(last) === false && last !== soloLaneId) slots.push(WorkspaceStripSlot.resizer(resizerWidth, { before: last }));

    return new WorkspaceStripMetrics({ slots, contentWidth, needsScroll: contentWidth > availableWidth });
  }
}
