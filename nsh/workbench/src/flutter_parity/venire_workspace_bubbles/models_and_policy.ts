/**
 * 1:1 Flutter→NSH parity port of `venire_workspace_bubbles`:
 * - bubble_models.dart
 * - bubble_controller.dart (+ bubble_controller_fallback.dart)
 * - mobile_bubble_placement_policy.dart
 * - workspace_retention_policy.dart
 */

export enum WorkspaceBubbleKind {
  artist = 'artist',
  novel = 'novel',
  novelSeries = 'novelSeries',
  manga = 'manga',
  specialPanel = 'specialPanel',
  custom = 'custom',
}

export enum BubbleBarVisualState {
  stashed = 'stashed',
  collapsed = 'collapsed',
  expanded = 'expanded',
}

export enum WorkspaceWindowMode {
  collapsed = 'collapsed',
  floating = 'floating',
  fullscreen = 'fullscreen',
}

export enum FloatingStageStyle {
  floating = 'floating',
  fused = 'fused',
  sidebar = 'sidebar',
}

export enum SpecialPanelKind {
  recommendedArtists = 'recommendedArtists',
  quickReview = 'quickReview',
  search = 'search',
  localRanking = 'localRanking',
  settings = 'settings',
}

export const SPECIAL_PANEL_META: Readonly<Record<SpecialPanelKind, { readonly title: string; readonly subtitle: string }>> = {
  [SpecialPanelKind.recommendedArtists]: { title: '推荐画师', subtitle: '按创作者分组预览作品' },
  [SpecialPanelKind.quickReview]: { title: '快速回顾', subtitle: '补看关注更新与收藏历史' },
  [SpecialPanelKind.search]: { title: '搜索', subtitle: '插画、画师与小说搜索' },
  [SpecialPanelKind.localRanking]: { title: '本地热度榜', subtitle: '按搜索预设持续采集与排序' },
  [SpecialPanelKind.settings]: { title: '设置', subtitle: '外观、网络、导航与同步偏好' },
};

export function bubbleEnumByName<T extends string>(values: readonly T[], raw: unknown): T | null {
  if (typeof raw !== 'string') return null;
  for (const v of values) {
    if (v === raw) return v;
  }
  return null;
}

const WORKSPACE_BUBBLE_KIND_VALUES = Object.values(WorkspaceBubbleKind);
const BUBBLE_BAR_VISUAL_STATE_VALUES = Object.values(BubbleBarVisualState);
const WORKSPACE_WINDOW_MODE_VALUES = Object.values(WorkspaceWindowMode);
const SPECIAL_PANEL_KIND_VALUES = Object.values(SpecialPanelKind);

export interface WorkspaceBubbleItemInit {
  workspaceId: string;
  displayTitle: string;
  kind: WorkspaceBubbleKind;
  customKind?: string | null;
  artistId?: string;
  avatarUrl?: string | null;
  itemCount?: number;
  progress?: number;
  chapterCount?: number;
  specialPanelKind?: SpecialPanelKind | null;
  lastUsedAt?: number;
  dormant?: boolean;
  backgroundLoading?: boolean;
  pinnedAsBubble?: boolean;
  preferredWindowMode?: WorkspaceWindowMode;
  localDetailStack?: readonly string[];
  metadata?: Readonly<Record<string, string>>;
}

export type WorkspaceBubbleItemPatch = Partial<Omit<WorkspaceBubbleItemInit, 'workspaceId' | 'kind'>>;

export class WorkspaceBubbleItem {
  readonly workspaceId: string;
  readonly displayTitle: string;
  readonly kind: WorkspaceBubbleKind;
  readonly customKind: string | null;
  readonly artistId: string;
  readonly avatarUrl: string | null;
  readonly itemCount: number;
  readonly progress: number;
  readonly chapterCount: number;
  readonly specialPanelKind: SpecialPanelKind | null;
  readonly lastUsedAt: number;
  readonly dormant: boolean;
  readonly backgroundLoading: boolean;
  readonly pinnedAsBubble: boolean;
  readonly preferredWindowMode: WorkspaceWindowMode;
  readonly localDetailStack: readonly string[];
  readonly metadata: Readonly<Record<string, string>>;

  constructor(init: WorkspaceBubbleItemInit) {
    this.workspaceId = init.workspaceId;
    this.displayTitle = init.displayTitle;
    this.kind = init.kind;
    this.customKind = init.customKind ?? null;
    this.artistId = init.artistId ?? '';
    this.avatarUrl = init.avatarUrl ?? null;
    this.itemCount = init.itemCount ?? 0;
    this.progress = init.progress ?? 0.0;
    this.chapterCount = init.chapterCount ?? 0;
    this.specialPanelKind = init.specialPanelKind ?? null;
    this.lastUsedAt = init.lastUsedAt ?? 0;
    this.dormant = init.dormant ?? false;
    this.backgroundLoading = init.backgroundLoading ?? false;
    this.pinnedAsBubble = init.pinnedAsBubble ?? true;
    this.preferredWindowMode = init.preferredWindowMode ?? WorkspaceWindowMode.fullscreen;
    this.localDetailStack = init.localDetailStack ? [...init.localDetailStack] : [];
    this.metadata = init.metadata ? { ...init.metadata } : {};
  }

  get activeLocalDetailId(): string | null {
    return this.localDetailStack.length === 0 ? null : this.localDetailStack[this.localDetailStack.length - 1];
  }

  get hasOpenLocalDetail(): boolean {
    return this.kind !== WorkspaceBubbleKind.novel && this.localDetailStack.length > 0;
  }

  get isSquare(): boolean {
    return (
      this.kind === WorkspaceBubbleKind.novel ||
      this.kind === WorkspaceBubbleKind.novelSeries ||
      this.kind === WorkspaceBubbleKind.manga
    );
  }

  get subtitle(): string {
    const parts: string[] = [];
    switch (this.kind) {
      case WorkspaceBubbleKind.specialPanel:
        parts.push(this.specialPanelKind ? SPECIAL_PANEL_META[this.specialPanelKind].subtitle : '特殊界面');
        break;
      case WorkspaceBubbleKind.novel:
        parts.push(`小说 ${Math.min(100, Math.max(0, Math.round(this.progress * 100)))}%`);
        break;
      case WorkspaceBubbleKind.novelSeries:
        parts.push(this.chapterCount > 0 ? `小说系列 · ${this.chapterCount} 章` : '小说系列');
        break;
      case WorkspaceBubbleKind.manga:
        parts.push(`漫画 ${Math.min(100, Math.max(0, Math.round(this.progress * 100)))}%`);
        break;
      case WorkspaceBubbleKind.artist:
        if (this.itemCount > 0) parts.push(`${this.itemCount} 作品`);
        break;
      case WorkspaceBubbleKind.custom: {
        const label = this.metadata.subtitle ?? this.customKind ?? '';
        if (label.length > 0) parts.push(label);
        break;
      }
    }
    if (this.dormant) parts.push('休眠');
    else if (this.backgroundLoading) parts.push('加载中');
    return parts.join(' · ');
  }

