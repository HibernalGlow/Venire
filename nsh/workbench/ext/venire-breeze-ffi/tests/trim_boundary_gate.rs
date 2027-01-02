//! NSH-92 trimming boundary, zero-framework-pollution, and Facade contract gates.
//!
//! Enforces:
//! 1. `cargo tree` zero-pollution & QJS/WebDAV/S3 preservation for `venire-breeze-ffi`.
//! 2. `venire-breeze-native` featherweight `RTLD_LOCAL` isolation (`libc` + `nsh-core` only).
//! 3. Pure `core/*` crates carry zero UI framework / FFI bridge / legacy ObjectBox dependencies.
//! 4. `venire_breeze_dispatch_json` / `venire_breeze_free_string` C ABI and `BreezeFacade`
//!    command contract stay synchronized between `venire-breeze-native` and `venire-breeze-ffi`.

use std::ffi::{CStr, CString};
use std::path::{Path, PathBuf};
use std::process::Command;

use serde_json::{Value, json};
use venire_breeze_ffi::{venire_breeze_dispatch_json, venire_breeze_free_string};

fn repo_root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .ancestors()
        .nth(4)
        .expect("venire-breeze-ffi lives at nsh/workbench/ext/venire-breeze-ffi")
        .to_path_buf()
}

fn run_cargo_tree_normal(manifest_path: &Path) -> String {
    let cargo = std::env::var("CARGO").unwrap_or_else(|_| "cargo".to_owned());
    let output = Command::new(&cargo)
        .args([
            "tree",
            "--offline",
            "--manifest-path",
            manifest_path.to_str().expect("utf-8 manifest path"),
            "-e",
            "normal",
            "--prefix",
            "none",
        ])
        .output()
        .expect("failed to execute cargo tree");
    assert!(
        output.status.success(),
        "cargo tree failed for {}:\n{}",
        manifest_path.display(),
        String::from_utf8_lossy(&output.stderr)
    );
    String::from_utf8_lossy(&output.stdout).into_owned()
}

fn package_names(tree_stdout: &str) -> Vec<&str> {
    tree_stdout
        .lines()
        .filter_map(|line| line.split_whitespace().next())
        .collect()
}

#[test]
fn cargo_tree_gate_enforces_trimmed_breeze_ffi_boundaries() {
    let manifest = Path::new(env!("CARGO_MANIFEST_DIR")).join("Cargo.toml");
    let tree = run_cargo_tree_normal(&manifest);
    let pkgs = package_names(&tree);

    let forbidden = [
        "breeze-lmdb",
        "sevenz-rust",
        "rars",
        "breeze-server",
        "wulfperl",
        "flutter_rust_bridge",
        "ort",
        "axum",
        "windcore",
        "tar",
        "tokio-tar",
        "zip",
    ];
    let present_forbidden: Vec<&&str> = forbidden
        .iter()
        .filter(|name| pkgs.iter().any(|pkg| pkg == *name))
        .collect();
    assert!(
        present_forbidden.is_empty(),
        "forbidden crates leaked into venire-breeze-ffi dependency graph: {present_forbidden:?}"
    );

    let preserved = [
        "breeze-core",
        "rquickjs",
        "rquickjs-sys",
        "rquickjs_playground",
        "reqwest_dav",
        "rusqlite",
        "aes",
        "ctr",
        "hmac",
        "sha2",
        "serde-xml-rs",
        "ferrous-opencc",
        "venire_state_core",
        "freya_core",
    ];
    let missing_preserved: Vec<&&str> = preserved
        .iter()
        .filter(|name| !pkgs.iter().any(|pkg| pkg == *name))
        .collect();
    assert!(
        missing_preserved.is_empty(),
        "required QJS / WebDAV / S3 / SQLite crates missing from venire-breeze-ffi: {missing_preserved:?}"
    );
}

#[test]
fn cargo_tree_gate_enforces_native_featherweight_isolation() {
    let native_manifest = repo_root().join("nsh/workbench/ext/venire-breeze-native/Cargo.toml");
    let tree = run_cargo_tree_normal(&native_manifest);
    let pkgs = package_names(&tree);

    for forbidden in [
        "breeze-core",
        "rquickjs",
        "rquickjs-sys",
        "rquickjs_playground",
        "windcore",
        "breeze-lmdb",
        "wulfperl",
        "flutter_rust_bridge",
        "ort",
        "axum",
    ] {
        assert!(
            !pkgs.contains(&forbidden),
            "venire-breeze-native must stay RTLD_LOCAL-isolated and must not link `{forbidden}`"
        );
    }
    assert!(pkgs.contains(&"libc"), "venire-breeze-native must depend on libc");
    assert!(
        pkgs.contains(&"nsh-core"),
        "venire-breeze-native must depend on nsh-core"
    );
}

