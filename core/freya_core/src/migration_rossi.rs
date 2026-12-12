use std::collections::BTreeMap;
use std::fs;
use std::path::{Component, Path, PathBuf};

use rusqlite::{Connection, params};
use serde_json::json;

use crate::{
    FreyaError, FreyaLayout, FreyaPlatform, PROJECT_ROSSI, ROSSI_TARGET_DATA_VERSION,
    ROSSI_TARGET_SCHEMA_VERSION,
    manifest::{
        PROJECT_STATUS_ACTIVE, PROJECT_STATUS_ROLLED_BACK, ProjectManifestEntry, load_manifest,
        load_or_default_manifest, now_timestamp_string, save_manifest_atomic,
    },
    migration::{
        FreyaProjectPrepareRequest, FreyaProjectPrepareResult, FreyaStatus, acquire_migration_lock,
        is_non_empty_sqlite_file,
    },
    migration_fs::{
        backup_sqlite_readonly, copy_file_verified, copy_tree_verified, migrate_prefs_json,
        publish_staged_project_dir, should_skip_relative, unique_token, verify_sqlite_integrity,
        write_migration_receipt,
    },
    paths::{breeze_support_root, legacy_rossi_app_roots, legacy_v1_freya_root},
    probe::{SqliteJournalStrategy, apply_sqlite_journal_pragmas},
    sha256::sha256_file,
};

#[derive(Debug, Clone)]
struct RossiLegacySource {
    label: String,
    root: PathBuf,
    db_file: PathBuf,
    settings_db_file: Option<PathBuf>,
    files_dir: PathBuf,
    prefs_file: Option<PathBuf>,
    secrets_file: Option<PathBuf>,
    zephyr_dir: Option<PathBuf>,
    sync_dir: Option<PathBuf>,
    breeze_support: Option<PathBuf>,
}

