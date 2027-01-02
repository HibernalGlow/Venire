//! End-to-end test against the isolated Breeze dylib. See venire-dev for build commands.
use serde_json::{Value, json};
use std::time::{Duration, Instant};
use venire_state_nshm::StateFacade;

fn parse(raw: String) -> Value {
    serde_json::from_str(&raw).unwrap()
}

fn breeze(method: &str, params: Value) -> Value {
    let frame = parse(venire_breeze_native::dispatch_json_sync(
        method,
        &params.to_string(),
    ));
    assert_eq!(frame["ok"], true, "{method}: {frame}");
    frame["data"].clone()
}

fn run(payload: Value, phase: &str, expected: &str) -> Value {
    let result = parse(StateFacade::dispatch(
        json!({"domain":"rossi_sync_config","payload":payload}).to_string(),
    ));
    assert_eq!(result["ok"], true, "{result}");
    assert_eq!(result["effects"].as_array().unwrap().len(), 1);
    let deadline = Instant::now() + Duration::from_secs(10);
    loop {
        let state = parse(StateFacade::get_view_model());
        let status = &state["data"]["rossi_sync_config"][phase];
        if status == "succeeded" || status == "failed" {
            assert_eq!(status, expected, "{state}");
            return state["data"].clone();
        }
        assert!(Instant::now() < deadline, "timeout: {state}");
        std::thread::sleep(Duration::from_millis(5));
    }
}

#[test]
#[ignore = "requires a locally built VENIRE_BREEZE_FFI_LIB"]
fn real_worker_round_trip_in_isolated_storage() {
    let dir = tempfile::tempdir().unwrap();
    let init = breeze("init_storage", json!({"baseDir":dir.path()}));
    assert!(std::path::Path::new(init["dbPath"].as_str().unwrap()).starts_with(dir.path()));
    let path = dir.path().join("backup.zip");
    let save = |id: &str| {
        breeze(
            "bookshelf_mutate",
            json!({"op":"favorites.put","payload":{
                "uniqueKey":format!("demo:{id}"),"source":"demo","comicId":id,"title":"Test",
                "description":"","deleted":false,"schemaVersion":1,"cover":{},"creator":{},"titleMeta":{},"metadata":{}
            }}),
        )
    };
    let list = || {
        breeze(
            "bookshelf_query",
            json!({"op":"favorites.list","params":{}}),
        )
    };
    // Empty store has no cloud provider. Breeze rejects this before any network request.
    let failed = run(
        json!({"op":"trigger_cloud_sync","mode":"auto"}),
        "sync_phase",
        "failed",
    );
    assert_eq!(failed["last_host_error"], "rossi_sync_failed");
    save("1");
    let queue = || {
        breeze(
            "bookshelf_query",
            json!({"op":"download_tasks.list","params":{}}),
        )
    };
    breeze(
        "bookshelf_mutate",
        json!({"op":"download_tasks.put","payload":{
            "isDownloading":false,"comicId":"local","comicName":"Test","isCompleted":false,
            "status":"paused","dbTaskInfoStr":"{}"
        }}),
    );
    let local = queue();
    assert_eq!(local.as_array().unwrap().len(), 1);
    let mut partial = breeze("rossi_backup_export", json!({}));
    assert_eq!(partial["downloadTask"], json!([]));
    partial
        .as_object_mut()
        .unwrap()
        .remove("unifiedComicFavorite");
    let rejected = parse(venire_breeze_native::dispatch_json_sync(
        "rossi_backup_restore",
        &partial.to_string(),
    ));
    assert_eq!(rejected["ok"], false);
    assert_eq!(list().as_array().unwrap().len(), 1);
    let export = json!({"op":"request_backup_export","destination_path":path});
    let saved = run(export.clone(), "backup_phase", "succeeded");
    assert_eq!(saved["last_host_error"], Value::Null);
    assert!(path.is_file());
    save("2");
    assert_eq!(list().as_array().unwrap().len(), 2);
    let duplicate = run(export, "backup_phase", "failed");
    assert_eq!(duplicate["last_host_error"], "backup_write_failed");
    let restore = json!({"op":"request_backup_restore","archive_path":path});
    run(restore.clone(), "backup_phase", "succeeded");
    assert_eq!(list().as_array().unwrap().len(), 1);
    assert_eq!(list()[0]["uniqueKey"], "demo:1");
    assert_eq!(queue(), local);
    std::fs::write(&path, b"invalid").unwrap();
    run(restore, "backup_phase", "failed");
    assert_eq!(list().as_array().unwrap().len(), 1);
}
