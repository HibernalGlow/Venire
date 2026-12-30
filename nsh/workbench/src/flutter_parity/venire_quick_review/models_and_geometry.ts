// 1:1 port of flutter/packages/venire_quick_review/lib/src/
// (quick_review_models.dart, quick_review_undo_entry.dart, stack_review_geometry.dart)

export enum QuickReviewReadState { unread = 'unread', viewed = 'viewed', read = 'read', skipped = 'skipped' }
export const QuickReviewReadStateLabel: Record<QuickReviewReadState, string> = {
  [QuickReviewReadState.unread]: '未读', [QuickReviewReadState.viewed]: '部分已读',
  [QuickReviewReadState.read]: '已读', [QuickReviewReadState.skipped]: '已跳过',
};
export enum QuickReviewLayout { grid = 'grid', focused = 'focused' }
export const QuickReviewLayoutLabel: Record<QuickReviewLayout, string> = {
  [QuickReviewLayout.grid]: '网格总览', [QuickReviewLayout.focused]: '逐件回顾',
};
export enum QuickReviewSource { following = 'following', bookmarks = 'bookmarks', history = 'history', both = 'both' }
export const QuickReviewSourceLabel: Record<QuickReviewSource, string> = {
  [QuickReviewSource.following]: '关注动态', [QuickReviewSource.bookmarks]: '收藏',
  [QuickReviewSource.history]: '浏览历史', [QuickReviewSource.both]: '收藏与历史',
};
export enum QuickReviewMedia { illustrations = 'illustrations', novels = 'novels', both = 'both' }
export const QuickReviewMediaLabel: Record<QuickReviewMedia, string> = {
  [QuickReviewMedia.illustrations]: '仅图片', [QuickReviewMedia.novels]: '仅小说', [QuickReviewMedia.both]: '图片与小说',
};
export enum QuickReviewResetScope { currentBatch = 'currentBatch', account = 'account' }
export enum QuickReviewAction {
  start = 'start', previous = 'previous', next = 'next', previousBatch = 'previousBatch',
  nextBatch = 'nextBatch', completeBatch = 'completeBatch', open = 'open', read = 'read',
  skip = 'skip', undo = 'undo', clear = 'clear', loadImages = 'loadImages',
}

export function parseReviewSize(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

const READ_STATE_VALUES = Object.values(QuickReviewReadState) as readonly QuickReviewReadState[];
const LAYOUT_VALUES = Object.values(QuickReviewLayout) as readonly QuickReviewLayout[];
const SOURCE_VALUES = Object.values(QuickReviewSource) as readonly QuickReviewSource[];
const MEDIA_VALUES = Object.values(QuickReviewMedia) as readonly QuickReviewMedia[];
const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const toInt = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : null);
const parseEnum = <T extends string>(values: readonly T[], raw: unknown, fallback: T): T =>
  typeof raw === 'string' && (values as readonly string[]).includes(raw) ? (raw as T) : fallback;

export interface QuickReviewPreferencesInit {
  layout?: QuickReviewLayout; source?: QuickReviewSource; batchSize?: number;
  filterRead?: boolean; includePartialImages?: boolean; media?: QuickReviewMedia; openDetailOnImageTap?: boolean;
}

export class QuickReviewPreferences {
  readonly layout: QuickReviewLayout;
  readonly source: QuickReviewSource;
  readonly batchSize: number;
  readonly filterRead: boolean;
  readonly includePartialImages: boolean;
  readonly media: QuickReviewMedia;
  readonly openDetailOnImageTap: boolean;

  constructor(init: QuickReviewPreferencesInit = {}) {
    this.layout = init.layout ?? QuickReviewLayout.grid;
    this.source = init.source ?? QuickReviewSource.following;
    this.batchSize = init.batchSize ?? 100;
    this.filterRead = init.filterRead ?? true;
    this.includePartialImages = init.includePartialImages ?? true;
    this.media = init.media ?? QuickReviewMedia.illustrations;
    this.openDetailOnImageTap = init.openDetailOnImageTap ?? true;
  }

  get limit(): number { return this.batchSize === 0 ? 0x7fffffff : this.batchSize < 1 ? 1 : this.batchSize; }
  toJson(): Record<string, unknown> {
    return {
      layout: this.layout, source: this.source, batchSize: this.batchSize,
      filterRead: this.filterRead, includePartialImages: this.includePartialImages,
      media: this.media, openDetailOnImageTap: this.openDetailOnImageTap,
    };
  }
  normalized(): QuickReviewPreferences { return this.copyWith({ batchSize: this.batchSize < 0 ? 0 : this.batchSize }); }
  copyWith(patch: QuickReviewPreferencesInit): QuickReviewPreferences {
    return new QuickReviewPreferences({
      layout: patch.layout ?? this.layout, source: patch.source ?? this.source,
      batchSize: patch.batchSize ?? this.batchSize, filterRead: patch.filterRead ?? this.filterRead,
      includePartialImages: patch.includePartialImages ?? this.includePartialImages,
      media: patch.media ?? this.media, openDetailOnImageTap: patch.openDetailOnImageTap ?? this.openDetailOnImageTap,
    });
  }
  equals(other: QuickReviewPreferences): boolean {
    return (
      this === other ||
      (this.layout === other.layout && this.source === other.source && this.batchSize === other.batchSize &&
        this.filterRead === other.filterRead && this.includePartialImages === other.includePartialImages &&
        this.media === other.media && this.openDetailOnImageTap === other.openDetailOnImageTap)
    );
  }
}

