import { expect, test } from "nsh/test";
import {
  type NovelAnchor,
  type NovelDocumentProgressResponse,
  type NovelFacadePort,
  type NovelMeasureRequestsResponse,
  type NovelPaginateResponse,
  type NovelStyleKeyResponse,
  runNovelFontPaginationCycle,
  syncNovelAnchorProgress,
} from "../packages/reader-kit/src/novel_font_adapter";

// Pure contract mirrors matching:
// - `core/venire_novel_core/src/prefs.rs` (`Preferences::normalized`)
// - `nsh/packages/reader-kit/src/reader/ptilo_novel_reader_view.tsx` (UI fallback bounds)
// - `core/venire_novel_core/src/anchor.rs` (`Anchor::at` / `Anchor::resolve`)

interface NormalizedNovelPrefs {
  fontSize: number;
  lineHeight: number;
  paragraphSpacing: number;
  horizontalMargin: number;
  verticalMargin: number;
  maxWidth: number;
  letterSpacing: number;
  indent: number;
  weight: number;
  font: "serif" | "sans" | "mono" | "system";
  mode: "scroll" | "paged";
  theme: "kraft" | "light" | "green" | "paper" | "butter" | "night" | "charcoal" | "custom";
  brightness: number;
  autoScrollSpeed: number;
  eyeBreakMinutes: number;
  speechRate: number;
  speechPitch: number;
}

const VALID_FONTS = new Set(["serif", "sans", "mono", "system"]);
const VALID_THEMES = new Set([
  "kraft",
  "light",
  "green",
  "paper",
  "butter",
  "night",
  "charcoal",
  "custom",
]);

function clampFinite(value: number | undefined, min: number, max: number, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function clampInt(value: number | undefined, min: number, max: number, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(value)));
}

function normalizeCorePrefs(raw: Partial<Record<keyof NormalizedNovelPrefs, unknown>>): NormalizedNovelPrefs {
  const font = typeof raw.font === "string" && VALID_FONTS.has(raw.font) ? raw.font : "serif";
  const theme = typeof raw.theme === "string" && VALID_THEMES.has(raw.theme) ? raw.theme : "paper";
  const mode = raw.mode === "paged" ? "paged" : "scroll";
  return {
    fontSize: clampFinite(raw.fontSize as number | undefined, 12, 48, 20),
    lineHeight: clampFinite(raw.lineHeight as number | undefined, 1.0, 2.8, 1.65),
    paragraphSpacing: clampFinite(raw.paragraphSpacing as number | undefined, 0.0, 3.0, 0.6),
    horizontalMargin: clampFinite(raw.horizontalMargin as number | undefined, 0.0, 96.0, 24.0),
    verticalMargin: clampFinite(raw.verticalMargin as number | undefined, 0.0, 96.0, 20.0),
    maxWidth: clampFinite(raw.maxWidth as number | undefined, 280.0, 1600.0, 800.0),
    letterSpacing: clampFinite(raw.letterSpacing as number | undefined, -0.5, 4.0, 0.0),
    indent: clampInt(raw.indent as number | undefined, 0, 4, 2),
    weight: clampInt(raw.weight as number | undefined, 100, 900, 400),
    font: font as NormalizedNovelPrefs["font"],
    mode,
    theme: theme as NormalizedNovelPrefs["theme"],
    brightness: clampFinite(raw.brightness as number | undefined, -1.0, 1.0, -1.0),
    autoScrollSpeed: clampFinite(raw.autoScrollSpeed as number | undefined, 4.0, 150.0, 24.0),
    eyeBreakMinutes: clampInt(raw.eyeBreakMinutes as number | undefined, 0, 120, 20),
    speechRate: clampFinite(raw.speechRate as number | undefined, 0.5, 3.0, 1.0),
    speechPitch: clampFinite(raw.speechPitch as number | undefined, 0.5, 2.0, 1.0),
  };
}

function effectiveContentViewport(
  viewportWidth: number,
  viewportHeight: number,
  prefs: Pick<NormalizedNovelPrefs, "horizontalMargin" | "verticalMargin" | "maxWidth">,
): { width: number; height: number } {
  const innerWidth = Math.min(viewportWidth - prefs.horizontalMargin * 2, prefs.maxWidth);
  const innerHeight = viewportHeight - prefs.verticalMargin * 2;
  return { width: innerWidth, height: innerHeight };
}

