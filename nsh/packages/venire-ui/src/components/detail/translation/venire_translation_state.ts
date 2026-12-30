/**
 * 1:1 TypeScript parity port of Flutter detail translation preferences,
 * route priority lookup, cache & batch retry state machine:
 * - `vendor/ptilo/flutter/lib/features/detail/translation/ptilo_detail_translation_preferences.dart`
 * - `vendor/ptilo/flutter/lib/features/detail/translation/ptilo_translation_routes.dart`
 * - `vendor/ptilo/flutter/lib/features/detail/translation/ptilo_detail_translation_cache.dart`
 *
 * Security invariant: API keys, appIds, tokens, and secrets are NEVER accepted,
 * stored, or emitted by `decodeTranslationPreferences` / `serializeTranslationPreferences`.
 */

import {
  IndexTranslationModel,
  TranslationRequest,
  translateTextBatch,
  type TranslationBackend,
} from "./venire_translation_parity";

export const DETAIL_TRANSLATION_PREFERENCES_KEY =
  "ptiloExtensions.detailTranslation";

export type TranslationContext = "title" | "author" | "tag" | "body";
export const TRANSLATION_CONTEXTS: readonly TranslationContext[] = Object.freeze([
  "title",
  "author",
  "tag",
  "body",
]);

export type TranslationOriginKind = "dictionary" | "official" | "engine";
export const TRANSLATION_ORIGIN_KINDS: readonly TranslationOriginKind[] =
  Object.freeze(["dictionary", "official", "engine"]);

export type TranslationEngineWireId =
  | "google"
  | "index_translate"
  | "baidu"
  | "microsoft"
  | "apple"
  | "local_model";

export const TRANSLATION_ENGINES: readonly TranslationEngineWireId[] =
  Object.freeze([
    "google",
    "index_translate",
    "baidu",
    "microsoft",
    "apple",
    "local_model",
  ]);

export type PtiloTranslationDisplay =
  | "translatedOnly"
  | "translatedAbove"
  | "translatedBelow"
  | "originalOnly";

export const CONCURRENCY_OPTIONS: readonly number[] = Object.freeze([
  1, 2, 3, 4, 6, 8,
]);
export const SEGMENT_OPTIONS: readonly number[] = Object.freeze([
  0, 160, 320, 640, 1200,
]);

export interface LocalTranslationConfig {
  readonly url: string;
  readonly model: string;
}

export interface TranslationPreferences {
  readonly automatic: boolean;
  readonly display?: PtiloTranslationDisplay;
  readonly routes: Readonly<Partial<Record<TranslationContext, readonly TranslationOriginKind[]>>>;
  readonly preferredEngines: Readonly<Partial<Record<TranslationContext, TranslationEngineWireId>>>;
  readonly engine: TranslationEngineWireId;
  readonly model: IndexTranslationModel;
  readonly fallbacks: readonly TranslationEngineWireId[];
  readonly parallel: readonly TranslationEngineWireId[];
  readonly concurrency: number;
  readonly segmentChars: number;
  readonly local?: LocalTranslationConfig;
}

export function defaultRouteForContext(
  kind: TranslationContext,
): readonly TranslationOriginKind[] {
  return kind === "tag"
    ? Object.freeze(["dictionary", "official", "engine"])
    : Object.freeze(["engine", "official"]);
}

export const DEFAULT_TRANSLATION_PREFERENCES: TranslationPreferences =
  Object.freeze({
    automatic: false,
    routes: Object.freeze({}),
    preferredEngines: Object.freeze({}),
    engine: "google",
    model: IndexTranslationModel.twoB,
    fallbacks: Object.freeze([]),
    parallel: Object.freeze([]),
    concurrency: 3,
    segmentChars: 320,
  });

export function routeOrderForContext(
  prefs: TranslationPreferences,
  kind: TranslationContext,
): readonly TranslationOriginKind[] {
  const custom = prefs.routes[kind];
  return custom !== undefined ? custom : defaultRouteForContext(kind);
}

export function hasEmbeddedCredentialInUrl(value: string): boolean {
  return (
    /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/\s?#]*:[^/\s?#]*@/.test(value) ||
    /[?&](?:api[_-]?key|access[_-]?token|token|secret|password)=/i.test(value)
  );
}

