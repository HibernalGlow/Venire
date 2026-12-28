/**
 * Pure Local Ranking (local capture) preset CRUD and config export/import model.
 *
 * Covers:
 * - Create (`createLocalRankingPreset`)
 * - Duplicate / Clone (`duplicateLocalRankingPreset`)
 * - Rename (`renameLocalRankingPreset`)
 * - Delete (`deleteLocalRankingPreset`)
 * - Reset to canonical defaults (`resetLocalRankingPresetToDefault`)
 * - Versioned JSON Export / Import (`exportLocalRankingPresets`, `importLocalRankingPresets`)
 *
 * Zero DOM/Node dependencies. Strictly preserves Rust/Flutter compatibility:
 * - `collectionConfig` contains strictly the 13 canonical keys from `collection_runs.rs`
 * - `advancedSettings` covers all 7 advanced capture setting groups
 * - `rawJsonExtra` retains unknown legacy Flutter fields untouched across CRUD round-trips
 */

import {
  DEFAULT_ADVANCED_SETTINGS,
  normalizeAdvancedSettings,
  type PtiloLocalRankingAdvancedSettings,
} from "./PtiloLocalRankingAdvancedSettingsModel.ts";
import {
  DEFAULT_LOCAL_RANKING_CONFIG,
  normalizeLocalRankingConfig,
  type PtiloLocalRankingConfig,
} from "./PtiloLocalRankingSettingsModel.ts";

export const LOCAL_RANKING_PRESET_EXPORT_KIND =
  "ptilo.local_ranking.presets" as const;
export const LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION = 1 as const;
export const MAX_LOCAL_RANKING_PRESET_NAME_LENGTH = 80;

export interface LocalRankingPresetRecord {
  readonly id: string;
  readonly name: string;
  readonly isDefault?: boolean;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly collectionConfig: PtiloLocalRankingConfig;
  readonly advancedSettings: PtiloLocalRankingAdvancedSettings;
  readonly rawJsonExtra?: Readonly<Record<string, unknown>>;
}

export type PresetOperationErrorCode =
  | "INVALID_NAME"
  | "DUPLICATE_NAME"
  | "DUPLICATE_ID"
  | "NOT_FOUND"
  | "CANNOT_DELETE_DEFAULT"
  | "INVALID_JSON"
  | "INVALID_SCHEMA"
  | "EMPTY_IMPORT";

export interface PresetOperationFailure {
  readonly ok: false;
  readonly code: PresetOperationErrorCode;
  readonly message: string;
}

export interface PresetMutationSuccess {
  readonly ok: true;
  readonly preset: LocalRankingPresetRecord;
  readonly presets: readonly LocalRankingPresetRecord[];
}

export interface PresetDeleteSuccess {
  readonly ok: true;
  readonly deletedId: string;
  readonly presets: readonly LocalRankingPresetRecord[];
}

export type PresetMutationResult = PresetMutationSuccess | PresetOperationFailure;
export type PresetDeleteResult = PresetDeleteSuccess | PresetOperationFailure;

export interface CreateLocalRankingPresetInput {
  readonly id?: string;
  readonly name: string;
  readonly isDefault?: boolean;
  readonly collectionConfig?: Readonly<Record<string, unknown>> | PtiloLocalRankingConfig | null;
  readonly advancedSettings?:
    | Readonly<Record<string, unknown>>
    | PtiloLocalRankingAdvancedSettings
    | null;
  readonly rawJsonExtra?: Readonly<Record<string, unknown>>;
}

export interface LocalRankingPresetMutationOptions {
  readonly nowMs?: number;
  readonly generateId?: (seedName: string, existingIds: ReadonlySet<string>) => string;
}

export interface DuplicateLocalRankingPresetOptions
  extends LocalRankingPresetMutationOptions {
  readonly newName?: string;
  readonly newId?: string;
}

export interface LocalRankingPresetExportBundle {
  readonly kind: typeof LOCAL_RANKING_PRESET_EXPORT_KIND;
  readonly schemaVersion: typeof LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION;
  readonly exportedAt: number;
  readonly presets: readonly LocalRankingPresetRecord[];
}

