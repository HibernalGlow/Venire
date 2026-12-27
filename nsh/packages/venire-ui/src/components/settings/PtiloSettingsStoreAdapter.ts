/**
 * Pure TypeScript + Rust JSON-RPC settings store adapter porting
 * `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_store.dart`.
 *
 * Uses existing `ptilo-engine` Rust RPCs:
 * - `settings.get` (`{ key }`)
 * - `settings.set` (`{ key, value }`)
 * - `settings.export` (`{ includeAccount? }`)
 * - `settings.effective` (`{}`)
 *
 * Never mutates permanent user state when backed by an isolated `PTILO_RUST_DB_PATH`
 * or mock transport, and supports strict write + read-back verification (`setAndVerify`).
 */
import { signal, type Signal } from "nsh";

export type PtiloSettingsRpcDispatch = (method: string, paramsJson: string) => Promise<string>;

export interface PtiloSettingsRpcEnvelope<T = Record<string, unknown>> {
  readonly ok: boolean;
  readonly data?: T;
  readonly error?: { readonly code?: string; readonly message?: string };
}

export interface PtiloSettingsVerifyResult {
  readonly ok: boolean;
  readonly key: string;
  readonly writtenValue: string;
  readonly persistedValue: string | null;
  readonly clampedValue: string | null;
  readonly error: string | null;
}

export function encodeSettingsKvValue(value: unknown): string {
  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value);
  }
  return String(value);
}

export function parseSettingsEnvelope<T = Record<string, unknown>>(
  raw: string,
): PtiloSettingsRpcEnvelope<T> {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const ok = parsed.ok !== false && parsed.error == null;
    const data = (
      parsed.data && typeof parsed.data === "object" ? parsed.data : parsed
    ) as T;
    const errObj =
      parsed.error && typeof parsed.error === "object"
        ? (parsed.error as { code?: string; message?: string })
        : undefined;
    return { ok, data, error: errObj };
  } catch (error) {
    return {
      ok: false,
      error: { code: "PARSE_ERROR", message: String(error) },
    };
  }
}

function readNestedKey(
  snapshot: Record<string, unknown>,
  dottedKey: string,
): unknown {
  if (Object.prototype.hasOwnProperty.call(snapshot, dottedKey)) {
    return snapshot[dottedKey];
  }
  const parts = dottedKey.split(".");
  let cur: unknown = snapshot;
  for (const part of parts) {
    if (typeof cur === "string" && cur.trimStart().startsWith("{")) {
      try {
        cur = JSON.parse(cur);
      } catch {
        return undefined;
      }
    }
    if (cur && typeof cur === "object" && !Array.isArray(cur) && part in cur) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return cur;
}

function writeNestedKey(
  snapshot: Record<string, unknown>,
  dottedKey: string,
  value: unknown,
): void {
  delete snapshot[dottedKey];
  const parts = dottedKey.split(".");
  if (parts.length === 0) return;
  let cur = snapshot;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const part = parts[i];
    const existing = cur[part];
    if (existing && typeof existing === "object" && !Array.isArray(existing)) {
      cur = existing as Record<string, unknown>;
    } else {
      const next: Record<string, unknown> = {};
      cur[part] = next;
      cur = next;
    }
  }
  cur[parts[parts.length - 1]] = value;
}

function flattenIntoKv(
  kv: Map<string, string>,
  map: Record<string, unknown>,
  prefix = "",
): void {
  for (const [k, val] of Object.entries(map)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (val === null || val === undefined || k === "ptiloAccount") continue;
    if (typeof val === "object" && !Array.isArray(val)) {
      flattenIntoKv(kv, val as Record<string, unknown>, full);
    } else if (full.includes(".")) {
      kv.set(full, encodeSettingsKvValue(val));
    }
  }
}

/**
 * Reactive NSH adapter for `PtiloSettingsStore`.
 * Reads track `version()` so NSH JSX bindings update immediately after `hydrate`,
 * `setValue`, `setValues`, or `setAndVerify`.
 */
export class PtiloSettingsStoreAdapter {
  private readonly dispatch: PtiloSettingsRpcDispatch;
  private readonly rawSnapshot: Record<string, unknown> = {};
  private readonly kvCache = new Map<string, string>();
  private writeQueue: Promise<unknown> = Promise.resolve();

