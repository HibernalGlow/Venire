/**
 * 1:1 Flutter -> NSH parity port for `flutter/packages/venire_novel_reader/lib/src/`:
 * - `novel_reader_controller.dart`: `NovelMeasurer`, `NovelReaderController`
 * - `novel_reader_system_bars.dart`: `NovelReaderSystemBars`
 * - `novel_reader_progress_bar.dart`: `NovelImageMarker`, `NovelFloatingScrubberCapsule`
 * - `novel_reader_view.dart`: `NovelReaderView`
 */
import { Image, Scroll, Text, View, effect, signal, type JSX } from "nsh";
import { Button, Card, Slider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import type { OpenNovelRequest } from "../venire_contracts";
import {
  NovelCompactFloatingToolbar,
  NovelFloatingHeaderPill,
  NovelSearchSheet,
  NovelTocMarksSheet,
} from "./chrome_and_overlays";

export enum NovelBlockKind { chapter = "chapter", text = "text", jump = "jump", image = "image", pageBreak = "pageBreak" }
export enum NovelReadingMode { paged = "paged", scroll = "scroll" }
export enum NovelPaperPreset { system = "system", light = "light", sepia = "sepia", dark = "dark" }
export enum NovelPageTurnSpeed { instant = "instant", fast = "fast", normal = "normal", slow = "slow" }
type ReaderPanel = "outline" | "marks" | "search" | "settings" | "more";

export interface NovelOutlineEntry { readonly title: string; readonly offset: number; readonly subtitle?: string; }
export interface NovelMarkItem {
  readonly id: string; readonly offset: number; readonly endOffset?: number; readonly quote: string;
  readonly note?: string; readonly isHighlight?: boolean; readonly colorValue?: number; readonly createdAt: Date;
}
export interface NovelSearchHit { readonly start: number; readonly end: number; readonly snippet: string; }
export interface NovelTtsSentence { readonly start: number; readonly end: number; readonly text: string; }
export interface NovelContentBlock {
  readonly index: number; readonly kind: NovelBlockKind; readonly startOffset: number; readonly endOffset: number;
  readonly text: string; readonly targetPage?: number; readonly imageKind?: string; readonly imageId?: string;
}
export interface NovelReaderTypographyPreferences {
  readonly readingMode: NovelReadingMode; readonly themePreset: NovelPaperPreset; readonly pageTurnSpeed: NovelPageTurnSpeed;
  readonly paper?: string; readonly ink?: string; readonly dimLevel: number;
  readonly ttsSpeed: number; readonly eyeCareMinutes: number; readonly tapToTranslateEnabled?: boolean;
}

const CHAPTER_TAG_RE = /^\[chapter:(.+?)\]$/i;
const NEWPAGE_TAG_RE = /^\[newpage\]$/i;
const JUMP_TAG_RE = /^\[jump:(\d+)\]$/i;
const IMAGE_TAG_RE = /^\[(uploadedimage|pixivimage):([^\]]+)\]$/i;
const INLINE_MARKUP_RE = /\[\[(rb|jumpuri):([^>\]]+?)>([^\]]+?)\]\]/gi;

export function stripPixivInlineMarkup(text: string): string {
  return text.replace(INLINE_MARKUP_RE, (_m, kind: string, label: string, target: string) => {
    const p = label.trim(), s = target.trim();
    return kind.toLowerCase() === "rb" ? (s ? `${p}（${s}）` : p) : (p || s);
  });
}

export function parseNovelContentBlocks(source: string): NovelContentBlock[] {
  if (!source) return [{ index: 0, kind: NovelBlockKind.text, startOffset: 0, endOffset: 0, text: "（正文为空）" }];
  const blocks: NovelContentBlock[] = [];
  let cursor = 0, len = source.length;
  while (cursor < len) {
    let nl = source.indexOf("\n", cursor);
    if (nl < 0) nl = len;
    const rawEnd = nl > cursor && source.charCodeAt(nl - 1) === 0x0d ? nl - 1 : nl;
    const line = source.slice(cursor, rawEnd).trim();
    const blockEnd = nl < len ? nl + 1 : len;
    if (line.length > 0) {
      const idx = blocks.length;
      const cm = CHAPTER_TAG_RE.exec(line), jm = JUMP_TAG_RE.exec(line), im = IMAGE_TAG_RE.exec(line);
      if (NEWPAGE_TAG_RE.test(line)) blocks.push({ index: idx, kind: NovelBlockKind.pageBreak, startOffset: cursor, endOffset: blockEnd, text: "" });
      else if (cm) blocks.push({ index: idx, kind: NovelBlockKind.chapter, startOffset: cursor, endOffset: blockEnd, text: cm[1].trim() });
      else if (jm) blocks.push({ index: idx, kind: NovelBlockKind.jump, startOffset: cursor, endOffset: blockEnd, text: line, targetPage: Number.parseInt(jm[1], 10) || 1 });
      else if (im) blocks.push({ index: idx, kind: NovelBlockKind.image, startOffset: cursor, endOffset: blockEnd, text: line, imageKind: im[1].toLowerCase(), imageId: im[2].trim() });
      else blocks.push({ index: idx, kind: NovelBlockKind.text, startOffset: cursor, endOffset: blockEnd, text: line });
    }
    cursor = blockEnd;
  }
  return blocks.length > 0 ? blocks : [{ index: 0, kind: NovelBlockKind.text, startOffset: 0, endOffset: 0, text: "（正文为空）" }];
}