pub(crate) fn prepare_rossi_internal(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
    layout: &FreyaLayout,
    req: &FreyaProjectPrepareRequest,
    journal_strategy: SqliteJournalStrategy,
) -> Result<FreyaProjectPrepareResult, FreyaError> {
    let _lock = acquire_migration_lock(layout, PROJECT_ROSSI)?;

    // Fast path: already active in manifest.json with data_version >= 2 and valid DB.
    if let Some(mut manifest) = load_manifest(layout)?
        && let Some(entry) = manifest.projects.get(PROJECT_ROSSI).cloned()
    {
        if entry.status == PROJECT_STATUS_ROLLED_BACK {
            return Ok(FreyaProjectPrepareResult::non_active(
                FreyaStatus::Unavailable,
                Some(layout.root().to_path_buf()),
                entry.schema_version,
                entry.data_version,
                "Rossi Freya routing is currently rolled back",
                false,
            ));
        }
        let target_db = layout
            .project_database_dir(PROJECT_ROSSI)
            .join("breeze_db.sqlite3");
        if entry.status == PROJECT_STATUS_ACTIVE
            && entry.data_version >= ROSSI_TARGET_DATA_VERSION
            && is_non_empty_sqlite_file(&target_db)
        {
            ensure_rossi_project_dirs(layout)?;
            let upgraded = upgrade_rossi_sqlite_in_place(
                &target_db,
                layout.root(),
                entry.migrated_from.as_deref(),
                journal_strategy,
            )?;
            if upgraded {
                if let Some(item) = manifest.projects.get_mut(PROJECT_ROSSI) {
                    item.schema_version = ROSSI_TARGET_SCHEMA_VERSION;
                }
                save_manifest_atomic(layout, &mut manifest)?;
            }
            let mut res = FreyaProjectPrepareResult::with_layout_paths(
                FreyaStatus::Active,
                layout,
                PROJECT_ROSSI,
                ROSSI_TARGET_SCHEMA_VERSION,
                entry.data_version,
                Some(entry.mode),
                Some(journal_strategy),
            );
            res.migrated_from = entry.migrated_from;
            return Ok(res);
        }
        if entry.status == PROJECT_STATUS_ACTIVE
            && entry.data_version >= ROSSI_TARGET_DATA_VERSION
            && !target_db.exists()
        {
            // Freshly initialized active directory before first Dart openAppDatabase().
            ensure_rossi_project_dirs(layout)?;
            let mut res = FreyaProjectPrepareResult::with_layout_paths(
                FreyaStatus::Active,
                layout,
                PROJECT_ROSSI,
                entry.schema_version,
                entry.data_version,
                Some(entry.mode),
                Some(journal_strategy),
            );
            res.migrated_from = entry.migrated_from;
            return Ok(res);
        }
    }

    // Detection & migration path.
    let candidates = discover_rossi_sources(platform, env, req)?;
    if candidates.is_empty() {
        if !req.allow_fresh_init {
            return Ok(FreyaProjectPrepareResult::non_active(
                FreyaStatus::Unavailable,
                Some(layout.root().to_path_buf()),
                ROSSI_TARGET_SCHEMA_VERSION,
                ROSSI_TARGET_DATA_VERSION,
                "No legacy Rossi database found and fresh initialization disabled",
                false,
            ));
        }
        ensure_rossi_project_dirs(layout)?;
        let mut manifest = load_or_default_manifest(layout)?;
        manifest.projects.insert(
            PROJECT_ROSSI.to_string(),
            ProjectManifestEntry {
                schema_version: ROSSI_TARGET_SCHEMA_VERSION,
                data_version: ROSSI_TARGET_DATA_VERSION,
                status: PROJECT_STATUS_ACTIVE.to_string(),
                mode: "rossi-v2".to_string(),
                migrated_from: None,
                migrated_at: None,
                cutover_token: None,
            },
        );
        save_manifest_atomic(layout, &mut manifest)?;
        return Ok(FreyaProjectPrepareResult::with_layout_paths(
            FreyaStatus::InitializedFresh,
            layout,
            PROJECT_ROSSI,
            ROSSI_TARGET_SCHEMA_VERSION,
            ROSSI_TARGET_DATA_VERSION,
            Some("rossi-v2".to_string()),
            Some(journal_strategy),
        ));
    }

    let source = &candidates[0];
    let token = unique_token(PROJECT_ROSSI);
    let stage_root = layout
        .system_migrations_dir()
        .join(format!(".stage-{token}"));
    let stage_project = stage_root.join("project");
    let stage_shared_models = stage_root.join("shared_models");
    fs::create_dir_all(&stage_project)?;
    let _cleanup = StageCleanup(&stage_root);

    let stage_db_dir = stage_project.join("database");
    let stage_library_dir = stage_project.join("library");
    let stage_downloads_dir = stage_project.join("downloads");
    let stage_plugins_dir = stage_project.join("plugins");
    let stage_models_dir = stage_project.join("models");
    let stage_cache_dir = stage_project.join("cache");
    let stage_config_dir = stage_project.join("config");
    for d in [
        &stage_db_dir,
        &stage_library_dir,
        &stage_downloads_dir,
        &stage_plugins_dir,
        &stage_models_dir,
        &stage_cache_dir,
        &stage_config_dir,
    ] {
        fs::create_dir_all(d)?;
    }

    let staged_main_db = stage_db_dir.join("breeze_db.sqlite3");
    backup_sqlite_readonly(&source.db_file, &staged_main_db, journal_strategy)?;

    if let Some(settings_db) = &source.settings_db_file {
        let staged_settings = stage_db_dir.join("settings.db");
        backup_sqlite_readonly(settings_db, &staged_settings, journal_strategy)?;
    }

    let mut copied_files: BTreeMap<String, String> = BTreeMap::new();
    if source.files_dir.is_dir() {
        let downloads_src = source.files_dir.join("downloads");
        if downloads_src.is_dir() {
            for (rel, hash) in
                copy_tree_verified(&downloads_src, &stage_downloads_dir, &|_, name| {
                    should_skip_relative(name, name)
                })?
            {
                copied_files.insert(format!("downloads/{rel}"), hash);
            }
        }

        let sr_src = source.files_dir.join("super_resolution");
        if sr_src.is_dir() {
            let sr_dst = stage_models_dir.join("super_resolution");
            for (rel, hash) in copy_tree_verified(&sr_src, &sr_dst, &|_, name| {
                should_skip_relative(name, name)
            })? {
                copied_files.insert(format!("models/super_resolution/{rel}"), hash);
            }
        }

        let ocr_src = source.files_dir.join("manga_ocr");
        if ocr_src.is_dir() {
            let ocr_dst = stage_shared_models.join("manga_ocr");
            for (rel, hash) in copy_tree_verified(&ocr_src, &ocr_dst, &|_, name| {
                should_skip_relative(name, name)
            })? {
                copied_files.insert(format!("shared/models/manga_ocr/{rel}"), hash);
            }
        }

        let plugins_src = source.files_dir.join("plugin_bytecode");
        if plugins_src.is_dir() {
            let plugins_dst = stage_plugins_dir.join("bytecode");
            for (rel, hash) in copy_tree_verified(&plugins_src, &plugins_dst, &|_, name| {
                should_skip_relative(name, name)
            })? {
                copied_files.insert(format!("plugins/bytecode/{rel}"), hash);
            }
        }

        // Copy remaining `files/**` (manga_translated, fonts, etc.) into `library/`.
        for (rel, hash) in
            copy_tree_verified(&source.files_dir, &stage_library_dir, &|rel, name| {
                let top = rel.split('/').next().unwrap_or("");
                matches!(
                    top,
                    "downloads"
                        | "super_resolution"
                        | "manga_ocr"
                        | "plugin_bytecode"
                        | "mt_bench_models"
                        | "freya"
                        | "cache"
                        | "image_cache"
                ) || should_skip_relative(rel, name)
            })?
        {
            copied_files.insert(format!("library/{rel}"), hash);
        }
    }

    if let Some(zephyr_dir) = &source.zephyr_dir
        && zephyr_dir.is_dir()
    {
        for (rel, hash) in
            copy_tree_verified(zephyr_dir, &stage_config_dir.join("zephyr"), &|_, name| {
                should_skip_relative(name, name)
            })?
        {
            copied_files.insert(format!("config/zephyr/{rel}"), hash);
        }
    }

    if let Some(sync_dir) = &source.sync_dir
        && sync_dir.is_dir()
    {
        for (rel, hash) in
            copy_tree_verified(sync_dir, &stage_config_dir.join("sync"), &|_, name| {
                should_skip_relative(name, name)
            })?
        {
            copied_files.insert(format!("config/sync/{rel}"), hash);
        }
    }

    if let Some(prefs) = &source.prefs_file
        && prefs.is_file()
    {
        migrate_prefs_json(prefs, &stage_config_dir.join("prefs.json"))?;
    }

    if let Some(secrets) = &source.secrets_file
        && secrets.is_file()
    {
        let dst = stage_config_dir.join("secrets.json");
        copy_file_verified(secrets, &dst)?;
        #[cfg(all(unix, not(target_os = "android")))]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = fs::set_permissions(&dst, fs::Permissions::from_mode(0o600));
        }
    }

    // Rebase UnifiedComicDownload.storageRoot & upgrade DB schema to v5.
    let final_downloads_dir = layout.project_downloads_dir(PROJECT_ROSSI);
    rebase_rossi_downloads_in_db(
        &staged_main_db,
        &source.files_dir.join("downloads"),
        source.breeze_support.as_deref(),
        &stage_downloads_dir,
        &final_downloads_dir,
    )?;
    upgrade_rossi_sqlite_in_place(
        &staged_main_db,
        layout.root(),
        Some(&source.root.display().to_string()),
        journal_strategy,
    )?;

    // Merge staged shared OCR models without overwriting already-present valid models.
    if stage_shared_models.join("manga_ocr").is_dir() {
        let final_ocr = layout.shared_models_dir().join("manga_ocr");
        merge_missing_files(&stage_shared_models.join("manga_ocr"), &final_ocr)?;
    }

    fs::create_dir_all(layout.project_logs_dir(PROJECT_ROSSI))?;
    publish_staged_project_dir(
        layout,
        &stage_project,
        &layout.project_dir(PROJECT_ROSSI),
        &token,
    )?;

    let migrated_at = now_timestamp_string();
    let receipt = json!({
        "project": PROJECT_ROSSI,
        "token": token,
        "source": source.root.display().to_string(),
        "source_label": source.label,
        "source_preserved": true,
        "file_count": copied_files.len(),
        "migrated_at": migrated_at,
        "target_schema_version": ROSSI_TARGET_SCHEMA_VERSION,
        "target_data_version": ROSSI_TARGET_DATA_VERSION,
    });
    write_migration_receipt(layout, &token, &receipt)?;

    let mut manifest = load_or_default_manifest(layout)?;
    manifest.projects.insert(
        PROJECT_ROSSI.to_string(),
        ProjectManifestEntry {
            schema_version: ROSSI_TARGET_SCHEMA_VERSION,
            data_version: ROSSI_TARGET_DATA_VERSION,
            status: PROJECT_STATUS_ACTIVE.to_string(),
            mode: "rossi-v2".to_string(),
            migrated_from: Some(source.root.display().to_string()),
            migrated_at: Some(migrated_at),
            cutover_token: Some(token),
        },
    );
    save_manifest_atomic(layout, &mut manifest)?;

    let mut res = FreyaProjectPrepareResult::with_layout_paths(
        FreyaStatus::Migrated,
        layout,
        PROJECT_ROSSI,
        ROSSI_TARGET_SCHEMA_VERSION,
        ROSSI_TARGET_DATA_VERSION,
        Some("rossi-v2".to_string()),
        Some(journal_strategy),
    );
    res.migrated_from = Some(source.root.display().to_string());
    Ok(res)
}