function parseEngine(raw: unknown): TranslationEngineWireId | undefined {
  return typeof raw === "string" &&
    (TRANSLATION_ENGINES as readonly string[]).includes(raw)
    ? (raw as TranslationEngineWireId)
    : undefined;
}

function parseEngineList(raw: unknown): TranslationEngineWireId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<TranslationEngineWireId>();
  for (const item of raw) {
    const engine = parseEngine(item);
    if (engine) seen.add(engine);
  }
  return Array.from(seen);
}

function parseDisplay(raw: unknown): PtiloTranslationDisplay | undefined {
  if (
    raw === "translatedOnly" ||
    raw === "translatedAbove" ||
    raw === "translatedBelow" ||
    raw === "originalOnly"
  ) {
    return raw;
  }
  return undefined;
}

function parseModel(raw: unknown): IndexTranslationModel {
  if (
    raw === IndexTranslationModel.twoB ||
    raw === IndexTranslationModel.nineB ||
    raw === IndexTranslationModel.thirtyFiveBA3B
  ) {
    return raw;
  }
  return IndexTranslationModel.twoB;
}

function parseRoutes(
  raw: unknown,
): Partial<Record<TranslationContext, TranslationOriginKind[]>> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
  const src = raw as Record<string, unknown>;
  const out: Partial<Record<TranslationContext, TranslationOriginKind[]>> = {};
  for (const kind of TRANSLATION_CONTEXTS) {
    const saved = src[kind];
    if (!Array.isArray(saved)) continue;
    const valid = new Set<TranslationOriginKind>();
    for (const id of saved) {
      if (
        typeof id === "string" &&
        (TRANSLATION_ORIGIN_KINDS as readonly string[]).includes(id)
      ) {
        valid.add(id as TranslationOriginKind);
      }
    }
    // An explicitly empty array turns translation off for this field.
    if (valid.size > 0 || saved.length === 0) {
      out[kind] = Array.from(valid);
    }
  }
  return out;
}

/**
 * Decodes `ptiloExtensions.detailTranslation` JSON from `~/.freya/` settings.
 * Explicitly drops any unexpected credential keys so secrets never round-trip
 * through ordinary preferences JSON.
 */
export function decodeTranslationPreferences(
  raw: string,
): TranslationPreferences {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return DEFAULT_TRANSLATION_PREFERENCES;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return DEFAULT_TRANSLATION_PREFERENCES;
  }
  const map = value as Record<string, unknown>;
  const preferredRaw = map.preferredEngines;
  const preferredEngines: Partial<
    Record<TranslationContext, TranslationEngineWireId>
  > = {};
  if (
    typeof preferredRaw === "object" &&
    preferredRaw !== null &&
    !Array.isArray(preferredRaw)
  ) {
    const pMap = preferredRaw as Record<string, unknown>;
    for (const kind of TRANSLATION_CONTEXTS) {
      const engine = parseEngine(pMap[kind]);
      if (engine) preferredEngines[kind] = engine;
    }
  }

  const concurrency =
    typeof map.concurrency === "number" &&
    CONCURRENCY_OPTIONS.includes(map.concurrency)
      ? map.concurrency
      : 3;
  const segmentChars =
    typeof map.segmentChars === "number" &&
    SEGMENT_OPTIONS.includes(map.segmentChars)
      ? map.segmentChars
      : 320;
  const localUrl = typeof map.localUrl === "string" ? map.localUrl.trim() : "";
  const localModel =
    typeof map.localModel === "string" ? map.localModel.trim() : "";
  const local =
    localUrl.length > 0 &&
    localModel.length > 0 &&
    !hasEmbeddedCredentialInUrl(localUrl)
      ? { url: localUrl, model: localModel }
      : undefined;

  return {
    automatic: map.automatic === true,
    display: parseDisplay(map.display),
    routes: parseRoutes(map.routes),
    preferredEngines,
    engine: parseEngine(map.engine) ?? "google",
    model: parseModel(map.model),
    fallbacks: parseEngineList(map.fallbacks),
    parallel: parseEngineList(map.parallel),
    concurrency,
    segmentChars,
    local,
  };
}