export type ImportConflictStrategy = "skip" | "overwrite" | "rename";

export interface ImportLocalRankingPresetsOptions
  extends LocalRankingPresetMutationOptions {
  readonly conflictStrategy?: ImportConflictStrategy;
}

export interface ImportEntryError {
  readonly index: number;
  readonly message: string;
}

export interface ImportLocalRankingPresetsSuccess {
  readonly ok: true;
  readonly presets: readonly LocalRankingPresetRecord[];
  readonly importedCount: number;
  readonly overwrittenCount: number;
  readonly skippedCount: number;
  readonly errors: readonly ImportEntryError[];
}

export type ImportLocalRankingPresetsResult =
  | ImportLocalRankingPresetsSuccess
  | PresetOperationFailure;

function deepCloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function normalizeName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_LOCAL_RANKING_PRESET_NAME_LENGTH) {
    return null;
  }
  return trimmed;
}

function nameKey(name: string): string {
  return name.trim().toLowerCase();
}

function hasNameCollision(
  presets: readonly LocalRankingPresetRecord[],
  candidateName: string,
  excludeId?: string,
): boolean {
  const key = nameKey(candidateName);
  return presets.some((p) => p.id !== excludeId && nameKey(p.name) === key);
}

function defaultGenerateId(
  _seedName: string,
  existingIds: ReadonlySet<string>,
): string {
  let seq = existingIds.size + 1;
  let candidate = `preset_${seq}`;
  while (existingIds.has(candidate)) {
    seq += 1;
    candidate = `preset_${seq}`;
  }
  return candidate;
}

function buildUniqueDuplicateName(
  presets: readonly LocalRankingPresetRecord[],
  baseName: string,
): string {
  const base = baseName.trim();
  const maxLen = MAX_LOCAL_RANKING_PRESET_NAME_LENGTH;
  const firstSuffix = " (副本)";
  const firstCandidate =
    base.slice(0, Math.max(1, maxLen - firstSuffix.length)) + firstSuffix;
  if (!hasNameCollision(presets, firstCandidate)) {
    return firstCandidate;
  }
  let index = 2;
  while (true) {
    const suffix = ` (副本 ${index})`;
    const candidate =
      base.slice(0, Math.max(1, maxLen - suffix.length)) + suffix;
    if (!hasNameCollision(presets, candidate)) {
      return candidate;
    }
    index += 1;
  }
}

function buildUniqueImportName(
  presets: readonly LocalRankingPresetRecord[],
  baseName: string,
): string {
  const trimmed = baseName.trim();
  if (!hasNameCollision(presets, trimmed)) {
    return trimmed;
  }
  const maxLen = MAX_LOCAL_RANKING_PRESET_NAME_LENGTH;
  let index = 1;
  while (true) {
    const suffix = index === 1 ? " (导入)" : ` (导入 ${index})`;
    const candidate =
      trimmed.slice(0, Math.max(1, maxLen - suffix.length)) + suffix;
    if (!hasNameCollision(presets, candidate)) {
      return candidate;
    }
    index += 1;
  }
}

function normalizeExtra(
  raw: unknown,
): Readonly<Record<string, unknown>> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  return deepCloneJson(raw as Readonly<Record<string, unknown>>);
}

function normalizeRecord(
  record: LocalRankingPresetRecord,
): LocalRankingPresetRecord {
  const normalized: LocalRankingPresetRecord = {
    id: record.id,
    name: record.name,
    ...(record.isDefault ? { isDefault: true } : {}),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    collectionConfig: normalizeLocalRankingConfig(
      record.collectionConfig as unknown as Record<string, unknown>,
    ),
    advancedSettings: normalizeAdvancedSettings(
      record.advancedSettings as unknown as Record<string, unknown>,
    ),
    ...(record.rawJsonExtra
      ? { rawJsonExtra: deepCloneJson(record.rawJsonExtra) }
      : {}),
  };
  return normalized;
}