function clampFallbackUiFontSize(initialFontSize?: number): number {
  return Math.max(12, Math.min(28, initialFontSize ?? 16));
}

function stepFallbackUiFontSize(current: number, deltaSteps: number): number {
  let next = current;
  const step = deltaSteps < 0 ? -2 : 2;
  const count = Math.abs(deltaSteps);
  for (let i = 0; i < count; i += 1) {
    next = Math.max(12, Math.min(28, next + step));
  }
  return next;
}

function clampFallbackChapterIndex(index: number | undefined, chapterCount: number): number {
  return Math.max(0, Math.min(index ?? 0, Math.max(0, chapterCount - 1)));
}

function fallbackSafeAreaBottom(safeAreaBottom?: number): number {
  return Math.max(10, safeAreaBottom ?? 0);
}

function toUtf16Units(text: string): number[] {
  const out = new Array<number>(text.length);
  for (let i = 0; i < text.length; i += 1) {
    out[i] = text.charCodeAt(i);
  }
  return out;
}

function anchorAt(source: readonly number[], offset: number): NovelAnchor {
  const safe = Math.max(0, Math.min(Math.floor(offset), source.length));
  const start = Math.max(0, safe - 16);
  const end = Math.min(source.length, safe + 32);
  return {
    offset: safe,
    context: source.slice(start, end),
    context_offset: safe - start,
  };
}

function slicesEqual(source: readonly number[], start: number, ctx: readonly number[]): boolean {
  if (start < 0 || start + ctx.length > source.length) return false;
  for (let i = 0; i < ctx.length; i += 1) {
    if (source[start + i] !== ctx[i]) return false;
  }
  return true;
}

function anchorResolve(anchor: NovelAnchor, source: readonly number[]): number {
  const clamped = Math.max(0, Math.min(Math.floor(anchor.offset), source.length));
  const ctx = anchor.context;
  if (ctx.length === 0) return clamped;
  const expectedStart = Math.max(0, clamped - anchor.context_offset);
  if (slicesEqual(source, expectedStart, ctx)) return clamped;

  let best: number | null = null;
  let count = 0;
  if (source.length >= ctx.length) {
    for (let at = 0; at <= source.length - ctx.length; at += 1) {
      if (count >= 1000) break;
      if (slicesEqual(source, at, ctx)) {
        count += 1;
        const cand = at + anchor.context_offset;
        if (best === null || Math.abs(cand - clamped) < Math.abs(best - clamped)) {
          best = cand;
        }
      }
    }
  }
  return best ?? clamped;
}

function createMockFacade(options?: {
  styleKey?: string;
  requestResponse?: Partial<NovelMeasureRequestsResponse>;
  commitResponse?: Partial<NovelPaginateResponse>;
  progressResponse?: Partial<NovelDocumentProgressResponse>;
}) {
  const calls = {
    styleKey: [] as Array<{ prefsJson: string; fontStackFingerprint: string }>,
    requests: [] as Array<{ handle: number; width: number; styleKeyHex: string }>,
    commits: [] as Array<{
      handle: number;
      width: number;
      height: number;
      styleKeyHex: string;
      resultsJson: string;
      currentAnchorJson: string;
    }>,
    progress: [] as Array<{ handle: number; novelId: string; anchorUtf16: number }>,
  };

  const facade: NovelFacadePort = {
    computeStyleKey(prefsJson, fontStackFingerprint) {
      calls.styleKey.push({ prefsJson, fontStackFingerprint });
      const res: NovelStyleKeyResponse = {
        ok: true,
        style_key: options?.styleKey ?? "0000000000000a46",
      };
      return JSON.stringify(res);
    },
    async requestMeasurements(handle, width, styleKeyHex) {
      calls.requests.push({ handle, width, styleKeyHex });
      const res: NovelMeasureRequestsResponse = {
        ok: true,
        handle,
        doc_hash: "doc-nsh46-bounds",
        style_key: styleKeyHex,
        width,
        total_measurable_blocks: 0,
        cached_blocks: 0,
        requests: [],
        ...options?.requestResponse,
      };
      return JSON.stringify(res);
    },
    async commitMeasurementsAndPaginate(
      handle,
      width,
      height,
      styleKeyHex,
      resultsJson,
      currentAnchorJson,
    ) {
      calls.commits.push({
        handle,
        width,
        height,
        styleKeyHex,
        resultsJson,
        currentAnchorJson,
      });
      const res: NovelPaginateResponse = {
        ok: true,
        handle,
        doc_hash: "doc-nsh46-bounds",
        style_key: styleKeyHex,
        cache_requests_delta: 0,
        cache_requests_total: 0,
        page_count: 1,
        pages: [{ page_index: 0, start_utf16: 0, end_utf16: 120, lines: [] }],
        ...options?.commitResponse,
      };
      return JSON.stringify(res);
    },
    setDocumentProgress(handle, novelId, anchorUtf16) {
      calls.progress.push({ handle, novelId, anchorUtf16 });
      const res: NovelDocumentProgressResponse = {
        ok: true,
        revision: 1,
        anchor: { offset: anchorUtf16, context: [], context_offset: 0 },
        cloud_page: 1,
        total_utf16: 120,
        crux_event: {
          domain: "novel_progress",
          payload: {
            type: "update_progress",
            novel_id: novelId,
            chapter_index: 0,
            char_offset: anchorUtf16,
            total_chars: 120,
            progress: anchorUtf16 / 120,
          },
        },
        ...options?.progressResponse,
      };
      return JSON.stringify(res);
    },
  };

  return { facade, calls };
}

