use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

use rusqlite::{Connection, params};
use serde_json::json;

use crate::{
    FreyaError, FreyaLayout, FreyaPlatform, PROJECT_PTILO, PTILO_TARGET_DATA_VERSION,
    PTILO_TARGET_SCHEMA_VERSION,
    manifest::{
        PROJECT_STATUS_ACTIVE, PROJECT_STATUS_ROLLED_BACK, ProjectManifestEntry, load_manifest,
        load_or_default_manifest, now_timestamp_string, save_manifest_atomic,
    },
    migration::{
        FreyaProjectPrepareRequest, FreyaProjectPrepareResult, FreyaStatus, acquire_migration_lock,
        is_non_empty_sqlite_file,
    },
    migration_fs::{
        backup_sqlite_readonly, copy_file_verified, copy_tree_verified, publish_staged_project_dir,
        should_skip_relative, unique_token, write_migration_receipt,
    },
    paths::{legacy_ptilo_app_roots, legacy_v1_freya_root},
    probe::{SqliteJournalStrategy, apply_sqlite_journal_pragmas},
};

#[derive(Debug, Clone)]
struct PtiloLegacySource {
    label: String,
    root: PathBuf,
    rust_db: Option<PathBuf>,
    room_db: Option<PathBuf>,
    bridge_file: Option<PathBuf>,
}