fn ensure_rossi_project_dirs(layout: &FreyaLayout) -> Result<(), FreyaError> {
    for dir in [
        layout.project_dir(PROJECT_ROSSI),
        layout.project_database_dir(PROJECT_ROSSI),
        layout.project_library_dir(PROJECT_ROSSI),
        layout.project_downloads_dir(PROJECT_ROSSI),
        layout.project_plugins_dir(PROJECT_ROSSI),
        layout.project_models_dir(PROJECT_ROSSI),
        layout.project_cache_dir(PROJECT_ROSSI),
        layout.project_config_dir(PROJECT_ROSSI),
        layout.project_logs_dir(PROJECT_ROSSI),
    ] {
        fs::create_dir_all(dir)?;
    }
    Ok(())
}

fn merge_missing_files(src: &Path, dst: &Path) -> Result<(), FreyaError> {
    fs::create_dir_all(dst)?;
    for entry in fs::read_dir(src)? {
        let entry = entry?;
        let path = entry.path();
        let target = dst.join(entry.file_name());
        if path.is_dir() {
            merge_missing_files(&path, &target)?;
        } else if path.is_file() && !target.exists() {
            copy_file_verified(&path, &target)?;
        }
    }
    Ok(())
}

fn discover_rossi_sources(
    platform: FreyaPlatform,
    env: &BTreeMap<String, String>,
    req: &FreyaProjectPrepareRequest,
) -> Result<Vec<RossiLegacySource>, FreyaError> {
    let breeze_support = breeze_support_root(platform, env);
    let mut found = Vec::new();

    // 1. ADR-0019 v1 Freya root (`~/Library/Application Support/Freya/data/rossi`, etc.)
    if let Some(v1_root) = legacy_v1_freya_root(platform, env) {
        let marker = v1_root.join("metadata").join("rossi.active");
        let v1_data = v1_root.join("data").join("rossi");
        if marker.is_file()
            && let Some(src) = probe_rossi_root("freya_v1", &v1_data, breeze_support.clone())
        {
            found.push(src);
            return Ok(found);
        }
    }

    // 2. Caller private root (mandatory on Android/iOS, optional on Desktop)
    if let Some(private_root) = &req.app_private_root
        && let Some(src) = probe_rossi_root("app_private", private_root, breeze_support.clone())
    {
        found.push(src);
        if matches!(platform, FreyaPlatform::Android | FreyaPlatform::Ios) {
            return Ok(found);
        }
    }

    // 3. Desktop multi-app roots (fail closed if divergent!).
    let mut all_desktop = Vec::new();
    for app_root in legacy_rossi_app_roots(platform, env) {
        if found.iter().any(|s| s.root == app_root) {
            continue;
        }
        if let Some(src) = probe_rossi_root("legacy_app", &app_root, breeze_support.clone()) {
            all_desktop.push(src);
        }
    }
    for src in found.into_iter() {
        all_desktop.insert(0, src);
    }

    if all_desktop.len() > 1 {
        let first_digest = sha256_file(&all_desktop[0].db_file)?;
        for other in &all_desktop[1..] {
            if sha256_file(&other.db_file)? != first_digest {
                let paths = all_desktop
                    .iter()
                    .map(|s| s.root.display().to_string())
                    .collect();
                return Err(FreyaError::DivergentLegacySources(paths));
            }
        }
    }
    Ok(all_desktop)
}