  toJson(): Record<string, unknown> {
    const json: Record<string, unknown> = {
      workspaceId: this.workspaceId,
      displayTitle: this.displayTitle,
      kind: this.kind,
      artistId: this.artistId,
      itemCount: this.itemCount,
      progress: this.progress,
      chapterCount: this.chapterCount,
      lastUsedAt: this.lastUsedAt,
      dormant: this.dormant,
      backgroundLoading: this.backgroundLoading,
      pinnedAsBubble: this.pinnedAsBubble,
      preferredWindowMode: this.preferredWindowMode,
      localDetailStack: [...this.localDetailStack],
    };
    if (this.customKind !== null) json.customKind = this.customKind;
    if (this.avatarUrl !== null) json.avatarUrl = this.avatarUrl;
    if (this.specialPanelKind !== null) json.specialPanelKind = this.specialPanelKind;
    if (Object.keys(this.metadata).length > 0) json.metadata = { ...this.metadata };
    return json;
  }

  static fromJson(raw: unknown): WorkspaceBubbleItem | null {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
    const m = raw as Record<string, unknown>;
    const id = typeof m.workspaceId === 'string' ? m.workspaceId.trim() : '';
    const kind = bubbleEnumByName(WORKSPACE_BUBBLE_KIND_VALUES, m.kind);
    if (!id || kind === null) return null;
    const metadata: Record<string, string> = {};
    if (typeof m.metadata === 'object' && m.metadata !== null && !Array.isArray(m.metadata)) {
      for (const [k, v] of Object.entries(m.metadata as Record<string, unknown>)) {
        if (typeof v === 'string') metadata[k] = v;
      }
    }
    const stack = Array.isArray(m.localDetailStack)
      ? m.localDetailStack.filter((v): v is string => typeof v === 'string')
      : [];
    return new WorkspaceBubbleItem({
      workspaceId: id,
      displayTitle: typeof m.displayTitle === 'string' ? m.displayTitle : id,
      kind,
      customKind: typeof m.customKind === 'string' ? m.customKind : null,
      artistId: typeof m.artistId === 'string' ? m.artistId : '',
      avatarUrl: typeof m.avatarUrl === 'string' ? m.avatarUrl : null,
      itemCount: typeof m.itemCount === 'number' ? Math.trunc(m.itemCount) : 0,
      progress: typeof m.progress === 'number' ? m.progress : 0.0,
      chapterCount: typeof m.chapterCount === 'number' ? Math.trunc(m.chapterCount) : 0,
      specialPanelKind: bubbleEnumByName(SPECIAL_PANEL_KIND_VALUES, m.specialPanelKind),
      lastUsedAt: typeof m.lastUsedAt === 'number' ? Math.trunc(m.lastUsedAt) : 0,
      dormant: typeof m.dormant === 'boolean' ? m.dormant : false,
      backgroundLoading: typeof m.backgroundLoading === 'boolean' ? m.backgroundLoading : false,
      pinnedAsBubble: typeof m.pinnedAsBubble === 'boolean' ? m.pinnedAsBubble : true,
      preferredWindowMode:
        bubbleEnumByName(WORKSPACE_WINDOW_MODE_VALUES, m.preferredWindowMode) ?? WorkspaceWindowMode.fullscreen,
      localDetailStack: stack,
      metadata,
    });
  }

  copyWith(patch: WorkspaceBubbleItemPatch): WorkspaceBubbleItem {
    return new WorkspaceBubbleItem({
      workspaceId: this.workspaceId,
      displayTitle: patch.displayTitle ?? this.displayTitle,
      kind: this.kind,
      customKind: patch.customKind !== undefined ? patch.customKind : this.customKind,
      artistId: patch.artistId ?? this.artistId,
      avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : this.avatarUrl,
      itemCount: patch.itemCount ?? this.itemCount,
      progress: patch.progress ?? this.progress,
      chapterCount: patch.chapterCount ?? this.chapterCount,
      specialPanelKind: patch.specialPanelKind !== undefined ? patch.specialPanelKind : this.specialPanelKind,
      lastUsedAt: patch.lastUsedAt ?? this.lastUsedAt,
      dormant: patch.dormant ?? this.dormant,
      backgroundLoading: patch.backgroundLoading ?? this.backgroundLoading,
      pinnedAsBubble: patch.pinnedAsBubble ?? this.pinnedAsBubble,
      preferredWindowMode: patch.preferredWindowMode ?? this.preferredWindowMode,
      localDetailStack: patch.localDetailStack ?? this.localDetailStack,
      metadata: patch.metadata ?? this.metadata,
    });
  }
}

function workspaceInstanceGroup(item: WorkspaceBubbleItem): string | null {
  switch (item.kind) {
    case WorkspaceBubbleKind.artist:
      return item.artistId.length === 0 ? null : `artist:${item.artistId}`;
    case WorkspaceBubbleKind.specialPanel:
      return `panel:${item.specialPanelKind ?? item.workspaceId}`;
    case WorkspaceBubbleKind.custom:
      return `custom:${item.customKind ?? item.workspaceId}`;
    case WorkspaceBubbleKind.novel:
      return 'novel';
    case WorkspaceBubbleKind.novelSeries:
      return 'novelSeries';
    case WorkspaceBubbleKind.manga:
      return 'manga';
  }
}

export function workspaceInstanceOrdinal(item: WorkspaceBubbleItem, all: Iterable<WorkspaceBubbleItem>): number | null {
  const group = workspaceInstanceGroup(item);
  if (group === null) return null;
  const peers: WorkspaceBubbleItem[] = [];
  for (const ws of all) {
    if (workspaceInstanceGroup(ws) === group) peers.push(ws);
  }
  if (peers.length < 2) return null;
  const index = peers.findIndex((w) => w.workspaceId === item.workspaceId);
  return index < 0 ? null : index + 1;
}

// ---- mobile_bubble_placement_policy.dart ----

export enum MobileBubblePlacement {
  inTopBar = 'IN_TOP_BAR',
  inBottomDock = 'IN_BOTTOM_DOCK',
  floatingAboveDock = 'FLOATING_ABOVE_DOCK',
}

export function mobileBubblePlacementFromSetting(raw?: string | null): MobileBubblePlacement {
  const normalized = (raw ?? '').trim().toUpperCase();
  if (normalized === 'IN_TOP_BAR' || normalized === 'TOP_BAR' || normalized === 'TOPBAR') {
    return MobileBubblePlacement.inTopBar;
  }
  if (normalized === 'IN_BOTTOM_DOCK' || normalized === 'BOTTOM_DOCK' || normalized === 'DOCK') {
    return MobileBubblePlacement.inBottomDock;
  }
  return MobileBubblePlacement.floatingAboveDock;
}

export class MobileBubblePlacementDecision {
  readonly showInTopBar: boolean;
  readonly showInBottomDock: boolean;
  readonly showFloatingCapsule: boolean;
  readonly hideBottomDock: boolean;
  readonly showQuickReviewBottomBarBubble: boolean;
  readonly topBarHandlesExpandedBubble: boolean;

  constructor(init: {
    showInTopBar: boolean;
    showInBottomDock: boolean;
    showFloatingCapsule: boolean;
    hideBottomDock: boolean;
    showQuickReviewBottomBarBubble: boolean;
    topBarHandlesExpandedBubble?: boolean;
  }) {
    this.showInTopBar = init.showInTopBar;
    this.showInBottomDock = init.showInBottomDock;
    this.showFloatingCapsule = init.showFloatingCapsule;
    this.hideBottomDock = init.hideBottomDock;
    this.showQuickReviewBottomBarBubble = init.showQuickReviewBottomBarBubble;
    this.topBarHandlesExpandedBubble = init.topBarHandlesExpandedBubble ?? false;
  }