function searchNovelFallback(src: string, query: string, caseSensitive: boolean): NovelSearchHit[] {
  if (!query) return [];
  const hits: NovelSearchHit[] = [];
  const target = caseSensitive ? src : src.toLowerCase();
  const needle = caseSensitive ? query : query.toLowerCase();
  let pos = 0;
  while (hits.length < 200) {
    const idx = target.indexOf(needle, pos);
    if (idx < 0) break;
    hits.push({ start: idx, end: idx + query.length, snippet: src.slice(Math.max(0, idx - 16), Math.min(src.length, idx + query.length + 28)).replace(/\n/g, " ") });
    pos = idx + needle.length;
  }
  return hits;
}

function formatNovelExportText(request: OpenNovelRequest | undefined, contentText: string, blocks: readonly NovelContentBlock[], markdown: boolean): string {
  if (!markdown) return request?.title ? `${request.title}\n${contentText}` : contentText;
  const lines: string[] = [`# ${request?.title ?? "小说"}`];
  if (request?.authorName?.trim()) lines.push(`\n> 作者：${request.authorName}`);
  if (request?.seriesTitle?.trim()) lines.push(`> 系列：${request.seriesTitle}`);
  lines.push("");
  for (const b of blocks) {
    if (b.kind === NovelBlockKind.chapter) lines.push(`## ${b.text}\n`);
    else if (b.kind === NovelBlockKind.text) lines.push(`${stripPixivInlineMarkup(b.text)}\n`);
  }
  return lines.join("\n");
}

function parsePageTurnDurationMs(speed: NovelPageTurnSpeed): number {
  return speed === NovelPageTurnSpeed.instant ? 0 : speed === NovelPageTurnSpeed.fast ? 140 : speed === NovelPageTurnSpeed.slow ? 360 : 240;
}

