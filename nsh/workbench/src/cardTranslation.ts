/**
 * Card tag classification (favorite / blocked / normal) and automatic card text/tag translation.
 * Mirrors Flutter's `PtiloFeedCardMetadata` + `PtiloTranslatedText` (`ptilo_detail_translation_preferences.dart`),
 * backed by the existing Rust RPCs `tags.translate_batch` and `translation.translate`.
 */

import { context, signal } from "nsh";
import {dictionaryRevision} from "./dictionaryRevision";
import type {
  PtiloArtworkTagChip,
  PtiloOverlayArtworkData,
  PtiloTagKind,
} from "../../packages/venire-ui/src/components/cards";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { dispatchRpc, getBackendStatus, type RpcDispatcher } from "./ptiloBackend";

export interface CardTagPreferences {
  readonly favoriteTags: () => readonly string[];
  readonly mutedTags: () => readonly string[];
}

/** Provides live `favoriteTags` & `mutedTags` from `appBackendController` to all artwork cards. */
export const CardTagPreferencesContext = context<CardTagPreferences | null>(null);

export type CardTranslationDisplayMode =
  | "translatedOnly"
  | "translatedAbove"
  | "translatedBelow"
  | "originalOnly";

export interface CardTranslationConfig {
  readonly automatic: boolean;
  readonly display: CardTranslationDisplayMode;
  readonly provider: string;
  readonly model?: string;
  readonly targetLang: string;
  readonly locale: string;
}

const DEFAULT_TRANSLATION_CONFIG: CardTranslationConfig = {
  automatic: false,
  display: "translatedOnly",
  provider: "google",
  targetLang: "zh-CN",
  locale: "zh_CN",
};

function normalizeLocaleForDict(targetLang: string): string {
  const clean = targetLang.trim();
  if (!clean) return "zh_CN";
  return clean.replace("-", "_");
}

function parseDisplayMode(raw: unknown): CardTranslationDisplayMode {
  if (
    raw === "translatedOnly" ||
    raw === "translatedAbove" ||
    raw === "translatedBelow" ||
    raw === "originalOnly"
  ) {
    return raw;
  }
  return "translatedOnly";
}

/** Reads `~/.freya/` `ptiloExtensions.detailTranslation` and `novelReader.translateTargetLang`. */
export function resolveCardTranslationConfig(
  store: Pick<FreyaSharedStore, "stringValue"> | null | undefined,
): CardTranslationConfig {
  if (!store) return DEFAULT_TRANSLATION_CONFIG;
  const targetLang = store.stringValue("novelReader.translateTargetLang", "zh-CN").trim() || "zh-CN";
  const locale = normalizeLocaleForDict(targetLang);
  const rawJson = store.stringValue("ptiloExtensions.detailTranslation", "").trim();
  if (!rawJson) {
    return { ...DEFAULT_TRANSLATION_CONFIG, targetLang, locale };
  }
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const automatic = parsed.automatic === true;
    const display = parseDisplayMode(parsed.display);
    const engine =
      typeof parsed.engine === "string" && parsed.engine.trim()
        ? parsed.engine.trim()
        : Array.isArray(parsed.preferredEngines) &&
            typeof parsed.preferredEngines[0] === "string" &&
            parsed.preferredEngines[0].trim()
          ? parsed.preferredEngines[0].trim()
          : "google";
    const model =
      typeof parsed.model === "string" && parsed.model.trim()
        ? parsed.model.trim()
        : undefined;
    return {
      automatic,
      display,
      provider: engine,
      model,
      targetLang,
      locale,
    };
  } catch {
    return { ...DEFAULT_TRANSLATION_CONFIG, targetLang, locale };
  }
}