pub(crate) fn prepare_ptilo_internal(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
    layout: &FreyaLayout,
    req: &FreyaProjectPrepareRequest,
    journal_strategy: SqliteJournalStrategy,
) -> Result<FreyaProjectPrepareResult, FreyaError> {
    let _lock = acquire_migration_lock(layout, PROJECT_PTILO)?;

    if let Some(manifest) = load_manifest(layout)?
        && let Some(entry) = manifest.projects.get(PROJECT_PTILO).cloned()
    {
        if entry.status == PROJECT_STATUS_ROLLED_BACK {
            return Ok(FreyaProjectPrepareResult::non_active(
                FreyaStatus::Unavailable,
                Some(layout.root().to_path_buf()),
                entry.schema_version,
                entry.data_version,
                "Ptilo Freya routing is currently rolled back",
                false,
            ));
        }
        let db_dir = layout.project_database_dir(PROJECT_PTILO);
        let rust_db = db_dir.join("ptilo_rust.db");
        let room_db = db_dir.join("ptilo_room.db");
        let required_ok = match entry.mode.as_str() {
            "room-v1" => is_non_empty_sqlite_file(&room_db),
            "rust-v1" => is_non_empty_sqlite_file(&rust_db),
            "dual-v1" => is_non_empty_sqlite_file(&room_db) && is_non_empty_sqlite_file(&rust_db),
            _ => false,
        };
        if entry.status == PROJECT_STATUS_ACTIVE
            && entry.data_version >= PTILO_TARGET_DATA_VERSION
            && required_ok
        {
            ensure_ptilo_project_dirs(layout)?;
            if rust_db.is_file() {
                stamp_ptilo_rust_meta(
                    &rust_db,
                    layout.root(),
                    entry.migrated_from.as_deref(),
                    journal_strategy,
                )?;
            }
            let mut res = FreyaProjectPrepareResult::with_layout_paths(
                FreyaStatus::Active,
                layout,
                PROJECT_PTILO,
                PTILO_TARGET_SCHEMA_VERSION,
                entry.data_version,
                Some(entry.mode),
                Some(journal_strategy),
            );
            res.migrated_from = entry.migrated_from;
            return Ok(res);
        }
    }

    let source = discover_ptilo_source(platform, env, req)?;
    let Some(source) = source else {
        if !req.allow_fresh_init {
            return Ok(FreyaProjectPrepareResult::non_active(
                FreyaStatus::Unavailable,
                Some(layout.root().to_path_buf()),
                PTILO_TARGET_SCHEMA_VERSION,
                PTILO_TARGET_DATA_VERSION,
                "No legacy Ptilo database found and fresh initialization disabled",
                false,
            ));
        }
        ensure_ptilo_project_dirs(layout)?;
        let rust_db = layout
            .project_database_dir(PROJECT_PTILO)
            .join("ptilo_rust.db");
        let conn = Connection::open(&rust_db)?;
        let _ = apply_sqlite_journal_pragmas(&conn)?;
        drop(conn);
        stamp_ptilo_rust_meta(&rust_db, layout.root(), None, journal_strategy)?;

        let mut manifest = load_or_default_manifest(layout)?;
        manifest.projects.insert(
            PROJECT_PTILO.to_string(),
            ProjectManifestEntry {
                schema_version: PTILO_TARGET_SCHEMA_VERSION,
                data_version: PTILO_TARGET_DATA_VERSION,
                status: PROJECT_STATUS_ACTIVE.to_string(),
                mode: "rust-v1".to_string(),
                migrated_from: None,
                migrated_at: None,
                cutover_token: None,
            },
        );
        save_manifest_atomic(layout, &mut manifest)?;
        return Ok(FreyaProjectPrepareResult::with_layout_paths(
            FreyaStatus::InitializedFresh,
            layout,
            PROJECT_PTILO,
            PTILO_TARGET_SCHEMA_VERSION,
            PTILO_TARGET_DATA_VERSION,
            Some("rust-v1".to_string()),
            Some(journal_strategy),
        ));
    };

    let mode = match (source.room_db.is_some(), source.rust_db.is_some()) {
        (true, true) => "dual-v1",
        (true, false) => "room-v1",
        (false, true) => "rust-v1",
        (false, false) => unreachable!(),
    };

    let token = unique_token(PROJECT_PTILO);
    let stage_root = layout
        .system_migrations_dir()
        .join(format!(".stage-{token}"));
    let stage_project = stage_root.join("project");
    fs::create_dir_all(&stage_project)?;
    let _cleanup = StageCleanup(&stage_root);

    let stage_db = stage_project.join("database");
    let stage_library = stage_project.join("library");
    let stage_downloads = stage_project.join("downloads");
    let stage_plugins = stage_project.join("plugins");
    let stage_models = stage_project.join("models");
    let stage_cache = stage_project.join("cache");
    let stage_config = stage_project.join("config");
    for d in [
        &stage_db,
        &stage_library,
        &stage_downloads,
        &stage_plugins,
        &stage_models,
        &stage_cache,
        &stage_config,
    ] {
        fs::create_dir_all(d)?;
    }

    if let Some(ref rust_db) = source.rust_db {
        let dst = stage_db.join("ptilo_rust.db");
        backup_sqlite_readonly(rust_db, &dst, journal_strategy)?;
        stamp_ptilo_rust_meta(
            &dst,
            layout.root(),
            Some(&source.root.display().to_string()),
            journal_strategy,
        )?;
    }
    if let Some(ref room_db) = source.room_db {
        let dst = stage_db.join("ptilo_room.db");
        // Room v14 compatibility: copy snapshot preserving exact schema & PRAGMA user_version.
        backup_sqlite_readonly(room_db, &dst, journal_strategy)?;
    }

    let mut copied_count = 0usize;
    for (sub_src, sub_dst) in [
        ("downloads", &stage_downloads),
        ("plugins", &stage_plugins),
        ("models", &stage_models),
    ] {
        let p = source.root.join(sub_src);
        if p.is_dir() {
            copied_count +=
                copy_tree_verified(&p, sub_dst, &|_, name| should_skip_relative(name, name))?.len();
        }
    }
    for lib_sub in ["community", "snapshots", "shaft-feed-cache"] {
        let p = source.root.join(lib_sub);
        if p.is_dir() {
            copied_count += copy_tree_verified(&p, &stage_library.join(lib_sub), &|_, name| {
                should_skip_relative(name, name)
            })?
            .len();
        }
    }
    for cfg_name in [
        "sync-credentials.properties",
        "rust_bridge_config.properties",
    ] {
        let p = source.root.join(cfg_name);
        if p.is_file() {
            copy_file_verified(&p, &stage_config.join(cfg_name))?;
            copied_count += 1;
        }
    }
    if let Some(ref bridge_marker) = source.bridge_file
        && bridge_marker.is_file()
    {
        copy_file_verified(
            bridge_marker,
            &layout.system_registry_dir().join("ptilo.bridge"),
        )?;
    }

    fs::create_dir_all(layout.project_logs_dir(PROJECT_PTILO))?;
    publish_staged_project_dir(
        layout,
        &stage_project,
        &layout.project_dir(PROJECT_PTILO),
        &token,
    )?;

    let migrated_at = now_timestamp_string();
    let receipt = json!({
        "project": PROJECT_PTILO,
        "token": token,
        "mode": mode,
        "source": source.root.display().to_string(),
        "source_label": source.label,
        "source_preserved": true,
        "file_count": copied_count,
        "migrated_at": migrated_at,
        "target_schema_version": PTILO_TARGET_SCHEMA_VERSION,
        "target_data_version": PTILO_TARGET_DATA_VERSION,
    });
    write_migration_receipt(layout, &token, &receipt)?;

    let mut manifest = load_or_default_manifest(layout)?;
    manifest.projects.insert(
        PROJECT_PTILO.to_string(),
        ProjectManifestEntry {
            schema_version: PTILO_TARGET_SCHEMA_VERSION,
            data_version: PTILO_TARGET_DATA_VERSION,
            status: PROJECT_STATUS_ACTIVE.to_string(),
            mode: mode.to_string(),
            migrated_from: Some(source.root.display().to_string()),
            migrated_at: Some(migrated_at),
            cutover_token: Some(token),
        },
    );
    save_manifest_atomic(layout, &mut manifest)?;

    let mut res = FreyaProjectPrepareResult::with_layout_paths(
        FreyaStatus::Migrated,
        layout,
        PROJECT_PTILO,
        PTILO_TARGET_SCHEMA_VERSION,
        PTILO_TARGET_DATA_VERSION,
        Some(mode.to_string()),
        Some(journal_strategy),
    );
    res.migrated_from = Some(source.root.display().to_string());
    Ok(res)
}

