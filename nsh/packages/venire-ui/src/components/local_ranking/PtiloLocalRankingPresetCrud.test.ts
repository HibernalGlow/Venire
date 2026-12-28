import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_ADVANCED_SETTINGS,
  type PtiloLocalRankingAdvancedSettings,
} from "./PtiloLocalRankingAdvancedSettingsModel.ts";
import {
  LOCAL_RANKING_PRESET_EXPORT_KIND,
  LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION,
  MAX_LOCAL_RANKING_PRESET_NAME_LENGTH,
  createLocalRankingPreset,
  deleteLocalRankingPreset,
  duplicateLocalRankingPreset,
  exportLocalRankingPresets,
  importLocalRankingPresets,
  renameLocalRankingPreset,
  resetLocalRankingPresetToDefault,
  type LocalRankingPresetRecord,
} from "./PtiloLocalRankingPresetCrud.ts";
import { DEFAULT_LOCAL_RANKING_CONFIG } from "./PtiloLocalRankingSettingsModel.ts";

function makeBasePresets(): readonly LocalRankingPresetRecord[] {
  return [
    {
      id: "default_pixiv",
      name: "Pixiv 默认榜单",
      isDefault: true,
      createdAt: 1000,
      updatedAt: 1000,
      collectionConfig: { ...DEFAULT_LOCAL_RANKING_CONFIG },
      advancedSettings: JSON.parse(
        JSON.stringify(DEFAULT_ADVANCED_SETTINGS),
      ) as PtiloLocalRankingAdvancedSettings,
      rawJsonExtra: { legacyFlutterFlag: true, sortOrder: 0 },
    },
    {
      id: "custom_danbooru",
      name: "Danbooru 高分",
      createdAt: 2000,
      updatedAt: 2500,
      collectionConfig: {
        ...DEFAULT_LOCAL_RANKING_CONFIG,
        automatic: true,
        maxPages: 80,
      },
      advancedSettings: {
        ...DEFAULT_ADVANCED_SETTINGS,
        sourceScope: { sourceIds: ["danbooru"], includeAllPrisma: false },
        dedupAndFilter: {
          ...DEFAULT_ADVANCED_SETTINGS.dedupAndFilter,
          minBookmarks: 500,
          hideAi: true,
        },
      },
    },
  ];
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

test("createLocalRankingPreset trims name, normalizes configs, preserves rawJsonExtra, and stays immutable", () => {
  const base = makeBasePresets();
  const res = createLocalRankingPreset(
    base,
    {
      name: "  每日精选  ",
      collectionConfig: { maxPages: 999, unknownKey: "dropped", onOpen: true },
      advancedSettings: {
        sourceScope: { sourceIds: ["Yandere", "yandere"] },
        resultLimits: { pageLimit: 9999 },
      },
      rawJsonExtra: { flutterOrigin: "discover" },
    },
    { nowMs: 5000 },
  );

  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(base.length, 2);
  assert.equal(res.presets.length, 3);
  assert.equal(res.preset.name, "每日精选");
  assert.equal(res.preset.createdAt, 5000);
  assert.equal(res.preset.updatedAt, 5000);
  assert.equal(res.preset.collectionConfig.maxPages, 200);
  assert.equal(res.preset.collectionConfig.onOpen, true);
  assert.equal("unknownKey" in res.preset.collectionConfig, false);
  assert.deepEqual(res.preset.advancedSettings.sourceScope.sourceIds, ["yandere"]);
  assert.equal(res.preset.advancedSettings.resultLimits.pageLimit, 500);
  assert.deepEqual(res.preset.rawJsonExtra, { flutterOrigin: "discover" });
});

test("createLocalRankingPreset rejects empty/overlong names, duplicate names (case-insensitive), and duplicate IDs", () => {
  const base = makeBasePresets();

  const empty = createLocalRankingPreset(base, { name: "   " });
  assert.equal(empty.ok, false);
  assert.equal(empty.code, "INVALID_NAME");

  const overlong = createLocalRankingPreset(base, {
    name: "a".repeat(MAX_LOCAL_RANKING_PRESET_NAME_LENGTH + 1),
  });
  assert.equal(overlong.ok, false);
  assert.equal(overlong.code, "INVALID_NAME");

  const dupName = createLocalRankingPreset(base, { name: "  danbooru 高分 " });
  assert.equal(dupName.ok, false);
  assert.equal(dupName.code, "DUPLICATE_NAME");

  const dupId = createLocalRankingPreset(base, {
    id: "custom_danbooru",
    name: "完全不同的名字",
  });
  assert.equal(dupId.ok, false);
  assert.equal(dupId.code, "DUPLICATE_ID");
});

// ---------------------------------------------------------------------------
// Duplicate / Clone
// ---------------------------------------------------------------------------

test("duplicateLocalRankingPreset deep-clones settings, clears isDefault, and increments copy suffix", () => {
  const base = makeBasePresets();

  const first = duplicateLocalRankingPreset(base, "default_pixiv", { nowMs: 6000 });
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.preset.name, "Pixiv 默认榜单 (副本)");
  assert.equal(first.preset.isDefault, undefined);
  assert.notEqual(first.preset.id, "default_pixiv");
  assert.deepEqual(first.preset.rawJsonExtra, { legacyFlutterFlag: true, sortOrder: 0 });
  assert.notEqual(first.preset.collectionConfig, base[0].collectionConfig);
  assert.notEqual(first.preset.advancedSettings, base[0].advancedSettings);
  assert.notEqual(first.preset.rawJsonExtra, base[0].rawJsonExtra);

  const second = duplicateLocalRankingPreset(first.presets, "default_pixiv", {
    nowMs: 7000,
  });
  assert.equal(second.ok, true);
  if (!second.ok) return;
  assert.equal(second.preset.name, "Pixiv 默认榜单 (副本 2)");

  const third = duplicateLocalRankingPreset(second.presets, "default_pixiv", {
    newName: "手动命名副本",
    newId: "manual_copy_1",
    nowMs: 8000,
  });
  assert.equal(third.ok, true);
  if (!third.ok) return;
  assert.equal(third.preset.id, "manual_copy_1");
  assert.equal(third.preset.name, "手动命名副本");
});

