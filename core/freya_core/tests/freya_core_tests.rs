use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

use freya_core::{
    AndroidMediaStoreCollection, FREYA_DATA_LAYOUT_VERSION, FreyaError, FreyaLayout, FreyaPlatform,
    FreyaProjectPrepareRequest, FreyaStatus, PROJECT_PTILO, PROJECT_ROSSI, PROJECT_VENIRE,
    PTILO_TARGET_DATA_VERSION, PTILO_TARGET_SCHEMA_VERSION, ROSSI_TARGET_DATA_VERSION,
    ROSSI_TARGET_SCHEMA_VERSION, breeze_support_root, ensure_root_skeleton, ensure_venire_project,
    inspect_rossi_project, load_manifest, prepare_ptilo_project, prepare_rossi_project,
    probe_storage_capabilities, resolve_android_mediastore_relative_path,
    resolve_default_downloads_root, resolve_host_root,
};
use rusqlite::{Connection, params};
use serde_json::{Value, json};
use tempfile::tempdir;

fn make_rossi_sqlite(path: &Path, user_version: i64, download_root: Option<&str>) {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).unwrap();
    }
    let conn = Connection::open(path).unwrap();
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
         CREATE TABLE IF NOT EXISTS \"PluginInfo\" (id INTEGER PRIMARY KEY, uuid TEXT, updatedAt INTEGER);
         CREATE TABLE IF NOT EXISTS \"PluginScript\" (uuid TEXT PRIMARY KEY, originScript TEXT, revision TEXT);
         CREATE TABLE IF NOT EXISTS \"ComicFolder\" (id INTEGER PRIMARY KEY, uniqueKey TEXT, name TEXT);
         CREATE TABLE IF NOT EXISTS \"UnifiedComicDownload\" (id INTEGER PRIMARY KEY, storageRoot TEXT, deleted INTEGER DEFAULT 0);
         CREATE TABLE IF NOT EXISTS \"UnifiedComicHistory\" (id INTEGER PRIMARY KEY, pageIndex INTEGER);",
    )
    .unwrap();
    conn.execute(
        "INSERT INTO \"UnifiedComicHistory\" (pageIndex) VALUES (42)",
        [],
    )
    .unwrap();
    if let Some(root) = download_root {
        conn.execute(
            "INSERT INTO \"UnifiedComicDownload\" (storageRoot, deleted) VALUES (?1, 0)",
            params![root],
        )
        .unwrap();
    }
    conn.execute_batch(&format!("PRAGMA user_version = {user_version};"))
        .unwrap();
}

fn make_ptilo_sqlite(path: &Path, user_version: i64, marker_val: &str) {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).unwrap();
    }
    let conn = Connection::open(path).unwrap();
    conn.execute_batch(&format!(
        "CREATE TABLE IF NOT EXISTS settings_kv (k TEXT PRIMARY KEY, v TEXT);
         INSERT INTO settings_kv(k, v) VALUES ('account', '{marker_val}');
         PRAGMA user_version = {user_version};"
    ))
    .unwrap();
}

#[test]
fn resolves_all_five_platform_roots() {
    let mut env = BTreeMap::new();
    env.insert("HOME".into(), "/Users/tester".into());
    env.insert("USERPROFILE".into(), r"C:\Users\tester".into());

    assert_eq!(
        resolve_host_root(FreyaPlatform::MacOS, &env, None).unwrap(),
        PathBuf::from("/Users/tester/.freya")
    );
    assert_eq!(
        resolve_host_root(FreyaPlatform::Linux, &env, None).unwrap(),
        PathBuf::from("/Users/tester/.freya")
    );
    assert_eq!(
        resolve_host_root(FreyaPlatform::Windows, &env, None).unwrap(),
        PathBuf::from(r"C:\Users\tester\.freya")
    );
    assert_eq!(
        resolve_host_root(FreyaPlatform::Android, &env, None).unwrap(),
        PathBuf::from("/storage/emulated/0/.freya")
    );
    assert_eq!(
        resolve_host_root(FreyaPlatform::Android, &env, Some(Path::new("/mnt/sdcard"))).unwrap(),
        PathBuf::from("/mnt/sdcard/.freya")
    );
    assert_eq!(
        resolve_host_root(
            FreyaPlatform::Ios,
            &env,
            Some(Path::new("/var/mobile/AppGroup/ABC"))
        )
        .unwrap(),
        PathBuf::from("/var/mobile/AppGroup/ABC/.freya")
    );
    assert!(matches!(
        resolve_host_root(FreyaPlatform::Ios, &env, None),
        Err(FreyaError::PlatformRootUnavailable(_))
    ));
}