  readonly version: Signal<number> = signal(0);
  readonly hydrated: Signal<boolean> = signal(false);
  readonly lastError: Signal<string | null> = signal(null);

  constructor(dispatch: PtiloSettingsRpcDispatch) {
    this.dispatch = dispatch;
  }

  private bump(): void {
    this.version.update((v) => v + 1);
  }

  seedLocal(entries: Record<string, unknown>): void {
    for (const [key, value] of Object.entries(entries)) {
      this.kvCache.set(key, encodeSettingsKvValue(value));
      writeNestedKey(this.rawSnapshot, key, value);
    }
    this.bump();
  }

  hasKey(key: string): boolean {
    this.version();
    return this.kvCache.has(key) || readNestedKey(this.rawSnapshot, key) !== undefined;
  }

  stringValue(key: string, fallback: string): string {
    this.version();
    const kv = this.kvCache.get(key);
    if (kv !== undefined && kv.length > 0) return kv;
    const nested = readNestedKey(this.rawSnapshot, key);
    if (typeof nested === "string" && nested.length > 0) return nested;
    if (nested !== undefined && nested !== null) return encodeSettingsKvValue(nested);
    return fallback;
  }

  boolValue(key: string, fallback: boolean): boolean {
    this.version();
    const kv = this.kvCache.get(key);
    if (kv !== undefined) {
      const lower = kv.toLowerCase();
      if (lower === "true") return true;
      if (lower === "false") return false;
    }
    const nested = readNestedKey(this.rawSnapshot, key);
    if (typeof nested === "boolean") return nested;
    if (typeof nested === "string") {
      const lower = nested.toLowerCase();
      if (lower === "true") return true;
      if (lower === "false") return false;
    }
    return fallback;
  }

  intValue(key: string, fallback: number): number {
    this.version();
    const kv = this.kvCache.get(key);
    if (kv !== undefined) {
      const parsed = Number.parseInt(kv, 10);
      if (!Number.isNaN(parsed)) return parsed;
    }
    const nested = readNestedKey(this.rawSnapshot, key);
    if (typeof nested === "number" && Number.isFinite(nested)) return Math.trunc(nested);
    if (typeof nested === "string") {
      const parsed = Number.parseInt(nested, 10);
      if (!Number.isNaN(parsed)) return parsed;
    }
    return fallback;
  }

  doubleValue(key: string, fallback: number): number {
    this.version();
    const kv = this.kvCache.get(key);
    if (kv !== undefined) {
      const parsed = Number.parseFloat(kv);
      if (!Number.isNaN(parsed)) return parsed;
    }
    const nested = readNestedKey(this.rawSnapshot, key);
    if (typeof nested === "number" && Number.isFinite(nested)) return nested;
    if (typeof nested === "string") {
      const parsed = Number.parseFloat(nested);
      if (!Number.isNaN(parsed)) return parsed;
    }
    return fallback;
  }

  /** Reads a single key directly from Rust `settings.get` and syncs local cache. */
  async getFromBackend(key: string): Promise<string | null> {
    const raw = await this.dispatch("settings.get", JSON.stringify({ key }));
    const env = parseSettingsEnvelope<{ key?: string; value?: string | null }>(raw);
    if (!env.ok) {
      this.lastError.set(env.error?.message ?? env.error?.code ?? "settings.get failed");
      throw new Error(this.lastError() ?? "settings.get failed");
    }
    const value = env.data?.value ?? null;
    if (value !== null) {
      this.kvCache.set(key, value);
      writeNestedKey(this.rawSnapshot, key, value);
      this.bump();
    }
    return value;
  }

  /** Pulls full `settings.export` snapshot from Rust backend. */
  async hydrate(): Promise<boolean> {
    this.lastError.set(null);
    try {
      await this.writeQueue;
      const raw = await this.dispatch("settings.export", JSON.stringify({}));
      const env = parseSettingsEnvelope<{ json?: string }>(raw);
      if (!env.ok) {
        this.lastError.set(env.error?.message ?? env.error?.code ?? "settings.export failed");
        return false;
      }
      const docText = env.data?.json ?? "";
      if (docText.trim().length > 0) {
        const decoded = JSON.parse(docText) as Record<string, unknown>;
        for (const key of Object.keys(this.rawSnapshot)) {
          delete this.rawSnapshot[key];
        }
        Object.assign(this.rawSnapshot, decoded);
        delete this.rawSnapshot.ptiloAccount;
        this.kvCache.clear();
        flattenIntoKv(this.kvCache, this.rawSnapshot);
      }
      this.hydrated.set(true);
      this.bump();
      return true;
    } catch (error) {
      this.lastError.set(String(error));
      this.bump();
      return false;
    }
  }