test("core prefs clamp fontSize, lineHeight, margins, maxWidth, and letterSpacing bounds", () => {
  const defaults = normalizeCorePrefs({});
  expect(defaults.fontSize).toBe(20);
  expect(defaults.lineHeight).toBe(1.65);
  expect(defaults.paragraphSpacing).toBe(0.6);
  expect(defaults.horizontalMargin).toBe(24);
  expect(defaults.verticalMargin).toBe(20);
  expect(defaults.maxWidth).toBe(800);
  expect(defaults.letterSpacing).toBe(0);
  expect(defaults.indent).toBe(2);
  expect(defaults.weight).toBe(400);

  const low = normalizeCorePrefs({
    fontSize: 4,
    lineHeight: 0.2,
    paragraphSpacing: -1,
    horizontalMargin: -12,
    verticalMargin: -8,
    maxWidth: 100,
    letterSpacing: -3,
    indent: -2,
    weight: 50,
    brightness: -2,
    autoScrollSpeed: 1,
    eyeBreakMinutes: -5,
    speechRate: 0.1,
    speechPitch: 0.1,
  });
  expect(low.fontSize).toBe(12);
  expect(low.lineHeight).toBe(1.0);
  expect(low.paragraphSpacing).toBe(0.0);
  expect(low.horizontalMargin).toBe(0.0);
  expect(low.verticalMargin).toBe(0.0);
  expect(low.maxWidth).toBe(280);
  expect(low.letterSpacing).toBe(-0.5);
  expect(low.indent).toBe(0);
  expect(low.weight).toBe(100);
  expect(low.brightness).toBe(-1.0);
  expect(low.autoScrollSpeed).toBe(4.0);
  expect(low.eyeBreakMinutes).toBe(0);
  expect(low.speechRate).toBe(0.5);
  expect(low.speechPitch).toBe(0.5);

  const high = normalizeCorePrefs({
    fontSize: 96,
    lineHeight: 5.0,
    paragraphSpacing: 9.0,
    horizontalMargin: 240,
    verticalMargin: 180,
    maxWidth: 4000,
    letterSpacing: 12,
    indent: 10,
    weight: 1200,
    brightness: 3,
    autoScrollSpeed: 500,
    eyeBreakMinutes: 240,
    speechRate: 8,
    speechPitch: 5,
  });
  expect(high.fontSize).toBe(48);
  expect(high.lineHeight).toBe(2.8);
  expect(high.paragraphSpacing).toBe(3.0);
  expect(high.horizontalMargin).toBe(96);
  expect(high.verticalMargin).toBe(96);
  expect(high.maxWidth).toBe(1600);
  expect(high.letterSpacing).toBe(4.0);
  expect(high.indent).toBe(4);
  expect(high.weight).toBe(900);
  expect(high.brightness).toBe(1.0);
  expect(high.autoScrollSpeed).toBe(150.0);
  expect(high.eyeBreakMinutes).toBe(120);
  expect(high.speechRate).toBe(3.0);
  expect(high.speechPitch).toBe(2.0);
});

