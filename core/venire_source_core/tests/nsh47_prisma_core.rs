//! Integration tests for `venire_source_core::prisma` (`NSH-47`).

use serde_json::json;
use tempfile::tempdir;
use venire_source_core::prisma::{
    CloudLinkExtractInput, PawchiveCreatorRecord, PawchiveCreatorSortOrder, PawchiveMediaKind,
    PrismaApiDialect, PrismaCloudServiceType, PrismaPostFilter, PrismaPostItem, PrismaQueryInput,
    audit_credentials_security, canonical_artwork_id, classify_media_type, clean_commentary,
    default_site_catalog, extract_cloud_links, extract_password, filter_and_sort_posts,
    is_rating_r18, map_pawchive_post_json, normalize_source_key, normalize_thumbnail_path,
    parse_timestamp_ms, read_creators_cache, sort_pawchive_creators, translate_prisma_query,
    write_creators_cache,
};

fn synth_url(host_parts: &[&str], suffix: &str) -> String {
    format!("https://{}{}", host_parts.join("."), suffix)
}

#[test]
fn canonical_source_keys_and_r18_predicates_match_ptilo_engine() {
    assert_eq!(normalize_source_key("Yande.re"), "yandere");
    assert_eq!(normalize_source_key("booru.danbooru"), "danbooru");
    assert_eq!(normalize_source_key("Konachan.net"), "konachan");
    assert_eq!(normalize_source_key("Konachan.com"), "konachan_com");
    assert_eq!(normalize_source_key("prisma.pawchive"), "pawchive");
    assert_eq!(canonical_artwork_id("Yande.re", "987654"), "booru:yandere:987654");

    assert!(is_rating_r18("e", None));
    assert!(is_rating_r18("EXPLICIT", None));
    assert!(is_rating_r18("nsfw", None));
    assert!(is_rating_r18("r18", None));
    assert!(is_rating_r18("g", Some(true)));
    assert!(!is_rating_r18("g", None));
    assert!(!is_rating_r18("s", None));

    let catalog = default_site_catalog();
    assert_eq!(catalog.len(), 31);
    assert_eq!(catalog.iter().filter(|e| e.rust_engine_backed).count(), 28);
    assert_eq!(catalog.iter().filter(|e| !e.rust_engine_backed).count(), 3);
}

#[test]
fn dialect_translation_handles_sfw_min_score_hide_ai_and_redacts_api_key() {
    let base = synth_url(&["example", "invalid"], "");
    let danbooru = translate_prisma_query(&PrismaQueryInput {
        source_id: "danbooru".into(),
        base_url: Some(base.clone()),
        query: "arknights".into(),
        page: 2,
        limit: 20,
        sort: "popular_desc".into(),
        min_score: Some(50),
        hide_ai: true,
        ..Default::default()
    });
    assert_eq!(danbooru.dialect, PrismaApiDialect::DanbooruV2);
    assert!(danbooru.wire_query.contains("rating:general"));
    assert!(danbooru.wire_query.contains("score:>=50"));
    assert!(danbooru.wire_query.contains("-ai-generated"));
    assert!(danbooru.wire_query.contains("order:score"));

    let gelbooru = translate_prisma_query(&PrismaQueryInput {
        source_id: "gelbooru".into(),
        base_url: Some(base.clone()),
        query: "ptilopsis".into(),
        page: 1,
        limit: 24,
        hide_ai: true,
        has_credentials: true,
        user_id: Some("999".into()),
        ..Default::default()
    });
    assert_eq!(gelbooru.dialect, PrismaApiDialect::GelbooruV02);
    assert!(gelbooru.wire_query.contains("-ai_generated"));
    assert!(gelbooru.request_preview.contains("pid=0"));
    assert!(gelbooru.request_preview.contains("api_key=***&user_id=999"));

    let pawchive = translate_prisma_query(&PrismaQueryInput {
        source_id: "pawchive".into(),
        base_url: Some(base),
        query: "owl".into(),
        page: 2,
        limit: 50,
        creator_service: Some("patreon".into()),
        ..Default::default()
    });
    assert_eq!(pawchive.dialect, PrismaApiDialect::CreatorArchiveRest);
    assert!(pawchive.request_preview.contains("/api/v1/posts?o=100&q=owl"));
    assert!(!pawchive.request_preview.contains("&service="));
}

