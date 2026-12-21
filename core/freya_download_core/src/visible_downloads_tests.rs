use std::fs;

use freya_core::{FreyaLayout, ensure_root_skeleton};
use tempfile::tempdir;

use crate::{
    DownloadDeliveryMode, DownloadRootKind, MigrationOptions, NomediaDirectoryRole,
    RegisterAssetRequest, RegisterDownloadRootRequest, SharedMediaKind, ensure_protected_nomedia,
    execute_migration, find_asset, inspect_nomedia_entries, list_work_assets, load_download_roots,
    load_migration_checkpoint, plan_migration, read_work_index, register_asset,
    register_download_root, set_active_download_root, set_android_unified_downloads,
    set_delivery_mode, set_directory_nomedia,
};

#[test]
fn download_roots_registry_preserves_history_and_resolves_cross_root_assets() {
    let tmp = tempdir().unwrap();
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    ensure_root_skeleton(&layout).unwrap();

    let root_a = tmp.path().join("Downloads/Freya");
    let root_b = tmp.path().join("ExternalDrive/Freya");
    fs::create_dir_all(root_a.join("ptilo/pixiv/1001")).unwrap();
    fs::create_dir_all(root_b.join("ptilo/pixiv/1002")).unwrap();

    let reg = register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "default_visible".into(),
            label: "Downloads/Freya".into(),
            kind: DownloadRootKind::FsPath,
            location: root_a.to_string_lossy().into_owned(),
            tree_uri: None,
            permission_ok: true,
        },
        true,
    )
    .unwrap();
    assert_eq!(reg.delivery_mode, DownloadDeliveryMode::DirectVisible);
    assert_eq!(reg.active_root().unwrap().root_id, "default_visible");

    let file_a = root_a.join("ptilo/pixiv/1001/p0.jpg");
    fs::write(&file_a, b"artwork-a-bytes").unwrap();
    let entry_a = register_asset(
        &layout,
        RegisterAssetRequest {
            source: "pixiv",
            work_id: "1001",
            slot: "p0",
            variant: "jpg",
            kind: SharedMediaKind::Image,
            format: "jpg",
            path: &file_a,
            source_url: None,
        },
    )
    .unwrap()
    .unwrap();
    assert_eq!(entry_a.root_id.as_deref(), Some("default_visible"));
    assert_eq!(entry_a.relative_path.as_deref(), Some("ptilo/pixiv/1001/p0.jpg"));

    // Switch active root to ExternalDrive/Freya
    let reg = register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "external_drive".into(),
            label: "ExternalDrive".into(),
            kind: DownloadRootKind::FsPath,
            location: root_b.to_string_lossy().into_owned(),
            tree_uri: None,
            permission_ok: true,
        },
        true,
    )
    .unwrap();
    assert_eq!(reg.roots.len(), 2);
    assert_eq!(reg.active_root().unwrap().root_id, "external_drive");

    // Register a SAF root on Android (requires tree_uri)
    assert!(
        register_download_root(
            &layout,
            RegisterDownloadRootRequest {
                root_id: "saf_bad".into(),
                label: "Bad SAF".into(),
                kind: DownloadRootKind::AndroidSafTree,
                location: "SDCard/Freya".into(),
                tree_uri: None,
                permission_ok: true,
            },
            false,
        )
        .is_err()
    );
    let reg = register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "saf_sd".into(),
            label: "SDCard/Freya".into(),
            kind: DownloadRootKind::AndroidSafTree,
            location: "SDCard/Freya".into(),
            tree_uri: Some("content://com.android.externalstorage.documents/tree/primary%3AFreya".into()),
            permission_ok: true,
        },
        false,
    )
    .unwrap();
    assert_eq!(reg.roots.len(), 3);

    // Historical work 1001 in root_a is still resolvable even after switching active root!
    let found = find_asset(&layout, "pixiv", "1001", "p0", &["jpg"]).unwrap();
    assert_eq!(found.path, file_a.to_string_lossy());
    assert_eq!(list_work_assets(&layout, "pixiv", "1001").len(), 1);

    // Delivery mode and Android unified toggle persist cleanly
    let reg = set_delivery_mode(&layout, DownloadDeliveryMode::PrivateWithOneWayPublish).unwrap();
    assert_eq!(
        reg.delivery_mode,
        DownloadDeliveryMode::PrivateWithOneWayPublish
    );
    let reg = set_android_unified_downloads(&layout, true).unwrap();
    assert!(reg.android_unified_downloads);
    let reg = set_active_download_root(&layout, "default_visible").unwrap();
    assert_eq!(reg.active_root().unwrap().root_id, "default_visible");
    assert!(load_download_roots(&layout).unwrap().android_unified_downloads);
}

