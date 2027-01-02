use super::*;
use base64::{Engine as _, engine::general_purpose::URL_SAFE_NO_PAD};
use std::sync::Mutex;

pub(crate) static TEST_LOCK: Mutex<()> = Mutex::new(());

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
    assert_eq!(empty["valid"], false);

    let server_mode = sync_ops::validate_sync_config(&json!({
        "syncSetting": {
            "syncServiceType": "breeze-server",
            "intervalSeconds": 0
        }
    }));
    assert_eq!(server_mode["configured"], false);
    assert_eq!(server_mode["serverModeRejected"], true);
    assert_eq!(server_mode["valid"], false);
    assert!(!webdav.to_string().contains("\"password\""));
    assert!(!s3.to_string().contains("\"secretKey\""));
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

#[test]
fn shared_rossi_settings_are_projected_and_patched_without_replacing_the_document()
-> anyhow::Result<()> {
    use breeze_core::{
        db::repos::{reader, user_settings},
        sync::SyncEnv,
    };
    let _g = TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    storage::reset_for_test();
    let root = tempfile::tempdir()?;
    let (db, cache, dl) = storage::default_paths(root.path());
    let h = storage::init_storage(db.clone(), cache.clone(), dl.clone(), None)?.db_handle;
    assert_eq!(storage::init_storage(db, cache, dl, None)?.db_handle, h);
    let bundle = json!({"bindings":[],"format":"operation-bindings","format_version":2,
        "contexts":[{"id":"custom"}],"extra":42});
    let settings = json!({"futureOption":true, "readSetting":{"readMode":1,"doublePageMode":true,"noAnimation":true},
        "bookshelfSetting":{"homePageIndex":2},"syncSetting":{"secret":"test-only"},
        "operationBindingSetting":{"bindingsJson":bundle.to_string(),"invertWheelDirection":true,"radialJson":"[]"}});
    user_settings::put_global_setting_data(h, &settings.to_string())?;
    reader::preference_put(
        h,
        &json!({"uniqueKey":"p:b","source":"p","comicId":"b","updatedAt":123,
        "overridesJson":{"readMode":2},"deleted":false}),
    )?;
    let prefs = bookshelf::query(h, "rossi.preferences", &json!({"uniqueKey":"p:b"}))?;
    assert_eq!(prefs["readMode"], 2);
    assert_eq!(prefs["doublePageMode"], true);
    assert_eq!(prefs["noAnimation"], true);
    assert_eq!(prefs["homePageIndex"], 2);
    assert_eq!(prefs["invertWheelDirection"], true);
    assert!(!prefs.to_string().contains("test-only"));
    assert_eq!(rossi::preferences(h, "")?["readMode"], 1);
    assert_eq!(
        prefs["wheelPaging"],
        json!({"threshold":24,"intervalMs":280,"reverseMs":120})
    );
    let wheel = json!({"threshold":48,"intervalMs":520,"reverseMs":160});
    bookshelf::mutate(
        h,
        "rossi.bindings",
        &json!({"bindings":[{"id":"custom"}],"wheelPaging":wheel}),
    )?;
    assert_eq!(rossi::preferences(h, "p:b")?["wheelPaging"], wheel);
    let invalid = json!({"threshold":0,"intervalMs":520,"reverseMs":160});
    assert!(bookshelf::mutate(h, "rossi.bindings", &json!({"bindings":[], "wheelPaging":invalid})).is_err());
    assert_eq!(rossi::preferences(h, "")?["wheelPaging"], wheel);
    let after = sync_ops::global_settings(h)?;
    let updated: Value = serde_json::from_str(
        after["operationBindingSetting"]["bindingsJson"]
            .as_str()
            .unwrap(),
    )?;
    assert_eq!(updated["contexts"], bundle["contexts"]);
    assert_eq!(updated["extra"], 42);
    assert_eq!(updated["bindings"][0]["id"], "custom");
    assert_eq!(after["syncSetting"], settings["syncSetting"]);
    assert_eq!(after["futureOption"], true);
    assert!(after["settingUpdatedAt"]["operationBindingSetting.bindingsJson"].is_number());
    assert!(after["settingUpdatedAt"]["operationBindingSetting.wheelPaging"].is_number());
    bookshelf::mutate(h, "rossi.bindings", &json!({"bindings":[]}))?;
    assert_eq!(rossi::preferences(h, "")?["wheelPaging"], wheel);
    let config = root.path().join("config");
    std::fs::create_dir_all(&config)?;
    std::fs::write(
        config.join("prefs.json"),
        r#"{"flutter.sync.device_id":"legacy-id"}"#,
    )?;
    assert_eq!(sync_ops::device_id(&config)?, "legacy-id");
    std::fs::write(config.join("sync/device-id"), "shared-id")?;
    std::fs::write(
        config.join("sync/settings-meta-v3.json"),
        r#"{"custom":{"unknown":17},"reader":{"updatedAt":42,"hash":"test"}}"#,
    )?;
    let env = sync_ops::NshSyncEnv::new(h, None)?;
    assert_eq!(env.device_id(), "shared-id");
    assert!(freya_sync::SyncState::try_acquire(&config)?.is_none());
    assert_eq!(env.load_block_meta()?["reader"].updated_at, 42);
    env.save_block_meta(&env.load_block_meta()?)?;
    drop(env);
    let meta: Value =
        serde_json::from_slice(&std::fs::read(config.join("sync/settings-meta-v3.json"))?)?;
    assert_eq!(meta["custom"]["unknown"], 17);
    storage::reset_for_test();
    Ok(())
}