/**
 * Serializes strictly the allowlisted Flutter-compatible fields.
 * Never writes API keys, tokens, passwords, or embedded-credential URLs.
 */
export function serializeTranslationPreferences(
  prefs: TranslationPreferences,
): Record<string, unknown> {
  const routes: Record<string, string[]> = {};
  for (const kind of TRANSLATION_CONTEXTS) {
    routes[kind] = [...routeOrderForContext(prefs, kind)];
  }
  const preferredEngines: Record<string, string> = {};
  for (const kind of TRANSLATION_CONTEXTS) {
    const engine = prefs.preferredEngines[kind];
    if (engine) preferredEngines[kind] = engine;
  }
  const out: Record<string, unknown> = {
    automatic: prefs.automatic,
    preferredEngines,
    routes,
    engine: prefs.engine,
    model: prefs.model,
    fallbacks: [...prefs.fallbacks],
    parallel: [...prefs.parallel],
    concurrency: prefs.concurrency,
    segmentChars: prefs.segmentChars,
  };
  if (prefs.display !== undefined) {
    out.display = prefs.display;
  }
  if (prefs.local && !hasEmbeddedCredentialInUrl(prefs.local.url)) {
    out.localUrl = prefs.local.url;
    out.localModel = prefs.local.model;
  }
  return out;
}

export function withPreferredEngine(
  prefs: TranslationPreferences,
  preferred?: TranslationEngineWireId,
): TranslationPreferences {
  if (!preferred) return prefs;
  const fallbacks = Array.from(
    new Set([prefs.engine, ...prefs.fallbacks]),
  ).filter((e) => e !== preferred);
  return {
    ...prefs,
    engine: preferred,
    fallbacks,
    parallel: [],
  };
}

export function computeTranslationPlanKey(
  prefs: TranslationPreferences,
  primaryEngine: TranslationEngineWireId = prefs.engine,
  model: IndexTranslationModel = prefs.model,
): string {
  const engines = Array.from(
    new Set<TranslationEngineWireId>([
      primaryEngine,
      ...prefs.fallbacks,
      ...prefs.parallel,
    ]),
  );
  return JSON.stringify([
    engines,
    engines.includes("index_translate") ? model : null,
    engines.includes("local_model")
      ? [prefs.local?.url ?? null, prefs.local?.model ?? null]
      : null,
    prefs.parallel,
    prefs.segmentChars,
    prefs.concurrency,
  ]);
}

export interface TranslationLookupResult {
  readonly source?: TranslationOriginKind;
  readonly text?: string;
  readonly pending?: TranslationOriginKind;
}

/**
 * Shared selection rule for passive cards and interactive details:
 * wait for an earlier candidate before consulting a lower-priority service.
 */
export function lookupTranslationSource(
  order: readonly TranslationOriginKind[],
  original: string,
  candidates: {
    readonly official?: string | null;
    readonly dictionary?: string | null;
    readonly engine?: string | null;
    readonly dictionaryPending?: boolean;
    readonly enginePending?: boolean;
  },
): TranslationLookupResult {
  const trimmedOriginal = original.trim();
  for (const source of order) {
    if (
      (source === "dictionary" && candidates.dictionaryPending) ||
      (source === "engine" && candidates.enginePending)
    ) {
      return { pending: source };
    }
    const raw =
      source === "dictionary"
        ? candidates.dictionary
        : source === "official"
          ? candidates.official
          : candidates.engine;
    const text = raw?.trim();
    if (text && text.length > 0 && text !== trimmedOriginal) {
      return { source, text };
    }
  }
  return {};
}

export function formatTranslationDisplay(
  mode: PtiloTranslationDisplay,
  original: string,
  translation?: string | null,
  separator = "\n",
): string {
  const text = translation?.trim();
  if (!text || text.length === 0 || text === original.trim()) {
    return original;
  }
  switch (mode) {
    case "translatedOnly":
      return text;
    case "translatedAbove":
      return `${text}${separator}${original}`;
    case "translatedBelow":
      return `${original}${separator}${text}`;
    case "originalOnly":
      return original;
  }
}

export class BoundedLruMap<K, V> {
  private readonly _map = new Map<K, V>();
  private readonly _maxEntries: number;

  constructor(maxEntries: number) {
    this._maxEntries = Math.max(1, maxEntries);
  }

