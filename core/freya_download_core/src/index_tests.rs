use std::fs;
use std::path::Path;

use freya_core::FreyaLayout;
use tempfile::tempdir;

use crate::{
    RegisterAssetRequest, SharedMediaKind, atomic_copy_file, atomic_write_bytes, find_asset,
    list_work_assets, register_asset, shared_fallback_asset_path,
};

#[test]
fn registers_and_resolves_custom_categorized_images_ugoira_and_videos() {
    let tmp = tempdir().unwrap();
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    freya_core::ensure_root_skeleton(&layout).unwrap();

    let custom_img = tmp.path().join("Ptilo/Artist_10/CatA/42_Art_p1.jpg");
    let custom_gif = tmp.path().join("Ptilo/Ugoira/ugoira_42.gif");
    let custom_mp4 = tmp.path().join("Ptilo/Ugoira/ugoira_42.mp4");
    let external_vid = tmp.path().join("Media/gallery/9001.webm");

    atomic_write_bytes(&custom_img, b"jpeg-bytes", false).unwrap();
    atomic_write_bytes(&custom_gif, b"GIF89a-bytes", false).unwrap();
    atomic_write_bytes(&custom_mp4, b"mp4-bytes", false).unwrap();
    atomic_write_bytes(&external_vid, b"webm-bytes", false).unwrap();

    register_asset(
        &layout,
        RegisterAssetRequest {
            source: "pixiv",
            work_id: "42",
            slot: "p0",
            variant: "original",
            kind: SharedMediaKind::Image,
            format: "jpg",
            path: &custom_img,
            source_url: Some("https://example.test/42_p0.jpg"),
        },
    )
    .unwrap()
    .unwrap();

    register_asset(
        &layout,
        RegisterAssetRequest {
            source: "pixiv",
            work_id: "42",
            slot: "ugoira",
            variant: "gif",
            kind: SharedMediaKind::Animation,
            format: "gif",
            path: &custom_gif,
            source_url: None,
        },
    )
    .unwrap()
    .unwrap();

    register_asset(
        &layout,
        RegisterAssetRequest {
            source: "pixiv",
            work_id: "42",
            slot: "ugoira",
            variant: "mp4",
            kind: SharedMediaKind::Video,
            format: "mp4",
            path: &custom_mp4,
            source_url: None,
        },
    )
    .unwrap()
    .unwrap();

    register_asset(
        &layout,
        RegisterAssetRequest {
            source: "gallery",
            work_id: "9001",
            slot: "video",
            variant: "webm",
            kind: SharedMediaKind::Video,
            format: "webm",
            path: &external_vid,
            source_url: None,
        },
    )
    .unwrap()
    .unwrap();

    let img = find_asset(&layout, "pixiv", "42", "p0", &[]).unwrap();
    assert_eq!(Path::new(&img.path), custom_img.as_path());
    assert_eq!(img.kind, SharedMediaKind::Image);

    let mp4 = find_asset(&layout, "pixiv", "42", "ugoira", &["mp4", "gif"]).unwrap();
    assert_eq!(Path::new(&mp4.path), custom_mp4.as_path());
    assert_eq!(mp4.kind, SharedMediaKind::Video);

    let gif = find_asset(&layout, "pixiv", "42", "ugoira", &["gif"]).unwrap();
    assert_eq!(Path::new(&gif.path), custom_gif.as_path());
    assert_eq!(gif.kind, SharedMediaKind::Animation);

    let vid = find_asset(&layout, "gallery", "9001", "video", &["mp4", "webm"]).unwrap();
    assert_eq!(Path::new(&vid.path), external_vid.as_path());
    assert_eq!(vid.kind, SharedMediaKind::Video);

    fs::remove_file(&custom_gif).unwrap();
    assert!(find_asset(&layout, "pixiv", "42", "ugoira", &["gif"]).is_none());
    assert_eq!(list_work_assets(&layout, "pixiv", "42").len(), 2);
}

#[test]
fn falls_back_to_shared_downloads_dir_and_copies_atomically() {
    let tmp = tempdir().unwrap();
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    freya_core::ensure_root_skeleton(&layout).unwrap();

    let fallback_mp4 = shared_fallback_asset_path(&layout, "pixiv", "77", "ugoira", "mp4");
    let part_gif = fallback_mp4.with_file_name("ugoira_77.gif.part");
    fs::create_dir_all(fallback_mp4.parent().unwrap()).unwrap();
    fs::write(&part_gif, b"partial").unwrap();
    atomic_write_bytes(&fallback_mp4, b"video-data", true).unwrap();

    assert!(find_asset(&layout, "pixiv", "77", "ugoira", &["gif"]).is_none());
    let found = find_asset(&layout, "pixiv", "77", "ugoira", &["gif", "mp4"]).unwrap();
    assert_eq!(Path::new(&found.path), fallback_mp4.as_path());
    assert_eq!(found.kind, SharedMediaKind::Video);

    let copied_dest = tmp.path().join("Export/ugoira_77.mp4");
    let size = atomic_copy_file(&fallback_mp4, &copied_dest, true).unwrap();
    assert_eq!(size, 10);
    assert_eq!(fs::read(&copied_dest).unwrap(), b"video-data");
}