test("core prefs replace NaN, Infinity, and unknown enums with safe defaults", () => {
  const sanitized = normalizeCorePrefs({
    fontSize: Number.NaN,
    lineHeight: Number.POSITIVE_INFINITY,
    horizontalMargin: Number.NEGATIVE_INFINITY,
    verticalMargin: Number.NaN,
    maxWidth: Number.POSITIVE_INFINITY,
    letterSpacing: Number.NaN,
    font: "comic-sans",
    mode: "infinite-scroll",
    theme: "neon-purple",
  });

  expect(sanitized.fontSize).toBe(20);
  expect(sanitized.lineHeight).toBe(1.65);
  expect(sanitized.horizontalMargin).toBe(24);
  expect(sanitized.verticalMargin).toBe(20);
  expect(sanitized.maxWidth).toBe(800);
  expect(sanitized.letterSpacing).toBe(0);
  expect(sanitized.font).toBe("serif");
  expect(sanitized.mode).toBe("scroll");
  expect(sanitized.theme).toBe("paper");

  expect(normalizeCorePrefs({ font: "mono", mode: "paged", theme: "night" }).font).toBe("mono");
  expect(normalizeCorePrefs({ font: "mono", mode: "paged", theme: "night" }).mode).toBe("paged");
  expect(normalizeCorePrefs({ font: "mono", mode: "paged", theme: "night" }).theme).toBe("night");
});

test("fallback reader UI fontSize, lineHeight, chapterIndex, and safeAreaBottom stay within bounds", () => {
  expect(clampFallbackUiFontSize(undefined)).toBe(16);
  expect(clampFallbackUiFontSize(6)).toBe(12);
  expect(clampFallbackUiFontSize(40)).toBe(28);
  expect(clampFallbackUiFontSize(22)).toBe(22);

  // Core [12, 48] strictly covers fallback UI [12, 28].
  expect(stepFallbackUiFontSize(16, -10)).toBe(12);
  expect(stepFallbackUiFontSize(16, 10)).toBe(28);
  expect(Math.round(clampFallbackUiFontSize(12) * 1.75)).toBe(21);
  expect(Math.round(clampFallbackUiFontSize(16) * 1.75)).toBe(28);
  expect(Math.round(clampFallbackUiFontSize(28) * 1.75)).toBe(49);

  expect(clampFallbackChapterIndex(-3, 5)).toBe(0);
  expect(clampFallbackChapterIndex(99, 5)).toBe(4);
  expect(clampFallbackChapterIndex(2, 0)).toBe(0);

  expect(fallbackSafeAreaBottom(undefined)).toBe(10);
  expect(fallbackSafeAreaBottom(0)).toBe(10);
  expect(fallbackSafeAreaBottom(-4)).toBe(10);
  expect(fallbackSafeAreaBottom(34)).toBe(34);
});

test("effective viewport deducts margins and maxWidth; adapter rejects exhausted viewport", async () => {
  const mobile = effectiveContentViewport(390, 844, {
    horizontalMargin: 24,
    verticalMargin: 20,
    maxWidth: 800,
  });
  expect(mobile).toEqual({ width: 342, height: 804 });

  const wideDesktop = effectiveContentViewport(1920, 1080, {
    horizontalMargin: 96,
    verticalMargin: 48,
    maxWidth: 800,
  });
  expect(wideDesktop).toEqual({ width: 800, height: 984 });

  const maxMargins = effectiveContentViewport(160, 160, {
    horizontalMargin: 96,
    verticalMargin: 96,
    maxWidth: 800,
  });
  expect(maxMargins.width).toBe(-32);
  expect(maxMargins.height).toBe(-32);

  const { facade, calls } = createMockFacade();
  let rejected = false;
  try {
    await runNovelFontPaginationCycle(facade, () => [], {
      handle: 1,
      viewport: maxMargins,
      preferences: { horizontalMargin: 96, verticalMargin: 96, maxWidth: 800 },
      fontStackFingerprint: "PingFangSC@2x",
    });
  } catch (err) {
    rejected =
      err instanceof Error && err.message.includes("novel_font_adapter: viewport.width must be finite and > 0");
  }
  expect(rejected).toBe(true);
  expect(calls.styleKey.length).toBe(0);
});