#[test]
fn migration_dry_run_execute_verify_cleanup_and_resume() {
    let tmp = tempdir().unwrap();
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    ensure_root_skeleton(&layout).unwrap();

    // Legacy downloads inside .freya/shared/downloads/
    let legacy_dir = layout.shared_downloads_dir();
    let legacy_file1 = legacy_dir.join("pixiv/2001/p0.png");
    let legacy_file2 = legacy_dir.join("pixiv/2002/p0.jpg");
    fs::create_dir_all(legacy_file1.parent().unwrap()).unwrap();
    fs::create_dir_all(legacy_file2.parent().unwrap()).unwrap();
    fs::write(&legacy_file1, b"legacy-png-payload-12345").unwrap();
    fs::write(&legacy_file2, b"legacy-jpg-payload").unwrap();

    register_asset(
        &layout,
        RegisterAssetRequest {
            source: "pixiv",
            work_id: "2001",
            slot: "p0",
            variant: "png",
            kind: SharedMediaKind::Image,
            format: "png",
            path: &legacy_file1,
            source_url: None,
        },
    )
    .unwrap();
    register_asset(
        &layout,
        RegisterAssetRequest {
            source: "pixiv",
            work_id: "2002",
            slot: "p0",
            variant: "jpg",
            kind: SharedMediaKind::Image,
            format: "jpg",
            path: &legacy_file2,
            source_url: None,
        },
    )
    .unwrap();

    let visible_root = tmp.path().join("Downloads/Freya");
    register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "visible_main".into(),
            label: "Downloads/Freya".into(),
            kind: DownloadRootKind::FsPath,
            location: visible_root.to_string_lossy().into_owned(),
            tree_uri: None,
            permission_ok: true,
        },
        true,
    )
    .unwrap();

    let opts = MigrationOptions {
        source_root_id: None,
        source_dir: None, // defaults to .freya/shared/downloads
        target_root_id: "visible_main".into(),
        delete_source_after_verify: true,
        resume_from_checkpoint: true,
    };

    // Dry-run does not touch disk
    let plan = plan_migration(&layout, &opts).unwrap();
    assert_eq!(plan.file_count, 2);
    assert_eq!(plan.total_bytes, (b"legacy-png-payload-12345".len() + b"legacy-jpg-payload".len()) as u64);
    assert!(!visible_root.join("pixiv/2001/p0.png").exists());

    // Execute migration with verified cleanup
    let report = execute_migration(&layout, &opts).unwrap();
    assert!(report.completed);
    assert_eq!(report.migrated_count, 2);
    assert_eq!(report.deleted_source_count, 2);
    assert_eq!(report.failed_count, 0);
    assert!(!legacy_file1.exists());
    assert!(!legacy_file2.exists());

    let new_file1 = visible_root.join("pixiv/2001/p0.png");
    assert_eq!(fs::read(&new_file1).unwrap(), b"legacy-png-payload-12345");

    // Work index updated to target root_id + relative_path
    let idx = read_work_index(&layout, "pixiv", "2001").unwrap();
    let entry = idx.assets.values().next().unwrap();
    assert_eq!(entry.root_id.as_deref(), Some("visible_main"));
    assert_eq!(entry.relative_path.as_deref(), Some("pixiv/2001/p0.png"));
    assert_eq!(entry.path, new_file1.to_string_lossy());

    let cp = load_migration_checkpoint(&layout).unwrap();
    assert!(cp.finished);
    assert_eq!(cp.completed_keys.len(), 2);
}

#[test]
fn nomedia_manager_protects_internal_dirs_and_toggles_download_visibility() {
    let tmp = tempdir().unwrap();
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    ensure_root_skeleton(&layout).unwrap();
    fs::create_dir_all(layout.shared_fonts_dir()).unwrap();
    ensure_protected_nomedia(&layout).unwrap();

    let visible_root = tmp.path().join("Downloads/Freya");
    fs::create_dir_all(&visible_root).unwrap();
    let reg = register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "visible_main".into(),
            label: "Downloads/Freya".into(),
            kind: DownloadRootKind::FsPath,
            location: visible_root.to_string_lossy().into_owned(),
            tree_uri: None,
            permission_ok: true,
        },
        true,
    )
    .unwrap();

    let entries = inspect_nomedia_entries(&layout, &reg);
    let app_data = entries
        .iter()
        .find(|e| e.role == NomediaDirectoryRole::AppData)
        .unwrap();
    assert!(app_data.locked);
    assert!(app_data.has_nomedia);
    assert!(app_data.desired_hidden);

    let dl = entries
        .iter()
        .find(|e| e.role == NomediaDirectoryRole::Downloads)
        .unwrap();
    assert!(!dl.locked);
    assert!(!dl.has_nomedia);
    assert!(!dl.desired_hidden);

    // Refuses to un-hide protected internal directory without force
    assert!(set_directory_nomedia(&layout, &reg, layout.root(), false, false).is_err());
    assert!(layout.nomedia_path().is_file());

    // Hide user downloads root -> creates .nomedia and signals media rescan
    let hidden_res = set_directory_nomedia(&layout, &reg, &visible_root, true, false).unwrap();
    assert!(hidden_res.hidden);
    assert!(hidden_res.changed);
    assert!(hidden_res.needs_media_rescan);
    assert!(visible_root.join(".nomedia").is_file());

    // Idempotent second call -> changed == false, needs_media_rescan == false
    let noop_res = set_directory_nomedia(&layout, &reg, &visible_root, true, false).unwrap();
    assert!(!noop_res.changed);
    assert!(!noop_res.needs_media_rescan);

    // Un-hide user downloads root -> removes .nomedia and signals media rescan
    let visible_res = set_directory_nomedia(&layout, &reg, &visible_root, false, false).unwrap();
    assert!(!visible_res.hidden);
    assert!(visible_res.changed);
    assert!(visible_res.needs_media_rescan);
    assert!(!visible_root.join(".nomedia").is_file());
}