#[test]
fn rejects_relative_home_and_future_layout_version() {
    let mut env = BTreeMap::new();
    env.insert("HOME".into(), "relative/path".into());
    assert!(matches!(
        resolve_host_root(FreyaPlatform::MacOS, &env, None),
        Err(FreyaError::PlatformRootUnavailable(_))
    ));

    let tmp = tempdir().unwrap();
    let freya = tmp.path().join(".freya");
    let layout = FreyaLayout::new(&freya);
    ensure_root_skeleton(&layout).unwrap();
    fs::write(
        layout.manifest_path(),
        json!({
            "product": "Freya",
            "data_layout_version": FREYA_DATA_LAYOUT_VERSION + 9,
            "projects": {}
        })
        .to_string(),
    )
    .unwrap();
    assert!(matches!(
        load_manifest(&layout),
        Err(FreyaError::IncompatibleLayoutVersion { .. })
    ));
}

#[test]
fn migrates_v1_rossi_root_rebases_downloads_preserves_breeze_and_bumps_v5() {
    let tmp = tempdir().unwrap();
    let home = tmp.path();
    let mut env = BTreeMap::new();
    env.insert("HOME".into(), home.display().to_string());

    let support = breeze_support_root(FreyaPlatform::MacOS, &env).unwrap();
    let v1_root = support.join("Freya");
    let v1_rossi = v1_root.join("data/rossi");
    fs::create_dir_all(v1_root.join("metadata")).unwrap();
    fs::write(v1_root.join("metadata/rossi.active"), "rossi-v1\n").unwrap();

    let old_dl = v1_rossi.join("files/downloads/src1/comic1");
    fs::create_dir_all(&old_dl).unwrap();
    fs::write(old_dl.join("0001.webp"), b"managed-image").unwrap();

    let breeze_dl = support.join("com.zephyr.breeze/files/downloads/src2/comic2");
    fs::create_dir_all(&breeze_dl).unwrap();
    fs::write(breeze_dl.join("0001.webp"), b"breeze-readonly").unwrap();

    // Also add super_resolution (Rossi model), manga_ocr (shared model), mt_bench_models (excluded)
    let sr_dir = v1_rossi.join("files/super_resolution/mimage_onnx");
    fs::create_dir_all(&sr_dir).unwrap();
    fs::write(sr_dir.join("denoise.onnx"), b"rossi-model").unwrap();

    let ocr_dir = v1_rossi.join("files/manga_ocr");
    fs::create_dir_all(&ocr_dir).unwrap();
    fs::write(ocr_dir.join("det.onnx"), b"shared-ocr").unwrap();

    let mt_dir = v1_rossi.join("files/mt_bench_models");
    fs::create_dir_all(&mt_dir).unwrap();
    fs::write(mt_dir.join("murasaki.gguf"), b"skip-me").unwrap();

    fs::write(
        v1_rossi.join("prefs.json"),
        json!({"flutter.theme": "dark"}).to_string(),
    )
    .unwrap();
    fs::write(
        v1_rossi.join("secrets.json"),
        json!({"ocr_api_key": "sk-secret"}).to_string(),
    )
    .unwrap();

    make_rossi_sqlite(
        &v1_rossi.join("db/breeze_db.sqlite3"),
        4,
        Some(&old_dl.display().to_string()),
    );
    // Insert a second Breeze read-only row
    {
        let conn = Connection::open(v1_rossi.join("db/breeze_db.sqlite3")).unwrap();
        conn.execute(
            "INSERT INTO \"UnifiedComicDownload\" (storageRoot, deleted) VALUES (?1, 0)",
            params![breeze_dl.display().to_string()],
        )
        .unwrap();
    }

    let req = FreyaProjectPrepareRequest {
        platform: Some("macos".into()),
        env_overrides: env.clone(),
        ..Default::default()
    };

    let res = prepare_rossi_project(&req);
    assert_eq!(res.status, FreyaStatus::Migrated);
    assert_eq!(res.schema_version, ROSSI_TARGET_SCHEMA_VERSION);
    assert_eq!(res.data_version, ROSSI_TARGET_DATA_VERSION);

    let freya = home.join(".freya");
    let layout = FreyaLayout::new(&freya);
    assert!(layout.nomedia_path().is_file());
    assert!(layout.manifest_path().is_file());

    // Check database user_version == 5 and app_meta stamps
    let new_db = layout
        .project_database_dir(PROJECT_ROSSI)
        .join("breeze_db.sqlite3");
    let conn = Connection::open(&new_db).unwrap();
    let uv: i64 = conn
        .query_row("PRAGMA user_version;", [], |r| r.get(0))
        .unwrap();
    assert_eq!(uv, 5);
    let page: i64 = conn
        .query_row("SELECT pageIndex FROM UnifiedComicHistory", [], |r| {
            r.get(0)
        })
        .unwrap();
    assert_eq!(page, 42);
    let storage_mode: String = conn
        .query_row(
            "SELECT value FROM app_meta WHERE key = 'freya.storage_mode'",
            [],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(storage_mode, "freya_dotdir");

    // Check download rebasing & Breeze preservation
    let mut stmt = conn
        .prepare("SELECT storageRoot FROM UnifiedComicDownload ORDER BY id")
        .unwrap();
    let roots: Vec<String> = stmt
        .query_map([], |r| r.get(0))
        .unwrap()
        .map(|r| r.unwrap())
        .collect();
    assert_eq!(
        roots[0],
        layout
            .project_downloads_dir(PROJECT_ROSSI)
            .join("src1/comic1")
            .display()
            .to_string()
    );
    assert_eq!(roots[1], breeze_dl.display().to_string());

    // Check model partitioning & mt_bench_models exclusion
    assert!(
        layout
            .project_models_dir(PROJECT_ROSSI)
            .join("super_resolution/mimage_onnx/denoise.onnx")
            .is_file()
    );
    assert!(
        layout
            .shared_models_dir()
            .join("manga_ocr/det.onnx")
            .is_file()
    );
    assert!(
        !layout
            .project_library_dir(PROJECT_ROSSI)
            .join("mt_bench_models")
            .exists()
    );

    // Check original v1 DB untouched (still user_version 4)
    let v1_uv: i64 = Connection::open(v1_rossi.join("db/breeze_db.sqlite3"))
        .unwrap()
        .query_row("PRAGMA user_version;", [], |r| r.get(0))
        .unwrap();
    assert_eq!(v1_uv, 4);

    // Second run hits fast path Active
    let res2 = prepare_rossi_project(&req);
    assert_eq!(res2.status, FreyaStatus::Active);
    assert_eq!(inspect_rossi_project(&req).status, FreyaStatus::Active);
}

#[test]
fn android_permission_gating_private_migration_unwraps_typed_prefs_and_venire_attaches() {
    let tmp = tempdir().unwrap();
    let ext_root = tmp.path().join("sdcard");
    let rossi_private = tmp.path().join("data_user_0/com.hibernalglow.rossi");
    let venire_private = tmp.path().join("data_user_0/com.hibernalglow.venire");
    fs::create_dir_all(&venire_private).unwrap();

    make_rossi_sqlite(
        &rossi_private.join("app_flutter/breeze_db.sqlite3"),
        4,
        None,
    );
    let freya_private = rossi_private.join("files/freya");
    fs::create_dir_all(&freya_private).unwrap();
    fs::write(
        freya_private.join("prefs.json"),
        json!({
            "flutter.md3e.contrastLevel": {"t": "Double", "v": 0},
            "flutter.bookshelf_grid_columns": {"t": "Int", "v": 4},
            "flutter.use_dark": {"t": "Bool", "v": true}
        })
        .to_string(),
    )
    .unwrap();
    fs::write(
        freya_private.join("secrets.json"),
        json!({"ocr_api_key": "android-secret"}).to_string(),
    )
    .unwrap();

    // Without permission -> PermissionRequired and nothing created in .freya
    let denied_req = FreyaProjectPrepareRequest {
        platform: Some("android".into()),
        platform_override_root: Some(ext_root.clone()),
        has_storage_permission: false,
        app_private_root: Some(rossi_private.clone()),
        ..Default::default()
    };
    let denied = prepare_rossi_project(&denied_req);
    assert_eq!(denied.status, FreyaStatus::PermissionRequired);
    assert!(denied.needs_user_action);
    assert!(!ext_root.join(".freya").exists());

    // Grant permission -> Rossi migrates from app_flutter & files/freya
    let rossi_req = FreyaProjectPrepareRequest {
        platform: Some("android".into()),
        platform_override_root: Some(ext_root.clone()),
        has_storage_permission: true,
        app_private_root: Some(rossi_private),
        ..Default::default()
    };
    let migrated = prepare_rossi_project(&rossi_req);
    assert_eq!(migrated.status, FreyaStatus::Migrated);

    let layout = FreyaLayout::new(ext_root.join(".freya"));
    let prefs_raw =
        fs::read_to_string(layout.project_config_dir(PROJECT_ROSSI).join("prefs.json")).unwrap();
    let prefs: Value = serde_json::from_str(&prefs_raw).unwrap();
    // Double stored as float 0.0, Int as 4, Bool as true
    assert!(prefs["flutter.md3e.contrastLevel"].is_f64());
    assert_eq!(prefs["flutter.bookshelf_grid_columns"], 4);
    assert_eq!(prefs["flutter.use_dark"], true);

    // Venire attaches to same .freya root without clobbering Rossi + registers projects/venire
    let venire_rossi_attach = FreyaProjectPrepareRequest {
        platform: Some("android".into()),
        platform_override_root: Some(ext_root.clone()),
        has_storage_permission: true,
        app_private_root: Some(venire_private.clone()),
        ..Default::default()
    };
    let attached = prepare_rossi_project(&venire_rossi_attach);
    assert_eq!(attached.status, FreyaStatus::Active);

    let venire_self = ensure_venire_project(&venire_rossi_attach);
    assert_eq!(venire_self.status, FreyaStatus::Active);
    let manifest = load_manifest(&layout).unwrap().unwrap();
    assert!(manifest.projects.contains_key(PROJECT_ROSSI));
    assert!(manifest.projects.contains_key(PROJECT_VENIRE));
    // Verify Venire is NOT a parent of Rossi
    assert!(!layout.project_dir(PROJECT_VENIRE).join("rossi").exists());
}

#[test]
fn divergent_desktop_sources_refuse_auto_selection() {
    let tmp = tempdir().unwrap();
    let mut env = BTreeMap::new();
    env.insert("HOME".into(), tmp.path().display().to_string());
    let support = breeze_support_root(FreyaPlatform::MacOS, &env).unwrap();

    make_rossi_sqlite(
        &support.join("com.hibernalglow.rossi/db/breeze_db.sqlite3"),
        4,
        None,
    );
    let venire_db = support.join("com.hibernalglow.venire/db/breeze_db.sqlite3");
    make_rossi_sqlite(&venire_db, 4, None);
    Connection::open(&venire_db)
        .unwrap()
        .execute("UPDATE UnifiedComicHistory SET pageIndex = 99", [])
        .unwrap();

    let req = FreyaProjectPrepareRequest {
        platform: Some("macos".into()),
        env_overrides: env,
        ..Default::default()
    };
    let res = prepare_rossi_project(&req);
    assert_eq!(res.status, FreyaStatus::DivergentLegacySources);
    assert!(res.needs_user_action);
    assert_eq!(res.legacy_candidates.len(), 2);
}

#[test]
fn ptilo_migration_preserves_room_v14_user_version_and_records_data_version_2() {
    let tmp = tempdir().unwrap();
    let mut env = BTreeMap::new();
    env.insert("HOME".into(), tmp.path().display().to_string());

    let legacy_ptilo = tmp.path().join(".ptilo");
    make_ptilo_sqlite(&legacy_ptilo.join("ptilo_room.db"), 14, "room-user");
    make_ptilo_sqlite(&legacy_ptilo.join("ptilo_rust.db"), 14, "rust-user");
    fs::create_dir_all(legacy_ptilo.join("downloads")).unwrap();
    fs::write(legacy_ptilo.join("downloads/illust.png"), b"png").unwrap();

    let req = FreyaProjectPrepareRequest {
        platform: Some("macos".into()),
        env_overrides: env,
        ..Default::default()
    };
    let res = prepare_ptilo_project(&req);
    assert_eq!(res.status, FreyaStatus::Migrated);
    assert_eq!(res.mode.as_deref(), Some("dual-v1"));
    assert_eq!(res.schema_version, PTILO_TARGET_SCHEMA_VERSION);
    assert_eq!(res.data_version, PTILO_TARGET_DATA_VERSION);

    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    let room_uv: i64 = Connection::open(
        layout
            .project_database_dir(PROJECT_PTILO)
            .join("ptilo_room.db"),
    )
    .unwrap()
    .query_row("PRAGMA user_version;", [], |r| r.get(0))
    .unwrap();
    assert_eq!(room_uv, 14);

    let rust_conn = Connection::open(
        layout
            .project_database_dir(PROJECT_PTILO)
            .join("ptilo_rust.db"),
    )
    .unwrap();
    let rust_uv: i64 = rust_conn
        .query_row("PRAGMA user_version;", [], |r| r.get(0))
        .unwrap();
    assert_eq!(rust_uv, 14);
    let dv: String = rust_conn
        .query_row(
            "SELECT value FROM freya_storage_meta WHERE key = 'freya.data_version'",
            [],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(dv, "2");
    assert!(
        layout
            .project_downloads_dir(PROJECT_PTILO)
            .join("illust.png")
            .is_file()
    );
}

#[test]
fn maintenance_barrier_fails_closed_and_probe_succeeds() {
    let tmp = tempdir().unwrap();
    let mut env = BTreeMap::new();
    env.insert("HOME".into(), tmp.path().display().to_string());
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    ensure_root_skeleton(&layout).unwrap();

    let caps = probe_storage_capabilities(&layout).unwrap();
    assert!(caps.writable);

    fs::write(layout.maintenance_barrier_path(), "locked").unwrap();
    let req = FreyaProjectPrepareRequest {
        platform: Some("macos".into()),
        env_overrides: env,
        ..Default::default()
    };
    assert_eq!(
        prepare_rossi_project(&req).status,
        FreyaStatus::UnderMaintenance
    );
    assert_eq!(
        prepare_ptilo_project(&req).status,
        FreyaStatus::UnderMaintenance
    );
}

#[test]
fn ptilo_dictionary_and_agent_ops_paths_are_isolated_from_ptilo_rust_db() {
    let tmp = tempdir().unwrap();
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    ensure_root_skeleton(&layout).unwrap();

    assert_eq!(
        layout.shared_ptilo_dictionaries_dir(),
        tmp.path().join(".freya/shared/dictionaries/ptilo")
    );
    assert!(layout.shared_ptilo_dictionaries_dir().is_dir());

    let db_dir = layout.project_database_dir(PROJECT_PTILO);
    assert_eq!(layout.ptilo_rust_db_path(), db_dir.join("ptilo_rust.db"));
    assert_eq!(
        layout.ptilo_tag_user_db_path(),
        db_dir.join("ptilo_tag_user.db")
    );
    assert_eq!(
        layout.ptilo_agent_ops_db_path(),
        db_dir.join("ptilo_agent_ops.db")
    );
    assert_ne!(layout.ptilo_tag_user_db_path(), layout.ptilo_rust_db_path());
    assert_ne!(
        layout.ptilo_agent_ops_db_path(),
        layout.ptilo_rust_db_path()
    );
}

#[test]
fn resolves_visible_default_downloads_root_and_android_mediastore_targets() {
    let mut env = BTreeMap::new();
    env.insert("HOME".into(), "/Users/tester".into());
    env.insert("USERPROFILE".into(), r"C:\Users\tester".into());

    assert_eq!(
        resolve_default_downloads_root(FreyaPlatform::MacOS, &env, None).unwrap(),
        PathBuf::from("/Users/tester/Downloads/Freya")
    );
    assert_eq!(
        resolve_default_downloads_root(FreyaPlatform::Linux, &env, None).unwrap(),
        PathBuf::from("/Users/tester/Downloads/Freya")
    );
    assert_eq!(
        resolve_default_downloads_root(FreyaPlatform::Windows, &env, None).unwrap(),
        PathBuf::from(r"C:\Users\tester\Downloads\Freya")
    );
    assert_eq!(
        resolve_default_downloads_root(FreyaPlatform::Android, &env, None).unwrap(),
        PathBuf::from("/storage/emulated/0/Download/Freya")
    );
    assert_eq!(
        resolve_default_downloads_root(
            FreyaPlatform::MacOS,
            &env,
            Some(Path::new("/Volumes/External/MyArt"))
        )
        .unwrap(),
        PathBuf::from("/Volumes/External/MyArt")
    );

    env.insert("FREYA_DOWNLOADS_ROOT".into(), "/mnt/nas/FreyaArt".into());
    assert_eq!(
        resolve_default_downloads_root(FreyaPlatform::Linux, &env, None).unwrap(),
        PathBuf::from("/mnt/nas/FreyaArt")
    );

    let img = resolve_android_mediastore_relative_path("image", "ptilo", false);
    assert_eq!(img.collection, AndroidMediaStoreCollection::Pictures);
    assert_eq!(img.relative_path, "Pictures/Freya/ptilo");

    let vid = resolve_android_mediastore_relative_path("video", "ptilo", false);
    assert_eq!(vid.collection, AndroidMediaStoreCollection::Movies);
    assert_eq!(vid.relative_path, "Movies/Freya/ptilo");

    let doc = resolve_android_mediastore_relative_path("document", "rossi", false);
    assert_eq!(doc.collection, AndroidMediaStoreCollection::Downloads);
    assert_eq!(doc.relative_path, "Download/Freya/rossi");

    let unified = resolve_android_mediastore_relative_path("image", "ptilo", true);
    assert_eq!(unified.collection, AndroidMediaStoreCollection::Downloads);
    assert_eq!(unified.relative_path, "Download/Freya/ptilo");

    let layout = FreyaLayout::new("/Users/tester/.freya");
    assert_eq!(
        layout.shared_download_roots_path(),
        PathBuf::from("/Users/tester/.freya/shared/metadata/download_roots.json")
    );
    assert_eq!(
        layout.nomedia_policy_path(),
        PathBuf::from("/Users/tester/.freya/shared/metadata/nomedia_policy.json")
    );
    assert_eq!(layout.protected_nomedia_dirs().len(), 5);
}
