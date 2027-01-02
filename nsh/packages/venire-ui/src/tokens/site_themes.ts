/**
 * Zero-import per-site independent theme configuration defaults & helpers.
 *
 * Stored in `~/.freya/` under `appearance.siteThemes` as a JSON map keyed by
 * canonical site key (`pixiv`, `telegram`, `x`, `rossi`, ...).
 *
 * Built-in defaults:
 * - Pixiv (`pixiv`): 苔青绿 `#5D7A44`
 * - Telegram (`telegram`): 蓝色 `#229ED9`
 * - X / Twitter (`x`): 黑色 `#111111`
 * - Rossi (`rossi`): 面具红 `#B3261E`
 */

export interface SiteThemeConfig {
  readonly seed?: string;
  readonly preset?: string;
  readonly themePackId?: string;
}

export const SITE_THEMES_STORE_KEY = "appearance.siteThemes" as const;

export const DEFAULT_SITE_THEME_CONFIGS: Readonly<Record<string, SiteThemeConfig>> = {
  pixiv: { seed: "#5D7A44", preset: "ptiloSage" },
  telegram: { seed: "#229ED9", preset: "telegramBlue" },
  x: { seed: "#111111", preset: "xBlack" },
  rossi: { seed: "#B3261E", preset: "rossiCrimson" },
};

function normalizeSiteKey(raw: string | null | undefined): string {
  const key = (raw ?? "").trim().toLowerCase();
  if (key === "ptilo" || key === "pixiv") return "pixiv";
  if (key === "tg" || key === "telegram") return "telegram";
  if (key === "twitter" || key === "x") return "x";
  if (key === "rossi" || key.startsWith("rossi:") || key === "module:rossi") return "rossi";
  return key;
}

function normalizeHex6(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toUpperCase() : null;
}

export function decodeSiteThemeMap(raw: unknown): Record<string, SiteThemeConfig> {
  let obj: unknown = raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      obj = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
  const out: Record<string, SiteThemeConfig> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const rec = v as Record<string, unknown>;
    const key = normalizeSiteKey(k);
    if (!key) continue;
    const seed = normalizeHex6(typeof rec.seed === "string" ? rec.seed : null) ?? undefined;
    const preset = typeof rec.preset === "string" && rec.preset.trim() ? rec.preset.trim() : undefined;
    const themePackId =
      typeof rec.themePackId === "string" && rec.themePackId.trim()
        ? rec.themePackId.trim()
        : undefined;
    if (seed || preset || themePackId) {
      out[key] = {
        ...(seed ? { seed } : {}),
        ...(preset ? { preset } : {}),
        ...(themePackId ? { themePackId } : {}),
      };
    }
  }
  return out;
}

export function resolveSiteThemeConfig(
  siteKey: string | null | undefined,
  overrides: Readonly<Record<string, SiteThemeConfig>> = {},
): SiteThemeConfig | null {
  const key = normalizeSiteKey(siteKey);
  if (!key) return null;
  const def = DEFAULT_SITE_THEME_CONFIGS[key];
  const ov = overrides[key];
  if (!def && !ov) return null;
  return {
    ...(def ?? {}),
    ...(ov ?? {}),
  };
}
