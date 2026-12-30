/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_novel_reader/lib/src/`:
 * - `night_reader_document.dart`
 * - `night_reader_marks_bridge.dart`
 */
import type { OpenNovelRequest, ReaderMarksSync } from '../venire_contracts.ts';
import {
  NovelBlockKind,
  pixivInlineTextRuns,
  type NovelContentBlock,
} from './models_and_typography.ts';

export interface ReaderLocation {
  readonly chapterIndex: number;
  readonly charOffset: number;
}
export interface ReaderIllustrationSlot {
  readonly src: string;
  readonly path: string;
  readonly pixelWidth: number;
  readonly pixelHeight: number;
}
export interface NightReaderBook {
  readonly bookUrl: string;
  readonly origin: string;
  readonly name: string;
  readonly author: string;
  readonly recordName: string;
  readonly totalChapterNum: number;
}
export interface NightReaderBookChapter {
  readonly url: string;
  readonly bookUrl: string;
  readonly index: number;
  readonly start: number;
  readonly end: number;
  readonly wordCount: string;
}
export interface ReaderContent {
  readonly chapterIndex: number;
  readonly title: string;
  readonly rawText: string;
  readonly displayText: string;
  readonly illustrationSlots: readonly (ReaderIllustrationSlot | null)[];
}

const MAX_ILLUSTRATIONS_PER_CHAPTER = 64;
const illustrationPlaceholder = (idx: number) => `\u001eIMG:${idx}\u001f`;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.trunc(v)));

class _HostChapter {
  readonly index: number;
  readonly sourceStart: number;
  readonly estimatedLength: number;
  private readonly _blocks: readonly NovelContentBlock[];
  private readonly _source: string;
  private _built = false;
  private readonly _imageKeys: string[] = [];
  private readonly _runs: Array<{ source: number; display: number; length: number }> = [];
  private _raw = '';
  private _withoutImages?: ReaderContent;

  constructor(index: number, sourceStart: number, blocks: readonly NovelContentBlock[], source: string) {
    this.index = index;
    this.sourceStart = sourceStart;
    this._blocks = blocks;
    this._source = source;
    this.estimatedLength = blocks.reduce(
      (sum, b) => (b.kind === NovelBlockKind.image ? sum : sum + b.text.length),
      0,
    );
  }

  private _ensureBuilt(): void {
    if (this._built) return;
    this._built = true;
    const raw: string[] = [];
    let display = 0;
    let paragraphCount = 0;
    let pendingImages: NovelContentBlock[] = [];
    for (const block of this._blocks) {
      if (block.kind === NovelBlockKind.image) {
        if (this._imageKeys.length >= MAX_ILLUSTRATIONS_PER_CHAPTER) continue;
        raw.push(`${illustrationPlaceholder(this._imageKeys.length)}\n`);
        this._imageKeys.push(`${block.imageKind}:${block.imageId ?? block.text}`);
        pendingImages.push(block);
        continue;
      }
      const pieces = [...pixivInlineTextRuns(block.text)];
      const expanded = pieces.map((p) => p.text).join('');
      const text = expanded.trim();
      if (text.length === 0) continue;
      const first = expanded.length - expanded.trimStart().length;
      const last = first + text.length;
      const rawLine = this._source.slice(block.startOffset, block.endOffset);
      const searchFrom = block.kind === NovelBlockKind.chapter ? rawLine.indexOf(':') + 1 : 0;
      const inLine = rawLine.indexOf(block.text, searchFrom);
      if (paragraphCount++ !== 0) display += 2;
      for (const img of pendingImages) {
        this._runs.push({ source: img.startOffset, display, length: 0 });
      }
      pendingImages = [];
      let cursor = 0;
      for (const piece of pieces) {
        const end = cursor + piece.text.length;
        const from = clamp(first, cursor, end);
        const to = clamp(last, cursor, end);
        if (inLine >= 0 && from < to) {
          this._runs.push({
            source: block.startOffset + inLine + piece.start + from - cursor,
            display: display + from - first,
            length: to - from,
          });
        }
        cursor = end;
      }
      raw.push(`${text}\n\n`);
      display += text.length;
    }
    for (const img of pendingImages) {
      this._runs.push({ source: img.startOffset, display, length: 0 });
    }
    this._raw = raw.join('');
  }

  get imageKeys(): readonly string[] {
    this._ensureBuilt();
    return this._imageKeys;
  }

  get withoutImages(): ReaderContent {
    this._ensureBuilt();
    return (this._withoutImages ??= this.content(this._imageKeys.map(() => null)));
  }

  content(slots: readonly (ReaderIllustrationSlot | null)[]): ReaderContent {
    this._ensureBuilt();
    return {
      chapterIndex: this.index,
      title: '',
      rawText: this._raw,
      displayText: this._raw.replace(/\u001eIMG:\d+\u001f\n?/g, '').trimEnd(),
      illustrationSlots: slots,
    };
  }

  displayOffsetOf(source: number): number {
    this._ensureBuilt();
    for (const r of this._runs) {
      if (source <= r.source + r.length) {
        return r.display + clamp(source - r.source, 0, r.length);
      }
    }
    return this.withoutImages.displayText.length;
  }

  sourceOffsetOf(charOffset: number): number {
    this._ensureBuilt();
    let source = this.sourceStart;
    for (const r of this._runs) {
      if (charOffset < r.display) return source;
      if (charOffset < r.display + r.length) return r.source + charOffset - r.display;
      source = r.source + r.length;
    }
    return source;
  }
}

export class NightReaderDocument {
  readonly request: OpenNovelRequest | null;
  readonly sourceLength: number;
  readonly pages: readonly _HostChapter[];
  readonly book: NightReaderBook;
  readonly chapters: readonly NightReaderBookChapter[];
  private readonly _images = new Map<string, Promise<ReaderIllustrationSlot | null>>();

  constructor(p: { source: string; blocks: readonly NovelContentBlock[]; request: OpenNovelRequest | null }) {
    this.request = p.request;
    this.sourceLength = p.source.length;
    const groups: NovelContentBlock[][] = [[]];
    const starts: number[] = [0];
    for (const block of p.blocks) {
      if (block.kind === NovelBlockKind.pageBreak) {
        groups.push([]);
        starts.push(block.endOffset);
      } else {
        groups[groups.length - 1]!.push(block);
      }
    }
    this.pages = groups.map((g, i) => new _HostChapter(i, starts[i]!, g, p.source));
    const uri = p.request?.uri ?? 'venire:novel';
    const name = p.request?.title ?? '';
    this.book = {
      bookUrl: uri,
      origin: 'venire',
      name,
      author: p.request?.authorName ?? '',
      recordName: name,
      totalChapterNum: this.pages.length,
    };
    this.chapters = this.pages.map((page) => ({
      url: `${uri}#${page.index}`,
      bookUrl: uri,
      index: page.index,
      start: page.sourceStart,
      end: page.index + 1 < this.pages.length ? this.pages[page.index + 1]!.sourceStart : this.sourceLength,
      wordCount: `${page.estimatedLength}`,
    }));
  }

  locationOf(sourceOffset: number): ReaderLocation {
    const offset = clampInt(sourceOffset, 0, this.sourceLength);
    let page = this.pages[0]!;
    for (const p of this.pages) {
      if (p.sourceStart <= offset) page = p;
      else break;
    }
    return { chapterIndex: page.index, charOffset: page.displayOffsetOf(offset) };
  }

  offsetOf(location: ReaderLocation): number {
    const chapter = this.pages[clampInt(location.chapterIndex, 0, this.pages.length - 1)]!;
    return clampInt(chapter.sourceOffsetOf(location.charOffset), 0, this.sourceLength);
  }

  async load(index: number, _chapter?: NightReaderBookChapter): Promise<ReaderContent> {
    const page = this.pages[index]!;
    if (page.imageKeys.length === 0) return page.withoutImages;
    const slots = await Promise.all(
      page.imageKeys.map((key) => {
        let fut = this._images.get(key);
        if (!fut) {
          fut = this._resolveImage(key);
          this._images.set(key, fut);
        }
        return fut;
      }),
    );
    return page.content(slots);
  }

  private async _resolveImage(key: string): Promise<ReaderIllustrationSlot | null> {
    const req = this.request;
    const url = req?.embeddedImageUrls[key] ?? req?.embeddedImageUrls[key.split(':').pop() ?? ''];
    if (!req || !url) return null;
    try {
      const p = await req.imageFileResolver?.(url);
      if (!p) return null;
      return { src: url, path: p, pixelWidth: 0, pixelHeight: 0 };
    } catch {
      return null;
    }
  }
}