/** Creates a new normalized Local Ranking preset and appends it immutably. */
export function createLocalRankingPreset(
  presets: readonly LocalRankingPresetRecord[],
  input: CreateLocalRankingPresetInput,
  options: LocalRankingPresetMutationOptions = {},
): PresetMutationResult {
  const name = normalizeName(input.name);
  if (!name) {
    return {
      ok: false,
      code: "INVALID_NAME",
      message: `预设名称不能为空且不能超过 ${MAX_LOCAL_RANKING_PRESET_NAME_LENGTH} 个字符`,
    };
  }
  if (hasNameCollision(presets, name)) {
    return {
      ok: false,
      code: "DUPLICATE_NAME",
      message: `已存在同名预设「${name}」`,
    };
  }

  const existingIds = new Set(presets.map((p) => p.id));
  const idGen = options.generateId ?? defaultGenerateId;
  const trimmedId = typeof input.id === "string" ? input.id.trim() : "";
  const id = trimmedId.length > 0 ? trimmedId : idGen(name, existingIds);

  if (existingIds.has(id)) {
    return {
      ok: false,
      code: "DUPLICATE_ID",
      message: `已存在相同 ID 的预设「${id}」`,
    };
  }

  const nowMs = options.nowMs ?? Date.now();
  const extra = normalizeExtra(input.rawJsonExtra);
  const preset: LocalRankingPresetRecord = {
    id,
    name,
    ...(input.isDefault ? { isDefault: true } : {}),
    createdAt: nowMs,
    updatedAt: nowMs,
    collectionConfig: normalizeLocalRankingConfig(
      input.collectionConfig as Readonly<Record<string, unknown>> | null | undefined,
    ),
    advancedSettings: normalizeAdvancedSettings(
      input.advancedSettings as Readonly<Record<string, unknown>> | null | undefined,
    ),
    ...(extra ? { rawJsonExtra: extra } : {}),
  };

  return {
    ok: true,
    preset,
    presets: [...presets, preset],
  };
}

/** Deep-clones an existing preset as a new non-default user preset. */
export function duplicateLocalRankingPreset(
  presets: readonly LocalRankingPresetRecord[],
  sourceId: string,
  options: DuplicateLocalRankingPresetOptions = {},
): PresetMutationResult {
  const source = presets.find((p) => p.id === sourceId);
  if (!source) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: `未找到要复制的预设「${sourceId}」`,
    };
  }

  const nextName =
    options.newName !== undefined
      ? normalizeName(options.newName)
      : buildUniqueDuplicateName(presets, source.name);

  if (!nextName) {
    return {
      ok: false,
      code: "INVALID_NAME",
      message: `预设名称不能为空且不能超过 ${MAX_LOCAL_RANKING_PRESET_NAME_LENGTH} 个字符`,
    };
  }
  if (hasNameCollision(presets, nextName)) {
    return {
      ok: false,
      code: "DUPLICATE_NAME",
      message: `已存在同名预设「${nextName}」`,
    };
  }

  return createLocalRankingPreset(
    presets,
    {
      id: options.newId,
      name: nextName,
      isDefault: false,
      collectionConfig: deepCloneJson(source.collectionConfig),
      advancedSettings: deepCloneJson(source.advancedSettings),
      rawJsonExtra: source.rawJsonExtra
        ? deepCloneJson(source.rawJsonExtra)
        : undefined,
    },
    options,
  );
}

/** Renames an existing preset while keeping all configs and timestamps consistent. */
export function renameLocalRankingPreset(
  presets: readonly LocalRankingPresetRecord[],
  targetId: string,
  nextRawName: string,
  nowMs: number = Date.now(),
): PresetMutationResult {
  const index = presets.findIndex((p) => p.id === targetId);
  if (index === -1) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: `未找到要重命名的预设「${targetId}」`,
    };
  }

  const nextName = normalizeName(nextRawName);
  if (!nextName) {
    return {
      ok: false,
      code: "INVALID_NAME",
      message: `预设名称不能为空且不能超过 ${MAX_LOCAL_RANKING_PRESET_NAME_LENGTH} 个字符`,
    };
  }
  if (hasNameCollision(presets, nextName, targetId)) {
    return {
      ok: false,
      code: "DUPLICATE_NAME",
      message: `已存在同名预设「${nextName}」`,
    };
  }

  const current = presets[index];
  const updated: LocalRankingPresetRecord = {
    ...current,
    name: nextName,
    updatedAt: Math.max(nowMs, current.updatedAt),
  };
  const nextList = [...presets];
  nextList[index] = updated;

  return {
    ok: true,
    preset: updated,
    presets: nextList,
  };
}