#[test]
fn pure_rust_filter_eliminates_ui_seed_works_filtering_and_dedups() {
    let posts = vec![
        PrismaPostItem {
            id: "100".into(),
            native_id: "100".into(),
            source_id: "Yande.re".into(),
            title: "Owl Night".into(),
            author_name: "ArtistA".into(),
            rating: "s".into(),
            score: 80,
            tags: vec!["arknights".into(), "ptilopsis".into()],
            ..Default::default()
        },
        PrismaPostItem {
            id: "100".into(),
            native_id: "100".into(),
            source_id: "booru.yandere".into(),
            title: "Duplicate".into(),
            rating: "s".into(),
            score: 80,
            ..Default::default()
        },
        PrismaPostItem {
            id: "101".into(),
            native_id: "101".into(),
            source_id: "danbooru".into(),
            title: "NSFW Work".into(),
            rating: "e".into(),
            score: 500,
            tags: vec!["arknights".into()],
            ..Default::default()
        },
        PrismaPostItem {
            id: "102".into(),
            native_id: "102".into(),
            source_id: "danbooru".into(),
            title: "AI Work".into(),
            rating: "g".into(),
            is_ai: true,
            score: 400,
            tags: vec!["arknights".into()],
            ..Default::default()
        },
        PrismaPostItem {
            id: "103".into(),
            native_id: "103".into(),
            source_id: "danbooru".into(),
            title: "High Score".into(),
            author_name: "ArtistB".into(),
            rating: "g".into(),
            score: 250,
            tags: vec!["arknights".into()],
            ..Default::default()
        },
    ];

    let filtered = filter_and_sort_posts(
        posts,
        &PrismaPostFilter {
            query: "arknights -sketch rating:general".into(),
            allow_nsfw: false,
            hide_ai: true,
            min_score: Some(50),
            sort: "popular_desc".into(),
            deduplicate: true,
            ..Default::default()
        },
    );
    assert_eq!(filtered.len(), 2);
    assert_eq!(filtered[0].id, "booru:danbooru:103");
    assert_eq!(filtered[1].id, "booru:yandere:100");
}

#[test]
fn cloud_link_extractor_supports_bunkr_anchor_titles_and_passwords() {
    let album_url = synth_url(&["bunkr", "test"], "/a/abc123");
    let gdrive_url = synth_url(&["drive", "google", "com"], "/file/d/FILE_ID_99/view?usp=sharing");
    let html = format!(
        "<p>Download here: <a href=\"{album_url}\">Bonus Album</a></p>\n<p>Mirror: {gdrive_url}</p>\n<p>Password: secret42</p>"
    );
    assert_eq!(extract_password(Some(&html)).as_deref(), Some("secret42"));

    let res = extract_cloud_links(&CloudLinkExtractInput {
        content: Some(html.clone()),
        ..Default::default()
    });
    assert_eq!(res.detected_password.as_deref(), Some("secret42"));
    assert_eq!(res.links.len(), 2);
    assert_eq!(res.links[0].service, PrismaCloudServiceType::Bunkr);
    assert_eq!(res.links[0].title, "Bonus Album");
    assert!(res.links[0].is_folder);
    assert_eq!(res.links[1].service, PrismaCloudServiceType::GoogleDrive);
    assert!(res.links[1].is_streamable);
    assert_eq!(
        res.links[1].direct_stream_url.as_deref(),
        Some(synth_url(&["drive", "google", "com"], "/uc?export=download&id=FILE_ID_99").as_str())
    );

    let cleaned = clean_commentary(Some(&html));
    assert!(cleaned.contains(&format!("Bonus Album ({album_url})")));
    assert!(!cleaned.contains("<p>"));
}

