import type { LivePtiloArtwork, LiveTrendingTag } from "./ptiloBackend";

/**
 * Intentionally empty: startup state is hydrated from the last persisted cache
 * (`appStartupCache.ts`) and live Rust backend feeds rather than hardcoded
 * placeholder text or bundled images.
 */
export const FALLBACK_COVERS: readonly string[] = [];

export const FALLBACK_TRENDING_TAGS: readonly LiveTrendingTag[] = [];

export const FALLBACK_ARTWORKS: readonly LivePtiloArtwork[] = [];