  get activeHostCount(): number {
    return (this.showInTopBar ? 1 : 0) + (this.showInBottomDock ? 1 : 0) + (this.showFloatingCapsule ? 1 : 0);
  }
}

export function resolveMobileBubblePlacement(params: {
  isPhone: boolean;
  hasWorkspaces: boolean;
  placement: MobileBubblePlacement;
  barState: BubbleBarVisualState;
  topBarCollapsed?: boolean;
  workspaceBubblesInBottomDock?: boolean;
  isWorkspaceFocused?: boolean;
}): MobileBubblePlacementDecision {
  const {
    isPhone,
    hasWorkspaces,
    placement,
    barState,
    topBarCollapsed = false,
    workspaceBubblesInBottomDock = false,
    isWorkspaceFocused = false,
  } = params;
  if (!hasWorkspaces) {
    return new MobileBubblePlacementDecision({
      showInTopBar: false,
      showInBottomDock: false,
      showFloatingCapsule: false,
      hideBottomDock: false,
      showQuickReviewBottomBarBubble: false,
      topBarHandlesExpandedBubble: false,
    });
  }
  const hideBottomDock =
    barState === BubbleBarVisualState.expanded &&
    (!isPhone || placement !== MobileBubblePlacement.inTopBar || topBarCollapsed);
  if (!isPhone) {
    return new MobileBubblePlacementDecision({
      showInTopBar: false,
      showInBottomDock: workspaceBubblesInBottomDock,
      showFloatingCapsule: !workspaceBubblesInBottomDock,
      hideBottomDock,
      showQuickReviewBottomBarBubble: workspaceBubblesInBottomDock,
      topBarHandlesExpandedBubble: false,
    });
  }
  const effectiveInTopBar = placement === MobileBubblePlacement.inTopBar && !topBarCollapsed;
  const effectiveInBottomDock = placement === MobileBubblePlacement.inBottomDock;
  const effectiveFloating =
    placement === MobileBubblePlacement.floatingAboveDock ||
    (placement === MobileBubblePlacement.inTopBar && topBarCollapsed);
  const topBarHandles = effectiveInTopBar && !effectiveFloating && !isWorkspaceFocused;
  return new MobileBubblePlacementDecision({
    showInTopBar: effectiveInTopBar,
    showInBottomDock: effectiveInBottomDock,
    showFloatingCapsule: effectiveFloating,
    hideBottomDock,
    showQuickReviewBottomBarBubble: placement !== MobileBubblePlacement.inTopBar,
    topBarHandlesExpandedBubble: topBarHandles,
  });
}

// ---- workspace_retention_policy.dart ----

export const defaultWorkspaceBaseBytes = 2 * 1024 * 1024;
export const defaultMaxRetainedCacheBytes = 64 * 1024 * 1024;
export const defaultHighMemoryRatio = 0.80;
export const defaultHighMemoryLiveCount = 3;
export const defaultCriticalMemoryRatio = 0.90;
export const defaultCriticalMemoryLiveCount = 1;

export class WorkspaceMemorySnapshot {
  readonly usedBytes: number;
  readonly maxBytes: number;

  constructor(params: { usedBytes: number; maxBytes: number }) {
    this.usedBytes = params.usedBytes;
    this.maxBytes = params.maxBytes;
  }

  get usageRatio(): number {
    return this.maxBytes > 0 ? Math.min(1.0, Math.max(0.0, this.usedBytes / this.maxBytes)) : 0.0;
  }

  toJson(): { usedBytes: number; maxBytes: number } {
    return { usedBytes: this.usedBytes, maxBytes: this.maxBytes };
  }
}

export class WorkspaceResourceUsage {
  readonly estimatedBytes: number;
  readonly itemCount: number;
  readonly isLoading: boolean;

  constructor(params: { estimatedBytes?: number; itemCount?: number; isLoading?: boolean } = {}) {
    this.estimatedBytes = params.estimatedBytes ?? defaultWorkspaceBaseBytes;
    this.itemCount = params.itemCount ?? 0;
    this.isLoading = params.isLoading ?? false;
  }
}

export class WorkspaceRetentionConfig {
  readonly maxLiveWorkspaces: number;
  readonly maxRetainedCacheBytes: number;
  readonly highMemoryUsageRatio: number;
  readonly highMemoryTargetLiveCount: number;
  readonly criticalMemoryUsageRatio: number;
  readonly criticalMemoryTargetLiveCount: number;

  constructor(params: {
    maxLiveWorkspaces?: number;
    maxRetainedCacheBytes?: number;
    highMemoryUsageRatio?: number;
    highMemoryTargetLiveCount?: number;
    criticalMemoryUsageRatio?: number;
    criticalMemoryTargetLiveCount?: number;
  } = {}) {
    this.maxLiveWorkspaces = params.maxLiveWorkspaces ?? 6;
    this.maxRetainedCacheBytes = params.maxRetainedCacheBytes ?? defaultMaxRetainedCacheBytes;
    this.highMemoryUsageRatio = params.highMemoryUsageRatio ?? defaultHighMemoryRatio;
    this.highMemoryTargetLiveCount = params.highMemoryTargetLiveCount ?? defaultHighMemoryLiveCount;
    this.criticalMemoryUsageRatio = params.criticalMemoryUsageRatio ?? defaultCriticalMemoryRatio;
    this.criticalMemoryTargetLiveCount = params.criticalMemoryTargetLiveCount ?? defaultCriticalMemoryLiveCount;
  }

  toJson(): Record<string, number> {
    return {
      maxLiveWorkspaces: this.maxLiveWorkspaces,
      maxRetainedCacheBytes: this.maxRetainedCacheBytes,
      highMemoryUsageRatio: this.highMemoryUsageRatio,
      highMemoryTargetLiveCount: this.highMemoryTargetLiveCount,
      criticalMemoryUsageRatio: this.criticalMemoryUsageRatio,
      criticalMemoryTargetLiveCount: this.criticalMemoryTargetLiveCount,
    };
  }
}

export function estimateArtistWorkspaceBytes(params: {
  worksCount: number;
  bookmarksCount: number;
  artworkTabsCount: number;
}): number {
  return (
    defaultWorkspaceBaseBytes +
    (Math.max(0, params.worksCount) + Math.max(0, params.bookmarksCount)) * 48 * 1024 +
    Math.max(0, params.artworkTabsCount) * 512 * 1024
  );
}

export function estimateNovelWorkspaceBytes(params: { textChars: number; imageCount: number }): number {
  return (
    defaultWorkspaceBaseBytes +
    Math.max(0, params.textChars) * 6 +
    Math.max(0, params.imageCount) * 256 * 1024
  );
}

export function estimateSpecialPanelBytes(params: { itemCount: number; hasDetailOpen: boolean }): number {
  const detailBytes = params.hasDetailOpen ? 512 * 1024 : 0;
  return Math.min(defaultWorkspaceBaseBytes + Math.max(0, params.itemCount) * 48 * 1024 + detailBytes, 16 * 1024 * 1024);
}