fn probe_rossi_root(
    label: &str,
    root: &Path,
    breeze_support: Option<PathBuf>,
) -> Option<RossiLegacySource> {
    if !root.is_dir() || root.is_symlink() {
        return None;
    }
    let db_candidates = [
        root.join("db").join("breeze_db.sqlite3"),
        root.join("app_flutter").join("breeze_db.sqlite3"),
    ];
    let db_file = db_candidates
        .into_iter()
        .find(|p| is_non_empty_sqlite_file(p))?;
    let db_dir = db_file.parent()?;
    let settings_candidate = db_dir.join("settings.db");
    let settings_db_file =
        is_non_empty_sqlite_file(&settings_candidate).then_some(settings_candidate);
    let files_dir = root.join("files");

    let prefs_file = [
        root.join("prefs.json"),
        files_dir.join("freya").join("prefs.json"),
    ]
    .into_iter()
    .find(|p| p.is_file());

    let secrets_file = [
        root.join("secrets.json"),
        files_dir.join("freya").join("secrets.json"),
    ]
    .into_iter()
    .find(|p| p.is_file());

    let zephyr_dir = root.join("zephyr");
    let sync_dir = root.join("sync");

    Some(RossiLegacySource {
        label: label.to_string(),
        root: root.to_path_buf(),
        db_file,
        settings_db_file,
        files_dir,
        prefs_file,
        secrets_file,
        zephyr_dir: zephyr_dir.is_dir().then_some(zephyr_dir),
        sync_dir: sync_dir.is_dir().then_some(sync_dir),
        breeze_support,
    })
}