/** Deletes a user preset; protects built-in `isDefault` presets from removal. */
export function deleteLocalRankingPreset(
  presets: readonly LocalRankingPresetRecord[],
  targetId: string,
): PresetDeleteResult {
  const target = presets.find((p) => p.id === targetId);
  if (!target) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: `未找到要删除的预设「${targetId}」`,
    };
  }
  if (target.isDefault) {
    return {
      ok: false,
      code: "CANNOT_DELETE_DEFAULT",
      message: `默认预设「${target.name}」受保护，不可删除`,
    };
  }
  return {
    ok: true,
    deletedId: targetId,
    presets: presets.filter((p) => p.id !== targetId),
  };
}

/** Resets a preset's collectionConfig & advancedSettings to canonical defaults. */
export function resetLocalRankingPresetToDefault(
  presets: readonly LocalRankingPresetRecord[],
  targetId: string,
  nowMs: number = Date.now(),
): PresetMutationResult {
  const index = presets.findIndex((p) => p.id === targetId);
  if (index === -1) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: `未找到要恢复默认的预设「${targetId}」`,
    };
  }

  const current = presets[index];
  const resetPreset: LocalRankingPresetRecord = {
    ...current,
    updatedAt: Math.max(nowMs, current.updatedAt),
    collectionConfig: deepCloneJson(DEFAULT_LOCAL_RANKING_CONFIG),
    advancedSettings: deepCloneJson(DEFAULT_ADVANCED_SETTINGS),
  };
  const nextList = [...presets];
  nextList[index] = resetPreset;

  return {
    ok: true,
    preset: resetPreset,
    presets: nextList,
  };
}

/** Exports presets into a versioned JSON-serializable bundle. */
export function exportLocalRankingPresets(
  presets: readonly LocalRankingPresetRecord[],
  exportedAt: number = Date.now(),
): string {
  const bundle: LocalRankingPresetExportBundle = {
    kind: LOCAL_RANKING_PRESET_EXPORT_KIND,
    schemaVersion: LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION,
    exportedAt,
    presets: presets.map(normalizeRecord),
  };
  return JSON.stringify(bundle, null, 2);
}

/**
 * Imports presets from a JSON export bundle with strict schema checks,
 * per-entry normalization, and configurable conflict handling.
 */
