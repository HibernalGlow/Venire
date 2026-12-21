use std::path::PathBuf;

use freya_core::FreyaLayout;
use freya_download_core::{
    DownloadRootKind, RegisterDownloadRootRequest, ResolvedAssetLocation, SharedAssetEntry,
    SharedMediaKind, match_root_for_uri, register_download_root, resolve_asset_location,
    update_root_health, validate_saf_tree_uri,
};
use tempfile::TempDir;

fn sample_entry(
    root_id: Option<&str>,
    relative_path: Option<&str>,
    content_uri: Option<&str>,
    path: &str,
) -> SharedAssetEntry {
    SharedAssetEntry {
        slot: "p0".into(),
        variant: "original".into(),
        kind: SharedMediaKind::Image,
        format: "png".into(),
        path: path.into(),
        size_bytes: 4096,
        updated_at_ms: 1_700_000_000_000,
        source_url: None,
        root_id: root_id.map(ToOwned::to_owned),
        relative_path: relative_path.map(ToOwned::to_owned),
        content_uri: content_uri.map(ToOwned::to_owned),
    }
}

#[test]
fn register_saf_root_validates_content_uri_scheme() {
    let tmp = TempDir::new().unwrap();
    let layout = FreyaLayout::new(tmp.path().to_path_buf());

    assert!(!validate_saf_tree_uri(""));
    assert!(!validate_saf_tree_uri("/storage/emulated/0/Freya"));
    assert!(!validate_saf_tree_uri("content://only_authority"));
    assert!(validate_saf_tree_uri(
        "content://com.android.externalstorage.documents/tree/primary%3AFreya"
    ));

    let bad = register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "saf-bad".into(),
            label: "Bad SAF".into(),
            kind: DownloadRootKind::AndroidSafTree,
            location: "Freya".into(),
            tree_uri: Some("/not/a/content/uri".into()),
            permission_ok: true,
        },
        true,
    );
    assert!(bad.is_err());

    let ok = register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "saf-main".into(),
            label: "SD Card Freya".into(),
            kind: DownloadRootKind::AndroidSafTree,
            location: "SD/Freya".into(),
            tree_uri: Some(
                "content://com.android.externalstorage.documents/tree/primary%3AFreya".into(),
            ),
            permission_ok: true,
        },
        true,
    )
    .unwrap();
    assert_eq!(ok.active_root().unwrap().root_id, "saf-main");
}

#[test]
fn match_root_for_uri_picks_most_specific_saf_tree_and_extracts_relative_path() {
    let tmp = TempDir::new().unwrap();
    let layout = FreyaLayout::new(tmp.path().to_path_buf());

    register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "saf-parent".into(),
            label: "Freya".into(),
            kind: DownloadRootKind::AndroidSafTree,
            location: "Freya".into(),
            tree_uri: Some(
                "content://com.android.externalstorage.documents/tree/primary%3AFreya".into(),
            ),
            permission_ok: true,
        },
        true,
    )
    .unwrap();

    let reg = register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "saf-pixiv".into(),
            label: "Freya Pixiv".into(),
            kind: DownloadRootKind::AndroidSafTree,
            location: "Freya/pixiv".into(),
            tree_uri: Some(
                "content://com.android.externalstorage.documents/tree/primary%3AFreya%2Fpixiv"
                    .into(),
            ),
            permission_ok: true,
        },
        false,
    )
    .unwrap();

    let child_uri = "content://com.android.externalstorage.documents/tree/primary%3AFreya%2Fpixiv/document/primary%3AFreya%2Fpixiv%2Fartist%2F01.png";
    assert_eq!(
        match_root_for_uri(&reg, child_uri),
        Some(("saf-pixiv".into(), Some("artist/01.png".into())))
    );

    let parent_child = "content://com.android.externalstorage.documents/tree/primary%3AFreya/document/primary%3AFreya%2Fbooru%2F02.png";
    assert_eq!(
        match_root_for_uri(&reg, parent_child),
        Some(("saf-parent".into(), Some("booru/02.png".into())))
    );

    // Exact tree match yields None relative path
    assert_eq!(
        match_root_for_uri(
            &reg,
            "content://com.android.externalstorage.documents/tree/primary%3AFreya"
        ),
        Some(("saf-parent".into(), None))
    );
}

#[test]
fn resolve_asset_location_handles_saf_permission_revocation_traversal_and_mediastore() {
    let tmp = TempDir::new().unwrap();
    let layout = FreyaLayout::new(tmp.path().to_path_buf());

    register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "saf-1".into(),
            label: "SAF".into(),
            kind: DownloadRootKind::AndroidSafTree,
            location: "Freya".into(),
            tree_uri: Some(
                "content://com.android.externalstorage.documents/tree/primary%3AFreya".into(),
            ),
            permission_ok: true,
        },
        true,
    )
    .unwrap();

    let reg = register_download_root(
        &layout,
        RegisterDownloadRootRequest {
            root_id: "ms-1".into(),
            label: "MediaStore".into(),
            kind: DownloadRootKind::AndroidMediaStore,
            location: "Pictures/Freya".into(),
            tree_uri: None,
            permission_ok: true,
        },
        false,
    )
    .unwrap();

    // Valid SAF entry
    let saf_entry = sample_entry(
        Some("saf-1"),
        Some("pixiv/12345_p0.png"),
        Some("content://com.android.externalstorage.documents/tree/primary%3AFreya/document/primary%3AFreya%2Fpixiv%2F12345_p0.png"),
        "",
    );
    assert_eq!(
        resolve_asset_location(&saf_entry, Some(&reg)),
        Some(ResolvedAssetLocation::SafDocument {
            root_id: "saf-1".into(),
            tree_uri: "content://com.android.externalstorage.documents/tree/primary%3AFreya".into(),
            relative_path: Some("pixiv/12345_p0.png".into()),
            content_uri: Some("content://com.android.externalstorage.documents/tree/primary%3AFreya/document/primary%3AFreya%2Fpixiv%2F12345_p0.png".into()),
            permission_ok: true,
        })
    );

    // Path traversal inside SAF relative_path is rejected
    let evil_saf = sample_entry(Some("saf-1"), Some("../secret/file.png"), None, "");
    assert_eq!(resolve_asset_location(&evil_saf, Some(&reg)), None);

    // Revoked SAF permission is surfaced explicitly (permission_ok = false)
    let reg_revoked = update_root_health(&layout, "saf-1", false, None).unwrap();
    match resolve_asset_location(&saf_entry, Some(&reg_revoked)) {
        Some(ResolvedAssetLocation::SafDocument { permission_ok, .. }) => {
            assert!(!permission_ok);
        }
        other => panic!("expected SafDocument with permission_ok=false, got {other:?}"),
    }

    // MediaStore entry resolves to MediaStoreUri
    let ms_entry = sample_entry(
        Some("ms-1"),
        Some("pixiv/999.jpg"),
        Some("content://media/external/images/media/42"),
        "",
    );
    assert_eq!(
        resolve_asset_location(&ms_entry, Some(&reg)),
        Some(ResolvedAssetLocation::MediaStoreUri {
            root_id: Some("ms-1".into()),
            content_uri: "content://media/external/images/media/42".into(),
            relative_path: Some("pixiv/999.jpg".into()),
            permission_ok: true,
        })
    );

    // Legacy disk path fallback when no registry is supplied
    let disk_entry = sample_entry(None, None, None, "/tmp/freya/legacy.png");
    assert_eq!(
        resolve_asset_location(&disk_entry, None),
        Some(ResolvedAssetLocation::DiskPath {
            path: PathBuf::from("/tmp/freya/legacy.png"),
        })
    );
}
