/**
 * Thin Detail Page Dynamic Color bridge connecting cover seed extraction
 * (matching `core/venire_state_core/src/domain/detail_dynamic_color.rs`)
 * to `nsh-m3 0.3.3` dynamic color & theme system via `expressive_theme.tsx`.
 *
 * Covers Comic / Illust / Video detail pages uniformly without duplicating
 * generic M3 palette generation or hardcoding static hex colors in UI components.
 */

import { signal, type Accessor } from "nsh";
import {
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  VENIRE_PALETTE_PRESETS,
  type VenirePalettePreset,
} from "../expressive/expressive_theme";
import {
  detailSchemeFromExpressiveColors,
  type VenireDetailScheme,
} from "./detail_tokens";

export type DetailMediaKind = "comic" | "illust" | "video";
export type DetailSeedSource = "cover" | "fallback" | "disabled";

export interface ExtractedDetailCoverPalette {
  readonly seedHex: string;
  readonly swatches: readonly string[];
  readonly accentChroma: number;
  readonly accentLuminance: number;
}

export interface DetailDynamicColorState {
  readonly itemId: string;
  readonly mediaKind: DetailMediaKind;
  readonly enabled: boolean;
  readonly isDark: boolean;
  readonly amoledBlack: boolean;
  readonly presetFallback: VenirePalettePreset;
  readonly fallbackSeedHex: string;
  readonly coverSeedHex: string | null;
  readonly seedHex: string;
  readonly source: DetailSeedSource;
  readonly swatches: readonly string[];
  readonly accentChroma: number;
  readonly accentLuminance: number;
  readonly revision: number;
}

const MIN_CHROMATIC_CHROMA = 0.14;
const MAX_SWATCHES = 6;
export const DEFAULT_DETAIL_FALLBACK_SEED = VENIRE_PALETTE_PRESETS.ptiloSage.seed.toUpperCase();

function normalizeHex6(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const clean = raw.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return `#${clean.toUpperCase()}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0").toUpperCase();
  return `#${ch(r)}${ch(g)}${ch(b)}`;
}

function rgbToHsl(rByte: number, gByte: number, bByte: number): [number, number, number] {
  const r = rByte / 255;
  const g = gByte / 255;
  const b = bByte / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) * 0.5;
  const d = max - min;
  if (d <= 1e-5) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [((h * 60) % 360 + 360) % 360, Math.max(0, Math.min(1, s)), Math.max(0, Math.min(1, l))];
}

function scoreBucket(weight: number, saturation: number, luminance: number): number {
  if (saturation < MIN_CHROMATIC_CHROMA) return 0;
  const lumScore = Math.max(0.05, Math.min(1, 1 - Math.abs(luminance - 0.48) * 1.65));
  const chromaScore = Math.max(0, Math.min(1, saturation - 0.08)) * 1.35;
  return weight * (0.45 + chromaScore) * lumScore;
}

/**
 * Pure deterministic cover seed extractor mirroring Rust `detail_dynamic_color.rs`.
 * Returns `null` when all samples are invalid or neutral grayscale.
 */
export function extractDetailCoverSeed(samplesHex: readonly string[]): ExtractedDetailCoverPalette | null {
  const buckets = new Map<number, { count: number; sr: number; sg: number; sb: number }>();
  let totalChromatic = 0;

  for (const raw of samplesHex) {
    const norm = normalizeHex6(raw);
    if (!norm) continue;
    const [r, g, b] = hexToRgb(norm);
    const [, s, l] = rgbToHsl(r, g, b);
    if (s < MIN_CHROMATIC_CHROMA || l < 0.06 || l > 0.94) continue;
    const [h] = rgbToHsl(r, g, b);
    const bucket = Math.floor(h / 15) % 24;
    const cur = buckets.get(bucket) ?? { count: 0, sr: 0, sg: 0, sb: 0 };
    cur.count += 1;
    cur.sr += r;
    cur.sg += g;
    cur.sb += b;
    buckets.set(bucket, cur);
    totalChromatic += 1;
  }

  if (totalChromatic === 0 || buckets.size === 0) return null;

  const scored: { score: number; hex: string; s: number; l: number }[] = [];
  for (const acc of buckets.values()) {
    const r = Math.floor(acc.sr / acc.count);
    const g = Math.floor(acc.sg / acc.count);
    const b = Math.floor(acc.sb / acc.count);
    const [, s, l] = rgbToHsl(r, g, b);
    const score = scoreBucket(acc.count / totalChromatic, s, l);
    if (score > 0) scored.push({ score, hex: rgbToHex(r, g, b), s, l });
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => b.score - a.score);
  return {
    seedHex: scored[0].hex,
    swatches: scored.slice(0, MAX_SWATCHES).map((entry) => entry.hex),
    accentChroma: scored[0].s,
    accentLuminance: scored[0].l,
  };
}

