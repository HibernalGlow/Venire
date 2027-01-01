//! Run against the real dynamic backend. A subprocess is necessary because the
//! backend initializes its database once and other tests may run concurrently.
use super::*;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::path::Path;
use std::process::Command;
use std::thread;

#[test]
fn transfer_archive_and_redownload() {
    let test = "download_center::tests::transfer_archive_and_redownload";
    if std::env::var_os("VENIRE_DOWNLOAD_TEST_CHILD").is_none() {
        let home = std::env::temp_dir().join(format!("venire-download-{}", std::process::id()));
        std::fs::create_dir(&home).unwrap();
        let status = Command::new(std::env::current_exe().unwrap())
            .args(["--exact", test, "--nocapture"])
            .env("VENIRE_DOWNLOAD_TEST_CHILD", "1")
            .env("HOME", &home)
            .env("FREYA_HOME", home.join(".freya"))
            .env("PTILO_RUST_DB_PATH", home.join("test.db"))
            .env("PTILO_FREYA_DISABLE", "1")
            .env("NO_PROXY", "127.0.0.1,localhost")
            .current_dir(&home)
            .status()
            .unwrap();
        std::fs::remove_dir_all(home).unwrap();
        assert!(status.success());
        return;
    }
    let home = std::env::current_dir().unwrap().canonicalize().unwrap();
    let directory = rpc("download.default_dir", json!({})).unwrap();
    assert!(
        Path::new(field(&directory, "path")).starts_with(&home)
            || Path::new(field(&directory, "path")).starts_with(std::env::var_os("HOME").unwrap())
    );
    let server = TcpListener::bind("127.0.0.1:0").unwrap();
    let url = format!("http://{}/original.jpg", server.local_addr().unwrap());
    let (tx, rx) = std::sync::mpsc::channel();
    thread::spawn(move || {
        let mut delayed = false;
        for mut socket in server.incoming().flatten() {
            let mut buffer = [0u8; 4096];
            let Ok(n) = socket.read(&mut buffer) else {
                continue;
            };
            if !delayed && buffer[..n].starts_with(b"GET /slow.jpg") {
                delayed = true;
                tx.send(()).unwrap();
                thread::sleep(Duration::from_millis(800));
            }
            let _ = socket.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 6\r\nContent-Type: image/jpeg\r\nConnection: close\r\n\r\n");
            if !buffer[..n].starts_with(b"HEAD ") {
                let _ = socket.write_all(b"sample");
            }
        }
    });
    let request = json!({"op":"submit","sourceId":"fixture","nativeId":"12","display":"Fixture","title":"Test",
        "files":[{"url":url}]});
    let page =
        |tab: &str| handle(json!({"op":"page","query":{"tab":tab,"source":"fixture"}})).unwrap();
    assert_eq!(handle(request).unwrap()["count"], 1);
    let task = &page("completed")["items"][0];
    assert_eq!(task["taskId"], "fixture:12");
    let file = Path::new(field(task, "outputPath"));
    assert!(file.canonicalize().unwrap().starts_with(&home));
    assert_eq!(std::fs::read(file).unwrap(), b"sample");
    assert_eq!(
        trash_target("fixture:12", file.to_str().unwrap()).unwrap()["path"],
        json!(file)
    );
    assert!(trash_target("fixture:12", home.to_str().unwrap()).is_err());
    assert!(trash_target("rossi:1", file.to_str().unwrap()).is_err());
    handle(json!({"op":"clearCompleted","query":{"source":"other"}})).unwrap();
    assert_eq!(page("all")["all"], 1);
    handle(json!({"op":"clearCompleted","query":{"source":"fixture"}})).unwrap();
    assert_eq!(page("all")["all"], 0);
    assert!(file.is_file());
    assert_eq!(page("history")["items"][0]["fileExists"], true);
    std::fs::remove_file(file).unwrap();
    assert_eq!(page("history")["missing"], 1);
    handle(json!({"op":"redownload","id":"fixture:12"})).unwrap();
    assert_eq!(std::fs::read(file).unwrap(), b"sample");
    assert_eq!(page("history")["items"][0]["downloadCount"], 2);
    handle(json!({"op":"clearHistory","query":{"tab":"history","source":"fixture"}})).unwrap();
    assert_eq!(page("history")["history"], 0);
    assert!(file.is_file());

    let slow = json!({"op":"submit","sourceId":"fixture","nativeId":"slow","title":"Slow",
        "files":[{"url":url.replace("original.jpg","slow.jpg")}]});
    let worker = thread::spawn(move || handle(slow));
    rx.recv_timeout(Duration::from_secs(5)).unwrap();
    handle(json!({"op":"pause","id":"fixture:slow"})).unwrap();
    assert!(worker.join().unwrap().is_err());
    assert_eq!(page("active")["paused"], 1);
    handle(json!({"op":"resume","id":"fixture:slow"})).unwrap();
    assert_eq!(page("active")["active"], 0);
    assert_eq!(page("completed")["completed"], 2);

    let target = home.join("visible");
    std::fs::create_dir_all(&target).unwrap();
    let roots = rpc(
        "download.roots.register",
        json!({
            "rootId":"visible","kind":"fsPath","location":target,"setActive":true
        }),
    )
    .unwrap();
    assert!(
        roots["registry"]["roots"]
            .as_array()
            .unwrap()
            .iter()
            .any(|r| r["location"] == json!(target) && r["isActive"] == true)
    );
    let source = file.parent().unwrap();
    std::fs::write(source.join("unrelated.jpg"), b"unrelated").unwrap();
    let options =
        json!({"targetRootId":"visible","sourceDir":source,"deleteSourceAfterVerify":false});
    let plan = rpc("download.migration.plan", options.clone()).unwrap();
    assert!(plan["plan"]["fileCount"].as_u64().unwrap() >= 1);
    let report = rpc("download.migration.execute", options).unwrap();
    assert_eq!(report["report"]["completed"], true);
    assert_eq!(std::fs::read(file).unwrap(), b"sample");
    assert_eq!(
        std::fs::read(target.join(file.file_name().unwrap())).unwrap(),
        b"sample"
    );
    assert!(!target.join("unrelated.jpg").exists());

    if std::env::var_os("VENIRE_BREEZE_FFI_LIB").is_some() {
        let init = venire_breeze_native::BreezeFacade::init_storage(
            json!({"baseDir":home.join("rossi")}).to_string(),
        );
        let init: Value = serde_json::from_str(&init).unwrap();
        assert_eq!(init["ok"], true);
        let offline =
            handle(json!({"op":"page","query":{"source":"rossi"},"breeze":true,"ptilo":false}))
                .unwrap();
        assert_eq!(offline["all"], 0);
        let merged = handle(json!({"op":"page","query":{},"breeze":true,"ptilo":true})).unwrap();
        assert_eq!(merged["all"], 2);
    }
    let result = rpc(
        "download.novels",
        json!({
            "items":[{"id":"12","title":"First","content":"First line"},
            {"id":"9","title":"Second","content":"Next line"}],
            "mode":"merge","format":"epub","bookTitle":"Sample","outputDir":home.join("books")
        }),
    )
    .unwrap();
    assert_eq!(result["completedCount"], 2);
    let book = Path::new(field(&result, "outputPath"));
    assert!(book.starts_with(home.join("books")));
    assert!(std::fs::read(book).unwrap().starts_with(b"PK"));
    let batch = json!({"op":"submit","sourceId":"gallery","nativeId":"alpha:5","display":"Gallery",
        "files":[{"url":url},{"url":url.replace("original.jpg","second.png")},{"url":url.replace("original.jpg","movie.mp4"),"video":true}]});
    assert_eq!(handle(batch.clone()).unwrap()["count"], 3);
    assert_eq!(handle(batch).unwrap()["count"], 3);
    let gallery =
        handle(json!({"op":"page","query":{"source":"gallery","tab":"completed"}})).unwrap();
    assert_eq!(gallery["matched"], 3);
    let paths: HashSet<_> = gallery["items"]
        .as_array()
        .unwrap()
        .iter()
        .map(|item| field(item, "outputPath"))
        .collect();
    assert_eq!(paths.len(), 3);
    assert!(paths.iter().all(|p| Path::new(p).is_file()));
}

