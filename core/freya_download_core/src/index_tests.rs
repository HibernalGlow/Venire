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

#[test]
fn persists_work_metadata_exports_shaft_parfait_txt_and_injects_jpeg_xmp() {
    let tmp = tempdir().unwrap();
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    freya_core::ensure_root_skeleton(&layout).unwrap();

    let meta = crate::SharedWorkMetadata {
        work_id: "12345678".into(),
        source: "pixiv".into(),
        title: "Starlight".into(),
        caption: "Line 1<br />Line 2<br>Line 3".into(),
        author_id: "9988".into(),
        author_name: "Alice".into(),
        author_account: "alice_art".into(),
        tags: vec![
            crate::SharedWorkTag {
                name: "original".into(),
                translated_name: Some("原创".into()),
            },
            crate::SharedWorkTag {
                name: "blue & sky".into(),
                translated_name: None,
            },
        ],
        work_type: "illust".into(),
        page_count: 2,
        width: 1920,
        height: 1080,
        total_bookmarks: 420,
        total_views: 9001,
        ..Default::default()
    };

    crate::save_work_metadata(&layout, "pixiv", "12345678", meta.clone()).unwrap();
    let loaded = crate::read_work_metadata(&layout, "pixiv", "12345678").unwrap();
    assert_eq!(loaded.title, "Starlight");
    assert_eq!(loaded.author_name, "Alice");
    assert_eq!(loaded.tags.len(), 2);

    let txt = crate::format_caption_txt(&loaded);
    assert!(txt.contains("标题：Starlight"));
    assert!(txt.contains("作者：Alice"));
    assert!(txt.contains("作者ID：9988"));
    assert!(txt.contains("作品ID：12345678"));
    assert!(txt.contains("作品链接：https://www.pixiv.net/artworks/12345678"));
    assert!(txt.contains("标签：original, blue & sky"));
    assert!(txt.contains("简介：\nLine 1\nLine 2\nLine 3"));

    let jpg_path = tmp.path().join("12345678_p0.jpg");
    fs::write(&jpg_path, [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x02, 0xFF, 0xD9]).unwrap();
    let tag_names = loaded.tag_names();
    assert!(crate::inject_jpeg_xmp_keywords(&jpg_path, &tag_names).unwrap());
    let after_first = fs::read(&jpg_path).unwrap();
    assert_eq!(&after_first[..4], &[0xFF, 0xD8, 0xFF, 0xE1]);
    let as_str = String::from_utf8_lossy(&after_first);
    assert!(as_str.contains("http://ns.adobe.com/xap/1.0/"));
    assert!(as_str.contains("<rdf:li>original</rdf:li>"));
    assert!(as_str.contains("<rdf:li>blue &amp; sky</rdf:li>"));
    assert!(!crate::inject_jpeg_xmp_keywords(&jpg_path, &tag_names).unwrap());

    let sidecar = crate::export_caption_sidecar(&jpg_path, &loaded).unwrap();
    assert_eq!(sidecar, tmp.path().join("12345678_p0.txt"));
    assert!(
        fs::read_to_string(&sidecar)
            .unwrap()
            .contains("标题：Starlight")
    );
}

#[test]
fn concurrent_video_downloads_preserve_every_attachment() {
    let tmp = tempdir().unwrap();
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    let video = tmp.path().join("video.webm");
    fs::write(&video, b"video").unwrap();
    let start = std::sync::Barrier::new(8);
    std::thread::scope(|scope| {
        for index in 0..8 {
            let layout = &layout;
            let video = &video;
            let start = &start;
            scope.spawn(move || {
                start.wait();
                register_asset(
                    layout,
                    RegisterAssetRequest {
                        source: "pawchive",
                        work_id: "42",
                        slot: &format!("video-{index}"),
                        variant: "webm",
                        kind: SharedMediaKind::Video,
                        format: "webm",
                        path: video,
                        source_url: None,
                    },
                )
                .unwrap()
                .unwrap();
            });
        }
    });
    assert_eq!(list_work_assets(&layout, "pawchive", "42").len(), 8);
}

#[test]
fn lists_all_work_indices_and_preserves_cross_app_origin_tags() {
    let tmp = tempdir().unwrap();
    let layout = FreyaLayout::new(tmp.path().join(".freya"));
    freya_core::ensure_root_skeleton(&layout).unwrap();

    let img_path = tmp.path().join("rossi_pixiv_8888_p0.jpg");
    atomic_write_bytes(&img_path, b"rossi-image", false).unwrap();

    register_asset(
        &layout,
        RegisterAssetRequest {
            source: "pixiv",
            work_id: "8888",
            slot: "p0",
            variant: "original",
            kind: SharedMediaKind::Image,
            format: "jpg",
            path: &img_path,
            source_url: Some("https://example.test/8888_p0.jpg"),
        },
    )
    .unwrap()
    .unwrap();

    crate::save_work_metadata(
        &layout,
        "pixiv",
        "8888",
        crate::SharedWorkMetadata {
            work_id: "8888".into(),
            source: "pixiv".into(),
            title: "Cross-App Artwork".into(),
            downloaded_by: "rossi".into(),
            origin_tags: vec!["Rossi 下载".into()],
            ..Default::default()
        },
    )
    .unwrap();

    let indices = crate::list_all_work_indices(&layout);
    assert_eq!(indices.len(), 1);
    assert_eq!(indices[0].source, "pixiv");
    assert_eq!(indices[0].work_id, "8888");
    let meta = indices[0].metadata.as_ref().unwrap();
    assert_eq!(meta.downloaded_by, "rossi");
    assert_eq!(meta.origin_tags, vec!["Rossi 下载".to_string()]);
}