export function importLocalRankingPresets(
  existing: readonly LocalRankingPresetRecord[],
  rawJsonText: string,
  options: ImportLocalRankingPresetsOptions = {},
): ImportLocalRankingPresetsResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    return {
      ok: false,
      code: "INVALID_JSON",
      message: "配置导入失败：JSON 格式无效",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      code: "INVALID_SCHEMA",
      message: "配置导入失败：根节点必须是对象",
    };
  }

  const bundle = parsed as Readonly<Record<string, unknown>>;
  if (bundle.kind !== LOCAL_RANKING_PRESET_EXPORT_KIND) {
    return {
      ok: false,
      code: "INVALID_SCHEMA",
      message: "配置导入失败：不支持的配置类型标识",
    };
  }
  if (bundle.schemaVersion !== LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION) {
    return {
      ok: false,
      code: "INVALID_SCHEMA",
      message: `配置导入失败：不支持的 schemaVersion (${String(bundle.schemaVersion)})`,
    };
  }
  if (!Array.isArray(bundle.presets) || bundle.presets.length === 0) {
    return {
      ok: false,
      code: "EMPTY_IMPORT",
      message: "配置导入失败：预设列表为空",
    };
  }

  const strategy: ImportConflictStrategy = options.conflictStrategy ?? "skip";
  const nowMs = options.nowMs ?? Date.now();
  const idGen = options.generateId ?? defaultGenerateId;

  let working = [...existing];
  let importedCount = 0;
  let overwrittenCount = 0;
  let skippedCount = 0;
  const errors: ImportEntryError[] = [];

  for (let i = 0; i < bundle.presets.length; i += 1) {
    const rawEntry = bundle.presets[i];
    if (!rawEntry || typeof rawEntry !== "object" || Array.isArray(rawEntry)) {
      errors.push({ index: i, message: "条目不是有效对象" });
      continue;
    }

    const entry = rawEntry as Readonly<Record<string, unknown>>;
    const rawId = typeof entry.id === "string" ? entry.id.trim() : "";
    const normalizedEntryName = normalizeName(entry.name);
    if (!normalizedEntryName) {
      errors.push({ index: i, message: "条目预设名称缺失或超长" });
      continue;
    }

    const collectionConfig = normalizeLocalRankingConfig(
      entry.collectionConfig as Readonly<Record<string, unknown>> | null | undefined,
    );
    const advancedSettings = normalizeAdvancedSettings(
      entry.advancedSettings as Readonly<Record<string, unknown>> | null | undefined,
    );
    const rawJsonExtra = normalizeExtra(entry.rawJsonExtra);

    const existingByIdIndex =
      rawId.length > 0 ? working.findIndex((p) => p.id === rawId) : -1;
    const existingByNameIndex = working.findIndex(
      (p) => nameKey(p.name) === nameKey(normalizedEntryName),
    );
    const hasConflict = existingByIdIndex !== -1 || existingByNameIndex !== -1;

    if (!hasConflict) {
      const existingIds = new Set(working.map((p) => p.id));
      const newId = rawId.length > 0 ? rawId : idGen(normalizedEntryName, existingIds);
      const createdAt =
        typeof entry.createdAt === "number" && Number.isFinite(entry.createdAt)
          ? entry.createdAt
          : nowMs;
      const updatedAt =
        typeof entry.updatedAt === "number" && Number.isFinite(entry.updatedAt)
          ? entry.updatedAt
          : nowMs;
      working.push({
        id: newId,
        name: normalizedEntryName,
        createdAt,
        updatedAt,
        collectionConfig,
        advancedSettings,
        ...(rawJsonExtra ? { rawJsonExtra } : {}),
      });
      importedCount += 1;
      continue;
    }

    if (strategy === "skip") {
      skippedCount += 1;
      continue;
    }

    if (strategy === "overwrite") {
      const targetIndex =
        existingByIdIndex !== -1 ? existingByIdIndex : existingByNameIndex;
      const target = working[targetIndex];
      const nameConflictsOther = hasNameCollision(
        working,
        normalizedEntryName,
        target.id,
      );
      const updated: LocalRankingPresetRecord = {
        ...target,
        name: nameConflictsOther ? target.name : normalizedEntryName,
        updatedAt: Math.max(nowMs, target.updatedAt),
        collectionConfig,
        advancedSettings,
        ...(rawJsonExtra ? { rawJsonExtra } : {}),
      };
      working[targetIndex] = updated;
      overwrittenCount += 1;
      continue;
    }

    // strategy === "rename"
    const existingIds = new Set(working.map((p) => p.id));
    const renamedName = buildUniqueImportName(working, normalizedEntryName);
    const newId =
      rawId.length > 0 && !existingIds.has(rawId)
        ? rawId
        : idGen(renamedName, existingIds);
    working.push({
      id: newId,
      name: renamedName,
      createdAt: nowMs,
      updatedAt: nowMs,
      collectionConfig,
      advancedSettings,
      ...(rawJsonExtra ? { rawJsonExtra } : {}),
    });
    importedCount += 1;
  }

  return {
    ok: true,
    presets: working,
    importedCount,
    overwrittenCount,
    skippedCount,
    errors,
  };
}