export function computeDormantWorkspaceIds(params: {
  workspaces: readonly WorkspaceBubbleItem[];
  protectedWorkspaceId: string | null;
  usageById: ReadonlyMap<string, WorkspaceResourceUsage>;
  memorySnapshot: WorkspaceMemorySnapshot | null;
  config?: WorkspaceRetentionConfig;
}): Set<string> {
  const { workspaces, protectedWorkspaceId, usageById, memorySnapshot, config = new WorkspaceRetentionConfig() } = params;
  if (workspaces.length === 0) return new Set<string>();
  const dormantIds = new Set<string>();
  const live: WorkspaceBubbleItem[] = [];
  for (const ws of workspaces) {
    if (ws.dormant) dormantIds.add(ws.workspaceId);
    else live.push(ws);
  }
  if (live.length <= 1) return dormantIds;

  const ratio = memorySnapshot?.usageRatio ?? 0.0;
  const isCriticalMemory = memorySnapshot !== null && ratio >= config.criticalMemoryUsageRatio;
  const isHighMemory = memorySnapshot !== null && ratio >= config.highMemoryUsageRatio;
  const targetLiveCount = Math.max(
    1,
    isCriticalMemory
      ? config.criticalMemoryTargetLiveCount
      : isHighMemory
        ? config.highMemoryTargetLiveCount
        : config.maxLiveWorkspaces,
  );
  const wsBytes = (ws: WorkspaceBubbleItem): number => usageById.get(ws.workspaceId)?.estimatedBytes ?? defaultWorkspaceBaseBytes;
  let totalBytes = live.reduce((sum, ws) => sum + wsBytes(ws), 0);
  if (live.length <= targetLiveCount && totalBytes <= config.maxRetainedCacheBytes) return dormantIds;

  const candidates = live.filter((ws) => ws.workspaceId !== protectedWorkspaceId);
  candidates.sort((a, b) => {
    if (!isCriticalMemory) {
      const aLoading = (usageById.get(a.workspaceId)?.isLoading ?? false) || a.backgroundLoading;
      const bLoading = (usageById.get(b.workspaceId)?.isLoading ?? false) || b.backgroundLoading;
      if (aLoading !== bLoading) return aLoading ? 1 : -1;
      const aSpecial = a.kind === WorkspaceBubbleKind.specialPanel;
      const bSpecial = b.kind === WorkspaceBubbleKind.specialPanel;
      if (aSpecial !== bSpecial) return aSpecial ? 1 : -1;
    }
    return a.lastUsedAt - b.lastUsedAt;
  });

  for (const candidate of candidates) {
    const overCount = live.length > targetLiveCount;
    const overBudget = totalBytes > config.maxRetainedCacheBytes && live.length > 1;
    if (!overCount && !overBudget) break;
    const rmIdx = live.indexOf(candidate);
    if (rmIdx >= 0) live.splice(rmIdx, 1);
    totalBytes -= wsBytes(candidate);
    dormantIds.add(candidate.workspaceId);
  }
  return dormantIds;
}

// ---- bubble_controller.dart (+ bubble_controller_fallback.dart) ----

export class WorkspaceBubbleController {
  static readonly maxVisibleExpanded = 5;
  static readonly maxVisibleCollapsed = 2;
  static readonly lruActiveLimit = 6;

  readonly retentionConfig: WorkspaceRetentionConfig;
  readonly memorySnapshotProvider?: () => WorkspaceMemorySnapshot | null;

  private readonly _workspaces: WorkspaceBubbleItem[] = [];
  private readonly _focusStack: string[] = [];
  private readonly _usageById = new Map<string, WorkspaceResourceUsage>();
  private readonly _listeners = new Set<() => void>();
  private _seq = 1;
  private _tick = 1;
  private _selectedWorkspaceId: string | null = null;
  private _windowMode: WorkspaceWindowMode = WorkspaceWindowMode.collapsed;
  private _singleBubbleWindowMode: WorkspaceWindowMode = WorkspaceWindowMode.fullscreen;
  private _barState: BubbleBarVisualState = BubbleBarVisualState.collapsed;
  private _overflowOpen = false;
  private _lastWakeupMessage: string | null = null;
  private _persistDebounce: ReturnType<typeof setTimeout> | null = null;
  private _persistenceFilePath: string | null = null;
  private _restoreOnStartup = true;
  private _suppressAutoPersist = false;

  constructor(params: {
    initialWorkspaces?: readonly WorkspaceBubbleItem[];
    initialSelectedId?: string | null;
    retentionConfig?: WorkspaceRetentionConfig;
    memorySnapshotProvider?: () => WorkspaceMemorySnapshot | null;
  } = {}) {
    this.retentionConfig = params.retentionConfig ?? new WorkspaceRetentionConfig();
    this.memorySnapshotProvider = params.memorySnapshotProvider;
    const initial = params.initialWorkspaces ?? [];
    this._workspaces.push(...initial);
    this._seq = this._workspaces.length + 1;
    let maxUsed = 0;
    for (const ws of this._workspaces) if (ws.lastUsedAt > maxUsed) maxUsed = ws.lastUsedAt;
    this._tick = maxUsed + 1;
    const initialSelectedId = params.initialSelectedId ?? null;
    if (initialSelectedId && this._workspaces.some((w) => w.workspaceId === initialSelectedId)) {
      this._selectedWorkspaceId = initialSelectedId;
      this._focusStack.push(initialSelectedId);
      const target = this._workspaces.find((w) => w.workspaceId === initialSelectedId)!;
      this._windowMode = target.preferredWindowMode === WorkspaceWindowMode.collapsed
        ? WorkspaceWindowMode.fullscreen
        : target.preferredWindowMode;
    }
  }

  get isRustBackendActive(): boolean { return false; }
  get persistenceFilePath(): string | null { return this._persistenceFilePath; }
  get restoreOnStartup(): boolean { return this._restoreOnStartup; }
  get workspaces(): readonly WorkspaceBubbleItem[] { return Object.freeze([...this._workspaces]); }
  get focusStack(): readonly string[] { return Object.freeze([...this._focusStack]); }
  get barState(): BubbleBarVisualState { return this._barState; }
  get windowMode(): WorkspaceWindowMode { return this._windowMode; }
  get singleBubbleWindowMode(): WorkspaceWindowMode { return this._singleBubbleWindowMode; }
  get overflowOpen(): boolean { return this._overflowOpen; }
  get lastWakeupMessage(): string | null { return this._lastWakeupMessage; }
  get lastTick(): number { return this._tick; }
  get selectedWorkspaceId(): string | null {
    const tail = this._focusStack.length === 0 ? null : this._focusStack[this._focusStack.length - 1];
    return this._windowMode === WorkspaceWindowMode.collapsed ? tail : (this._selectedWorkspaceId ?? tail);
  }
  get activeWorkspace(): WorkspaceBubbleItem | null {
    const id = this.selectedWorkspaceId;
    return id === null ? null : (this._workspaces.find((w) => w.workspaceId === id) ?? null);
  }
  get isWorkspaceFocused(): boolean { return this._windowMode !== WorkspaceWindowMode.collapsed && this.selectedWorkspaceId !== null; }