#[test]
fn shared_shelf_download_and_folder_links_roundtrip() -> anyhow::Result<()> {
    use breeze_core::db::repos::{downloads, links, user_settings};
    let _g = TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    storage::reset_for_test();
    let root = tempfile::tempdir()?;
    let (db, cache, dl) = storage::default_paths(root.path());
    let h = storage::init_storage(db, cache, dl.clone(), None)?.db_handle;
    user_settings::put_global_setting_data(h, r#"{"autoFollowOnCollect":true}"#)?;
    let mut item = json!({"source":"p","comicId":"b","uniqueKey":"p:b","title":"Example","chapterCount":2,
        "chapterId":"one","chapterTitle":"First","storageChapterId":"disk1","order":1});
    bookshelf::mutate(h, "favorites.save", &item)?;
    assert_eq!(links::list_active_by_comic(h, "p:b", "favorite")?.len(), 1);
    assert_eq!(
        bookshelf::query(h, "follows.list", &json!({}))?[0]["title"],
        "Example"
    );
    bookshelf::mutate(h, "favorites.delete_keys", &json!({"uniqueKeys":["p:b"]}))?;
    assert!(links::list_active_by_comic(h, "p:b", "favorite")?.is_empty());
    bookshelf::mutate(h, "favorites.save", &item)?;
    assert_eq!(links::list_active_by_comic(h, "p:b", "favorite")?.len(), 1);
    let page = root.path().join("one.png");
    std::fs::write(&page, b"first")?;
    rossi_download::publish(&item, std::slice::from_ref(&page))?;
    let before = rossi::offline_chapters(h, &item)?;
    let file = std::path::Path::new(before[0]["files"][0].as_str().unwrap());
    assert!(file.starts_with(breeze_core::paths::chapter_dir(&dl, "p", "b", "disk1")));
    assert_eq!(std::fs::read(file)?, b"first");
    item["chapterId"] = json!("two");
    item["storageChapterId"] = json!("disk2");
    item["order"] = json!(2);
    rossi_download::publish(&item, &[page])?;
    assert_eq!(downloads::list_active(h)?.len(), 1);
    assert_eq!(links::list_active_by_comic(h, "p:b", "download")?.len(), 1);
    let chapters = rossi::offline_chapters(h, &json!({"source":"p","comicId":"b"}))?;
    assert_eq!(chapters.as_array().unwrap().len(), 2);
    assert!(chapters[0]["files"].is_null());
    let shelf = rossi_shelf::page(h, &json!({"tab":"downloads","query":"exAMPLe","limit":1}))?;
    assert_eq!(shelf["count"], 1);
    assert_eq!(shelf["rows"][0]["offline"], true);
    assert!(shelf["rows"][0].get("chapters").is_none());
    assert_eq!(rossi_shelf::page(h, &json!({"tab":"history"}))?["count"], 0);
    std::fs::remove_file(file)?;
    assert_eq!(
        rossi::offline_chapters(h, &json!({"source":"p","comicId":"b"}))?
            .as_array()
            .unwrap()
            .len(),
        1
    );
    storage::reset_for_test();
    Ok(())
}

#[test]
fn shared_rossi_thumbnail_strip_roundtrip() -> anyhow::Result<()> {
    use breeze_core::db::repos::user_settings;
    let _g = TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    storage::reset_for_test();
    let root = tempfile::tempdir()?;
    let (db, cache, dl) = storage::default_paths(root.path());
    let h = storage::init_storage(db, cache, dl, None)?.db_handle;
    let prefs = |book: &str| bookshelf::query(h, "rossi.preferences", &json!({"uniqueKey":book}));
    assert_eq!(prefs("")?["showThumbnailStrip"], true);
    let original = json!({
        "readSetting":{"showThumbnailStrip":false,"thumbnailStripOriginalAspectRatio":true,"readMode":2},
        "settingUpdatedAt":{"readSetting.readMode":123},
        "futureOption":42
    });
    user_settings::put_global_setting_data(h, &original.to_string())?;
    assert_eq!(prefs("a:1")?["showThumbnailStrip"], false);
    assert_eq!(prefs("")?["thumbnailStripOriginalAspectRatio"], true);
    let save = |v: Value| bookshelf::mutate(h, "rossi.thumbnailStrip", &json!({"showThumbnailStrip":v}));
    let mut stamp = 0;
    for enabled in [true, false, true] {
        save(json!(enabled))?;
        assert_eq!(prefs("b:2")?["showThumbnailStrip"], enabled);
        assert_eq!(prefs("")?["showThumbnailStrip"], enabled);
        let mut stored = sync_ops::global_settings(h)?;
        let ts = stored["settingUpdatedAt"].as_object_mut().unwrap()
            .remove("readSetting.showThumbnailStrip").unwrap().as_i64().unwrap();
        assert!(ts > stamp);
        stamp = ts;
        stored["readSetting"]["showThumbnailStrip"] = json!(false);
        assert_eq!(stored, original);
    }
    let before = sync_ops::global_settings(h)?;
    assert!(save(json!("false")).is_err());
    assert_eq!(sync_ops::global_settings(h)?, before);
    storage::reset_for_test();
    Ok(())
}

#[test]
fn shared_rossi_reader_settings_survive_reopen_and_preserve_sparse_overrides() -> anyhow::Result<()>
{
    use breeze_core::db::repos::{reader, user_settings};
    let _guard = TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    storage::reset_for_test();
    let root = tempfile::tempdir()?;
    let open = || {
        let (db, cache, dl) = storage::default_paths(root.path());
        storage::init_storage(db, cache, dl, None).map(|s| s.db_handle)
    };
    let h = open()?;
    let save = |key: &str, patch: Value| {
        bookshelf::mutate(
            h,
            "rossi.readerSettings",
            &json!({"uniqueKey":key,"patch":patch}),
        )
    };
    let stamp = 4_000_000_000_000i64;
    user_settings::put_global_setting_data(
        h,
        &json!({
            "settingUpdatedAt":{"readSetting.readerFitMode":stamp,"readSetting.other":5},
            "readSetting":{"other":"untouched","readerFitMode":"fitWidth"},
            "syncSetting":{"secret":"private"}
        })
        .to_string(),
    )?;
    assert_eq!(rossi::preferences(h, "")?["readerFitMode"], "fit_width");
    save(
        "",
        json!({"readMode":2,"doublePageMode":true,"topBarPinned":true,
        "bottomBarPinned":true,"showBottomProgressBar":false,"pageInfoShowPage":false,
        "hoverRevealEnabled":false,"magnifierEnabled":true,"readerPageOrderMode":"name_desc",
        "slideshowIntervalMs":5000}),
    )?;
    for (key, deleted) in [("p:b", false), ("p:c", true)] {
        reader::preference_put(
            h,
            &json!({"uniqueKey":key,"source":"p","comicId":&key[2..],
            "updatedAt":stamp,"overridesJson":{"readMode":0,"other":42},"deleted":deleted}),
        )?;
    }
    save(
        "p:b",
        json!({"readerFitMode":"contain","readMode":1,"doublePageMode":false}),
    )?;
    assert_eq!(rossi::preferences(h, "p:c")?["readMode"], 2);
    let stored = sync_ops::global_settings(h)?;
    assert_eq!(stored["readSetting"]["readerFitMode"], "fit");
    assert_eq!(stored["readSetting"]["readerPageOrderMode"], "natural");
    assert_eq!(stored["readSetting"]["other"], "untouched");
    assert_eq!(
        stored["settingUpdatedAt"]["readSetting.readerFitMode"],
        stamp + 1
    );
    assert_eq!(stored["settingUpdatedAt"]["readSetting.other"], 5);
    assert_eq!(stored["syncSetting"]["secret"], "private");
    for bad in [
        json!({}),
        json!({"readMode":3}),
        json!({"readerFitMode":"fill"}),
        json!({"topBarPinned":"false"}),
        json!({"readMode":0,"secret":1}),
    ] {
        assert!(save("p:b", bad).is_err());
    }
    assert_eq!(sync_ops::global_settings(h)?, stored);
    storage::reset_for_test();
    let h = open()?;
    let global = rossi::preferences(h, "")?;
    assert_eq!(global["readMode"], 2);
    assert_eq!(global["doublePageMode"], true);
    assert_eq!(global["readerFitMode"], "contain");
    assert_eq!(global["readerPageOrderMode"], "name_desc");
    assert_eq!(global["slideshowIntervalMs"], 5000);
    for key in ["topBarPinned", "bottomBarPinned", "magnifierEnabled"] {
        assert_eq!(global[key], true);
    }
    for key in [
        "showBottomProgressBar",
        "pageInfoShowPage",
        "hoverRevealEnabled",
    ] {
        assert_eq!(global[key], false);
    }
    assert!(!global.to_string().contains("private"));
    let prefs = rossi::preferences(h, "p:b")?;
    assert_eq!(prefs["readMode"], 1);
    assert_eq!(prefs["doublePageMode"], false);
    assert_eq!(prefs["readerFitMode"], "contain");
    let row = reader::preference_get_by_key(h, "p:b")?.unwrap();
    assert_eq!(
        row["updatedAt"]
            .as_str()
            .and_then(breeze_core::db::row::iso_to_millis),
        Some(stamp + 1)
    );
    assert_eq!(
        serde_json::from_str::<Value>(row["overridesJson"].as_str().unwrap())?,
        json!({"readMode":1,"doublePageMode":false,"other":42})
    );
    storage::reset_for_test();
    Ok(())
}