#[test]
fn pure_core_manifests_have_zero_framework_or_legacy_pollution() {
    let core_dir = repo_root().join("core");
    let forbidden_tokens = [
        "nsh-core",
        "flutter_rust_bridge",
        "uniffi",
        "windcore",
        "breeze-lmdb",
        "breeze-server",
        "sevenz-rust",
        "objc2-app-kit",
    ];

    let mut checked = 0usize;
    for entry in std::fs::read_dir(&core_dir).expect("read core/") {
        let entry = entry.expect("dir entry");
        let path = entry.path();
        if path.is_symlink() || !path.is_dir() {
            continue;
        }
        let manifest = path.join("Cargo.toml");
        if !manifest.is_file() {
            continue;
        }
        checked += 1;
        let content = std::fs::read_to_string(&manifest).expect("read core Cargo.toml");
        for token in forbidden_tokens {
            assert!(
                !content.contains(token),
                "pure core crate {} must not reference `{token}`",
                manifest.display()
            );
        }
    }
    assert!(
        checked >= 10,
        "expected at least 10 pure core/* crates, checked only {checked}"
    );
}

#[test]
fn c_abi_dispatch_contract_and_native_facade_commands_stay_in_sync() {
    let call_ffi = |method: &str, params: Value| -> Value {
        let c_method = CString::new(method).unwrap();
        let c_params = CString::new(params.to_string()).unwrap();
        let raw = unsafe { venire_breeze_dispatch_json(c_method.as_ptr(), c_params.as_ptr()) };
        assert!(!raw.is_null(), "C ABI returned null for method `{method}`");
        let text = unsafe { CStr::from_ptr(raw) }.to_string_lossy().into_owned();
        unsafe { venire_breeze_free_string(raw) };
        serde_json::from_str(&text).expect("C ABI response must be valid JSON")
    };

    let status = call_ffi("status", json!({}));
    assert_eq!(status["ok"], true);
    assert_eq!(status["data"]["available"], true);

    let webdav = call_ffi(
        "validate_cloud_sync",
        json!({
            "syncSetting": {
                "syncServiceType": "webdav",
                "webdavSetting": {
                    "host": "https://dav.example.com",
                    "username": "u",
                    "password": "p",
                    "path": "/breeze"
                }
            }
        }),
    );
    assert_eq!(webdav["ok"], true);
    assert_eq!(webdav["data"]["configured"], true);
    assert_eq!(webdav["data"]["service"], "webdav");

    let s3 = call_ffi(
        "validate_cloud_sync",
        json!({
            "syncSetting": {
                "syncServiceType": "s3",
                "s3Setting": {
                    "endpoint": "s3.example.com",
                    "accessKey": "ak",
                    "secretKey": "sk",
                    "bucket": "breeze",
                    "region": "us-east-1"
                }
            }
        }),
    );
    assert_eq!(s3["ok"], true);
    assert_eq!(s3["data"]["configured"], true);
    assert_eq!(s3["data"]["service"], "s3");

    let unknown = call_ffi("nonexistent_command", json!({}));
    assert_eq!(unknown["ok"], false);
    assert!(
        unknown["error"]
            .as_str()
            .unwrap_or_default()
            .contains("unsupported")
    );

    // Every command dispatched by venire-breeze-native must exist in venire-breeze-ffi.
    let ffi_lib = std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("src/lib.rs"))
        .expect("read venire-breeze-ffi/src/lib.rs");
    let expected_commands = [
        "status",
        "init_storage",
        "configure_network",
        "list_plugins",
        "install_plugin",
        "set_plugin_enabled",
        "reorder_plugins",
        "delete_plugin",
        "call_plugin",
        "cancel_task_group",
        "get_plugin_config",
        "set_plugin_config",
        "plugin_catalog",
        "refresh_updates",
        "aggregate_search",
        "bookshelf_query",
        "bookshelf_mutate",
        "resolve_picture_file",
        "validate_cloud_sync",
        "test_cloud_sync",
        "run_cloud_sync",
    ];
    for cmd in expected_commands {
        let arm = format!("\"{cmd}\" =>");
        assert!(
            ffi_lib.contains(&arm),
            "venire-breeze-ffi/src/lib.rs is missing dispatch arm for `{cmd}`"
        );
    }
}