export interface QuickReviewBatchSnapshotInit {
  id: string; workIds: readonly string[]; source?: QuickReviewSource | null;
  media?: QuickReviewMedia; currentIndex?: number; scrollIndex?: number; scrollOffset?: number;
}

export class QuickReviewBatchSnapshot {
  readonly id: string;
  readonly workIds: readonly string[];
  readonly source: QuickReviewSource | null;
  readonly media: QuickReviewMedia;
  readonly currentIndex: number;
  readonly scrollIndex: number;
  readonly scrollOffset: number;

  constructor(init: QuickReviewBatchSnapshotInit) {
    this.id = init.id;
    this.workIds = [...init.workIds];
    this.source = init.source ?? null;
    this.media = init.media ?? QuickReviewMedia.illustrations;
    this.currentIndex = init.currentIndex ?? 0;
    this.scrollIndex = init.scrollIndex ?? 0;
    this.scrollOffset = init.scrollOffset ?? 0;
  }

  get totalItemCount(): number { return this.workIds.length; }
  copyWith(patch: { currentIndex?: number; scrollIndex?: number; scrollOffset?: number }): QuickReviewBatchSnapshot {
    return new QuickReviewBatchSnapshot({
      id: this.id, workIds: this.workIds, source: this.source, media: this.media,
      currentIndex: patch.currentIndex ?? this.currentIndex,
      scrollIndex: patch.scrollIndex ?? this.scrollIndex,
      scrollOffset: patch.scrollOffset ?? this.scrollOffset,
    });
  }
}

class ReviewUndoEntry {
  constructor(readonly batchId: string | null, readonly previous: Map<string, QuickReviewReadState>) {}
  toJson(): Record<string, unknown> {
    if (this.batchId === null) {
      const first = this.previous.entries().next().value as [string, QuickReviewReadState];
      return { workId: first[0], prev: first[1] };
    }
    const previousStatuses: Record<string, string> = {};
    for (const [id, state] of this.previous.entries()) previousStatuses[id] = state;
    return { batchId: this.batchId, previousStatuses };
  }
  static parse(raw: unknown, history: readonly QuickReviewBatchSnapshot[]): ReviewUndoEntry | null {
    if (!isRecord(raw)) return null;
    const id = raw['batchId'];
    if (id === null || id === undefined) {
      const work = String(raw['workId'] ?? '').trim();
      const prev = READ_STATE_VALUES.find((s) => s === raw['prev']);
      return work.length === 0 || prev === undefined ? null : new ReviewUndoEntry(null, new Map([[work, prev]]));
    }
    const batch = history.find((b) => b.id === id);
    const statuses = raw['previousStatuses'];
    if (!batch || !isRecord(statuses)) return null;
    const works = new Set(batch.workIds);
    const before = new Map<string, QuickReviewReadState>();
    for (const [key, val] of Object.entries(statuses)) {
      const st = val === 'unread' ? QuickReviewReadState.unread : val === 'viewed' ? QuickReviewReadState.viewed : null;
      if (st === null || !works.has(key)) return null;
      before.set(key, st);
    }
    return new ReviewUndoEntry(batch.id, before);
  }
}

export interface QuickReviewControllerInit {
  initialPreferences?: QuickReviewPreferences;
  useStackMode?: boolean;
  autoAdvance?: boolean;
  accountId?: number;
  onPersistState?: (accountId: number, state: Record<string, unknown>) => Promise<void>;
  onPersistError?: (accountId: number, error: unknown) => void;
}

export class QuickReviewController {
  static readonly maxBatchHistory = 20;
  private static readonly _maxUndo = 200;

  onPersistState?: (accountId: number, state: Record<string, unknown>) => Promise<void>;
  onPersistError?: (accountId: number, error: unknown) => void;

  private readonly _initialPreferences: QuickReviewPreferences;
  private readonly _initialUseStackMode: boolean;
  private readonly _initialAutoAdvance: boolean;
  private readonly _listeners = new Set<() => void>();
  private _pendingPersistence: Promise<void> = Promise.resolve();
  private _accountId: number;
  private _preferences: QuickReviewPreferences;
  private _useStackMode: boolean;
  private _autoAdvance: boolean;
  private _busy = false;
  private _error: string | null = null;
  private _batchHistory: QuickReviewBatchSnapshot[] = [];
  private _batchHistoryIndex = -1;
  private _statuses = new Map<string, QuickReviewReadState>();
  private _seenPages = new Map<string, Set<number>>();
  private _ignoreBookmarkRead = new Map<string, boolean>();
  private _undoStack: ReviewUndoEntry[] = [];
  private _batchSeq = 0;
  private _resetWatermarkMs: number | null = null;
  private _resetTombstones = new Map<string, number>();

  constructor(init: QuickReviewControllerInit = {}) {
    this._initialPreferences = init.initialPreferences ?? new QuickReviewPreferences();
    this._initialUseStackMode = init.useStackMode ?? false;
    this._initialAutoAdvance = init.autoAdvance ?? false;
    this._preferences = this._initialPreferences;
    this._useStackMode = this._initialUseStackMode;
    this._autoAdvance = this._initialAutoAdvance;
    this._accountId = init.accountId ?? 0;
    this.onPersistState = init.onPersistState;
    this.onPersistError = init.onPersistError;
  }