fn ensure_ptilo_project_dirs(layout: &FreyaLayout) -> Result<(), FreyaError> {
    for dir in [
        layout.project_dir(PROJECT_PTILO),
        layout.project_database_dir(PROJECT_PTILO),
        layout.project_library_dir(PROJECT_PTILO),
        layout.project_downloads_dir(PROJECT_PTILO),
        layout.project_plugins_dir(PROJECT_PTILO),
        layout.project_models_dir(PROJECT_PTILO),
        layout.project_cache_dir(PROJECT_PTILO),
        layout.project_config_dir(PROJECT_PTILO),
        layout.project_logs_dir(PROJECT_PTILO),
    ] {
        fs::create_dir_all(dir)?;
    }
    Ok(())
}

fn discover_ptilo_source(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
    req: &FreyaProjectPrepareRequest,
) -> Result<Option<PtiloLegacySource>, FreyaError> {
    if let Some(v1_root) = legacy_v1_freya_root(platform, env) {
        let marker = v1_root.join("metadata").join("ptilo.active");
        let v1_data = v1_root.join("data").join("ptilo");
        let bridge = v1_root.join("metadata").join("ptilo.bridge");
        if marker.is_file()
            && let Some(src) =
                probe_ptilo_dir("freya_v1", &v1_data, bridge.is_file().then_some(bridge))
        {
            return Ok(Some(src));
        }
    }

    if !req.legacy_db_paths.is_empty() {
        let rust_db = req
            .legacy_db_paths
            .iter()
            .find(|p| {
                p.file_name().and_then(|n| n.to_str()) == Some("ptilo_rust.db")
                    && is_non_empty_sqlite_file(p)
            })
            .cloned();
        let room_db = req
            .legacy_db_paths
            .iter()
            .find(|p| {
                p.file_name().and_then(|n| n.to_str()) == Some("ptilo_room.db")
                    && is_non_empty_sqlite_file(p)
            })
            .cloned();
        if rust_db.is_some() || room_db.is_some() {
            let root = req
                .app_private_root
                .clone()
                .or_else(|| {
                    rust_db
                        .as_ref()
                        .or(room_db.as_ref())
                        .and_then(|p| p.parent().map(Path::to_path_buf))
                })
                .unwrap_or_else(|| PathBuf::from("."));
            return Ok(Some(PtiloLegacySource {
                label: "legacy_db_paths".to_string(),
                root,
                rust_db,
                room_db,
                bridge_file: None,
            }));
        }
    }

    if let Some(private_root) = &req.app_private_root
        && let Some(src) = probe_ptilo_dir("app_private", private_root, None)
    {
        return Ok(Some(src));
    }

    for candidate in legacy_ptilo_app_roots(platform, env) {
        if let Some(src) = probe_ptilo_dir("legacy_ptilo", &candidate, None) {
            return Ok(Some(src));
        }
    }

    Ok(None)
}