export interface ResolveDetailDynamicSchemeInput {
  readonly coverSamples?: readonly string[];
  readonly enabled?: boolean;
  readonly isDark: boolean;
  readonly amoledBlack?: boolean;
  readonly presetFallback?: VenirePalettePreset;
  readonly fallbackSeedHex?: string | null;
}

export interface ResolvedDetailDynamicTheme {
  readonly source: DetailSeedSource;
  readonly seedHex: string;
  readonly preset: VenirePalettePreset;
  readonly swatches: readonly string[];
  readonly scheme: VenireDetailScheme;
}

/**
 * Resolves the effective `VenireDetailScheme` through `nsh-m3 0.3.3` dynamic color
 * (`buildVenireM3ThemeOptions` -> `resolveVenireM3ThemeSafe` -> `resolveVenireThemeColors`
 * -> `detailSchemeFromExpressiveColors`).
 */
export function resolveDetailDynamicTheme(
  input: ResolveDetailDynamicSchemeInput,
): ResolvedDetailDynamicTheme {
  const enabled = input.enabled !== false;
  const presetFallback = input.presetFallback ?? "ptiloSage";
  const fallbackSeed =
    normalizeHex6(input.fallbackSeedHex) ??
    VENIRE_PALETTE_PRESETS[presetFallback].seed.toUpperCase();
  const extracted = enabled && input.coverSamples ? extractDetailCoverSeed(input.coverSamples) : null;

  const source: DetailSeedSource = !enabled ? "disabled" : extracted ? "cover" : "fallback";
  const seedHex = extracted ? extracted.seedHex : fallbackSeed;
  const preset: VenirePalettePreset = source === "cover" ? "system" : presetFallback;

  const options = buildVenireM3ThemeOptions({
    preset,
    customSeedColor: source === "cover" ? seedHex : normalizeHex6(input.fallbackSeedHex),
    amoledBlack: input.amoledBlack ?? false,
  });
  const m3Theme = resolveVenireM3ThemeSafe(options);
  const colors = resolveVenireThemeColors(m3Theme, input.isDark ? "dark" : "light");
  const scheme = detailSchemeFromExpressiveColors(colors, input.isDark, input.amoledBlack ?? false);

  return {
    source,
    seedHex,
    preset,
    swatches: extracted ? extracted.swatches : [],
    scheme,
  };
}

export function detailMediaKindLabel(kind: DetailMediaKind): string {
  switch (kind) {
    case "comic":
      return "漫画";
    case "video":
      return "视频";
    case "illust":
    default:
      return "插画";
  }
}

export function detailSeedSourceLabel(source: DetailSeedSource): string {
  switch (source) {
    case "cover":
      return "封面取色";
    case "disabled":
      return "已关闭";
    case "fallback":
    default:
      return "预设回退";
  }
}

export interface DetailDynamicColorController {
  readonly state: Accessor<DetailDynamicColorState>;
  readonly open: (opts: {
    itemId: string;
    mediaKind: DetailMediaKind;
    enabled?: boolean;
    coverSamples?: readonly string[];
    fallbackSeedHex?: string | null;
    presetFallback?: VenirePalettePreset;
    isDark?: boolean;
    amoledBlack?: boolean;
  }) => void;
  readonly applyCoverSamples: (itemId: string, samplesHex: readonly string[]) => void;
  readonly setEnabled: (enabled: boolean) => void;
  readonly setAppearance: (isDark: boolean) => void;
  readonly setAmoled: (amoledBlack: boolean) => void;
  readonly clearCover: () => void;
}