  addListener(listener: () => void): void { this._listeners.add(listener); }
  removeListener(listener: () => void): void { this._listeners.delete(listener); }
  dispose(): void { this._listeners.clear(); }
  private _notifyListeners(): void { for (const l of this._listeners) l(); }

  get pendingPersistence(): Promise<void> { return this._pendingPersistence; }
  get accountId(): number { return this._accountId; }
  get preferences(): QuickReviewPreferences { return this._preferences; }
  get useStackMode(): boolean { return this._useStackMode; }
  get autoAdvance(): boolean { return this._autoAdvance; }
  get busy(): boolean { return this._busy; }
  get error(): string | null { return this._error; }
  get statuses(): ReadonlyMap<string, QuickReviewReadState> { return new Map(this._statuses); }
  get seenPages(): Record<string, ReadonlySet<number>> {
    const out: Record<string, ReadonlySet<number>> = {};
    for (const [k, v] of this._seenPages.entries()) out[k] = new Set(v);
    return out;
  }
  get canUndo(): boolean { return this._undoStack.length > 0; }
  get resetWatermarkMs(): number | null { return this._resetWatermarkMs; }
  get resetTombstones(): ReadonlyMap<string, number> { return new Map(this._resetTombstones); }
  seenPagesOf(workId: string): ReadonlySet<number> { return new Set(this._seenPages.get(workId) ?? []); }
  ignoresBookmarkRead(workId: string): boolean { return this._ignoreBookmarkRead.get(workId) === true; }
  get currentBatch(): QuickReviewBatchSnapshot | null {
    return this._batchHistoryIndex >= 0 && this._batchHistoryIndex < this._batchHistory.length
      ? this._batchHistory[this._batchHistoryIndex] : null;
  }
  get canGoPreviousBatch(): boolean { return this._batchHistoryIndex > 0; }
  get canGoNextSavedBatch(): boolean {
    return this._batchHistoryIndex >= 0 && this._batchHistoryIndex < this._batchHistory.length - 1;
  }
  get batchIndex(): number { return this._batchHistoryIndex >= 0 ? this._batchHistoryIndex + 1 : 0; }
  get batchHistoryCount(): number { return this._batchHistory.length; }

  get reviewedCount(): number {
    const batch = this.currentBatch;
    if (!batch) return 0;
    let count = 0;
    for (const id of batch.workIds) {
      const st = this._statuses.get(id) ?? QuickReviewReadState.unread;
      const seen = this._seenPages.get(id);
      if (st === QuickReviewReadState.read || st === QuickReviewReadState.viewed || st === QuickReviewReadState.skipped || (seen !== undefined && seen.size > 0)) count++;
    }
    return count;
  }

  toJson(): Record<string, unknown> {
    const statuses: Record<string, string> = {};
    for (const [k, v] of this._statuses.entries()) statuses[k] = v;
    const seenPages: Record<string, number[]> = {};
    for (const [k, v] of this._seenPages.entries()) if (v.size > 0) seenPages[k] = [...v].sort((a, b) => a - b);
    const ignoreBookmarkRead: Record<string, boolean> = {};
    for (const [k, v] of this._ignoreBookmarkRead.entries()) if (v) ignoreBookmarkRead[k] = true;
    const resetTombstones: Record<string, number> = {};
    for (const [k, v] of this._resetTombstones.entries()) resetTombstones[k] = v;
    return {
      accountId: this._accountId, batchSeq: this._batchSeq, batchHistoryIndex: this._batchHistoryIndex,
      useStackMode: this._useStackMode, autoAdvance: this._autoAdvance, preferences: this._preferences.toJson(),
      batchHistory: this._batchHistory.map((b) => ({
        id: b.id, workIds: [...b.workIds], ...(b.source !== null ? { source: b.source } : {}),
        media: b.media, currentIndex: b.currentIndex, scrollIndex: b.scrollIndex, scrollOffset: b.scrollOffset,
      })),
      statuses, seenPages, ignoreBookmarkRead, undoStack: this._undoStack.map((u) => u.toJson()),
      ...(this._resetWatermarkMs !== null ? { resetWatermarkMs: this._resetWatermarkMs } : {}),
      resetTombstones,
    };
  }