export interface ReaderMarkRecord {
  readonly id: number;
  toJson(): Record<string, unknown>;
}
export interface ReaderMarksDao<T extends ReaderMarkRecord> {
  upsertAll(items: readonly T[]): Promise<void>;
  watchByBook(bookName: string, author: string): { subscribe(onData: (items: readonly T[]) => void): () => void };
}

export class NightReaderMarksBridge<
  TB extends ReaderMarkRecord = ReaderMarkRecord,
  TH extends ReaderMarkRecord = ReaderMarkRecord,
> {
  readonly sync: ReaderMarksSync;
  readonly book: Pick<NightReaderBook, 'recordName' | 'author'>;
  readonly bookmarkDao: ReaderMarksDao<TB> | null;
  readonly highlightDao: ReaderMarksDao<TH> | null;
  private readonly _unsubs: Array<() => void> = [];
  private _bookmarks = new Map<number, TB>();
  private _highlights = new Map<number, TH>();
  private _disposed = false;
  private readonly _bookmarkFromJson?: (json: Record<string, unknown>) => TB;
  private readonly _highlightFromJson?: (json: Record<string, unknown>) => TH;

  constructor(p: {
    sync: ReaderMarksSync;
    book: Pick<NightReaderBook, 'recordName' | 'author'>;
    bookmarkDao: ReaderMarksDao<TB> | null;
    highlightDao: ReaderMarksDao<TH> | null;
    bookmarkFromJson?: (json: Record<string, unknown>) => TB;
    highlightFromJson?: (json: Record<string, unknown>) => TH;
  }) {
    this.sync = p.sync;
    this.book = p.book;
    this.bookmarkDao = p.bookmarkDao;
    this.highlightDao = p.highlightDao;
    this._bookmarkFromJson = p.bookmarkFromJson;
    this._highlightFromJson = p.highlightFromJson;
  }

  private static _sameJson(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => Object.is(a[k], b[k]));
  }

  private static _defaultFromJson(json: Record<string, unknown>): ReaderMarkRecord {
    const id = typeof json.id === 'number' ? json.id : Number(json.id ?? 0);
    return { id, toJson: () => ({ ...json }) };
  }

  async start(): Promise<void> {
    try {
      if (this.bookmarkDao) {
        const parse = this._bookmarkFromJson ?? (NightReaderMarksBridge._defaultFromJson as (j: Record<string, unknown>) => TB);
        const seeded = (await this.sync.loadBookmarks()).map((m) => parse({ ...m }));
        this._bookmarks = new Map(seeded.map((b) => [b.id, b]));
        if (seeded.length > 0) await this.bookmarkDao.upsertAll(seeded);
      }
      if (this.highlightDao) {
        const parse = this._highlightFromJson ?? (NightReaderMarksBridge._defaultFromJson as (j: Record<string, unknown>) => TH);
        const seeded = (await this.sync.loadHighlights()).map((m) => parse({ ...m }));
        this._highlights = new Map(seeded.map((h) => [h.id, h]));
        if (seeded.length > 0) await this.highlightDao.upsertAll(seeded);
      }
    } catch { /* Backend unavailable: marks still work for this session. */ }
    if (this._disposed) return;
    if (this.bookmarkDao) {
      this._unsubs.push(
        this.bookmarkDao.watchByBook(this.book.recordName, this.book.author).subscribe((items) => this._onBookmarks(items)),
      );
    }
    if (this.highlightDao) {
      this._unsubs.push(
        this.highlightDao.watchByBook(this.book.recordName, this.book.author).subscribe((items) => this._onHighlights(items)),
      );
    }
  }

  private _onBookmarks(items: readonly TB[]): void {
    const next = new Map(items.map((b) => [b.id, b]));
    for (const b of items) {
      const old = this._bookmarks.get(b.id);
      if (!old || !NightReaderMarksBridge._sameJson(old.toJson(), b.toJson())) {
        void this.sync.saveBookmark(b.toJson()).catch(() => {});
      }
    }
    for (const id of this._bookmarks.keys()) {
      if (!next.has(id)) void this.sync.removeBookmark(id).catch(() => {});
    }
    this._bookmarks = next;
  }

  private _onHighlights(items: readonly TH[]): void {
    const next = new Map(items.map((h) => [h.id, h]));
    for (const h of items) {
      const old = this._highlights.get(h.id);
      if (!old || !NightReaderMarksBridge._sameJson(old.toJson(), h.toJson())) {
        void this.sync.saveHighlight(h.toJson()).catch(() => {});
      }
    }
    for (const id of this._highlights.keys()) {
      if (!next.has(id)) void this.sync.removeHighlight(id).catch(() => {});
    }
    this._highlights = next;
  }

  dispose(): void {
    this._disposed = true;
    for (const unsub of this._unsubs) unsub();
    this._unsubs.length = 0;
  }
}