test("anchor capture and resolution enforce context window, clamping, and nearest-match recovery", () => {
  const units = toUtf16Units("0123456789ABCDEF[TARGET-汉a😀-END]0123456789abcdef0123456789");
  const targetOffset = 24;

  // Normal window: up to 16 units before and 32 units after.
  const mid = anchorAt(units, targetOffset);
  expect(mid.offset).toBe(targetOffset);
  expect(mid.context_offset).toBe(16);
  expect(mid.context.length).toBe(48);
  expect(anchorResolve(mid, units)).toBe(targetOffset);

  // Clamping at start and beyond EOF.
  const start = anchorAt(units, -10);
  expect(start.offset).toBe(0);
  expect(start.context_offset).toBe(0);
  expect(start.context.length).toBe(32);

  const eof = anchorAt(units, units.length + 500);
  expect(eof.offset).toBe(units.length);
  expect(eof.context_offset).toBe(16);
  expect(eof.context.length).toBe(16);

  // Empty context falls back to clamped offset.
  expect(anchorResolve({ offset: 9999, context: [], context_offset: 0 }, units)).toBe(units.length);
  expect(anchorResolve({ offset: -25, context: [], context_offset: 0 }, units)).toBe(0);

  // Duplicate token: nearest candidate to saved offset wins after prepended edit.
  const edited = toUtf16Units("重复段落ABCD" + "x".repeat(20) + "重复段落ABCD" + "x".repeat(60) + "重复段落ABCD");
  const marker = toUtf16Units("重复段落ABCD");
  const firstPos = 0;
  const secondPos = firstPos + marker.length + 20;
  const thirdPos = secondPos + marker.length + 60;
  const shiftedAnchor: NovelAnchor = {
    offset: secondPos + 4,
    context: marker,
    context_offset: 2,
  };
  expect(anchorResolve(shiftedAnchor, edited)).toBe(secondPos + 2);

  // Distant saved offset selects the third candidate instead of the first.
  const farAnchor: NovelAnchor = {
    offset: thirdPos + 10,
    context: marker,
    context_offset: 2,
  };
  expect(anchorResolve(farAnchor, edited)).toBe(thirdPos + 2);

  // Unmatched context falls back to clamped original offset.
  const missingAnchor: NovelAnchor = {
    offset: 18,
    context: toUtf16Units("不存在的上下文"),
    context_offset: 1,
  };
  expect(anchorResolve(missingAnchor, edited)).toBe(18);
});

test("adapter cycle preserves anchor restoration and clamps progress offsets", async () => {
  const docUnits = toUtf16Units("第一章 春江花月夜 汉a😀 正文内容".repeat(4));
  const savedOffset = 30;
  const anchor = anchorAt(docUnits, savedOffset);
  const { facade, calls } = createMockFacade({
    commitResponse: {
      resolved_offset_utf16: savedOffset,
      resolved_page_index: 2,
      page_count: 5,
    },
  });

  const vp = effectiveContentViewport(412, 915, {
    horizontalMargin: 24,
    verticalMargin: 20,
    maxWidth: 800,
  });

  const result = await runNovelFontPaginationCycle(facade, () => [], {
    handle: 46,
    viewport: vp,
    preferences: { ...normalizeCorePrefs({ fontSize: 24, lineHeight: 1.8, horizontalMargin: 24 }) },
    fontStackFingerprint: "PingFangSC@2x",
    currentAnchor: anchor,
  });

  expect(calls.requests[0].width).toBe(364);
  expect(calls.commits[0].width).toBe(364);
  expect(calls.commits[0].height).toBe(875);
  expect(JSON.parse(calls.commits[0].currentAnchorJson)).toEqual(anchor);
  expect(result.pagination.resolved_offset_utf16).toBe(savedOffset);
  expect(result.pagination.resolved_page_index).toBe(2);

  const neg = syncNovelAnchorProgress(facade, 46, "pixiv:46", -15.8);
  expect(calls.progress[0].anchorUtf16).toBe(0);
  expect(neg.anchor.offset).toBe(0);

  const frac = syncNovelAnchorProgress(facade, 46, "pixiv:46", 88.9);
  expect(calls.progress[1].anchorUtf16).toBe(88);
  expect(frac.anchor.offset).toBe(88);
});