  restoreFromJson(json: Record<string, unknown> | null, accountId?: number): void {
    const targetAccount = accountId ?? this._accountId;
    const embeddedAccount = json?.['accountId'];
    if (embeddedAccount !== null && embeddedAccount !== undefined && embeddedAccount !== targetAccount) {
      throw new Error('Quick Review snapshot account mismatch');
    }
    let batchSeq = 0;
    let batchHistoryIndex = -1;
    let useStackMode = this._initialUseStackMode;
    let autoAdvance = this._initialAutoAdvance;
    let preferences = this._initialPreferences;
    let resetWatermarkMs: number | null = null;
    const batchHistory: QuickReviewBatchSnapshot[] = [];
    const statuses = new Map<string, QuickReviewReadState>();
    const seenPages = new Map<string, Set<number>>();
    const ignoreBookmarkRead = new Map<string, boolean>();
    const undoStack: ReviewUndoEntry[] = [];
    const resetTombstones = new Map<string, number>();

    if (json !== null) {
      batchSeq = toInt(json['batchSeq']) ?? 0;
      useStackMode = typeof json['useStackMode'] === 'boolean' ? json['useStackMode'] : useStackMode;
      autoAdvance = typeof json['autoAdvance'] === 'boolean' ? json['autoAdvance'] : autoAdvance;
      resetWatermarkMs = toInt(json['resetWatermarkMs']);
      const prefRaw = json['preferences'];
      if (isRecord(prefRaw)) {
        preferences = new QuickReviewPreferences({
          layout: parseEnum(LAYOUT_VALUES, prefRaw['layout'], preferences.layout),
          source: parseEnum(SOURCE_VALUES, prefRaw['source'], preferences.source),
          batchSize: toInt(prefRaw['batchSize']) ?? preferences.batchSize,
          filterRead: typeof prefRaw['filterRead'] === 'boolean' ? prefRaw['filterRead'] : preferences.filterRead,
          includePartialImages: typeof prefRaw['includePartialImages'] === 'boolean' ? prefRaw['includePartialImages'] : preferences.includePartialImages,
          media: parseEnum(MEDIA_VALUES, prefRaw['media'], preferences.media),
          openDetailOnImageTap: typeof prefRaw['openDetailOnImageTap'] === 'boolean' ? prefRaw['openDetailOnImageTap'] : preferences.openDetailOnImageTap,
        }).normalized();
      }
      if (Array.isArray(json['batchHistory'])) {
        for (const entry of json['batchHistory']) {
          if (!isRecord(entry)) continue;
          const id = String(entry['id'] ?? '').trim();
          if (id.length === 0) continue;
          const workIds = Array.isArray(entry['workIds']) ? entry['workIds'].map((w) => String(w)) : [];
          const srcName = entry['source'];
          const source = typeof srcName === 'string' && (SOURCE_VALUES as readonly string[]).includes(srcName) ? (srcName as QuickReviewSource) : null;
          batchHistory.push(new QuickReviewBatchSnapshot({
            id, workIds, source, media: parseEnum(MEDIA_VALUES, entry['media'], QuickReviewMedia.illustrations),
            currentIndex: toInt(entry['currentIndex']) ?? 0, scrollIndex: toInt(entry['scrollIndex']) ?? 0, scrollOffset: toInt(entry['scrollOffset']) ?? 0,
          }));
        }
      }
      const idxRaw = toInt(json['batchHistoryIndex']) ?? -1;
      batchHistoryIndex = idxRaw >= 0 && idxRaw < batchHistory.length ? idxRaw : -1;
      if (isRecord(json['statuses'])) {
        for (const [k, v] of Object.entries(json['statuses'])) statuses.set(k, parseEnum(READ_STATE_VALUES, v, QuickReviewReadState.unread));
      }
      if (isRecord(json['seenPages'])) {
        for (const [k, v] of Object.entries(json['seenPages'])) {
          if (!Array.isArray(v)) continue;
          const set = new Set<number>();
          for (const p of v) { const n = toInt(p); if (n !== null && n >= 0) set.add(n); }
          if (set.size > 0) seenPages.set(k, set);
        }
      }
      if (isRecord(json['ignoreBookmarkRead'])) {
        for (const [k, v] of Object.entries(json['ignoreBookmarkRead'])) if (v === true) ignoreBookmarkRead.set(k, true);
      }
      if (Array.isArray(json['undoStack'])) {
        const start = Math.max(0, json['undoStack'].length - QuickReviewController._maxUndo);
        for (const u of json['undoStack'].slice(start)) {
          const entry = ReviewUndoEntry.parse(u, batchHistory);
          if (entry) undoStack.push(entry);
        }
      }
      if (isRecord(json['resetTombstones'])) {
        for (const [k, v] of Object.entries(json['resetTombstones'])) { const ts = toInt(v); if (ts !== null) resetTombstones.set(k, ts); }
      }
    }
    this._accountId = targetAccount; this._batchSeq = batchSeq; this._batchHistoryIndex = batchHistoryIndex;
    this._useStackMode = useStackMode; this._autoAdvance = autoAdvance; this._preferences = preferences;
    this._resetWatermarkMs = resetWatermarkMs; this._batchHistory = batchHistory; this._statuses = statuses;
    this._seenPages = seenPages; this._ignoreBookmarkRead = ignoreBookmarkRead; this._undoStack = undoStack;
    this._resetTombstones = resetTombstones; this._error = null;
    this._notifyListeners();
  }

  private _persistSnapshot(): void {
    const cb = this.onPersistState;
    if (!cb) return;
    const account = this._accountId;
    const snapshot = this.toJson();
    this._pendingPersistence = this._pendingPersistence.then(async () => {
      try { await cb(account, snapshot); } catch (err) { this.onPersistError?.(account, err); }
    });
  }
  private _pushUndo(entry: ReviewUndoEntry): void {
    this._undoStack.push(entry);
    if (this._undoStack.length > QuickReviewController._maxUndo) this._undoStack.shift();
  }

