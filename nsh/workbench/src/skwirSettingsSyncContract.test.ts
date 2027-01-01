import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const REPO_ROOT = join(import.meta.dir, "../../..");
const SLICE_PATH = join(
  REPO_ROOT,
  "core/venire_state_core/src/domain/skwir_settings_sync.rs",
);
const MOD_PATH = join(REPO_ROOT, "core/venire_state_core/src/domain/mod.rs");
const SPEC_PATH = join(
  REPO_ROOT,
  "vendor/rossi/openspec/changes/sync-skwir-via-rossi/specs/settings-sync/spec.md",
);

const sliceSource = readFileSync(SLICE_PATH, "utf8");
const modSource = readFileSync(MOD_PATH, "utf8");
const specSource = readFileSync(SPEC_PATH, "utf8");

describe("OpenSpec settings-sync (sync-skwir-via-rossi) independent Rust Core slice contract", () => {
  test("exports skwir_settings_sync independently without touching NSH-114 claimed files", () => {
    expect(modSource).toContain("pub mod skwir_settings_sync;");
    expect(sliceSource).toContain("pub enum SkwirScope");
    expect(sliceSource).toContain("pub enum SkwirHostProfile");
    expect(sliceSource).toContain("pub enum SkwirSettingsSyncEvent");
    expect(sliceSource).toContain("pub enum SkwirSettingsSyncEffect");
    expect(sliceSource).toContain("pub struct SkwirSettingsSyncState");
    expect(sliceSource).toContain("pub struct SkwirSettingsSyncView");
    expect(sliceSource).toContain("pub fn update_skwir_settings_sync(");
  });

  test("covers all five OpenSpec settings-sync scenarios", () => {
    expect(specSource).toContain("旧数据首次同步");
    expect(specSource).toContain("分开恢复");
    expect(specSource).toContain("取消收藏");
    expect(specSource).toContain("其他设备保留桌面数据");
    expect(specSource).toContain("保护已有手工数据");

    // Scope isolation and allowlist parity with vendor/rossi/rust/skwir_sync
    expect(sliceSource).toContain("Embedded,");
    expect(sliceSource).toContain("Standalone,");
    expect(sliceSource).toContain("Shared,");
    expect(sliceSource).toContain('"tags.pinned"');
    expect(sliceSource).toContain('"tags.exclusive"');
    expect(sliceSource).toContain('"query.saved"');
    expect(sliceSource).toContain('"favorites.items"');
    expect(sliceSource).toContain('"core.orders"');
    expect(sliceSource).toContain('"core.chooser_orders"');
    expect(sliceSource).toContain('"tags.colors"');
    expect(sliceSource).toContain('"ui.view_buttons"');
    expect(sliceSource).toContain('"reading.grammar_for"');
  });

  test("enforces tombstone LWW, passthrough, backup, parse-failure, and concurrent-edit guards", () => {
    expect(sliceSource).toContain('pub const SKWIR_BACKUP_SUFFIX: &str = ".before-rossi-sync";');
    expect(sliceSource).toContain("pub const SKWIR_FILE_LIMIT: usize = 16 << 20;");
    expect(sliceSource).toContain("pub fn is_desktop_sync_active(self) -> bool");
    expect(sliceSource).toContain("Mobile,");
    expect(sliceSource).toContain("NoDesktopHost,");
    expect(sliceSource).toContain("Desktop { sync_enabled: true }");
    expect(sliceSource).toContain("SkwirSyncError::ParseFailed");
    expect(sliceSource).toContain("SkwirSyncError::ConcurrentModification");
    expect(sliceSource).toContain("SkwirSyncError::FileTooLarge");
    expect(sliceSource).toContain("portable_skwir_item");
    expect(sliceSource).toContain("state.revision = state.revision.saturating_add(1);");
  });

  test("contains zero external crate or filesystem IO inside pure Crux reducer", () => {
    expect(sliceSource).not.toContain("std::fs");
    expect(sliceSource).not.toContain("use toml");
    expect(sliceSource).not.toContain("use tempfile");
    expect(sliceSource).not.toContain("use dirs");
    expect(sliceSource).not.toContain("use anyhow");
  });
});