  addListener(listener: () => void): void { this._listeners.add(listener); }
  removeListener(listener: () => void): void { this._listeners.delete(listener); }
  notifyListeners(): void {
    if (!this._suppressAutoPersist) this.schedulePersist();
    for (const listener of this._listeners) listener();
  }

  visibleCollapsedBubbles(): WorkspaceBubbleItem[] { return this._workspaces.slice(0, WorkspaceBubbleController.maxVisibleCollapsed); }
  visibleExpandedBubbles(): WorkspaceBubbleItem[] { return this._workspaces.slice(0, WorkspaceBubbleController.maxVisibleExpanded); }
  overflowWorkspaces(): WorkspaceBubbleItem[] {
    return this._workspaces.length > WorkspaceBubbleController.maxVisibleExpanded
      ? this._workspaces.slice(WorkspaceBubbleController.maxVisibleExpanded)
      : [];
  }

  dispose(): void {
    const hadPending = this._persistDebounce !== null;
    if (this._persistDebounce !== null) { clearTimeout(this._persistDebounce); this._persistDebounce = null; }
    if (hadPending && this._restoreOnStartup && this._persistenceFilePath !== null) this.saveToFileNow();
    this._listeners.clear();
  }

  configurePersistence(params: { filePath: string | null; restoreOnStartup: boolean; loadImmediately?: boolean; collapseWindowOnRestore?: boolean }): void {
    this._persistenceFilePath = params.filePath;
    this._restoreOnStartup = params.restoreOnStartup;
    if (!params.restoreOnStartup) {
      if (this._persistDebounce !== null) { clearTimeout(this._persistDebounce); this._persistDebounce = null; }
    } else if (params.loadImmediately && params.filePath !== null) {
      this.loadFromFile(params.filePath, { restoreEnabled: true, collapseWindowOnRestore: params.collapseWindowOnRestore ?? true });
    }
  }

  setRestoreOnStartup(enabled: boolean, options: { clearFileWhenDisabled?: boolean } = {}): void {
    const changed = this._restoreOnStartup !== enabled;
    this._restoreOnStartup = enabled;
    if (enabled) {
      if (changed) this.schedulePersist();
    } else {
      if (this._persistDebounce !== null) { clearTimeout(this._persistDebounce); this._persistDebounce = null; }
      if (options.clearFileWhenDisabled && this._persistenceFilePath !== null) this.clearPersistedFile();
    }
    if (changed) this.notifyListeners();
  }

  loadFromFile(_path: string, options: { restoreEnabled?: boolean; collapseWindowOnRestore?: boolean } = {}): boolean {
    return (options.restoreEnabled ?? this._restoreOnStartup) ? false : false;
  }
  saveToFileNow(_pathOverride?: string): boolean { return false; }
  clearPersistedFile(_pathOverride?: string): boolean { return false; }

  schedulePersist(delayMs = 250): void {
    if (this._persistenceFilePath === null || !this._restoreOnStartup || this._suppressAutoPersist) return;
    if (this._persistDebounce !== null) clearTimeout(this._persistDebounce);
    this._persistDebounce = setTimeout(() => { this._persistDebounce = null; this.saveToFileNow(); }, delayMs);
  }

  private _activeFocusWindowMode(preferred?: WorkspaceWindowMode | null): WorkspaceWindowMode {
    if (preferred != null && preferred !== WorkspaceWindowMode.collapsed) return preferred;
    return this._windowMode === WorkspaceWindowMode.floating ? WorkspaceWindowMode.floating : WorkspaceWindowMode.fullscreen;
  }

  private _recordSelection(workspaceId: string): void {
    if (!this.isWorkspaceFocused) {
      this._focusStack.length = 0;
    } else if (this._selectedWorkspaceId !== null) {
      const prevIdx = this._focusStack.indexOf(this._selectedWorkspaceId);
      if (prevIdx >= 0) this._focusStack.splice(prevIdx, 1);
      this._focusStack.push(this._selectedWorkspaceId);
    }
    const idx = this._focusStack.indexOf(workspaceId);
    if (idx >= 0) this._focusStack.splice(idx, 1);
    this._focusStack.push(workspaceId);
  }

  private _recomputeLruDormancy(protectedId?: string | null, snapshotOverride?: WorkspaceMemorySnapshot | null): number {
    const dormantIds = computeDormantWorkspaceIds({
      workspaces: this._workspaces,
      protectedWorkspaceId: protectedId !== undefined ? protectedId : this._selectedWorkspaceId,
      usageById: this._usageById,
      memorySnapshot: snapshotOverride ?? (this.memorySnapshotProvider?.() ?? null),
      config: this.retentionConfig,
    });
    let recycled = 0;
    for (let i = 0; i < this._workspaces.length; i++) {
      const ws = this._workspaces[i];
      const shouldDormant = dormantIds.has(ws.workspaceId);
      if (ws.dormant !== shouldDormant) {
        if (shouldDormant) { this._usageById.delete(ws.workspaceId); recycled++; }
        this._workspaces[i] = ws.copyWith({ dormant: shouldDormant, backgroundLoading: shouldDormant ? false : ws.backgroundLoading });
      }
    }
    return recycled;
  }