test("duplicateLocalRankingPreset reports NOT_FOUND, INVALID_NAME, and DUPLICATE_NAME", () => {
  const base = makeBasePresets();

  const missing = duplicateLocalRankingPreset(base, "missing_id");
  assert.equal(missing.ok, false);
  assert.equal(missing.code, "NOT_FOUND");

  const emptyName = duplicateLocalRankingPreset(base, "custom_danbooru", {
    newName: "   ",
  });
  assert.equal(emptyName.ok, false);
  assert.equal(emptyName.code, "INVALID_NAME");

  const dupName = duplicateLocalRankingPreset(base, "custom_danbooru", {
    newName: "pixiv 默认榜单",
  });
  assert.equal(dupName.ok, false);
  assert.equal(dupName.code, "DUPLICATE_NAME");
});

// ---------------------------------------------------------------------------
// Rename
// ---------------------------------------------------------------------------

test("renameLocalRankingPreset updates name and updatedAt, allows self case-only rename, and blocks collisions", () => {
  const base = makeBasePresets();

  const renamed = renameLocalRankingPreset(
    base,
    "custom_danbooru",
    "  Danbooru 精选  ",
    9000,
  );
  assert.equal(renamed.ok, true);
  if (!renamed.ok) return;
  assert.equal(renamed.preset.name, "Danbooru 精选");
  assert.equal(renamed.preset.updatedAt, 9000);
  assert.equal(renamed.preset.collectionConfig.maxPages, 80);

  const selfCaseRename = renameLocalRankingPreset(
    base,
    "custom_danbooru",
    "DANBOORU 高分",
    9500,
  );
  assert.equal(selfCaseRename.ok, true);
  if (!selfCaseRename.ok) return;
  assert.equal(selfCaseRename.preset.name, "DANBOORU 高分");

  const collision = renameLocalRankingPreset(
    base,
    "custom_danbooru",
    "pixiv 默认榜单",
  );
  assert.equal(collision.ok, false);
  assert.equal(collision.code, "DUPLICATE_NAME");

  const missing = renameLocalRankingPreset(base, "ghost", "新名字");
  assert.equal(missing.ok, false);
  assert.equal(missing.code, "NOT_FOUND");

  const empty = renameLocalRankingPreset(base, "custom_danbooru", "  ");
  assert.equal(empty.ok, false);
  assert.equal(empty.code, "INVALID_NAME");
});

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------