  startBatch(candidateWorkIds: readonly string[]): void {
    const base = this._preferences.filterRead
      ? candidateWorkIds.filter((id) => {
          const st = this._statuses.get(id) ?? QuickReviewReadState.unread;
          if (st === QuickReviewReadState.read || st === QuickReviewReadState.skipped) return false;
          return !(st === QuickReviewReadState.viewed && !this._preferences.includePartialImages);
        })
      : candidateWorkIds;
    const batch = new QuickReviewBatchSnapshot({
      id: `qr-batch-${++this._batchSeq}`, workIds: base.slice(0, this._preferences.limit),
      source: this._preferences.source, media: this._preferences.media,
    });
    if (this._batchHistoryIndex < this._batchHistory.length - 1) this._batchHistory.splice(this._batchHistoryIndex + 1);
    this._batchHistory.push(batch);
    if (this._batchHistory.length > QuickReviewController.maxBatchHistory) {
      this._batchHistory.splice(0, this._batchHistory.length - QuickReviewController.maxBatchHistory);
    }
    const retained = new Set(this._batchHistory.map((b) => b.id));
    this._undoStack = this._undoStack.filter((u) => u.batchId === null || retained.has(u.batchId));
    this._batchHistoryIndex = this._batchHistory.length - 1;
    this._error = null;
    this._notifyListeners();
    this._persistSnapshot();
  }

  previousBatch(): void {
    if (!this.canGoPreviousBatch) return;
    this._batchHistoryIndex--;
    this._notifyListeners();
    this._persistSnapshot();
  }
  nextBatch(candidateWorkIds: readonly string[]): void {
    if (this.canGoNextSavedBatch) {
      this._batchHistoryIndex++;
      this._notifyListeners();
      this._persistSnapshot();
      return;
    }
    this.startBatch(candidateWorkIds);
  }
  completeBatch(nextCandidates: readonly string[], autoAdvance?: boolean): void {
    const batch = this.currentBatch;
    if (!batch || this._busy) return;
    const advance = autoAdvance ?? this._autoAdvance;
    const before = new Map<string, QuickReviewReadState>();
    for (const id of batch.workIds) {
      const prev = this._statuses.get(id) ?? QuickReviewReadState.unread;
      if (prev === QuickReviewReadState.unread || prev === QuickReviewReadState.viewed) {
        before.set(id, prev);
        this._statuses.set(id, QuickReviewReadState.read);
      }
    }
    if (before.size === 0 && !advance) return;
    this._pushUndo(new ReviewUndoEntry(batch.id, before));
    if (advance) this.nextBatch(nextCandidates);
    else { this._notifyListeners(); this._persistSnapshot(); }
  }
  saveViewportForBatch(params: { targetBatchId: string; scrollIndex: number; scrollOffset: number; currentIndex?: number }): void {
    if (this._busy) return;
    const current = this.currentBatch;
    if (!current || current.id !== params.targetBatchId) return;
    if ((params.currentIndex === undefined || current.currentIndex === params.currentIndex) &&
      current.scrollIndex === params.scrollIndex && current.scrollOffset === params.scrollOffset) return;
    this._batchHistory[this._batchHistoryIndex] = current.copyWith({
      currentIndex: params.currentIndex, scrollIndex: params.scrollIndex, scrollOffset: params.scrollOffset,
    });
    this._persistSnapshot();
  }
  endBatch(): void { this._batchHistoryIndex = -1; this._notifyListeners(); this._persistSnapshot(); }
  markWorkStatus(workId: string, status: QuickReviewReadState): void {
    const prev = this._statuses.get(workId) ?? QuickReviewReadState.unread;
    if (prev === status) return;
    this._pushUndo(new ReviewUndoEntry(null, new Map([[workId, prev]])));
    this._statuses.set(workId, status);
    this._notifyListeners();
    this._persistSnapshot();
  }
  undoLast(): boolean {
    if (this._busy || !this.canUndo) return false;
    const last = this._undoStack.pop()!;
    if (last.batchId !== null) {
      const idx = this._batchHistory.findIndex((b) => b.id === last.batchId);
      if (idx < 0) return false;
      this._batchHistoryIndex = idx;
    }
    for (const [k, v] of last.previous.entries()) {
      if (last.batchId === null || this._statuses.get(k) === QuickReviewReadState.read) this._statuses.set(k, v);
    }
    this._notifyListeners();
    this._persistSnapshot();
    return true;
  }
  savePreferences(next: QuickReviewPreferences): void {
    const normalized = next.normalized();
    if (this._preferences.equals(normalized)) return;
    this._preferences = normalized; this._undoStack = []; this._batchHistory = []; this._batchHistoryIndex = -1;
    this._notifyListeners();
    this._persistSnapshot();
  }
  setUseStackMode(enabled: boolean): void { if (this._useStackMode !== enabled) { this._useStackMode = enabled; this._notifyListeners(); this._persistSnapshot(); } }
  setAutoAdvance(enabled: boolean): void { if (this._autoAdvance !== enabled) { this._autoAdvance = enabled; this._notifyListeners(); this._persistSnapshot(); } }
  setBusy(value: boolean): void { if (this._busy !== value) { this._busy = value; this._notifyListeners(); } }
  setExternalError(message: string | null): void { if (this._error !== message) { this._error = message; this._notifyListeners(); } }
  async runBusyAction(action: () => Promise<void>): Promise<void> {
    if (this._busy) return;
    this._busy = true; this._error = null; this._notifyListeners();
    try { await action(); } catch (e) { this._error = String(e); } finally { this._busy = false; this._notifyListeners(); }
  }