#[test]
fn archived_chapter_visible_on_first_page_and_local_day() {
    // Run with the matching Breeze library. Keep both singleton databases in
    // a dedicated subprocess and never reuse the developer's download store.
    if std::env::var_os("VENIRE_BREEZE_FFI_LIB").is_none() {
        return;
    }
    if std::env::var_os("VENIRE_ARCHIVE_TEST_CHILD").is_none() {
        let home = std::env::temp_dir().join(format!("venire-archive-{}", std::process::id()));
        std::fs::create_dir(&home).unwrap();
        let status = Command::new(std::env::current_exe().unwrap())
            .args([
                "--exact",
                "download_center::tests::archived_chapter_visible_on_first_page_and_local_day",
                "--nocapture",
            ])
            .env("VENIRE_ARCHIVE_TEST_CHILD", "1")
            .env("HOME", &home)
            .env("FREYA_HOME", home.join(".freya"))
            .env("PTILO_RUST_DB_PATH", home.join("test.db"))
            .env("PTILO_FREYA_DISABLE", "1")
            .current_dir(&home)
            .status()
            .unwrap();
        std::fs::remove_dir_all(home).unwrap();
        assert!(status.success());
        return;
    }

    let home = std::env::current_dir().unwrap().canonicalize().unwrap();
    let init = venire_breeze_native::BreezeFacade::init_storage(
        json!({"baseDir":home.join("rossi")}).to_string(),
    );
    let init: Value = serde_json::from_str(&init).unwrap();
    assert_eq!(init["ok"], true);
    for i in 0..=center::PAGE {
        let book = json!({"uniqueKey":format!("site:{i}"),"source":"site","comicId":i.to_string(),
            "title":"Offline","description":"","storageRoot":"","cover":{},"creator":{},
            "titleMeta":[],"metadata":[],"detailJson":{},"downloadedAt":if i == center::PAGE {1798741526843_i64} else {1798655126843_i64},
            "chapters":[{"id":"ep-1","name":"One","images":[{"path":"1.jpg"}]}]});
        breeze("downloads.put", book).unwrap();
    }
    let page = |order| {
        handle(json!({"op":"page","query":{"tab":"completed","oldestFirst":order},"breeze":true,"ptilo":true})).unwrap()
    };
    let newest = page(false);
    assert_eq!(newest["pages"], 2);
    let row = &newest["items"][0];
    assert_eq!(row["nativeId"], center::PAGE.to_string());
    assert_eq!(row["updatedAt"], 1798741526843_i64);
    assert_eq!(row["chapterId"], "ep-1");
    assert_eq!(page(true)["items"][0]["updatedAt"], 1798655126843_i64);

    let out = crate::timeline_facade::build_sections_impl(
        &json!([{"id":row["taskId"], "ingestedAtMs":row["updatedAt"].as_i64().unwrap() + 8*3600_000}]).to_string(),
        r#"{"enabled":true,"axis":"ingestedAt","granularity":"day","order":"descending","intraSort":"preserveOrder"}"#,
        0., 0.,
    );
    let timeline: Value = serde_json::from_str(&out).unwrap();
    assert_eq!(timeline["data"][0]["bucketKey"], "day:2027-01-01");
    assert_eq!(timeline["data"][0]["itemIds"][0], row["taskId"]);
}