fn probe_ptilo_dir(
    label: &str,
    dir: &Path,
    bridge_file: Option<PathBuf>,
) -> Option<PtiloLegacySource> {
    if !dir.is_dir() || dir.is_symlink() {
        return None;
    }
    let rust_db = dir.join("ptilo_rust.db");
    let room_db = dir.join("ptilo_room.db");
    let rust = is_non_empty_sqlite_file(&rust_db).then_some(rust_db);
    let room = is_non_empty_sqlite_file(&room_db).then_some(room_db);
    if rust.is_none() && room.is_none() {
        return None;
    }
    Some(PtiloLegacySource {
        label: label.to_string(),
        root: dir.to_path_buf(),
        rust_db: rust,
        room_db: room,
        bridge_file,
    })
}

/// Stamps additive `freya_storage_meta` into `ptilo_rust.db` WITHOUT modifying `PRAGMA user_version`
/// (preserving Room 3.0.3 compatibility `user_version = 14`).
pub fn stamp_ptilo_rust_meta(
    rust_db: &Path,
    freya_root: &Path,
    migrated_from: Option<&str>,
    journal_strategy: SqliteJournalStrategy,
) -> Result<(), FreyaError> {
    let conn = Connection::open(rust_db)?;
    let _ = apply_sqlite_journal_pragmas(&conn)?;
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS freya_storage_meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );",
    )?;
    let now = now_timestamp_string();
    let mut rows = vec![
        ("freya.layout_version", "1".to_string()),
        ("freya.project", PROJECT_PTILO.to_string()),
        ("freya.data_version", PTILO_TARGET_DATA_VERSION.to_string()),
        (
            "freya.schema_version",
            PTILO_TARGET_SCHEMA_VERSION.to_string(),
        ),
        ("freya.storage_mode", "freya_dotdir".to_string()),
        ("freya.root", freya_root.display().to_string()),
        ("freya.upgraded_at", now),
    ];
    if let Some(src) = migrated_from {
        rows.push(("freya.migrated_from", src.to_string()));
    }
    for (k, v) in rows {
        conn.execute(
            "INSERT INTO freya_storage_meta(key, value) VALUES(?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            params![k, v],
        )?;
    }
    if journal_strategy == SqliteJournalStrategy::Wal {
        let _ = conn.execute_batch("PRAGMA wal_checkpoint(TRUNCATE);");
    }
    Ok(())
}

struct StageCleanup<'a>(&'a Path);

impl Drop for StageCleanup<'_> {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(self.0);
    }
}