  static compositeWorkKey(workId: string, sourceId: string, workType = 'illust'): string {
    if (workId.includes(':')) return workId;
    return `${sourceId.trim().length === 0 ? 'pixiv' : sourceId.trim()}:${workType.trim().length === 0 ? 'illust' : workType.trim()}:${workId}`;
  }
  recordSeenPage(workId: string, pageIndex: number, pageCount = 1): boolean {
    const id = workId.trim();
    if (id.length === 0 || pageIndex < 0) return false;
    const total = pageCount < 1 ? 1 : pageCount;
    let pages = this._seenPages.get(id);
    if (!pages) { pages = new Set<number>(); this._seenPages.set(id, pages); }
    const added = !pages.has(pageIndex);
    pages.add(pageIndex);
    const clearedTombstone = this._resetTombstones.delete(id);
    const prev = this._statuses.get(id) ?? QuickReviewReadState.unread;
    let next = prev;
    if (prev !== QuickReviewReadState.skipped) {
      let allSeen = true;
      for (let i = 0; i < total; i++) if (!pages.has(i)) { allSeen = false; break; }
      if (allSeen) next = QuickReviewReadState.read;
      else if (prev === QuickReviewReadState.unread) next = QuickReviewReadState.viewed;
    }
    if (!added && next === prev && !clearedTombstone) return false;
    if (next !== prev) this._statuses.set(id, next);
    this._notifyListeners();
    this._persistSnapshot();
    return true;
  }
  recordBookmarked(workId: string, pageCount = 1): boolean {
    const id = workId.trim();
    if (id.length === 0) return false;
    const clearedIgnore = this._ignoreBookmarkRead.delete(id);
    const recorded = this.recordSeenPage(id, 0, pageCount);
    if (!recorded && clearedIgnore) { this._notifyListeners(); this._persistSnapshot(); return true; }
    return recorded;
  }
  effectiveSeenPages(workId: string, isBookmarked = false): Set<number> {
    const st = this._statuses.get(workId) ?? QuickReviewReadState.unread;
    if (st === QuickReviewReadState.unread && this._resetTombstones.has(workId)) return new Set();
    const pages = new Set<number>(this._seenPages.get(workId) ?? []);
    if (st === QuickReviewReadState.viewed && pages.size === 0) pages.add(0);
    if (isBookmarked && !this.ignoresBookmarkRead(workId)) pages.add(0);
    return pages;
  }
  firstUnseenPage(workId: string, pageCount: number, isBookmarked = false): number | null {
    const st = this._statuses.get(workId) ?? QuickReviewReadState.unread;
    if (st === QuickReviewReadState.read || st === QuickReviewReadState.skipped) return null;
    const total = pageCount < 1 ? 1 : pageCount;
    const seen = this.effectiveSeenPages(workId, isBookmarked);
    for (let p = 0; p < total; p++) if (!seen.has(p)) return p;
    return null;
  }
  readBadgeLabel(workId: string, pageCount = 1, isBookmarked = false): string | null {
    const st = this._statuses.get(workId) ?? QuickReviewReadState.unread;
    if (st === QuickReviewReadState.skipped) return '已跳过';
    const total = pageCount < 1 ? 1 : pageCount;
    if (st === QuickReviewReadState.read) return '已读';
    const seen = this.effectiveSeenPages(workId, isBookmarked);
    if (seen.size === 0) return null;
    let allSeen = true;
    for (let i = 0; i < total; i++) if (!seen.has(i)) { allSeen = false; break; }
    if (allSeen) return '已读';
    return total > 1 ? `已看 ${seen.size}/${total}P` : '已读';
  }
  markPageSeen(workId: string, pageIndex: number, pageCount: number, sourceId: string, workType = 'illust'): QuickReviewReadState {
    const key = sourceId === 'pixiv' && workType === 'illust' ? workId : QuickReviewController.compositeWorkKey(workId, sourceId, workType);
    this.recordSeenPage(key, pageIndex, pageCount);
    return this._statuses.get(key) ?? QuickReviewReadState.unread;
  }
  resetRead(scope: QuickReviewResetScope): void {
    const nowMs = Date.now();
    const targets = scope === QuickReviewResetScope.currentBatch
      ? new Set(this.currentBatch?.workIds ?? [])
      : new Set([...this._statuses.keys(), ...this._seenPages.keys()]);
    for (const id of targets) {
      if (this._statuses.get(id) !== QuickReviewReadState.skipped) {
        this._statuses.set(id, QuickReviewReadState.unread);
        this._seenPages.delete(id);
        this._ignoreBookmarkRead.set(id, true);
        this._resetTombstones.set(id, nowMs);
      }
    }
    this._undoStack = [];
    this._resetWatermarkMs = nowMs;
    if (scope === QuickReviewResetScope.account) {
      this._batchHistory = []; this._batchHistoryIndex = -1;
    } else if (this._batchHistoryIndex >= 0 && this._batchHistoryIndex < this._batchHistory.length) {
      this._batchHistory.splice(this._batchHistoryIndex, 1);
      this._batchHistoryIndex = this._batchHistory.length === 0 ? -1 : clamp(this._batchHistoryIndex - 1, 0, this._batchHistory.length - 1);
    }
    this._notifyListeners();
    this._persistSnapshot();
  }
}

// --- stack_review_geometry.dart ---
export enum ReviewPhase {
  collapsed = 'collapsed', dragging = 'dragging', settlingReturn = 'settlingReturn',
  settlingSwitch = 'settlingSwitch', settlingExpand = 'settlingExpand', expanded = 'expanded', settlingCollapse = 'settlingCollapse',
}
export enum SettleTarget { returnToCollapsed = 'returnToCollapsed', switchNext = 'switchNext', expandStack = 'expandStack' }