  /**
   * Serialized write matching Dart `PtiloSettingsStore.setValues`:
   * writes each key via `settings.set`, supporting `optimistic: false`
   * (used by `PtiloPerformanceSettings` to wait for backend confirmation).
   */
  async setValues(
    changes: Record<string, unknown>,
    options: { readonly optimistic?: boolean } = {},
  ): Promise<boolean> {
    const optimistic = options.optimistic ?? true;
    const entries = Object.entries(changes);
    const applyCache = (resolved?: Map<string, string>) => {
      for (const [key, value] of entries) {
        const encoded = resolved?.get(key) ?? encodeSettingsKvValue(value);
        this.kvCache.set(key, encoded);
        writeNestedKey(this.rawSnapshot, key, resolved?.has(key) ? encoded : value);
      }
      this.bump();
    };

    if (optimistic) {
      applyCache();
    }

    const run = this.writeQueue.then(async () => {
      try {
        const resolved = new Map<string, string>();
        for (const [key, value] of entries) {
          const encoded = encodeSettingsKvValue(value);
          const raw = await this.dispatch(
            "settings.set",
            JSON.stringify({ key, value: encoded }),
          );
          const env = parseSettingsEnvelope<{ key?: string; value?: string }>(raw);
          if (!env.ok) {
            this.lastError.set(env.error?.message ?? env.error?.code ?? "settings.set failed");
            this.bump();
            return false;
          }
          if (typeof env.data?.value === "string") {
            resolved.set(key, env.data.value);
          }
        }
        this.lastError.set(null);
        applyCache(resolved);
        return true;
      } catch (error) {
        this.lastError.set(String(error));
        this.bump();
        return false;
      }
    });
    this.writeQueue = run.then(() => undefined);
    return run;
  }

  async setValue(key: string, value: unknown): Promise<boolean> {
    return this.setValues({ [key]: value });
  }

  /**
   * Writes via `settings.set` and IMMEDIATELY reads back via `settings.get`
   * to confirm Rust SQLite persistence (including server-side clamping).
   */
  async setAndVerify(key: string, value: unknown): Promise<PtiloSettingsVerifyResult> {
    const writtenValue = encodeSettingsKvValue(value);
    try {
      const setRaw = await this.dispatch(
        "settings.set",
        JSON.stringify({ key, value: writtenValue }),
      );
      const setEnv = parseSettingsEnvelope<{ key?: string; value?: string }>(setRaw);
      if (!setEnv.ok) {
        const err = setEnv.error?.message ?? setEnv.error?.code ?? "settings.set failed";
        this.lastError.set(err);
        return {
          ok: false,
          key,
          writtenValue,
          persistedValue: null,
          clampedValue: null,
          error: err,
        };
      }
      const clampedValue = setEnv.data?.value ?? writtenValue;
      const persistedValue = await this.getFromBackend(key);
      const matched = persistedValue === clampedValue;
      if (matched && persistedValue !== null) {
        this.kvCache.set(key, persistedValue);
        writeNestedKey(this.rawSnapshot, key, persistedValue);
        this.lastError.set(null);
        this.bump();
      } else {
        this.lastError.set(
          `read-back mismatch for ${key}: expected=${clampedValue}, actual=${String(persistedValue)}`,
        );
        this.bump();
      }
      return {
        ok: matched,
        key,
        writtenValue,
        persistedValue,
        clampedValue,
        error: matched ? null : this.lastError(),
      };
    } catch (error) {
      const err = String(error);
      this.lastError.set(err);
      this.bump();
      return {
        ok: false,
        key,
        writtenValue,
        persistedValue: null,
        clampedValue: null,
        error: err,
      };
    }
  }
}