/** Returns true if text likely needs translation into a Chinese target (contains Kana, Latin, or Hangul). */
export function shouldTranslateCardText(text: string, targetLang: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  if (/^[\d\s#.,:;!?/\\()\[\]\-_+*=~`'"]+$/.test(clean)) return false;
  if (targetLang.toLowerCase().startsWith("zh")) {
    // Japanese hiragana/katakana, Hangul, or >= 2 Latin letters warrant translation.
    if (/[\u3040-\u30ff\u31f0-\u31ff\uac00-\ud7af]/.test(clean)) return true;
    const latin = clean.match(/[A-Za-z]/g);
    if (latin && latin.length >= 2) return true;
    return false;
  }
  return true;
}

function normalizeTagKey(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Classifies tags against `favoriteTags` and `mutedTags` (matching either original `name` or
 * translated `label` case-insensitively) and sorts `favorite` -> `normal` -> `blocked`.
 */
export function classifyAndSortArtworkTags(
  tags: readonly PtiloArtworkTagChip[] | undefined,
  favoriteTags: readonly string[],
  mutedTags: readonly string[],
  translatedMap?: ReadonlyMap<string, string>,
): readonly PtiloArtworkTagChip[] {
  if (!tags || tags.length === 0) return [];
  const favSet = new Set(favoriteTags.map(normalizeTagKey).filter(Boolean));
  const muteSet = new Set(mutedTags.map(normalizeTagKey).filter(Boolean));

  const classified = tags.map((tag) => {
    const rawName = tag.name.trim();
    const dictLabel = translatedMap?.get(rawName)?.trim();
    const resolvedLabel =
      (tag.label && tag.label.trim()) ||
      (dictLabel && dictLabel !== rawName ? dictLabel : undefined);
    const nameKey = normalizeTagKey(rawName);
    const labelKey = resolvedLabel ? normalizeTagKey(resolvedLabel) : "";

    let kind: PtiloTagKind = tag.kind ?? "normal";
    if (favSet.has(nameKey) || (labelKey && favSet.has(labelKey))) {
      kind = "favorite";
    } else if (muteSet.has(nameKey) || (labelKey && muteSet.has(labelKey))) {
      kind = "blocked";
    }
    return {
      name: rawName,
      kind,
      ...(resolvedLabel ? { label: resolvedLabel } : {}),
    };
  });

  const priority = (k: PtiloTagKind | undefined): number =>
    k === "favorite" ? 0 : k === "blocked" ? 2 : 1;

  return [...classified].sort((a, b) => priority(a.kind) - priority(b.kind));
}

// ---------------------------------------------------------------------------
// Batched in-memory translation cache + micro-batcher
// ---------------------------------------------------------------------------

const MAX_CACHE_ENTRIES = 2000;
const textCache = new Map<string, string>();
const textPending = new Set<string>();
let seenDictionaryRevision = 0;
const tagCache = new Map<string, string>();
const tagPending = new Set<string>();
const translationRevision = signal(0);

interface PendingTextBatch {
  provider: string;
  model?: string;
  targetLang: string;
  items: Map<string, string>; // cacheKey -> rawText
  timer: ReturnType<typeof setTimeout> | null;
}

interface PendingTagBatch {
  site: string;
  locale: string;
  tags: Set<string>;
  timer: ReturnType<typeof setTimeout> | null;
}

const textBatches = new Map<string, PendingTextBatch>();
const tagBatches = new Map<string, PendingTagBatch>();

function setBoundedCache(cache: Map<string, string>, key: string, value: string): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = cache.keys().next().value;
    if (firstKey !== undefined) cache.delete(firstKey);
  }
  cache.set(key, value);
}

function flushTextBatch(batchKey: string, rpc: RpcDispatcher = dispatchRpc): void {
  const batch = textBatches.get(batchKey);
  if (!batch) return;
  textBatches.delete(batchKey);
  const entries = [...batch.items.entries()];
  if (entries.length === 0) return;

  const texts = entries.map(([, raw]) => raw);
  void rpc<{ texts?: unknown[] }>("translation.translate", {
    provider: batch.provider,
    ...(batch.model ? { model: batch.model } : {}),
    source: "auto",
    target: batch.targetLang,
    texts,
  })
    .then((res) => {
      const translatedList = Array.isArray(res?.texts) ? res.texts : [];
      let changed = false;
      for (let i = 0; i < entries.length; i++) {
        const [cacheKey, raw] = entries[i];
        textPending.delete(cacheKey);
        const translated = translatedList[i];
        const trText = typeof translated === "string" ? translated.trim() : "";
        if (trText && trText !== raw) {
          setBoundedCache(textCache, cacheKey, trText);
          changed = true;
        } else {
          setBoundedCache(textCache, cacheKey, raw);
        }
      }
      if (changed) translationRevision.update((v) => v + 1);
    })
    .catch(() => {
      for (const [cacheKey] of entries) {
        textPending.delete(cacheKey);
      }
    });
}

function flushTagBatch(batchKey: string, rpc: RpcDispatcher = dispatchRpc): void {
  const batch = tagBatches.get(batchKey);
  if (!batch) return;
  tagBatches.delete(batchKey);
  const revision = seenDictionaryRevision;
  const tagList = [...batch.tags];
  if (tagList.length === 0) return;

  void rpc<{ items?: { tag?: string; displayName?: string | null }[] }>("tags.translate_batch", {
    site: batch.site,
    tags: tagList,
    locale: batch.locale,
    allowOnlineLookup: false,
    allowLlmFallback: false,
  })
    .then((res) => {
      if (revision !== dictionaryRevision()) return;
      const items = Array.isArray(res?.items) ? res.items : [];
      const byTag = new Map<string, string>();
      for (const item of items) {
        if (typeof item?.tag === "string" && typeof item?.displayName === "string" && item.displayName.trim()) {
          byTag.set(item.tag, item.displayName.trim());
        }
      }
      let changed = false;
      for (const rawTag of tagList) {
        const cacheKey = `${batch.site}:${batch.locale}:${rawTag}`;
        tagPending.delete(cacheKey);
        const display = byTag.get(rawTag);
        if (display && display !== rawTag) {
          setBoundedCache(tagCache, cacheKey, display);
          changed = true;
        } else {
          setBoundedCache(tagCache, cacheKey, rawTag);
        }
      }
      if (changed) translationRevision.update((v) => v + 1);
    })
    .catch(() => {
      if (revision !== dictionaryRevision()) return;
      for (const rawTag of tagList) {
        tagPending.delete(`${batch.site}:${batch.locale}:${rawTag}`);
      }
    });
}

export function scheduleCardTextTranslation(
  rawText: string,
  config: CardTranslationConfig,
  rpc: RpcDispatcher = dispatchRpc,
): string {
  const clean = rawText.trim();
  if (!config.automatic || config.display === "originalOnly" || !shouldTranslateCardText(clean, config.targetLang)) {
    return rawText;
  }
  const cacheKey = `${config.provider}:${config.model ?? ""}:${config.targetLang}:${clean}`;
  const cached = textCache.get(cacheKey);
  if (cached !== undefined) return cached;
  if (!getBackendStatus().available && rpc === dispatchRpc) return rawText;
  if (!textPending.has(cacheKey)) {
    textPending.add(cacheKey);
    const batchKey = `${config.provider}:${config.model ?? ""}:${config.targetLang}`;
    let batch = textBatches.get(batchKey);
    if (!batch) {
      batch = {
        provider: config.provider,
        model: config.model,
        targetLang: config.targetLang,
        items: new Map(),
        timer: null,
      };
      textBatches.set(batchKey, batch);
    }
    batch.items.set(cacheKey, clean);
    if (batch.items.size >= 24) {
      if (batch.timer) clearTimeout(batch.timer);
      flushTextBatch(batchKey, rpc);
    } else if (!batch.timer) {
      batch.timer = setTimeout(() => flushTextBatch(batchKey, rpc), 32);
    }
  }
  return rawText;
}

export function scheduleTagBatchLookup(
  tags: readonly PtiloArtworkTagChip[] | undefined,
  site: string,
  locale: string,
  rpc: RpcDispatcher = dispatchRpc,
): ReadonlyMap<string, string> {
  const revision = dictionaryRevision();
  if (seenDictionaryRevision !== revision) {
    seenDictionaryRevision = revision;
    tagCache.clear();
    tagPending.clear();
    for (const batch of tagBatches.values()) if (batch.timer) clearTimeout(batch.timer);
    tagBatches.clear();
  }
  const resolved = new Map<string, string>();
  if (!tags || tags.length === 0) return resolved;
  const backendOk = getBackendStatus().available || rpc !== dispatchRpc;
  const siteKey = (site || "pixiv").trim().toLowerCase() || "pixiv";
  const batchKey = `${siteKey}:${locale}`;

  for (const tag of tags) {
    const raw = tag.name.trim();
    if (!raw || tag.label) continue;
    const cacheKey = `${siteKey}:${locale}:${raw}`;
    const cached = tagCache.get(cacheKey);
    if (cached !== undefined) {
      if (cached !== raw) resolved.set(raw, cached);
      continue;
    }
    if (!backendOk || tagPending.has(cacheKey)) continue;
    tagPending.add(cacheKey);
    let batch = tagBatches.get(batchKey);
    if (!batch) {
      batch = { site: siteKey, locale, tags: new Set(), timer: null };
      tagBatches.set(batchKey, batch);
    }
    batch.tags.add(raw);
    if (batch.tags.size >= 40) {
      if (batch.timer) clearTimeout(batch.timer);
      flushTagBatch(batchKey, rpc);
    } else if (!batch.timer) {
      batch.timer = setTimeout(() => flushTagBatch(batchKey, rpc), 32);
    }
  }
  return resolved;
}

/** Test-only helper to reset caches between test runs. */
export function resetCardTranslationCachesForTest(): void {
  textCache.clear();
  textPending.clear();
  tagCache.clear();
  tagPending.clear();
  for (const b of textBatches.values()) if (b.timer) clearTimeout(b.timer);
  for (const b of tagBatches.values()) if (b.timer) clearTimeout(b.timer);
  textBatches.clear();
  tagBatches.clear();
}

/**
 * Resolves translated title/artist and favorite/blocked-classified tags for an artwork card.
 * Reactive via `translationRevision()` and `CardTagPreferencesContext()`.
 */
export function resolveConfiguredCardArtwork<T extends PtiloOverlayArtworkData>(
  artwork: T,
  store: Pick<FreyaSharedStore, "stringValue"> | null | undefined,
  siteLabel = "pixiv",
): T {
  // Subscribe to translation completions.
  translationRevision();
  const tagPrefs = CardTagPreferencesContext();
  const favTags = tagPrefs ? tagPrefs.favoriteTags() : [];
  const mutedTags = tagPrefs ? tagPrefs.mutedTags() : [];
  const config = resolveCardTranslationConfig(store);

  const dictLabels = scheduleTagBatchLookup(artwork.tags, siteLabel, config.locale);
  const classifiedTags = classifyAndSortArtworkTags(artwork.tags, favTags, mutedTags, dictLabels);
  const translatedTitle = scheduleCardTextTranslation(artwork.title, config);
  const translatedArtist = scheduleCardTextTranslation(artwork.artistName, config);

  return {
    ...artwork,
    title: translatedTitle,
    artistName: translatedArtist,
    tags: classifiedTags,
  };
}