export interface StackReviewConfigInit {
  switchThresholdFraction?: number; expandThresholdFraction?: number; switchVelocityPxPerSec?: number;
  peekDistanceDp?: number; peekDecayRatio?: number; visibleBackgroundCards?: number;
  expandedCardHeightFraction?: number; expandedCardSpacingDp?: number; expandSmoothstepStart?: number;
  springDampingRatio?: number; springStiffness?: number; enableRotation?: boolean; enableRubberBand?: boolean;
}
export class StackReviewConfig {
  readonly switchThresholdFraction: number; readonly expandThresholdFraction: number;
  readonly switchVelocityPxPerSec: number; readonly peekDistanceDp: number; readonly peekDecayRatio: number;
  readonly visibleBackgroundCards: number; readonly expandedCardHeightFraction: number;
  readonly expandedCardSpacingDp: number; readonly expandSmoothstepStart: number;
  readonly springDampingRatio: number; readonly springStiffness: number;
  readonly enableRotation: boolean; readonly enableRubberBand: boolean;
  constructor(init: StackReviewConfigInit = {}) {
    this.switchThresholdFraction = init.switchThresholdFraction ?? 0.18;
    this.expandThresholdFraction = init.expandThresholdFraction ?? 0.68;
    this.switchVelocityPxPerSec = init.switchVelocityPxPerSec ?? 1300.0;
    this.peekDistanceDp = init.peekDistanceDp ?? 12.0;
    this.peekDecayRatio = init.peekDecayRatio ?? 0.48;
    this.visibleBackgroundCards = init.visibleBackgroundCards ?? 3;
    this.expandedCardHeightFraction = init.expandedCardHeightFraction ?? 0.44;
    this.expandedCardSpacingDp = init.expandedCardSpacingDp ?? 12.0;
    this.expandSmoothstepStart = init.expandSmoothstepStart ?? 0.3;
    this.springDampingRatio = init.springDampingRatio ?? 0.88;
    this.springStiffness = init.springStiffness ?? 380.0;
    this.enableRotation = init.enableRotation ?? true;
    this.enableRubberBand = init.enableRubberBand ?? true;
  }
}
export class StackMetrics {
  constructor(
    readonly viewportHeightPx: number, readonly cardHeightPx: number,
    readonly maxDragPx: number, readonly switchThresholdPx: number, readonly expandThresholdPx: number,
  ) {}
}
export class CardGeometry {
  constructor(
    readonly offsetY: number, readonly scale: number, readonly alpha: number,
    readonly rotationZ: number, readonly elevationDp: number, readonly cornerRadiusDp: number,
  ) {}
}

const collapsedAlpha = (i: number): number => (i === 0 ? 1.0 : i === 1 ? 0.92 : i === 2 ? 0.72 : i === 3 ? 0.48 : 0.25);
const collapsedScale = (i: number): number => Math.max(0.84, 1.0 - i * 0.045);
const collapsedRotation = (i: number, enabled: boolean): number => (!enabled || i <= 0 ? 0 : i % 2 !== 0 ? -1.2 : 1.0);
const collapsedElevation = (i: number): number => (i <= 0 ? 8.0 : Math.max(1.5, 7.0 - i * 1.8));