#[test]
fn pawchive_creators_disk_cache_post_mapper_and_security_audit_work_end_to_end() {
    let dir = tempdir().expect("tempdir");
    let cache_path = dir.path().join("prisma.pawchive.creators_v1.json");
    let creators = vec![
        PawchiveCreatorRecord {
            id: "42".into(),
            src: "pawchive".into(),
            svc: "patreon".into(),
            n: "alpha".into(),
            dn: "Alpha Artist".into(),
            u: String::new(),
            a: String::new(),
            b: String::new(),
            up: Some(1_700_000_000_000),
            pc: Some(15),
        },
        PawchiveCreatorRecord {
            id: "99".into(),
            src: "pawchive".into(),
            svc: "fanbox".into(),
            n: "beta".into(),
            dn: "Beta Artist".into(),
            u: String::new(),
            a: String::new(),
            b: String::new(),
            up: Some(1_710_000_000_000),
            pc: Some(120),
        },
    ];

    let written = write_creators_cache(&cache_path, &creators).expect("write cache");
    assert!(written.ok);
    assert_eq!(written.count, 2);

    let read = read_creators_cache(&cache_path, Some(3600)).expect("read cache");
    assert!(read.hit);
    assert!(!read.expired);
    assert_eq!(read.creators.len(), 2);

    let sorted = sort_pawchive_creators(read.creators.clone(), PawchiveCreatorSortOrder::PostsDesc);
    assert_eq!(sorted[0].id, "99");

    assert_eq!(classify_media_type("/ab/cd/test.mp4", ""), PawchiveMediaKind::Video);
    assert_eq!(normalize_thumbnail_path("/raw/abcd1234.png"), "/ab/cd/abcd1234.png");
    assert_eq!(parse_timestamp_ms(&json!(1_700_000_000)), Some(1_700_000_000_000));

    let pack_url = synth_url(&["bunkr", "test"], "/a/pack555");
    let post = json!({
        "id": "555",
        "service": "patreon",
        "user": "42",
        "title": "Monthly Pack",
        "content": format!("<p>Archive <a href=\"{pack_url}\">Pack Link</a></p>"),
        "file": { "path": "/xy/zw/xyzw001.png", "name": "cover.png" },
        "attachments": [{ "path": "/aa/bb/aabb002.zip", "name": "bonus.zip" }],
        "published": 1_700_000_000
    });
    let base = synth_url(&["example", "invalid"], "");
    let mapped = map_pawchive_post_json(&post, &read.creators, &base).expect("map pawchive post");
    assert_eq!(mapped.id, "booru:pawchive:555");
    assert_eq!(mapped.artist_name, "Alpha Artist");
    assert_eq!(mapped.primary_file_type, "photo");
    assert_eq!(mapped.attachment_count, 2);
    assert_eq!(mapped.cloud_links.len(), 1);
    assert_eq!(mapped.cloud_links[0].title, "Pack Link");

    // AC #3 security audit: password or plaintext cookie in settings context MUST fail
    let bad_settings = json!({
        "username": "alice",
        "password": "my-secret-password",
        "__booru_session__:pawchive": "session=abc"
    });
    let audit_fail = audit_credentials_security(&bad_settings, "settings");
    assert!(!audit_fail.compliant);
    assert_eq!(audit_fail.violations.len(), 2);
    assert_eq!(audit_fail.redacted_preview["password"], "[REDACTED_PASSWORD]");

    // One-shot login RPC context allows transient password input but still redacts preview
    let login_rpc = json!({ "username": "alice", "password": "transient-login-pw" });
    let audit_rpc = audit_credentials_security(&login_rpc, "rpc_one_shot");
    assert!(audit_rpc.compliant);
    assert_eq!(audit_rpc.redacted_preview["password"], "[REDACTED_PASSWORD]");
}