  get size(): number {
    return this._map.size;
  }

  peek(key: K): V | undefined {
    return this._map.get(key);
  }

  get(key: K): V | undefined {
    const value = this._map.get(key);
    if (value !== undefined) {
      this._map.delete(key);
      this._map.set(key, value);
    }
    return value;
  }

  set(key: K, value: V): void {
    if (this._map.has(key)) {
      this._map.delete(key);
    } else if (this._map.size >= this._maxEntries) {
      const oldest = this._map.keys().next();
      if (!oldest.done) {
        this._map.delete(oldest.value);
      }
    }
    this._map.set(key, value);
  }

  delete(key: K): boolean {
    return this._map.delete(key);
  }

  clear(): void {
    this._map.clear();
  }
}

export interface TranslationCacheEntry {
  readonly text: string;
  readonly engine: TranslationEngineWireId;
}

export class TranslationSessionCache {
  private readonly _texts: BoundedLruMap<string, TranslationCacheEntry>;
  private readonly _failedKeys = new Set<string>();

  constructor(capacity = 4096) {
    this._texts = new BoundedLruMap(capacity);
  }

  private _key(
    workKey: string,
    source: string,
    target: string,
    planKey: string,
    text: string,
  ): string {
    return `${workKey}\0${source}\0${target}\0${planKey}\0${text}`;
  }

  peek(
    workKey: string,
    source: string,
    target: string,
    planKey: string,
    text: string,
  ): TranslationCacheEntry | undefined {
    return this._texts.get(this._key(workKey, source, target, planKey, text));
  }

  hasFailure(
    workKey: string,
    source: string,
    target: string,
    planKey: string,
    text: string,
  ): boolean {
    return this._failedKeys.has(this._key(workKey, source, target, planKey, text));
  }

  /**
   * Resolves only uncached texts via the supplied backend. Failed items are
   * recorded so callers can trigger an explicit retry without discarding hits.
   */
  async resolveBatch(params: {
    readonly workKey: string;
    readonly source: string;
    readonly target: string;
    readonly planKey: string;
    readonly engine: TranslationEngineWireId;
    readonly texts: readonly string[];
    readonly backend: TranslationBackend;
    readonly retryFailed?: boolean;
  }): Promise<readonly (TranslationCacheEntry | undefined)[]> {
    const results: (TranslationCacheEntry | undefined)[] = new Array(
      params.texts.length,
    );
    const missingIndices: number[] = [];
    const missingTexts: string[] = [];

    for (let i = 0; i < params.texts.length; i++) {
      const text = params.texts[i];
      const key = this._key(
        params.workKey,
        params.source,
        params.target,
        params.planKey,
        text,
      );
      const hit = this._texts.get(key);
      if (hit !== undefined) {
        results[i] = hit;
        continue;
      }
      if (!params.retryFailed && this._failedKeys.has(key)) {
        results[i] = undefined;
        continue;
      }
      if (params.retryFailed) {
        this._failedKeys.delete(key);
      }
      missingIndices.push(i);
      missingTexts.push(text);
    }

    if (missingTexts.length === 0) {
      return Object.freeze(results);
    }

    try {
      const translated = await translateTextBatch(
        params.backend,
        new TranslationRequest({
          texts: missingTexts,
          source: params.source,
          target: params.target,
        }),
      );
      for (let i = 0; i < missingIndices.length; i++) {
        const idx = missingIndices[i];
        const value = translated[i]?.trim();
        const key = this._key(
          params.workKey,
          params.source,
          params.target,
          params.planKey,
          missingTexts[i],
        );
        if (value && value.length > 0) {
          const entry: TranslationCacheEntry = {
            text: value,
            engine: params.engine,
          };
          this._texts.set(key, entry);
          this._failedKeys.delete(key);
          results[idx] = entry;
        } else {
          this._failedKeys.add(key);
          results[idx] = undefined;
        }
      }
    } catch (error) {
      for (let i = 0; i < missingTexts.length; i++) {
        const key = this._key(
          params.workKey,
          params.source,
          params.target,
          params.planKey,
          missingTexts[i],
        );
        this._failedKeys.add(key);
      }
      throw error;
    }

    return Object.freeze(results);
  }
}
