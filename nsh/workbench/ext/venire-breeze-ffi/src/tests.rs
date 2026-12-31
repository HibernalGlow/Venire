use super::*;
use base64::{Engine as _, engine::general_purpose::URL_SAFE_NO_PAD};
use std::sync::Mutex;

static TEST_LOCK: Mutex<()> = Mutex::new(());

fn temp_dir(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!(
        "venire-breeze-nshm-test-{name}-{}",
        std::process::id()
    ));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

#[test]
fn storage_init_plugin_config_and_bookshelf_roundtrip() {
    let _g = TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    storage::reset_for_test();
    let dir = temp_dir("storage");
    let (db, cache, dl) = storage::default_paths(&dir);
    let st = storage::init_storage(db.clone(), cache, dl, Some("1.0.0")).unwrap();
    assert_eq!(st.db_path, db);

    plugin_config::save_value(st.db_handle, "demo.plugin", "domain", "\"example.com\"").unwrap();
    let loaded = plugin_config::load_value(st.db_handle, "demo.plugin", "domain", "\"\"").unwrap();
    assert_eq!(loaded, json!("example.com"));

    let fav = bookshelf::mutate(
        st.db_handle,
        "favorites.put",
        &json!({
            "uniqueKey": "demo.plugin:42",
            "source": "demo.plugin",
            "comicId": "42",
            "title": "Test Manga",
            "description": "",
            "deleted": false,
            "schemaVersion": 1,
            "cover": {},
            "creator": {},
            "titleMeta": {},
            "metadata": {}
        }),
    )
    .unwrap();
    assert!(fav["id"].as_i64().unwrap() > 0);
    let list = bookshelf::query(st.db_handle, "favorites.list", &json!({})).unwrap();
    assert_eq!(list.as_array().unwrap().len(), 1);
    assert_eq!(list[0]["title"], "Test Manga");

    storage::reset_for_test();
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn aggregate_search_filters_masked_keywords_with_opencc_t2s() {
    let items = vec![
        json!({ "title": "純愛物語", "tags": ["校园"] }),
        json!({ "title": "热血冒险", "tags": ["奇幻"] }),
    ];
    let (kept, removed) = search::filter_masked_items(items, &["纯爱".to_string()]);
    assert_eq!(removed, 1);
    assert_eq!(kept.len(), 1);
    assert_eq!(kept[0]["title"], "热血冒险");
}

#[test]
fn breeze_picture_url_decodes_and_computes_stable_cache_path() {
    let raw_ref = json!({
        "p": "bika",
        "u": "https://img.example.com/page_01.webp?token=abc",
        "c": "comic-9",
        "e": "ep-1",
        "t": "comic",
    });
    let encoded = URL_SAFE_NO_PAD.encode(raw_ref.to_string().as_bytes());
    let url = format!("venire-breeze://pic?d={encoded}");
    assert!(image_cache::is_breeze_picture_url(&url));
    let decoded = image_cache::decode_breeze_picture_url(&url).unwrap();
    assert_eq!(decoded.plugin_id, "bika");
    assert_eq!(decoded.chapter_id, "ep-1");

    let p1 = image_cache::cache_path_for(std::path::Path::new("/tmp/cache"), &decoded);
    let p2 = image_cache::cache_path_for(std::path::Path::new("/tmp/cache"), &decoded);
    assert_eq!(p1, p2);
    assert_eq!(p1.extension().and_then(|s| s.to_str()), Some("webp"));
}

#[test]
fn cloud_sync_validator_accepts_webdav_and_s3_without_server_mode() {
    let webdav = sync_ops::validate_sync_config(&json!({
        "syncSetting": {
            "syncServiceType": "webdav",
            "webdavSetting": {
                "host": "https://dav.example.com",
                "username": "u",
                "password": "p",
                "path": "/breeze"
            },
            "syncSettings": true,
            "syncPlugins": true
        }
    }));
    assert_eq!(webdav["configured"], true);
    assert_eq!(webdav["service"], "webdav");

    let s3 = sync_ops::validate_sync_config(&json!({
        "syncSetting": {
            "syncServiceType": "s3",
            "s3Setting": {
                "endpoint": "minio.local",
                "accessKey": "ak",
                "secretKey": "sk",
                "bucket": "breeze",
                "region": "cn-east-1",
                "useSSL": false,
                "port": 9000,
                "pathStyle": true
            }
        }
    }));
    assert_eq!(s3["configured"], true);
    assert_eq!(s3["service"], "s3");

    let empty = sync_ops::validate_sync_config(&json!({}));
    assert_eq!(empty["configured"], false);
}

#[test]
fn ffi_dispatch_exports_status_and_rejects_unknown_commands() {
    let status: Value = serde_json::from_str(&dispatch_internal("status", "{}")).unwrap();
    assert_eq!(status["ok"], true);
    assert_eq!(status["data"]["available"], true);

    let unknown: Value = serde_json::from_str(&dispatch_internal("missing", "{}")).unwrap();
    assert_eq!(unknown["ok"], false);
    assert!(unknown["error"].as_str().unwrap().contains("unsupported"));
}

#[test]
fn shares_rossi_database_and_preserves_existing_nsh_only_installations() {
    let root = temp_dir("db-selection");
    let canonical = root.join("database/breeze_db.sqlite3");
    assert_eq!(storage::default_paths(&root).0, canonical);
    let legacy = root.join("breeze.sqlite");
    std::fs::write(&legacy, b"legacy").unwrap();
    assert_eq!(storage::default_paths(&root).0, canonical);
    std::fs::create_dir_all(canonical.parent().unwrap()).unwrap();
    std::fs::write(&canonical, b"canonical").unwrap();
    assert_eq!(storage::default_paths(&root).0, canonical);
    assert_eq!(std::fs::read(&legacy).unwrap(), b"legacy");
    std::fs::remove_dir_all(root).unwrap();
}

#[test]
fn repeated_progress_preserves_metadata_and_reuses_rows() {
    let _g = TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    storage::reset_for_test();
    let dir = temp_dir("progress");
    let (db, cache, dl) = storage::default_paths(&dir);
    let h = storage::init_storage(db, cache, dl, None)
        .unwrap()
        .db_handle;
    let mut item = json!({"uniqueKey":"a:42","source":"a","comicId":"42","title":"Book",
        "chapterId":"c2","chapterTitle":"Chapter Two","chapterOrder":2,"metadata":[1,2]});
    for i in 0..2 {
        bookshelf::mutate(h, "favorites.save", &item).unwrap();
        item["pageIndex"] = json!(i);
        bookshelf::mutate(h, "reader.progress", &item).unwrap();
    }
    let rows = bookshelf::query(h, "histories.list", &json!({})).unwrap();
    assert_eq!(rows.as_array().unwrap().len(), 1);
    assert_eq!(rows[0]["pageIndex"], 1);
    assert_eq!(rows[0]["metadata"], "[1,2]");
    let chapters = bookshelf::query(h, "reader.read_chapters", &item).unwrap();
    assert_eq!(chapters.as_array().unwrap().len(), 1);
    assert_eq!(chapters[0]["chapterTitle"], "Chapter Two");
    storage::reset_for_test();
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn search_records_reuse_ids_and_preserve_breeze_fields() {
    let _guard = TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    storage::reset_for_test();
    let dir = temp_dir("subscriptions");
    let (db, cache, dl) = storage::default_paths(&dir);
    let h = storage::init_storage(db, cache, dl, None)
        .unwrap()
        .db_handle;
    for table in ["subscriptions", "bookmarks"] {
        let op = format!("{table}.save");
        let payload = json!({"source":"demo","keyword":" test ","anchorComicId":"book","anchorTitle":"Book","anchorCover":{"url":"test"}});
        let saved = bookshelf::mutate(h, &op, &payload).unwrap();
        assert_eq!(bookshelf::mutate(h, &op, &payload).unwrap(), saved);
        let rows = bookshelf::query(h, &format!("{table}.list"), &json!({})).unwrap();
        assert_eq!(rows.as_array().unwrap().len(), 1);
        assert_eq!(rows[0]["uniqueKey"], "demo:test");
        if table == "subscriptions" {
            assert_eq!(rows[0]["lastFirstComicId"], "book");
            assert_eq!(rows[0]["hasUpdate"], false);
        }
    }
    storage::reset_for_test();
}