fn rebase_rossi_downloads_in_db(
    db_path: &Path,
    old_downloads_root: &Path,
    breeze_support: Option<&Path>,
    staged_downloads_dir: &Path,
    final_downloads_dir: &Path,
) -> Result<(), FreyaError> {
    let mut conn = Connection::open(db_path)?;
    let has_table: bool = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='UnifiedComicDownload')",
        [],
        |r| r.get(0),
    )?;
    if !has_table {
        return Ok(());
    }

    let breeze_downloads =
        breeze_support.map(|s| s.join("com.zephyr.breeze").join("files").join("downloads"));
    let updates: Vec<(String, i64)> = {
        let mut stmt = conn.prepare(
            "SELECT id, storageRoot FROM UnifiedComicDownload WHERE COALESCE(deleted, 0) = 0",
        )?;
        let rows = stmt.query_map([], |row| {
            Ok((row.get::<_, i64>(0)?, row.get::<_, String>(1)?))
        })?;
        let mut acc = Vec::new();
        for item in rows {
            let (id, stored) = item?;
            if stored.trim().is_empty() {
                continue;
            }
            let path = Path::new(&stored);
            if let Some(ref breeze_dl) = breeze_downloads
                && path.is_absolute()
                && path.starts_with(breeze_dl)
            {
                continue;
            }
            if !path.is_absolute() || path.components().any(|c| matches!(c, Component::ParentDir)) {
                continue;
            }
            if let Ok(rel) = path.strip_prefix(old_downloads_root)
                && staged_downloads_dir.join(rel).is_dir()
            {
                let target = final_downloads_dir.join(rel);
                acc.push((target.display().to_string(), id));
            }
        }
        acc
    };

    if !updates.is_empty() {
        let tx = conn.transaction()?;
        {
            let mut update_stmt =
                tx.prepare("UPDATE UnifiedComicDownload SET storageRoot = ?1 WHERE id = ?2")?;
            for (new_root, id) in updates {
                update_stmt.execute(params![new_root, id])?;
            }
        }
        tx.commit()?;
    }
    Ok(())
}