/**
 * Thin reactive adapter wrapping the Rust `detail_dynamic_color` state contract.
 * Keeps UI reactivity minimal and deterministic without duplicating M3 color math.
 */
export function createDetailDynamicColorController(
  initial: Partial<DetailDynamicColorState> = {},
): DetailDynamicColorController {
  const initialFallback =
    normalizeHex6(initial.fallbackSeedHex) ?? DEFAULT_DETAIL_FALLBACK_SEED;
  const sig = signal<DetailDynamicColorState>({
    itemId: initial.itemId ?? "",
    mediaKind: initial.mediaKind ?? "illust",
    enabled: initial.enabled ?? true,
    isDark: initial.isDark ?? true,
    amoledBlack: initial.amoledBlack ?? false,
    presetFallback: initial.presetFallback ?? "ptiloSage",
    fallbackSeedHex: initialFallback,
    coverSeedHex: initial.coverSeedHex ?? null,
    seedHex: initial.seedHex ?? initialFallback,
    source: initial.source ?? "fallback",
    swatches: initial.swatches ?? [],
    accentChroma: initial.accentChroma ?? 0,
    accentLuminance: initial.accentLuminance ?? 0,
    revision: initial.revision ?? 0,
  });

  const applyEffective = (next: DetailDynamicColorState): DetailDynamicColorState => {
    const source: DetailSeedSource = !next.enabled
      ? "disabled"
      : next.coverSeedHex
        ? "cover"
        : "fallback";
    const seedHex =
      source === "cover" && next.coverSeedHex ? next.coverSeedHex : next.fallbackSeedHex;
    return { ...next, source, seedHex, revision: sig().revision + 1 };
  };

  return {
    state: sig,
    open(opts) {
      const presetFallback = opts.presetFallback ?? sig().presetFallback;
      const fallbackSeedHex =
        normalizeHex6(opts.fallbackSeedHex) ??
        VENIRE_PALETTE_PRESETS[presetFallback].seed.toUpperCase();
      const extracted = opts.coverSamples ? extractDetailCoverSeed(opts.coverSamples) : null;
      sig.set(
        applyEffective({
          ...sig(),
          itemId: opts.itemId,
          mediaKind: opts.mediaKind,
          enabled: opts.enabled ?? sig().enabled,
          isDark: opts.isDark ?? sig().isDark,
          amoledBlack: opts.amoledBlack ?? sig().amoledBlack,
          presetFallback,
          fallbackSeedHex,
          coverSeedHex: extracted ? extracted.seedHex : null,
          swatches: extracted ? extracted.swatches : [],
          accentChroma: extracted ? extracted.accentChroma : 0,
          accentLuminance: extracted ? extracted.accentLuminance : 0,
        }),
      );
    },
    applyCoverSamples(itemId, samplesHex) {
      const cur = sig();
      if (itemId !== cur.itemId) return;
      const extracted = extractDetailCoverSeed(samplesHex);
      sig.set(
        applyEffective({
          ...cur,
          coverSeedHex: extracted ? extracted.seedHex : null,
          swatches: extracted ? extracted.swatches : [],
          accentChroma: extracted ? extracted.accentChroma : 0,
          accentLuminance: extracted ? extracted.accentLuminance : 0,
        }),
      );
    },
    setEnabled(enabled) {
      const cur = sig();
      if (cur.enabled === enabled) return;
      sig.set(applyEffective({ ...cur, enabled }));
    },
    setAppearance(isDark) {
      const cur = sig();
      if (cur.isDark === isDark) return;
      sig.set({ ...cur, isDark, revision: cur.revision + 1 });
    },
    setAmoled(amoledBlack) {
      const cur = sig();
      if (cur.amoledBlack === amoledBlack) return;
      sig.set({ ...cur, amoledBlack, revision: cur.revision + 1 });
    },
    clearCover() {
      const cur = sig();
      sig.set(
        applyEffective({
          ...cur,
          coverSeedHex: null,
          swatches: [],
          accentChroma: 0,
          accentLuminance: 0,
        }),
      );
    },
  };
}