test("deleteLocalRankingPreset deletes user presets, protects default presets, and handles missing IDs", () => {
  const base = makeBasePresets();

  const blocked = deleteLocalRankingPreset(base, "default_pixiv");
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, "CANNOT_DELETE_DEFAULT");

  const missing = deleteLocalRankingPreset(base, "unknown");
  assert.equal(missing.ok, false);
  assert.equal(missing.code, "NOT_FOUND");

  const deleted = deleteLocalRankingPreset(base, "custom_danbooru");
  assert.equal(deleted.ok, true);
  if (!deleted.ok) return;
  assert.equal(deleted.deletedId, "custom_danbooru");
  assert.equal(deleted.presets.length, 1);
  assert.equal(deleted.presets[0].id, "default_pixiv");
  assert.equal(base.length, 2);
});

// ---------------------------------------------------------------------------
// Reset to default
// ---------------------------------------------------------------------------

test("resetLocalRankingPresetToDefault restores defaults while preserving identity and rawJsonExtra", () => {
  const base = makeBasePresets();
  const modified: readonly LocalRankingPresetRecord[] = [
    {
      ...base[0],
      collectionConfig: {
        ...DEFAULT_LOCAL_RANKING_CONFIG,
        automatic: true,
        maxPages: 120,
      },
      advancedSettings: {
        ...DEFAULT_ADVANCED_SETTINGS,
        dedupAndFilter: {
          ...DEFAULT_ADVANCED_SETTINGS.dedupAndFilter,
          hideAi: true,
          minBookmarks: 1000,
        },
      },
    },
  ];

  const reset = resetLocalRankingPresetToDefault(modified, "default_pixiv", 12_000);
  assert.equal(reset.ok, true);
  if (!reset.ok) return;
  assert.equal(reset.preset.id, "default_pixiv");
  assert.equal(reset.preset.name, "Pixiv 默认榜单");
  assert.equal(reset.preset.isDefault, true);
  assert.equal(reset.preset.createdAt, 1000);
  assert.equal(reset.preset.updatedAt, 12_000);
  assert.deepEqual(reset.preset.collectionConfig, DEFAULT_LOCAL_RANKING_CONFIG);
  assert.deepEqual(reset.preset.advancedSettings, DEFAULT_ADVANCED_SETTINGS);
  assert.deepEqual(reset.preset.rawJsonExtra, {
    legacyFlutterFlag: true,
    sortOrder: 0,
  });

  const missing = resetLocalRankingPresetToDefault(modified, "nope");
  assert.equal(missing.ok, false);
  assert.equal(missing.code, "NOT_FOUND");
});

// ---------------------------------------------------------------------------
// Export / Import
// ---------------------------------------------------------------------------

test("exportLocalRankingPresets and importLocalRankingPresets round-trip cleanly", () => {
  const base = makeBasePresets();
  const json = exportLocalRankingPresets(base, 42_000);
  const parsed = JSON.parse(json) as {
    kind: string;
    schemaVersion: number;
    exportedAt: number;
    presets: LocalRankingPresetRecord[];
  };

  assert.equal(parsed.kind, LOCAL_RANKING_PRESET_EXPORT_KIND);
  assert.equal(parsed.schemaVersion, LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION);
  assert.equal(parsed.exportedAt, 42_000);
  assert.equal(parsed.presets.length, 2);

  const imported = importLocalRankingPresets([], json, { nowMs: 43_000 });
  assert.equal(imported.ok, true);
  if (!imported.ok) return;
  assert.equal(imported.importedCount, 2);
  assert.equal(imported.overwrittenCount, 0);
  assert.equal(imported.skippedCount, 0);
  assert.deepEqual(imported.errors, []);
  assert.equal(imported.presets[0].id, "default_pixiv");
  assert.equal(imported.presets[0].isDefault, undefined);
  assert.deepEqual(
    imported.presets[1].collectionConfig,
    base[1].collectionConfig,
  );
  assert.deepEqual(
    imported.presets[1].advancedSettings,
    base[1].advancedSettings,
  );
});

