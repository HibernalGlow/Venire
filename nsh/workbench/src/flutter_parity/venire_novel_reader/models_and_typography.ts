/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_novel_reader/lib/src/`:
 * - `novel_reader_models.dart`
 * - Re-exports `novel_typography.dart` + `novel_reader_advanced_settings.dart` (`./novel_typography_prefs.ts`)
 * - Re-exports `night_reader_document.dart` + `night_reader_marks_bridge.dart` (`./night_reader_bridge.ts`)
 */
import type { OpenNovelRequest } from '../venire_contracts.ts';

export class NovelOutlineEntry {
  readonly title: string;
  readonly offset: number;
  readonly subtitle?: string;
  constructor(p: { title: string; offset: number; subtitle?: string }) {
    this.title = p.title;
    this.offset = p.offset;
    this.subtitle = p.subtitle;
  }
}

export class NovelMarkItem {
  readonly id: string;
  readonly offset: number;
  readonly endOffset?: number;
  readonly quote: string;
  readonly note: string;
  readonly isHighlight: boolean;
  readonly colorValue: number;
  readonly createdAt: Date;
  constructor(p: {
    id: string;
    offset: number;
    endOffset?: number;
    quote: string;
    note?: string;
    isHighlight?: boolean;
    colorValue?: number;
    createdAt: Date;
  }) {
    this.id = p.id;
    this.offset = p.offset;
    this.endOffset = p.endOffset;
    this.quote = p.quote;
    this.note = p.note ?? '';
    this.isHighlight = p.isHighlight ?? false;
    this.colorValue = p.colorValue ?? 0xffffc857;
    this.createdAt = p.createdAt;
  }
}

export class NovelSearchHit {
  readonly start: number;
  readonly end: number;
  readonly snippet: string;
  constructor(p: { start: number; end: number; snippet: string }) {
    this.start = p.start;
    this.end = p.end;
    this.snippet = p.snippet;
  }
}

export class NovelTtsSentence {
  readonly start: number;
  readonly end: number;
  readonly text: string;
  constructor(p: { start: number; end: number; text: string }) {
    this.start = p.start;
    this.end = p.end;
    this.text = p.text;
  }
}

export enum NovelBlockKind {
  chapter = 'chapter',
  text = 'text',
  jump = 'jump',
  image = 'image',
  pageBreak = 'pageBreak',
}

export class NovelContentBlock {
  readonly index: number;
  readonly kind: NovelBlockKind;
  readonly startOffset: number;
  readonly endOffset: number;
  readonly text: string;
  readonly targetPage?: number;
  readonly imageKind?: string;
  readonly imageId?: string;
  constructor(p: {
    index: number;
    kind: NovelBlockKind;
    startOffset: number;
    endOffset: number;
    text: string;
    targetPage?: number;
    imageKind?: string;
    imageId?: string;
  }) {
    this.index = p.index;
    this.kind = p.kind;
    this.startOffset = p.startOffset;
    this.endOffset = p.endOffset;
    this.text = p.text;
    this.targetPage = p.targetPage;
    this.imageKind = p.imageKind;
    this.imageId = p.imageId;
  }
}

const CHAPTER_TAG_RE = /^\[chapter:(.+?)\]$/i;
const NEWPAGE_TAG_RE = /^\[newpage\]$/i;
const JUMP_TAG_RE = /^\[jump:(\d+)\]$/i;
const IMAGE_TAG_RE = /^\[(uploadedimage|pixivimage):([^\]]+)\]$/i;
const INLINE_MARKUP_RE = /\[\[(rb|jumpuri):([^>\]]+?)>([^\]]+?)\]\]/gi;

export function parseNovelContentBlocks(source: string): NovelContentBlock[] {
  const empty = () => [
    new NovelContentBlock({ index: 0, kind: NovelBlockKind.text, startOffset: 0, endOffset: 0, text: '（正文为空）' }),
  ];
  if (source.length === 0) return empty();
  const blocks: NovelContentBlock[] = [];
  let cursor = 0;
  const len = source.length;
  while (cursor < len) {
    let nl = source.indexOf('\n', cursor);
    if (nl < 0) nl = len;
    const rawEnd = nl > cursor && source.charCodeAt(nl - 1) === 0x0d ? nl - 1 : nl;
    const line = source.slice(cursor, rawEnd).trim();
    const blockEnd = nl < len ? nl + 1 : len;
    if (line.length > 0) {
      const index = blocks.length;
      if (NEWPAGE_TAG_RE.test(line)) {
        blocks.push(new NovelContentBlock({ index, kind: NovelBlockKind.pageBreak, startOffset: cursor, endOffset: blockEnd, text: '' }));
      } else {
        const cm = CHAPTER_TAG_RE.exec(line);
        const jm = cm ? null : JUMP_TAG_RE.exec(line);
        const im = cm || jm ? null : IMAGE_TAG_RE.exec(line);
        if (cm) {
          blocks.push(new NovelContentBlock({ index, kind: NovelBlockKind.chapter, startOffset: cursor, endOffset: blockEnd, text: (cm[1] ?? '').trim() }));
        } else if (jm) {
          blocks.push(new NovelContentBlock({ index, kind: NovelBlockKind.jump, startOffset: cursor, endOffset: blockEnd, text: line, targetPage: Number.parseInt(jm[1] ?? '', 10) || 1 }));
        } else if (im) {
          blocks.push(new NovelContentBlock({ index, kind: NovelBlockKind.image, startOffset: cursor, endOffset: blockEnd, text: line, imageKind: (im[1] ?? '').toLowerCase(), imageId: (im[2] ?? '').trim() }));
        } else {
          blocks.push(new NovelContentBlock({ index, kind: NovelBlockKind.text, startOffset: cursor, endOffset: blockEnd, text: line }));
        }
      }
    }
    cursor = blockEnd;
  }
  return blocks.length === 0 ? empty() : blocks;
}

export interface NovelColorScheme {
  readonly brightness: 'light' | 'dark';
  readonly primary: number;
  readonly surface: number;
  readonly onSurface: number;
  readonly onSurfaceVariant: number;
  readonly surfaceContainerHigh: number;
  readonly surfaceContainerLow: number;
}

export interface NovelTextStyle {
  readonly color?: number;
  readonly fontSize?: number;
  readonly height?: number;
  readonly letterSpacing?: number;
  readonly fontFamily?: string;
  readonly fontFamilyFallback?: readonly string[];
  readonly locale?: string;
  readonly fontFeatures?: readonly string[];
  readonly decoration?: 'none' | 'underline';
}

export interface NovelInlineSpanNode {
  readonly text?: string;
  readonly style?: NovelTextStyle;
  readonly children?: readonly NovelInlineSpanNode[];
}

export function buildPixivInlineSpan(
  text: string,
  opts: { baseStyle: NovelTextStyle; scheme: NovelColorScheme },
): NovelInlineSpanNode {
  const re = new RegExp(INLINE_MARKUP_RE.source, 'gi');
  if (!re.test(text)) return { text, style: opts.baseStyle };
  re.lastIndex = 0;
  const spans: NovelInlineSpanNode[] = [];
  let cursor = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > cursor) spans.push({ text: text.slice(cursor, m.index) });
    const kind = (m[1] ?? '').toLowerCase();
    const primary = (m[2] ?? '').trim();
    const secondary = (m[3] ?? '').trim();
    if (kind === 'rb') {
      spans.push({ text: primary });
      if (secondary.length > 0) {
        spans.push({
          text: `（${secondary}）`,
          style: { ...opts.baseStyle, fontSize: (opts.baseStyle.fontSize ?? 18) * 0.78, color: opts.scheme.primary },
        });
      }
    } else {
      spans.push({
        text: primary.length > 0 ? primary : secondary,
        style: { ...opts.baseStyle, color: opts.scheme.primary, decoration: 'underline' },
      });
    }
    cursor = m.index + m[0].length;
  }
  if (cursor < text.length) spans.push({ text: text.slice(cursor) });
  return { style: opts.baseStyle, children: spans };
}

export function* pixivInlineTextRuns(text: string): Generator<{ text: string; start: number }> {
  const re = new RegExp(INLINE_MARKUP_RE.source, 'gi');
  let cursor = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > cursor) yield { text: text.slice(cursor, m.index), start: cursor };
    const kind = m[1]!;
    const label = m[2]!;
    const target = m[3]!;
    const labelStart = m.index + 3 + kind.length;
    const targetStart = labelStart + label.length + 1;
    const primary = label.trim();
    const secondary = target.trim();
    if (primary.length > 0) yield { text: primary, start: labelStart + label.indexOf(primary) };
    if (secondary.length > 0) {
      if (kind.toLowerCase() === 'rb') {
        yield { text: '（', start: targetStart - 1 };
        yield { text: secondary, start: targetStart + target.indexOf(secondary) };
        yield { text: '）', start: m.index + m[0].length - 2 };
      } else if (primary.length === 0) {
        yield { text: secondary, start: targetStart + target.indexOf(secondary) };
      }
    }
    cursor = m.index + m[0].length;
  }
  if (cursor < text.length) yield { text: text.slice(cursor), start: cursor };
}

export function stripPixivInlineMarkup(text: string): string {
  let out = '';
  for (const run of pixivInlineTextRuns(text)) out += run.text;
  return out;
}

export interface NovelEmbeddedImageDescriptor {
  readonly keyId: string;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>> | null;
  readonly borderRadius: 14;
  readonly resolveLocalPath: () => Promise<string | null>;
  readonly fallbackLabel: string;
}

export function buildNovelEmbeddedImage(p: {
  request: OpenNovelRequest | null;
  keyId: string;
  url: string;
  cacheFutures: Map<string, Promise<string | null>>;
}): NovelEmbeddedImageDescriptor {
  const resolver = p.request?.imageFileResolver;
  const headers = p.request && Object.keys(p.request.headers).length > 0 ? p.request.headers : null;
  const resolveLocalPath = (): Promise<string | null> => {
    if (!resolver) return Promise.resolve(null);
    let fut = p.cacheFutures.get(p.url);
    if (!fut) {
      fut = resolver(p.url);
      p.cacheFutures.set(p.url, fut);
    }
    return fut;
  };
  return { keyId: p.keyId, url: p.url, headers, borderRadius: 14, resolveLocalPath, fallbackLabel: `插图加载失败 (${p.keyId})` };
}

export function searchNovelFallback(src: string, query: string, opts: { caseSensitive: boolean }): NovelSearchHit[] {
  const hits: NovelSearchHit[] = [];
  const target = opts.caseSensitive ? src : src.toLowerCase();
  const needle = opts.caseSensitive ? query : query.toLowerCase();
  let pos = 0;
  while (hits.length < 200) {
    const idx = target.indexOf(needle, pos);
    if (idx < 0) break;
    const s = idx > 16 ? idx - 16 : 0;
    const e = idx + query.length + 28 < src.length ? idx + query.length + 28 : src.length;
    hits.push(new NovelSearchHit({ start: idx, end: idx + query.length, snippet: src.slice(s, e).replace(/\n/g, ' ') }));
    pos = idx + (needle.length === 0 ? 1 : needle.length);
  }
  return hits;
}

export function formatNovelExportText(p: {
  request: OpenNovelRequest | null;
  contentText: string;
  blocks: readonly NovelContentBlock[];
  markdown: boolean;
}): string {
  const lines: string[] = [];
  if (p.markdown) {
    lines.push(`# ${p.request?.title ?? '小说'}`);
    if ((p.request?.authorName ?? '').trim().length > 0) lines.push(`\n> 作者：${p.request!.authorName}`);
    if ((p.request?.seriesTitle ?? '').trim().length > 0) lines.push(`> 系列：${p.request!.seriesTitle}`);
    lines.push('');
    for (const b of p.blocks) {
      if (b.kind === NovelBlockKind.chapter) lines.push(`## ${b.text}\n`);
      else if (b.kind === NovelBlockKind.text) lines.push(`${stripPixivInlineMarkup(b.text)}\n`);
    }
    return `${lines.join('\n')}\n`;
  }
  return (p.request?.title ?? '').length > 0 ? `${p.request!.title}\n${p.contentText}` : p.contentText;
}

export {
  AppFont,
  K_READER_TEXT_LOCALE,
  NOVEL_PAPER_PRESET_META,
  NOVEL_READING_MODE_LABELS,
  NovelAdvancedReaderSettings,
  NovelPaperPreset,
  NovelReaderTypographyPreferences,
  NovelReadingMode,
  NovelTypography,
  PUNCTUATION_FONT_FAMILY,
  ReaderHighlightColor,
  ReaderInfoItem,
  ReaderOrientation,
  ReaderPageTurnSpeed,
  ReaderTapAction,
  estimateBrightnessForColor,
  isPaperPresetDarkFor,
  resolvePaperPresetColor,
  resolvePaperPresetInk,
  type BlockTextStyle,
  type ReaderInfoSlots,
  type TypographyStorageAdapter,
} from './novel_typography_prefs.ts';

export {
  NightReaderDocument,
  NightReaderMarksBridge,
  type NightReaderBook,
  type NightReaderBookChapter,
  type ReaderContent,
  type ReaderIllustrationSlot,
  type ReaderLocation,
  type ReaderMarkRecord,
  type ReaderMarksDao,
} from './night_reader_bridge.ts';