export class StackGeometry {
  static computeMetrics(viewportHeightPx: number, cardHeightPx: number, config = new StackReviewConfig()): StackMetrics {
    const safeViewport = Math.max(1.0, viewportHeightPx);
    const safeCard = Math.max(1.0, cardHeightPx);
    const maxDrag = Math.max(1.0, Math.min(0.95 * safeCard, 0.68 * safeViewport));
    return new StackMetrics(safeViewport, safeCard, maxDrag, maxDrag * config.switchThresholdFraction, maxDrag * config.expandThresholdFraction);
  }
  static computeDragProgress(dragDistancePx: number, maxDragPx: number): number {
    return maxDragPx <= 0 ? 0 : clamp(dragDistancePx / maxDragPx, 0.0, 1.0);
  }
  static applyRubberBand(rawDragPx: number, maxDragPx: number, enabled = true): number {
    if (maxDragPx <= 0) return 0;
    if (!enabled) return clamp(rawDragPx, 0.0, maxDragPx * 1.15);
    if (rawDragPx < 0) { const limit = maxDragPx * 0.14; const d = Math.abs(rawDragPx); return -((d * limit) / (d + limit * 2.2)); }
    if (rawDragPx <= maxDragPx) return rawDragPx;
    const extra = rawDragPx - maxDragPx; const limit = maxDragPx * 0.28;
    return maxDragPx + (extra * limit) / (extra + limit);
  }
  static smoothstep(edge0: number, edge1: number, x: number): number {
    if (edge1 <= edge0) return x >= edge1 ? 1.0 : 0.0;
    const t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }
  static lerp(start: number, stop: number, fraction: number): number { return start + (stop - start) * fraction; }
  static resolveSettleTarget(params: { distancePx: number; velocityY: number; metrics: StackMetrics; config?: StackReviewConfig; hasNext: boolean }): SettleTarget {
    const config = params.config ?? new StackReviewConfig();
    if (!params.hasNext) return SettleTarget.returnToCollapsed;
    if (params.distancePx >= params.metrics.expandThresholdPx) return SettleTarget.expandStack;
    if (params.distancePx >= params.metrics.switchThresholdPx || (params.distancePx > 12.0 && params.velocityY >= config.switchVelocityPxPerSec)) {
      return SettleTarget.switchNext;
    }
    return SettleTarget.returnToCollapsed;
  }
  static collapsedOffsetY(relativeIndex: number, peekPx: number, decayRatio: number): number {
    if (relativeIndex <= 0) return 0;
    const r = clamp(decayRatio, 0.05, 0.95);
    return (peekPx * (1.0 - Math.pow(r, relativeIndex))) / (1.0 - r);
  }
  static expandedOffsetY(relativeIndex: number, expandedCardHeightPx: number, spacingPx: number): number {
    return relativeIndex <= 1 ? 0 : (relativeIndex - 1) * (expandedCardHeightPx + spacingPx);
  }
  static computeCardGeometry(params: {
    relativeIndex: number; dragDistancePx: number; progress: number;
    metrics: StackMetrics; config?: StackReviewConfig; density?: number; phase?: ReviewPhase;
  }): CardGeometry {
    const config = params.config ?? new StackReviewConfig();
    const density = params.density ?? 1.0;
    const phase = params.phase ?? ReviewPhase.collapsed;
    const p = clamp(params.progress, 0.0, 1.0);
    const peekPx = config.peekDistanceDp * density;
    const spacingPx = config.expandedCardSpacingDp * density;
    const expandedCardH = params.metrics.viewportHeightPx * config.expandedCardHeightFraction;
    const unifiedCornerDp = 24.0;
    const exitDistance = Math.max(params.metrics.maxDragPx * 1.15, params.metrics.cardHeightPx + 64.0 * density);

    if (phase === ReviewPhase.settlingSwitch) {
      const switchT = clamp(params.dragDistancePx / exitDistance, 0.0, 1.0);
      const eased = StackGeometry.smoothstep(0, 1, switchT);
      if (params.relativeIndex === 0) {
        return new CardGeometry(
          params.dragDistancePx, StackGeometry.lerp(1.0, 0.92, eased),
          StackGeometry.lerp(1.0, 0.0, StackGeometry.smoothstep(0.22, 0.96, switchT)),
          config.enableRotation ? StackGeometry.lerp(0.0, 3.6, eased) : 0.0,
          StackGeometry.lerp(8.0, 12.0, eased), unifiedCornerDp,
        );
      }
      const nextIdx = Math.max(0, params.relativeIndex - 1);
      return new CardGeometry(
        StackGeometry.lerp(StackGeometry.collapsedOffsetY(params.relativeIndex, peekPx, config.peekDecayRatio), StackGeometry.collapsedOffsetY(nextIdx, peekPx, config.peekDecayRatio), eased),
        StackGeometry.lerp(collapsedScale(params.relativeIndex), collapsedScale(nextIdx), eased),
        StackGeometry.lerp(collapsedAlpha(params.relativeIndex), collapsedAlpha(nextIdx), eased),
        StackGeometry.lerp(collapsedRotation(params.relativeIndex, config.enableRotation), collapsedRotation(nextIdx, config.enableRotation), eased),
        StackGeometry.lerp(collapsedElevation(params.relativeIndex), collapsedElevation(nextIdx), eased),
        unifiedCornerDp,
      );
    }

    const q = StackGeometry.smoothstep(config.expandSmoothstepStart, 1.0, p);
    if (params.relativeIndex === 0) {
      const fadeAlpha = phase === ReviewPhase.settlingExpand
        ? StackGeometry.lerp(1.0, 0.0, StackGeometry.smoothstep(0.2, 0.92, clamp(params.dragDistancePx / exitDistance, 0.0, 1.0)))
        : StackGeometry.lerp(1.0, 0.68, StackGeometry.smoothstep(0.58, 1.0, p));
      return new CardGeometry(
        params.dragDistancePx, StackGeometry.lerp(1.0, 0.94, p), fadeAlpha,
        config.enableRotation ? StackGeometry.lerp(0.0, 3.0, p) : 0.0,
        StackGeometry.lerp(8.0, 13.0, p), unifiedCornerDp,
      );
    }

    const nextIdx = Math.max(0, params.relativeIndex - 1);
    const previewT = StackGeometry.smoothstep(0, Math.max(0.12, config.switchThresholdFraction), p) * 0.85;
    const yStepped = StackGeometry.lerp(StackGeometry.collapsedOffsetY(params.relativeIndex, peekPx, config.peekDecayRatio), StackGeometry.collapsedOffsetY(nextIdx, peekPx, config.peekDecayRatio), previewT);
    const yExpanded = StackGeometry.expandedOffsetY(params.relativeIndex, expandedCardH, spacingPx);
    return new CardGeometry(
      StackGeometry.lerp(yStepped, yExpanded, q),
      StackGeometry.lerp(StackGeometry.lerp(collapsedScale(params.relativeIndex), collapsedScale(nextIdx), previewT), 1.0, q),
      StackGeometry.lerp(StackGeometry.lerp(collapsedAlpha(params.relativeIndex), collapsedAlpha(nextIdx), previewT), 1.0, q),
      StackGeometry.lerp(StackGeometry.lerp(collapsedRotation(params.relativeIndex, config.enableRotation), collapsedRotation(nextIdx, config.enableRotation), previewT), 0.0, q),
      StackGeometry.lerp(StackGeometry.lerp(collapsedElevation(params.relativeIndex), collapsedElevation(nextIdx), previewT), 4.0, q),
      unifiedCornerDp,
    );
  }
}