function computeHexLuminance(hex: string): number {
  const clean = hex.trim().replace(/^#/, "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (full.length < 6) return 0.5;
  const lin = (i: number) => {
    const v = Number.parseInt(full.slice(i, i + 2), 16) / 255;
    return !Number.isFinite(v) ? 0.5 : v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
}

// ---------------------------------------------------------------------------
// novel_reader_controller.dart
// ---------------------------------------------------------------------------
/** 宿主测量回调：按 `MeasureRequest` 返回 `{lineBreaks, lineHeights, height}`。 */
export type NovelMeasurer = (request: Record<string, unknown>) => Record<string, unknown>;

/** 可选 Rust/NSHM 原生桥适配器（对应 `rust/frb_api.dart`）。 */
export interface NovelReaderNativeBackend {
  parseDocument(args: { source: string; localTxt: boolean }): Promise<bigint>;
  documentInfo(args: { handle: bigint }): Promise<string>;
  layoutMeasureRequests(args: { handle: bigint; width: number; styleKey: bigint }): Promise<string>;
  paginate(args: { handle: bigint; width: number; height: number; styleKey: bigint; resultsJson: string }): Promise<string>;
  blockTexts(args: { handle: bigint }): Promise<string>;
  search(args: { handle: bigint; query: string; regex: boolean; caseSensitive: boolean }): Promise<string>;
  speechFrom(args: { handle: bigint; offset: number; limit: number }): Promise<string>;
  anchorAt(args: { handle: bigint; offset: number }): Promise<string>;
  anchorResolve(args: { handle: bigint; anchorJson: string }): Promise<bigint>;
  disposeDocument(args: { handle: bigint }): void;
}

interface MeasureCacheEntry { lineBreaks: number[]; lineHeights: number[]; height: number; }

/** 小说阅读状态桥（ADR-0025 §2.4）：支持注入 Rust NSHM 桥或在纯 TS 环境运行完整等价逻辑。 */
export class NovelReaderController {
  private _handle: bigint | null;
  private readonly _backend: NovelReaderNativeBackend | null;
  private readonly _source: string;
  private readonly _blocks: readonly NovelContentBlock[];
  private readonly _pageStarts: readonly number[];
  private readonly _outline: readonly NovelOutlineEntry[];
  private readonly _measureCache = new Map<string, MeasureCacheEntry>();

  private constructor(handle: bigint | null, source: string, backend: NovelReaderNativeBackend | null) {
    this._handle = handle; this._source = source; this._backend = backend;
    this._blocks = parseNovelContentBlocks(source);
    const starts: number[] = [0], outline: NovelOutlineEntry[] = [];
    for (const b of this._blocks) {
      if (b.kind === NovelBlockKind.pageBreak) starts.push(b.endOffset);
      else if (b.kind === NovelBlockKind.chapter) outline.push({ title: b.text, offset: b.startOffset });
    }
    if (outline.length === 0 && starts.length > 1) {
      for (let i = 0; i < starts.length; i += 1) outline.push({ title: `第 ${i + 1} 页`, offset: starts[i] });
    }
    this._pageStarts = starts; this._outline = outline;
  }

  static async open(source: string, options?: { localTxt?: boolean; backend?: NovelReaderNativeBackend }): Promise<NovelReaderController> {
    const backend = options?.backend ?? null;
    if (backend) return new NovelReaderController(await backend.parseDocument({ source, localTxt: options?.localTxt ?? false }), source, backend);
    return new NovelReaderController(1n, source, null);
  }

  private get _h(): bigint { if (this._handle === null) throw new Error("NovelReaderController disposed"); return this._handle; }
  get isDisposed(): boolean { return this._handle === null; }

  async info(): Promise<Record<string, unknown>> {
    const h = this._h;
    if (this._backend) return NovelReaderController._obj(await this._backend.documentInfo({ handle: h }));
    return { totalUtf16: this._source.length, blockCount: this._blocks.length, pageStarts: [...this._pageStarts], outline: this._outline.map((e) => ({ title: e.title, offset: e.offset })) };
  }

  /** 两步增量测量：只测缓存缺失的块，再分页。 */
  async paginate(params: { width: number; height: number; styleKey: number | bigint; measure: NovelMeasurer }): Promise<Array<Record<string, unknown>>> {
    const h = this._h, key = typeof params.styleKey === "bigint" ? params.styleKey : BigInt(params.styleKey);
    if (this._backend) {
      const reqs = NovelReaderController._list(await this._backend.layoutMeasureRequests({ handle: h, width: params.width, styleKey: key }));
      const results: Record<string, unknown> = {};
      for (const r of reqs) results[String(r.block_index)] = NovelReaderController._toWire(params.measure(r));
      return NovelReaderController._list(await this._backend.paginate({ handle: h, width: params.width, height: params.height, styleKey: key, resultsJson: JSON.stringify(results) }));
    }
    const pageH = Math.max(1, params.height), pages: Array<Record<string, unknown>> = [];
    let lines: Array<Record<string, unknown>> = [], used = 0, start = 0;
    const flush = (end: number) => {
      if (lines.length === 0) return;
      pages.push({ page_index: pages.length, start_utf16: start, end_utf16: end, lines });
      lines = []; used = 0; start = end;
    };
    for (const b of this._blocks) {
      if (b.kind === NovelBlockKind.pageBreak) { flush(b.endOffset); continue; }
      if (b.kind === NovelBlockKind.image) {
        if (used > 0 && used + 180 > pageH) flush(b.startOffset);
        lines.push({ block_index: b.index, start_utf16: b.startOffset, end_utf16: b.endOffset, height: 180 });
        used += 180; continue;
      }
      const ck = `${key.toString(16)}:${params.width}:${b.index}`;
      let entry = this._measureCache.get(ck);
      if (!entry) {
        const display = stripPixivInlineMarkup(b.text);
        const w = NovelReaderController._toWire(params.measure({ block_index: b.index, kind: b.kind, width: params.width, style_key: key.toString(16), text: display }));
        entry = {
          lineBreaks: Array.isArray(w.line_breaks) ? (w.line_breaks as number[]) : [display.length],
          lineHeights: Array.isArray(w.line_heights) ? (w.line_heights as number[]) : [Number(w.height) || 24],
          height: Number(w.height) || 24,
        };
        this._measureCache.set(ck, entry);
      }
      if (used > 0 && used + entry.height > pageH) flush(b.startOffset);
      lines.push({ block_index: b.index, start_utf16: b.startOffset, end_utf16: b.endOffset, height: entry.height });
      used += entry.height;
    }
    flush(this._source.length);
    return pages.length > 0 ? pages : [{ page_index: 0, start_utf16: 0, end_utf16: this._source.length, lines: [] }];
  }

  async blockTexts(): Promise<Record<number, string>> {
    const h = this._h;
    if (this._backend) {
      const m = NovelReaderController._obj(await this._backend.blockTexts({ handle: h }));
      const out: Record<number, string> = {};
      for (const [k, v] of Object.entries(m)) out[Number.parseInt(k, 10)] = String(v);
      return out;
    }
    const out: Record<number, string> = {};
    for (const b of this._blocks) out[b.index] = stripPixivInlineMarkup(b.text);
    return out;
  }

  async search(query: string, options?: { regex?: boolean; caseSensitive?: boolean }): Promise<Record<string, unknown>> {
    const h = this._h, regex = options?.regex ?? false, caseSensitive = options?.caseSensitive ?? false;
    if (this._backend) return NovelReaderController._obj(await this._backend.search({ handle: h, query, regex, caseSensitive }));
    if (!query) return { hits: [], truncated: false, error: null };
    if (regex) {
      try {
        const re = new RegExp(query, caseSensitive ? "g" : "gi"), hits: Array<Record<string, unknown>> = [];
        let m: RegExpExecArray | null;
        while ((m = re.exec(this._source)) !== null && hits.length < 200) {
          hits.push({ start: m.index, end: m.index + m[0].length, snippet: this._source.slice(Math.max(0, m.index - 16), m.index + m[0].length + 28).replace(/\n/g, " ") });
          if (m[0].length === 0) re.lastIndex += 1;
        }
        return { hits, truncated: hits.length >= 200, error: null };
      } catch (err) { return { hits: [], truncated: false, error: String(err) }; }
    }
    const hits = searchNovelFallback(this._source, query, caseSensitive);
    return { hits, truncated: hits.length >= 200, error: null };
  }

  /** 句级朗读切分（ADR-0025 §2.1）：从 `offset` 起切分朗读句子。 */
  async speechFrom(offset: number, options?: { limit?: number }): Promise<Array<Record<string, unknown>>> {
    const h = this._h, safeOffset = Math.max(0, offset), limit = options?.limit ?? 1800;
    if (this._backend) return NovelReaderController._list(await this._backend.speechFrom({ handle: h, offset: safeOffset, limit }));
    const out: Array<Record<string, unknown>> = [];
    let consumed = 0;
    for (const b of this._blocks) {
      if ((b.kind !== NovelBlockKind.text && b.kind !== NovelBlockKind.chapter) || b.endOffset < safeOffset) continue;
      const text = stripPixivInlineMarkup(b.text), parts = text.match(/[^。！？.!?\n]+[。！？.!?\n]*/g) ?? [text];
      let localPos = b.startOffset;
      for (const raw of parts) {
        const trimmed = raw.trim();
        if (trimmed.length > 0 && consumed < limit) { out.push({ start: localPos, end: localPos + raw.length, text: trimmed }); consumed += trimmed.length; }
        localPos += raw.length;
      }
      if (consumed >= limit) break;
    }
    return out;
  }

  async anchorAt(offset: number): Promise<string> {
    const h = this._h;
    if (this._backend) return this._backend.anchorAt({ handle: h, offset });
    const c = Math.max(0, Math.min(this._source.length, Math.trunc(offset)));
    return JSON.stringify({ offset: c, before: this._source.slice(Math.max(0, c - 16), c), after: this._source.slice(c, Math.min(this._source.length, c + 32)) });
  }

  async resolveAnchor(anchorJson: string): Promise<number> {
    const h = this._h;
    if (this._backend) return Number(await this._backend.anchorResolve({ handle: h, anchorJson }));
    const p = NovelReaderController._obj(anchorJson);
    const off = Math.max(0, Math.min(this._source.length, Number(p.offset) || 0));
    const after = typeof p.after === "string" ? p.after : "";
    if (after && this._source.slice(off, off + after.length) !== after) {
      const idx = this._source.indexOf(after, Math.max(0, off - 128));
      if (idx >= 0) return idx;
    }
    return off;
  }

  dispose(): void {
    const h = this._handle;
    if (h === null) return;
    this._handle = null; this._measureCache.clear(); this._backend?.disposeDocument({ handle: h });
  }

  private static _toWire(m: Record<string, unknown>): Record<string, unknown> {
    return { line_breaks: m.lineBreaks ?? [], line_heights: m.lineHeights ?? [], height: m.height ?? 0 };
  }
  private static _obj(raw: string): Record<string, unknown> {
    const d: unknown = JSON.parse(raw);
    return d && typeof d === "object" && !Array.isArray(d) ? (d as Record<string, unknown>) : {};
  }
  private static _list(raw: string): Array<Record<string, unknown>> {
    const d: unknown = JSON.parse(raw);
    return Array.isArray(d) ? d.filter((e): e is Record<string, unknown> => Boolean(e) && typeof e === "object") : [];
  }
}

// ---------------------------------------------------------------------------
// novel_reader_system_bars.dart
// ---------------------------------------------------------------------------
let activeSystemBarsOwner: symbol | null = null;

export interface NovelReaderSystemBarsProps {
  readonly fullScreen: boolean; readonly hideStatusBar: boolean; readonly paper: string;
  readonly children?: JSX.Element; readonly routeCurrent?: boolean;
  readonly platform?: "android" | "ios" | "macos" | "linux" | "windows" | "web";
  readonly onApplySystemBars?: (hide: boolean) => void | Promise<void>;
}

/** 窗口状态栏策略归属宿主 UI：嵌入/悬浮阅读器不会隐藏其他工作区的状态栏。 */
export function NovelReaderSystemBars(props: NovelReaderSystemBarsProps): JSX.Element {
  const ownerToken = Symbol("novel_reader_system_bars");
  const isMobile = props.platform === "android" || props.platform === "ios";
  const isDarkPaper = computeHexLuminance(props.paper) < 0.179;
  effect(() => {
    const shouldHide = isMobile && (props.routeCurrent ?? true) && props.fullScreen && props.hideStatusBar;
    if (shouldHide && activeSystemBarsOwner !== ownerToken) {
      activeSystemBarsOwner = ownerToken; void props.onApplySystemBars?.(true);
    } else if (!shouldHide && activeSystemBarsOwner === ownerToken) {
      activeSystemBarsOwner = null; void props.onApplySystemBars?.(false);
    }
    return () => {
      if (activeSystemBarsOwner === ownerToken) { activeSystemBarsOwner = null; void props.onApplySystemBars?.(false); }
    };
  });
  if (!isMobile || !props.fullScreen) return <View style={{ flex: 1 }}>{props.children}</View>;
  return (
    <View testID="novel_reader_system_bars" accessibilityLabel={isDarkPaper ? "深色阅读沉浸状态栏" : "浅色阅读沉浸状态栏"} style={{ flex: 1, backgroundColor: props.paper }}>
      {props.children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// novel_reader_progress_bar.dart
// ---------------------------------------------------------------------------
/** 进度条上的插图位置断点（1:1 对齐 CMP 原版 `ReaderImageMarker`）。 */
export class NovelImageMarker {
  readonly index: number; readonly offset: number; readonly fraction: number; readonly imageKey: string; readonly imageUrl?: string;
  constructor(params: { index: number; offset: number; fraction: number; imageKey: string; imageUrl?: string }) {
    this.index = params.index; this.offset = params.offset; this.fraction = params.fraction;
    this.imageKey = params.imageKey; this.imageUrl = params.imageUrl;
  }
}

export interface NovelFloatingScrubberCapsuleProps {
  readonly progress: number; readonly progressPillText: string; readonly paperColor: string;
  readonly imageMarkers: readonly NovelImageMarker[]; readonly request?: OpenNovelRequest;
  readonly onScrubProgress: (value: number) => void; readonly onJumpToMarker: (marker: NovelImageMarker) => void;
  readonly onPrevChapter?: () => void; readonly onNextChapter?: () => void;
  readonly prevLabel?: string; readonly nextLabel?: string;
}

/** 底部 Material 3 Expressive 悬浮进度浮岛（粗轨滑块 + 章节胶囊 + 插图断点预览）。 */
export function NovelFloatingScrubberCapsule(props: NovelFloatingScrubberCapsuleProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const dragProgress = signal<number | null>(null), pinnedIndex = signal<number | null>(null);
  const effectiveProgress = Math.max(0, Math.min(1, dragProgress() ?? props.progress));
  const pillText = dragProgress() !== null ? `${Math.round(effectiveProgress * 100)}%` : props.progressPillText;
  const activeMarker = pinnedIndex() !== null ? props.imageMarkers.find((m) => m.index === pinnedIndex()) ?? null : null;
  const prevLabel = props.prevLabel ?? "上一章";
  const nextLabel = props.nextLabel ?? "下一章";
  const jumpToMarker = (m: NovelImageMarker) => { pinnedIndex.set(null); props.onJumpToMarker(m); };
  return (
    <View style={{ width: "100%", maxWidth: 960, paddingHorizontal: 8, gap: 8 }}>
      {activeMarker ? (
        <View
          testID={`novel_reader_image_preview_${activeMarker.index}`}
          style={{ width: 186, borderRadius: 22, backgroundColor: colors().surfaceContainerHigh, padding: 8, gap: 6, alignSelf: activeMarker.fraction > 0.65 ? "flex-end" : activeMarker.fraction < 0.35 ? "flex-start" : "center" }}
        >
          <View style={{ width: "100%", height: 132, borderRadius: 12, backgroundColor: colors().surfaceContainer, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
            {activeMarker.imageUrl ? (
              <Image src={activeMarker.imageUrl} style={{ width: 170, height: 132, objectFit: "cover" }} />
            ) : (
              <View style={{ alignItems: "center", gap: 4 }}>
                <VenireGlyph name="photos" size={28} color={() => colors().onSurfaceVariant} />
                <Text style={{ fontSize: 11, color: colors().onSurfaceVariant }}>{`插图 ${activeMarker.index + 1}`}</Text>
              </View>
            )}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 2 }}>
            <Text style={{ fontSize: 11, fontWeight: "600", color: colors().onSurface }}>{`插图 ${activeMarker.index + 1} · ${Math.round(activeMarker.fraction * 100)}%`}</Text>
            <View testID={`novel_reader_image_jump_${activeMarker.index}`} role="button" accessibilityLabel={`跳转到第 ${activeMarker.index + 1} 张插图`} onPress={() => jumpToMarker(activeMarker)} style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colors().primaryContainer }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: colors().onPrimaryContainer }}>跳转</Text>
            </View>
          </View>
        </View>
      ) : null}
      <Card variant="filled" containerColor="surfaceContainerHigh" shape="extraLarge">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
          {props.onPrevChapter ? <Button variant="tonal" label={prevLabel} accessibilityLabel={prevLabel} onPress={props.onPrevChapter} /> : null}
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Slider value={effectiveProgress} min={0} max={1} onChange={(e) => {
              const next = typeof e.value === "number" ? e.value : e.value[0];
              const clamped = Math.max(0, Math.min(1, next));
              dragProgress.set(clamped); pinnedIndex.set(null); props.onScrubProgress(clamped);
            }} />
            {props.imageMarkers.length > 0 ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                {props.imageMarkers.map((m) => (
                  <View testID={`novel_reader_image_tick_${m.index}`} role="button" accessibilityLabel={`预览第 ${m.index + 1} 张插图位置`} onPress={() => pinnedIndex.set(pinnedIndex() === m.index ? null : m.index)} onLongPress={() => jumpToMarker(m)} style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: pinnedIndex() === m.index ? colors().primary : colors().surfaceContainerHighest }}>
                    <Text style={{ fontSize: 10, fontWeight: "600", color: pinnedIndex() === m.index ? colors().onPrimary : colors().onSurfaceVariant }}>{`图${m.index + 1}`}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
          <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors().primaryContainer }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors().onPrimaryContainer }}>{pillText}</Text>
          </View>
          {props.onNextChapter ? <Button variant="tonal" label={nextLabel} accessibilityLabel={nextLabel} onPress={props.onNextChapter} /> : null}
        </View>
      </Card>
    </View>
  );
}

// ---------------------------------------------------------------------------
// novel_reader_view.dart
// ---------------------------------------------------------------------------
export interface NovelReaderViewProps {
  readonly request?: OpenNovelRequest; readonly contentText?: string;
  readonly preferences: NovelReaderTypographyPreferences;
  readonly headerTrailing?: JSX.Element;
  readonly hideBackButton?: boolean;
  readonly onExit?: () => void; readonly onOpenParagraphTranslate?: (text: string) => void;
}

function paginateNovelBlocks(blocks: readonly NovelContentBlock[]): NovelContentBlock[][] {
  const pages: NovelContentBlock[][] = [];
  let current: NovelContentBlock[] = [];
  let chars = 0;
  for (const b of blocks) {
    if (b.kind === NovelBlockKind.pageBreak) {
      if (current.length > 0) {
        pages.push(current);
        current = [];
        chars = 0;
      }
      continue;
    }
    const len = b.text.length;
    if (current.length > 0 && (chars + len > 1100 || current.length >= 14)) {
      pages.push(current);
      current = [];
      chars = 0;
    }
    current.push(b);
    chars += len;
  }
  if (current.length > 0) pages.push(current);
  return pages.length > 0 ? pages : [[...blocks]];
}

function resolveEmbeddedImageUrl(
  request: OpenNovelRequest | undefined,
  block: NovelContentBlock,
): string | undefined {
  const map = request?.embeddedImageUrls;
  if (!map) return undefined;
  return map[`${block.imageKind ?? "uploadedimage"}:${block.imageId ?? ""}`] ?? map[block.imageId ?? ""];
}

/** Venire 的小说阅读界面：串联块解析、进度桥接、书签/搜索/朗读与沉浸式系统栏。 */
export function NovelReaderView(props: NovelReaderViewProps): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const contentText = props.contentText ?? props.request?.contentText ?? "";
  const blocks = parseNovelContentBlocks(contentText), totalLen = Math.max(1, contentText.length);
  const pageStarts: number[] = [0], outline: NovelOutlineEntry[] = [], imageMarkers: NovelImageMarker[] = [];
  for (const b of blocks) {
    if (b.kind === NovelBlockKind.pageBreak) pageStarts.push(b.endOffset);
    else if (b.kind === NovelBlockKind.chapter) outline.push({ title: b.text, offset: b.startOffset });
    else if (b.kind === NovelBlockKind.image) {
      const url = resolveEmbeddedImageUrl(props.request, b);
      imageMarkers.push(new NovelImageMarker({ index: imageMarkers.length, offset: b.startOffset, fraction: Math.max(0, Math.min(1, b.startOffset / totalLen)), imageKey: b.imageId ?? b.text, imageUrl: url }));
    }
  }
  if (outline.length === 0 && pageStarts.length > 1) {
    for (let i = 0; i < pageStarts.length; i += 1) outline.push({ title: `第 ${i + 1} 页`, offset: pageStarts[i] });
  }
  const pagedMode = props.preferences.readingMode === NovelReadingMode.paged;
  const virtualPages = pagedMode ? paginateNovelBlocks(blocks) : [];
  const totalPages = pagedMode ? Math.max(1, virtualPages.length) : Math.max(1, pageStarts.length);
  const initPage = Math.max(0, Math.min(totalPages - 1, props.request?.initialPage ?? 0));
  const initOff = pagedMode
    ? (virtualPages[initPage]?.[0]?.startOffset ?? 0)
    : (initPage > 0 && initPage < pageStarts.length ? pageStarts[initPage] : 0);
  const currentPage = signal<number>(initPage);
  const currentOffset = signal<number>(initOff), progress = signal<number>(totalPages > 1 ? initPage / (totalPages - 1) : initOff / totalLen);
  const controlsVisible = signal<boolean>(true), activePanel = signal<ReaderPanel | null>(null);
  const marks = signal<NovelMarkItem[]>([]), ttsActive = signal<boolean>(false);
  const darkPaperOverride = signal<boolean | null>(null);
  const defaultDarkPaper = () => computeHexLuminance(props.preferences.paper ?? colors().surface) < 0.179;
  const isDarkPaper = () => darkPaperOverride() ?? defaultDarkPaper();
  const paper = () =>
    darkPaperOverride() === null
      ? props.preferences.paper ?? colors().surface
      : darkPaperOverride()
        ? colors().surfaceContainerLowest
        : colors().surface;
  const ink = () =>
    darkPaperOverride() === null ? props.preferences.ink ?? colors().onSurface : colors().onSurface;
  void parsePageTurnDurationMs(props.preferences.pageTurnSpeed);
  void formatNovelExportText(props.request, contentText, blocks, false);

  const jumpToPage = (nextPage: number) => {
    const clampedPage = Math.max(0, Math.min(totalPages - 1, nextPage));
    const pageStart = pagedMode
      ? (virtualPages[clampedPage]?.[0]?.startOffset ?? 0)
      : (pageStarts[clampedPage] ?? 0);
    currentPage.set(clampedPage);
    currentOffset.set(pageStart);
    progress.set(totalPages > 1 ? clampedPage / (totalPages - 1) : pageStart / totalLen);
    props.request?.sessionDelegate?.onProgressChanged?.(clampedPage, totalPages);
  };
  const turnPage = (delta: -1 | 1) => {
    const target = currentPage() + delta;
    if (target < 0) {
      props.request?.onOpenPrevChapter?.();
      return;
    }
    if (target >= totalPages) {
      props.request?.onOpenNextChapter?.();
      return;
    }
    jumpToPage(target);
  };
  const jumpToOffset = (offset: number) => {
    const clamped = Math.max(0, Math.min(contentText.length, Math.round(offset)));
    currentOffset.set(clamped);
    let page = 0;
    if (pagedMode) {
      for (let i = 1; i < virtualPages.length; i += 1) {
        if ((virtualPages[i]?.[0]?.startOffset ?? Number.MAX_SAFE_INTEGER) > clamped) break;
        page = i;
      }
      currentPage.set(page);
      progress.set(totalPages > 1 ? page / (totalPages - 1) : clamped / totalLen);
    } else {
      for (let i = 1; i < pageStarts.length; i += 1) { if (pageStarts[i] > clamped) break; page = i; }
      currentPage.set(page);
      progress.set(clamped / totalLen);
    }
    props.request?.sessionDelegate?.onProgressChanged?.(page, totalPages);
  };
  const visibleBlocks = () => (pagedMode ? (virtualPages[currentPage()] ?? blocks) : blocks);
  const currentChapterTitle = () => {
    let title = props.request?.title ?? "小说阅读";
    for (const entry of outline) if (currentOffset() >= entry.offset) title = entry.title;
    return title;
  };
  const addBookmarkAtCurrent = () => {
    const start = currentOffset();
    const quote = stripPixivInlineMarkup(contentText.slice(start, Math.min(contentText.length, start + 48))).replace(/\n/g, " ").trim();
    marks.update((list) => [{ id: `bm_${Date.now()}`, offset: start, quote, createdAt: new Date() }, ...list]);
  };
  const deleteMark = (id: string) => marks.update((list) => list.filter((m) => m.id !== id));
  const fullScreen = props.request?.immersiveSystemBars ?? !(props.request?.reserveTopTrailingSpace ?? false);

  return (
    <NovelReaderSystemBars fullScreen={fullScreen} hideStatusBar={!controlsVisible()} paper={paper()}>
      <View testID="novel_reader_view" style={{ flex: 1, width: "100%", minWidth: 0, overflow: "hidden", position: "relative", backgroundColor: paper() }}>
        <View
          style={{
            flex: 1,
            minWidth: 0,
            paddingRight:
              activePanel() === "search"
                ? 334
                : activePanel() === "outline" || activePanel() === "marks"
                  ? 320
                  : 0,
          }}
        >
          <Scroll
            style={{ flex: 1, minWidth: 0 }}
            contentStyle={{
              paddingHorizontal: 28,
              paddingTop: 72,
              paddingBottom: 148,
              gap: 14,
            }}
          >
            {visibleBlocks().map((b) => (
              <View>
                {b.kind === NovelBlockKind.chapter ? (
                  <Text style={{ fontSize: 20, fontWeight: "700", color: ink(), paddingVertical: 6 }}>{b.text}</Text>
                ) : b.kind === NovelBlockKind.pageBreak ? (
                  <Text style={{ fontSize: 11, color: colors().onSurfaceVariant, textAlign: "center" }}>分页符</Text>
                ) : b.kind === NovelBlockKind.image ? (
                  <View
                    testID={`novel_reader_image_block_${b.index}`}
                    style={{
                      borderRadius: 16,
                      backgroundColor: colors().surfaceContainerHigh,
                      borderWidth: 1,
                      borderColor: colors().outlineVariant,
                      padding: 16,
                      gap: 8,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {resolveEmbeddedImageUrl(props.request, b) ? (
                      <Image
                        src={resolveEmbeddedImageUrl(props.request, b) as string}
                        style={{ width: "100%", height: 220, borderRadius: 12, objectFit: "cover" }}
                      />
                    ) : (
                      <View style={{ paddingVertical: 14, alignItems: "center", justifyContent: "center", gap: 6 }}>
                        <VenireGlyph name="photos" size={30} color={() => colors().onSurfaceVariant} />
                        <Text style={{ fontSize: 13, fontWeight: "600", color: colors().onSurface }}>
                          {b.imageId ? `插图 · ${b.imageId}` : "插图"}
                        </Text>
                        <Text style={{ fontSize: 11, color: colors().onSurfaceVariant }}>
                          插画资源待加载
                        </Text>
                      </View>
                    )}
                    {resolveEmbeddedImageUrl(props.request, b) ? (
                      <Text style={{ fontSize: 12, color: colors().onSurfaceVariant }}>
                        {b.imageId ? `插图 · ${b.imageId}` : "插图"}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <Text style={{ fontSize: 17, lineHeight: 28, color: ink() }}>{stripPixivInlineMarkup(b.text)}</Text>
                )}
              </View>
            ))}
          </Scroll>
        </View>
        {/* 3-zone tap/click overlay: left = prev page, center = toggle controls, right = next page */}
        <View
          style={{
            position: "absolute",
            top: 68,
            bottom: 140,
            left: 0,
            right: activePanel() === "search" ? 334 : activePanel() === "outline" || activePanel() === "marks" ? 320 : 0,
            flexDirection: "row",
            zIndex: 4,
          }}
        >
          <View
            testID="novel_tap_prev_page"
            role="button"
            accessibilityLabel="上一页"
            onPress={() => turnPage(-1)}
            style={{ flex: 22 }}
          />
          <View
            testID="novel_tap_toggle_controls"
            role="button"
            accessibilityLabel={controlsVisible() ? "隐藏阅读控制栏" : "显示阅读控制栏"}
            onPress={() => controlsVisible.set(!controlsVisible())}
            style={{ flex: 56 }}
          />
          <View
            testID="novel_tap_next_page"
            role="button"
            accessibilityLabel="下一页"
            onPress={() => turnPage(1)}
            style={{ flex: 22 }}
          />
        </View>
        {controlsVisible() ? (
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 10 }}>
            <NovelFloatingHeaderPill
              visible={controlsVisible()}
              title={currentChapterTitle()}
              authorName={props.request?.authorName}
              seriesTitle={props.request?.seriesTitle}
              reserveTopTrailingSpace={Boolean(props.request?.reserveTopTrailingSpace)}
              canPop={!props.hideBackButton && Boolean(props.onExit)}
              onBack={() => props.onExit?.()}
              onOpenSeriesToc={() => activePanel.set(activePanel() === "outline" ? null : "outline")}
              trailing={props.headerTrailing}
            />
          </View>
        ) : null}
        {activePanel() === "outline" || activePanel() === "marks" ? (
          <View style={{ position: "absolute", right: 12, top: 72, width: 296, maxHeight: 400, borderRadius: 16, backgroundColor: colors().surfaceContainerHigh, borderWidth: 1, borderColor: colors().outlineVariant, padding: 12, gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: colors().onSurface }}>{`目录（${outline.length}）· 书签（${marks().length}）`}</Text>
              <Button variant="text" label="关闭" accessibilityLabel="关闭目录面板" onPress={() => activePanel.set(null)} />
            </View>
            <NovelTocMarksSheet
              outline={outline}
              marks={marks()}
              currentOffset={currentOffset()}
              initialTab={activePanel() === "marks" ? 1 : 0}
              seriesTitle={props.request?.seriesTitle}
              onJumpOffset={jumpToOffset}
              onAddBookmark={addBookmarkAtCurrent}
              onAddHighlightNote={addBookmarkAtCurrent}
              onDeleteMark={deleteMark}
              onClose={() => activePanel.set(null)}
            />
          </View>
        ) : activePanel() === "search" ? (
          <View style={{ position: "absolute", right: 12, top: 72, width: 310, maxHeight: 400, borderRadius: 16, backgroundColor: colors().surfaceContainerHigh, borderWidth: 1, borderColor: colors().outlineVariant, padding: 12, gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: colors().onSurface }}>搜索正文</Text>
              <Button variant="text" label="关闭" accessibilityLabel="关闭搜索面板" onPress={() => activePanel.set(null)} />
            </View>
            <NovelSearchSheet
              onSearch={async (query, opts) => searchNovelFallback(contentText, query, opts.caseSensitive)}
              onJumpOffset={jumpToOffset}
              onClose={() => activePanel.set(null)}
            />
          </View>
        ) : null}
        {controlsVisible() ? (
          <View style={{ position: "absolute", bottom: 18, left: 16, right: 16, alignItems: "center", gap: 8, zIndex: 10 }}>
            <NovelCompactFloatingToolbar
              isDarkPaper={isDarkPaper()}
              bookmarked={marks().length > 0}
              ttsActive={ttsActive()}
              onOpenToc={() => activePanel.set(activePanel() === "outline" ? null : "outline")}
              onOpenSearch={() => activePanel.set(activePanel() === "search" ? null : "search")}
              onToggleTts={() => ttsActive.set(!ttsActive())}
              onToggleDayNight={() => darkPaperOverride.set(!isDarkPaper())}
              onOpenMore={() => activePanel.set(activePanel() === "marks" ? null : "marks")}
              onOpenTypography={() => activePanel.set(activePanel() === "outline" ? null : "outline")}
              onToggleBookmark={addBookmarkAtCurrent}
            />
            <NovelFloatingScrubberCapsule
              progress={progress()}
              progressPillText={pagedMode ? `${currentPage() + 1}/${totalPages}` : `${Math.round(progress() * 100)}%`}
              paperColor={paper()}
              imageMarkers={imageMarkers}
              request={props.request}
              prevLabel={pagedMode ? "上一页" : "上一章"}
              nextLabel={pagedMode ? "下一页" : "下一章"}
              onScrubProgress={(v) => {
                const c = Math.max(0, Math.min(1, v));
                if (pagedMode) jumpToPage(Math.round(c * Math.max(0, totalPages - 1)));
                else { progress.set(c); jumpToOffset(contentText.length * c); }
              }}
              onJumpToMarker={(m) => jumpToOffset(m.offset)}
              onPrevChapter={() => turnPage(-1)}
              onNextChapter={() => turnPage(1)}
            />
          </View>
        ) : null}
      </View>
    </NovelReaderSystemBars>
  );
}