  private _wakeInBackground(workspaceId: string): void {
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx < 0) return;
    this._workspaces[idx] = this._workspaces[idx].copyWith({ lastUsedAt: ++this._tick, dormant: false });
    this._recomputeLruDormancy(this._selectedWorkspaceId ?? workspaceId);
    this.notifyListeners();
  }

  private _applySingleBubbleWindowMode(previousLen: number): void {
    if (previousLen <= 1 || this._workspaces.length !== 1 || !this.isWorkspaceFocused || this._selectedWorkspaceId === null) return;
    const mode = this._singleBubbleWindowMode;
    this._windowMode = mode;
    const idx = this._workspaces.findIndex((w) => w.workspaceId === this._selectedWorkspaceId);
    if (idx >= 0) this._workspaces[idx] = this._workspaces[idx].copyWith({ preferredWindowMode: mode });
  }

  private _focusCreatedOrUpdated(id: string, targetMode: WorkspaceWindowMode, focus: boolean): WorkspaceBubbleItem {
    if (focus) {
      this._recordSelection(id);
      this._selectedWorkspaceId = id;
      this._windowMode = targetMode;
      this._barState = BubbleBarVisualState.collapsed;
      this._overflowOpen = false;
    }
    this._recomputeLruDormancy(focus ? id : this._selectedWorkspaceId);
    this.notifyListeners();
    return this._workspaces.find((w) => w.workspaceId === id)!;
  }

  openArtist(params: { artistId: string; artistName: string; avatarUrl?: string; forceNew?: boolean; focus?: boolean; initialWindowMode?: WorkspaceWindowMode }): WorkspaceBubbleItem {
    const { artistId, artistName, avatarUrl = '', forceNew = false, focus = true, initialWindowMode } = params;
    const targetMode = this._activeFocusWindowMode(initialWindowMode);
    if (!forceNew) {
      const idx = this._workspaces.findIndex((w) => w.kind === WorkspaceBubbleKind.artist && w.artistId === artistId);
      if (idx >= 0) {
        if (initialWindowMode && initialWindowMode !== WorkspaceWindowMode.collapsed) {
          this._workspaces[idx] = this._workspaces[idx].copyWith({ preferredWindowMode: initialWindowMode });
        }
        const existingId = this._workspaces[idx].workspaceId;
        if (focus) { this._selectInternal(existingId, targetMode, true, true); return this.activeWorkspace ?? this._workspaces[idx]; }
        this._wakeInBackground(existingId);
        return this._workspaces.find((w) => w.workspaceId === existingId)!;
      }
    }
    const id = `ws-${this._seq++}`;
    this._workspaces.unshift(new WorkspaceBubbleItem({ workspaceId: id, displayTitle: artistName || `画师 #${artistId}`, kind: WorkspaceBubbleKind.artist, artistId, avatarUrl: avatarUrl || null, lastUsedAt: ++this._tick, preferredWindowMode: targetMode }));
    return this._focusCreatedOrUpdated(id, targetMode, focus);
  }

  openNovel(params: { workspaceId: string; novelTitle: string; coverUrl?: string; progress?: number; focus?: boolean; initialWindowMode?: WorkspaceWindowMode; pinnedAsBubble?: boolean }): WorkspaceBubbleItem {
    const { workspaceId, novelTitle, coverUrl = '', progress = 0.0, focus = true, initialWindowMode, pinnedAsBubble = false } = params;
    const targetMode = this._activeFocusWindowMode(initialWindowMode);
    const idx = this._workspaces.findIndex((w) => w.kind === WorkspaceBubbleKind.novel && w.workspaceId === workspaceId);
    if (idx >= 0) {
      let updated = this._workspaces[idx];
      if (initialWindowMode && initialWindowMode !== WorkspaceWindowMode.collapsed) updated = updated.copyWith({ preferredWindowMode: initialWindowMode });
      if (pinnedAsBubble && !updated.pinnedAsBubble) updated = updated.copyWith({ pinnedAsBubble: true });
      this._workspaces[idx] = updated;
      if (focus) { this._selectInternal(workspaceId, targetMode, true, true); return this.activeWorkspace ?? this._workspaces[idx]; }
      this._wakeInBackground(workspaceId);
      return this._workspaces.find((w) => w.workspaceId === workspaceId)!;
    }
    this._workspaces.unshift(new WorkspaceBubbleItem({ workspaceId, displayTitle: novelTitle || '本地小说', kind: WorkspaceBubbleKind.novel, avatarUrl: coverUrl || null, progress: Math.min(1, Math.max(0, progress)), lastUsedAt: ++this._tick, pinnedAsBubble: pinnedAsBubble || !focus, preferredWindowMode: targetMode }));
    return this._focusCreatedOrUpdated(workspaceId, targetMode, focus);
  }

  openNovelSeries(params: { seriesId: string; seriesTitle: string; coverUrl?: string; chapterCount?: number; focus?: boolean; initialWindowMode?: WorkspaceWindowMode }): WorkspaceBubbleItem {
    const { seriesId, seriesTitle, coverUrl = '', chapterCount = 0, focus = true, initialWindowMode = WorkspaceWindowMode.fullscreen } = params;
    const targetMode = initialWindowMode === WorkspaceWindowMode.collapsed ? WorkspaceWindowMode.fullscreen : initialWindowMode;
    const wsId = `series:${seriesId}`;
    const idx = this._workspaces.findIndex((w) => w.workspaceId === wsId);
    if (idx >= 0) {
      const cur = this._workspaces[idx];
      this._workspaces[idx] = cur.copyWith({ displayTitle: seriesTitle || cur.displayTitle, avatarUrl: coverUrl || cur.avatarUrl, chapterCount: chapterCount > 0 ? chapterCount : cur.chapterCount, preferredWindowMode: targetMode });
      if (focus) { this._selectInternal(wsId, targetMode, true, true); return this.activeWorkspace ?? this._workspaces[idx]; }
      this._wakeInBackground(wsId);
      return this._workspaces.find((w) => w.workspaceId === wsId)!;
    }
    this._workspaces.unshift(new WorkspaceBubbleItem({ workspaceId: wsId, displayTitle: seriesTitle || `小说系列 #${seriesId}`, kind: WorkspaceBubbleKind.novelSeries, avatarUrl: coverUrl || null, chapterCount, lastUsedAt: ++this._tick, preferredWindowMode: targetMode }));
    return this._focusCreatedOrUpdated(wsId, targetMode, focus);
  }

  openSpecialPanel(panelKind: SpecialPanelKind, options: { singleInstance?: boolean; focus?: boolean; initialWindowMode?: WorkspaceWindowMode } = {}): WorkspaceBubbleItem {
    const { singleInstance = true, focus = true, initialWindowMode } = options;
    const targetMode = this._activeFocusWindowMode(initialWindowMode);
    if (singleInstance) {
      const idx = this._workspaces.findIndex((w) => w.kind === WorkspaceBubbleKind.specialPanel && w.specialPanelKind === panelKind);
      if (idx >= 0) {
        if (initialWindowMode && initialWindowMode !== WorkspaceWindowMode.collapsed) this._workspaces[idx] = this._workspaces[idx].copyWith({ preferredWindowMode: initialWindowMode });
        const existingId = this._workspaces[idx].workspaceId;
        if (focus) { this._selectInternal(existingId, targetMode, true, true); return this.activeWorkspace ?? this._workspaces[idx]; }
        this._wakeInBackground(existingId);
        return this._workspaces.find((w) => w.workspaceId === existingId)!;
      }
    }
    const id = `ws-${this._seq++}`;
    this._workspaces.unshift(new WorkspaceBubbleItem({ workspaceId: id, displayTitle: SPECIAL_PANEL_META[panelKind].title, kind: WorkspaceBubbleKind.specialPanel, specialPanelKind: panelKind, lastUsedAt: ++this._tick, preferredWindowMode: targetMode }));
    return this._focusCreatedOrUpdated(id, targetMode, focus);
  }

  openCustomWorkspace(params: Omit<WorkspaceBubbleItemInit, 'kind' | 'lastUsedAt' | 'dormant' | 'backgroundLoading' | 'localDetailStack' | 'specialPanelKind'> & { kind?: WorkspaceBubbleKind; focus?: boolean }): WorkspaceBubbleItem {
    const item = new WorkspaceBubbleItem({ ...params, kind: params.kind ?? WorkspaceBubbleKind.custom });
    this.openOrFocus(item, { focus: params.focus ?? true });
    return this._workspaces.find((w) => w.workspaceId === item.workspaceId) ?? item;
  }

  openOrFocus(item: WorkspaceBubbleItem, options: { focus?: boolean } = {}): void {
    const focus = options.focus ?? true;
    const now = ++this._tick;
    const targetMode = this._activeFocusWindowMode(item.preferredWindowMode);
    const existingIdx = this._workspaces.findIndex((w) => w.workspaceId === item.workspaceId);
    if (existingIdx >= 0) {
      const prev = this._workspaces[existingIdx];
      this._workspaces[existingIdx] = item.copyWith({ pinnedAsBubble: prev.pinnedAsBubble || item.pinnedAsBubble, localDetailStack: item.localDetailStack.length === 0 ? prev.localDetailStack : item.localDetailStack, lastUsedAt: now, dormant: false, preferredWindowMode: targetMode });
    } else {
      this._workspaces.unshift(item.copyWith({ lastUsedAt: now, preferredWindowMode: targetMode }));
    }
    this._focusCreatedOrUpdated(item.workspaceId, targetMode, focus);
  }

  private _selectInternal(workspaceId: string, mode: WorkspaceWindowMode | undefined, collapseBar: boolean, recordCurrentInBackStack: boolean): void {
    const index = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (index < 0) return;
    const current = this._workspaces[index];
    const wasDormant = current.dormant;
    this._workspaces[index] = current.copyWith({ lastUsedAt: ++this._tick, dormant: false });
    if (recordCurrentInBackStack) this._recordSelection(workspaceId);
    else { const fi = this._focusStack.indexOf(workspaceId); if (fi >= 0) this._focusStack.splice(fi, 1); this._focusStack.push(workspaceId); }
    this._selectedWorkspaceId = workspaceId;
    this._windowMode = this._activeFocusWindowMode(mode);
    this._workspaces[index] = this._workspaces[index].copyWith({ preferredWindowMode: this._windowMode });
    this._overflowOpen = false;
    if (collapseBar) this._barState = BubbleBarVisualState.collapsed;
    this._recomputeLruDormancy();
    this._lastWakeupMessage = wasDormant ? `已从后台休眠恢复 ${current.displayTitle}` : null;
    this.notifyListeners();
  }

  selectWorkspace(workspaceId: string, options: { collapseBar?: boolean; recordCurrentInBackStack?: boolean } = {}): void {
    this._selectInternal(workspaceId, undefined, options.collapseBar ?? false, options.recordCurrentInBackStack ?? true);
  }

  swipeCycleWorkspace(step: number): boolean {
    if (this._workspaces.length === 0) return false;
    if (this._workspaces.length === 1) {
      if (this.isWorkspaceFocused) this.collapseToFeed();
      else this.selectWorkspace(this._workspaces[0].workspaceId, { collapseBar: true });
      return true;
    }
    const curIdx = this._workspaces.findIndex((w) => w.workspaceId === this.selectedWorkspaceId);
    const nextIdx = ((curIdx < 0 ? 0 : curIdx) + (step >= 0 ? 1 : -1) + this._workspaces.length) % this._workspaces.length;
    this.selectWorkspace(this._workspaces[nextIdx].workspaceId, { collapseBar: true });
    return true;
  }

  setWindowMode(mode: WorkspaceWindowMode): void {
    if (mode === WorkspaceWindowMode.collapsed) { this.collapseToFeed(); return; }
    const targetId = this._selectedWorkspaceId ?? (this._workspaces.length > 0 ? this._workspaces[0].workspaceId : null);
    if (targetId === null) return;
    if (!this.isWorkspaceFocused) this.selectWorkspace(targetId, { collapseBar: true });
    this._windowMode = mode;
    const idx = this._workspaces.findIndex((w) => w.workspaceId === targetId);
    if (idx >= 0) this._workspaces[idx] = this._workspaces[idx].copyWith({ preferredWindowMode: mode });
    this._overflowOpen = false;
    this._barState = BubbleBarVisualState.collapsed;
    this.notifyListeners();
  }

  setSingleBubbleWindowMode(mode: WorkspaceWindowMode): void {
    const normalized = mode === WorkspaceWindowMode.collapsed ? WorkspaceWindowMode.fullscreen : mode;
    if (this._singleBubbleWindowMode === normalized) return;
    this._singleBubbleWindowMode = normalized;
    this.notifyListeners();
  }

  toggleFloatingMode(): void {
    this.setWindowMode(this._windowMode === WorkspaceWindowMode.floating ? WorkspaceWindowMode.fullscreen : WorkspaceWindowMode.floating);
  }

  collapseToFeed(): void {
    this._focusStack.length = 0;
    this._windowMode = WorkspaceWindowMode.collapsed;
    this._overflowOpen = false;
    if (this._barState === BubbleBarVisualState.expanded) this._barState = BubbleBarVisualState.collapsed;
    this.notifyListeners();
  }

  unfocusToMain(): void { this.collapseToFeed(); }

  pinWorkspaceAsBubble(workspaceId: string): void {
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx >= 0 && !this._workspaces[idx].pinnedAsBubble) this._workspaces[idx] = this._workspaces[idx].copyWith({ pinnedAsBubble: true });
    if (this.selectedWorkspaceId === workspaceId && this.isWorkspaceFocused) this.navigateBackInWorkspace();
    else this.notifyListeners();
  }

  openLocalDetail(workspaceId: string, workId: string): void {
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx < 0) return;
    const cur = this._workspaces[idx];
    this._workspaces[idx] = cur.copyWith({ localDetailStack: [...cur.localDetailStack.filter((id) => id !== workId), workId], lastUsedAt: ++this._tick, dormant: false });
    this._recomputeLruDormancy();
    this.notifyListeners();
  }

  popLocalDetail(workspaceId: string): boolean {
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx < 0 || this._workspaces[idx].localDetailStack.length === 0) return false;
    this._workspaces[idx] = this._workspaces[idx].copyWith({ localDetailStack: this._workspaces[idx].localDetailStack.slice(0, -1) });
    this.notifyListeners();
    return true;
  }

  closeAllLocalDetails(workspaceId: string): boolean {
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx < 0 || this._workspaces[idx].localDetailStack.length === 0) return false;
    this._workspaces[idx] = this._workspaces[idx].copyWith({ localDetailStack: [] });
    this.notifyListeners();
    return true;
  }

  navigateBackInWorkspace(): boolean {
    if (!this.isWorkspaceFocused) return false;
    const ws = this.activeWorkspace;
    if (ws && ws.localDetailStack.length > 0) return this.popLocalDetail(ws.workspaceId);
    if (ws && !ws.pinnedAsBubble) { this.dismissWorkspace(ws.workspaceId); return true; }
    for (let i = this._focusStack.length - 1; i >= 0; i--) {
      if (!this._workspaces.some((w) => w.workspaceId === this._focusStack[i])) this._focusStack.splice(i, 1);
    }
    if (ws) { const fi = this._focusStack.indexOf(ws.workspaceId); if (fi >= 0) this._focusStack.splice(fi, 1); }
    if (this._focusStack.length > 0) {
      this._selectInternal(this._focusStack[this._focusStack.length - 1], undefined, true, false);
      return true;
    }
    this.collapseToFeed();
    return true;
  }

  popOneLevel(): boolean { return this.navigateBackInWorkspace(); }

  dismissWorkspace(workspaceId: string): void {
    const previousLen = this._workspaces.length;
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx < 0) return;
    this._workspaces.splice(idx, 1);
    this._usageById.delete(workspaceId);
    for (let i = this._focusStack.length - 1; i >= 0; i--) {
      if (!this._workspaces.some((w) => w.workspaceId === this._focusStack[i])) this._focusStack.splice(i, 1);
    }
    if (this._selectedWorkspaceId === workspaceId) {
      const returnId = this.isWorkspaceFocused && this._focusStack.length > 0 ? this._focusStack[this._focusStack.length - 1] : null;
      if (returnId !== null) {
        this._selectInternal(returnId, undefined, true, false);
        this._applySingleBubbleWindowMode(previousLen);
        return;
      }
      this._selectedWorkspaceId = null;
      this._lastWakeupMessage = null;
      this._focusStack.length = 0;
      this._windowMode = WorkspaceWindowMode.collapsed;
      this._barState = BubbleBarVisualState.collapsed;
    }
    if (this.overflowWorkspaces().length === 0) this._overflowOpen = false;
    this._recomputeLruDormancy();
    this._applySingleBubbleWindowMode(previousLen);
    this.notifyListeners();
  }

  dismissWorkspaces(workspaceIds: Iterable<string>): void { for (const id of [...workspaceIds]) this.dismissWorkspace(id); }
  dismissOtherWorkspaces(keepWorkspaceId: string): void { this.dismissWorkspaces(this._workspaces.filter((w) => w.workspaceId !== keepWorkspaceId).map((w) => w.workspaceId)); }
  dismissWorkspacesBefore(workspaceId: string): void {
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx > 0) this.dismissWorkspaces(this._workspaces.slice(0, idx).map((w) => w.workspaceId));
  }
  dismissWorkspacesAfter(workspaceId: string): void {
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx >= 0 && idx < this._workspaces.length - 1) this.dismissWorkspaces(this._workspaces.slice(idx + 1).map((w) => w.workspaceId));
  }
  dismissDormantWorkspaces(options: { keepWorkspaceId?: string } = {}): void {
    this.dismissWorkspaces(this._workspaces.filter((w) => w.dormant && w.workspaceId !== options.keepWorkspaceId).map((w) => w.workspaceId));
  }
  dismissAllWorkspaces(): void { this.dismissWorkspaces(this._workspaces.map((w) => w.workspaceId)); }

  setBarState(state: BubbleBarVisualState): void {
    if (this._barState === state) return;
    this._barState = state;
    if (state !== BubbleBarVisualState.expanded) this._overflowOpen = false;
    this.notifyListeners();
  }

  toggleBarExpanded(): void {
    this.setBarState(this._barState === BubbleBarVisualState.expanded ? BubbleBarVisualState.collapsed : BubbleBarVisualState.expanded);
  }

  toggleOverflow(): void {
    this._overflowOpen = this.overflowWorkspaces().length > 0 ? !this._overflowOpen : false;
    this.notifyListeners();
  }

  consumeWakeupMessage(): void {
    if (this._lastWakeupMessage === null) return;
    this._lastWakeupMessage = null;
    this.notifyListeners();
  }

  updateWorkspaceMeta(workspaceId: string, patch: { displayTitle?: string; avatarUrl?: string; progress?: number; itemCount?: number; chapterCount?: number }): void {
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx < 0) return;
    this._workspaces[idx] = this._workspaces[idx].copyWith({
      displayTitle: patch.displayTitle ? patch.displayTitle : undefined,
      avatarUrl: patch.avatarUrl ? patch.avatarUrl : undefined,
      progress: patch.progress !== undefined ? Math.min(1, Math.max(0, patch.progress)) : undefined,
      itemCount: patch.itemCount !== undefined ? Math.max(0, patch.itemCount) : undefined,
      chapterCount: patch.chapterCount !== undefined ? Math.max(0, patch.chapterCount) : undefined,
    });
    this.notifyListeners();
  }

  reportWorkspaceUsage(workspaceId: string, params: { estimatedBytes?: number; itemCount?: number; isLoading?: boolean } = {}): void {
    const idx = this._workspaces.findIndex((w) => w.workspaceId === workspaceId);
    if (idx < 0 || this._workspaces[idx].dormant) return;
    const isLoading = params.isLoading ?? false;
    const normalized = new WorkspaceResourceUsage({ estimatedBytes: Math.max(defaultWorkspaceBaseBytes, params.estimatedBytes ?? defaultWorkspaceBaseBytes), itemCount: Math.max(0, params.itemCount ?? 0), isLoading });
    const prev = this._usageById.get(workspaceId);
    this._usageById.set(workspaceId, normalized);
    let changed = false;
    if (this._workspaces[idx].backgroundLoading !== isLoading) { this._workspaces[idx] = this._workspaces[idx].copyWith({ backgroundLoading: isLoading }); changed = true; }
    if (!prev || normalized.estimatedBytes > prev.estimatedBytes) if (this._recomputeLruDormancy() > 0) changed = true;
    if (changed) this.notifyListeners();
  }

  trimUnderMemoryPressure(snapshot?: WorkspaceMemorySnapshot | null): number {
    const recycled = this._recomputeLruDormancy(undefined, snapshot ?? null);
    if (recycled > 0) this.notifyListeners();
    return recycled;
  }

  liveWorkspaceCount(): number { return this._workspaces.filter((w) => !w.dormant).length; }

  estimatedRetainedCacheBytes(): number {
    return this._workspaces.filter((w) => !w.dormant).reduce((sum, ws) => sum + (this._usageById.get(ws.workspaceId)?.estimatedBytes ?? defaultWorkspaceBaseBytes), 0);
  }

  toJson(): Record<string, unknown> {
    return {
      workspaces: this._workspaces.map((ws) => {
        const j = ws.toJson();
        delete j.dormant;
        delete j.backgroundLoading;
        return j;
      }),
      selectedWorkspaceId: this._selectedWorkspaceId,
      focusStack: [...this._focusStack],
      windowMode: this._windowMode,
      barState: this._barState,
    };
  }

  restoreFromJson(json: Record<string, unknown> | null, options: { collapseWindowOnRestore?: boolean } = {}): void {
    const collapse = options.collapseWindowOnRestore ?? false;
    const items: WorkspaceBubbleItem[] = [];
    const seen = new Set<string>();
    if (json && Array.isArray(json.workspaces)) {
      for (const raw of json.workspaces) {
        const parsed = WorkspaceBubbleItem.fromJson(raw);
        if (parsed && !seen.has(parsed.workspaceId)) {
          seen.add(parsed.workspaceId);
          items.push(parsed.copyWith({ dormant: false, backgroundLoading: false }));
        }
      }
    }
    const selected = json && typeof json.selectedWorkspaceId === 'string' && seen.has(json.selectedWorkspaceId) ? json.selectedWorkspaceId : null;
    const focus = json && Array.isArray(json.focusStack) ? json.focusStack.filter((v): v is string => typeof v === 'string' && seen.has(v)) : [];
    this._workspaces.length = 0; this._workspaces.push(...items);
    this._focusStack.length = 0; this._focusStack.push(...focus);
    this._usageById.clear();
    this._selectedWorkspaceId = selected;
    this._windowMode = selected === null || collapse ? WorkspaceWindowMode.collapsed : (bubbleEnumByName(WORKSPACE_WINDOW_MODE_VALUES, json?.windowMode) ?? WorkspaceWindowMode.collapsed);
    this._barState = collapse ? BubbleBarVisualState.collapsed : (bubbleEnumByName(BUBBLE_BAR_VISUAL_STATE_VALUES, json?.barState) ?? BubbleBarVisualState.collapsed);
    this._overflowOpen = false;
    this._lastWakeupMessage = null;
    this._seq = this._workspaces.length + 1;
    let maxUsed = 0;
    for (const ws of this._workspaces) if (ws.lastUsedAt > maxUsed) maxUsed = ws.lastUsedAt;
    this._tick = maxUsed + 1;
    this._recomputeLruDormancy(this._selectedWorkspaceId);
    this.notifyListeners();
  }
}