/// Upgrades an existing Rossi SQLite DB (`user_version` 1..=4 -> 5) and stamps `app_meta`.
pub(crate) fn upgrade_rossi_sqlite_in_place(
    db_path: &Path,
    freya_root: &Path,
    migrated_from: Option<&str>,
    journal_strategy: SqliteJournalStrategy,
) -> Result<bool, FreyaError> {
    let conn = Connection::open(db_path)?;
    let _ = apply_sqlite_journal_pragmas(&conn)?;
    let version: i64 = conn.query_row("PRAGMA user_version;", [], |row| row.get(0))?;
    if version > ROSSI_TARGET_SCHEMA_VERSION as i64 {
        return Err(FreyaError::IncompatibleLayoutVersion {
            found: version as u32,
            supported: ROSSI_TARGET_SCHEMA_VERSION,
        });
    }

    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);",
    )?;

    if version > 0 && version < 2 {
        let has_plugin_script: bool = conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='PluginScript')",
            [],
            |r| r.get(0),
        )?;
        if has_plugin_script {
            let has_col = table_has_column(&conn, "PluginScript", "scriptUpdatedAt")?;
            if !has_col {
                conn.execute_batch(
                    "ALTER TABLE \"PluginScript\" ADD COLUMN \"scriptUpdatedAt\" INTEGER NOT NULL DEFAULT 0;",
                )?;
            }
        }
        conn.execute_batch("PRAGMA user_version = 2;")?;
    }
    if version > 0 && version < 3 {
        let has_folder: bool = conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='ComicFolder')",
            [],
            |r| r.get(0),
        )?;
        if has_folder && !table_has_column(&conn, "ComicFolder", "coverComicUniqueKey")? {
            conn.execute_batch(
                "ALTER TABLE \"ComicFolder\" ADD COLUMN \"coverComicUniqueKey\" TEXT;",
            )?;
        }
        conn.execute_batch("PRAGMA user_version = 3;")?;
    }
    if version > 0 && version < 4 {
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS \"ComicChapterReadMark\" (
                \"id\" INTEGER PRIMARY KEY AUTOINCREMENT,
                \"uniqueKey\" TEXT NOT NULL DEFAULT '',
                \"source\" TEXT NOT NULL DEFAULT '',
                \"comicId\" TEXT NOT NULL DEFAULT '',
                \"chapterId\" TEXT NOT NULL DEFAULT '',
                \"chapterOrder\" INTEGER NOT NULL DEFAULT 0,
                \"markedRead\" INTEGER NOT NULL DEFAULT 0,
                \"updatedAt\" INTEGER NOT NULL DEFAULT 0,
                \"deleted\" INTEGER NOT NULL DEFAULT 0,
                \"schemaVersion\" INTEGER NOT NULL DEFAULT 1
            );
            CREATE UNIQUE INDEX IF NOT EXISTS \"ux_ComicChapterReadMark_uniqueKey\" ON \"ComicChapterReadMark\" (\"uniqueKey\");
            CREATE INDEX IF NOT EXISTS \"ix_ComicChapterReadMark_source\" ON \"ComicChapterReadMark\" (\"source\");
            CREATE INDEX IF NOT EXISTS \"ix_ComicChapterReadMark_comicId\" ON \"ComicChapterReadMark\" (\"comicId\");
            PRAGMA user_version = 4;",
        )?;
    }

    let now = now_timestamp_string();
    let mut meta_rows: Vec<(&str, String)> = vec![
        ("freya.layout_version", "1".to_string()),
        ("freya.project", PROJECT_ROSSI.to_string()),
        ("freya.data_version", ROSSI_TARGET_DATA_VERSION.to_string()),
        (
            "freya.schema_version",
            ROSSI_TARGET_SCHEMA_VERSION.to_string(),
        ),
        ("freya.storage_mode", "freya_dotdir".to_string()),
        ("freya.root", freya_root.display().to_string()),
        ("freya.upgraded_at", now),
    ];
    if let Some(src) = migrated_from {
        meta_rows.push(("freya.migrated_from", src.to_string()));
    }

    for (key, val) in meta_rows {
        conn.execute(
            "INSERT INTO app_meta(key, value) VALUES(?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            params![key, val],
        )?;
    }

    let upgraded = version < ROSSI_TARGET_SCHEMA_VERSION as i64;
    if upgraded {
        conn.execute_batch("PRAGMA user_version = 5;")?;
    }
    verify_sqlite_integrity(&conn, db_path)?;
    if journal_strategy == SqliteJournalStrategy::Wal {
        let _ = conn.execute_batch("PRAGMA wal_checkpoint(TRUNCATE);");
    }
    Ok(upgraded)
}

fn table_has_column(conn: &Connection, table: &str, col: &str) -> Result<bool, FreyaError> {
    let sql = format!("PRAGMA table_info(\"{table}\")");
    let mut stmt = conn.prepare(&sql)?;
    let mut rows = stmt.query([])?;
    while let Some(row) = rows.next()? {
        let name: String = row.get(1)?;
        if name == col {
            return Ok(true);
        }
    }
    Ok(false)
}

struct StageCleanup<'a>(&'a Path);

impl Drop for StageCleanup<'_> {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(self.0);
    }
}