test("importLocalRankingPresets rejects invalid JSON, wrong schema/kind, and empty preset list", () => {
  const base = makeBasePresets();

  const badJson = importLocalRankingPresets(base, "{broken");
  assert.equal(badJson.ok, false);
  assert.equal(badJson.code, "INVALID_JSON");

  const nonObject = importLocalRankingPresets(base, "[]");
  assert.equal(nonObject.ok, false);
  assert.equal(nonObject.code, "INVALID_SCHEMA");

  const badKind = importLocalRankingPresets(
    base,
    JSON.stringify({ kind: "other", schemaVersion: 1, presets: [] }),
  );
  assert.equal(badKind.ok, false);
  assert.equal(badKind.code, "INVALID_SCHEMA");

  const badVersion = importLocalRankingPresets(
    base,
    JSON.stringify({
      kind: LOCAL_RANKING_PRESET_EXPORT_KIND,
      schemaVersion: 99,
      presets: [],
    }),
  );
  assert.equal(badVersion.ok, false);
  assert.equal(badVersion.code, "INVALID_SCHEMA");

  const empty = importLocalRankingPresets(
    base,
    JSON.stringify({
      kind: LOCAL_RANKING_PRESET_EXPORT_KIND,
      schemaVersion: LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION,
      presets: [],
    }),
  );
  assert.equal(empty.ok, false);
  assert.equal(empty.code, "EMPTY_IMPORT");
});

test("importLocalRankingPresets supports skip, overwrite, rename conflict strategies and records entry errors", () => {
  const base = makeBasePresets();
  const payload = JSON.stringify({
    kind: LOCAL_RANKING_PRESET_EXPORT_KIND,
    schemaVersion: LOCAL_RANKING_PRESET_EXPORT_SCHEMA_VERSION,
    exportedAt: 50_000,
    presets: [
      {
        id: "default_pixiv",
        name: "Pixiv 默认榜单",
        collectionConfig: { maxPages: 999, bogusKey: true },
        advancedSettings: { dedupAndFilter: { minBookmarks: 250 } },
      },
      {
        id: "brand_new",
        name: "Gelbooru 榜单",
        collectionConfig: { maxPages: 30 },
        advancedSettings: { sourceScope: { sourceIds: ["gelbooru"] } },
      },
      "invalid-entry",
      { id: "no_name", name: "   " },
    ],
  });

  // skip
  const skipped = importLocalRankingPresets(base, payload, {
    conflictStrategy: "skip",
    nowMs: 60_000,
  });
  assert.equal(skipped.ok, true);
  if (!skipped.ok) return;
  assert.equal(skipped.importedCount, 1);
  assert.equal(skipped.skippedCount, 1);
  assert.equal(skipped.overwrittenCount, 0);
  assert.equal(skipped.errors.length, 2);
  assert.equal(skipped.presets[0].collectionConfig.maxPages, 40);

  // overwrite (preserves isDefault flag and clamps out-of-range values)
  const overwritten = importLocalRankingPresets(base, payload, {
    conflictStrategy: "overwrite",
    nowMs: 61_000,
  });
  assert.equal(overwritten.ok, true);
  if (!overwritten.ok) return;
  assert.equal(overwritten.overwrittenCount, 1);
  assert.equal(overwritten.importedCount, 1);
  assert.equal(overwritten.presets[0].isDefault, true);
  assert.equal(overwritten.presets[0].collectionConfig.maxPages, 200);
  assert.equal("bogusKey" in overwritten.presets[0].collectionConfig, false);
  assert.equal(overwritten.presets[0].advancedSettings.dedupAndFilter.minBookmarks, 250);

  // rename
  const renamed = importLocalRankingPresets(base, payload, {
    conflictStrategy: "rename",
    nowMs: 62_000,
  });
  assert.equal(renamed.ok, true);
  if (!renamed.ok) return;
  assert.equal(renamed.importedCount, 2);
  assert.equal(renamed.presets.length, 4);
  assert.equal(renamed.presets[2].name, "Pixiv 默认榜单 (导入)");
  assert.notEqual(renamed.presets[2].id, "default_pixiv");
  assert.equal(renamed.presets[3].name, "Gelbooru 榜单");
});
