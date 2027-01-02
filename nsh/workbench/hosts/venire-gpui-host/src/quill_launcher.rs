//! Standalone Mode 2 Quill launcher for GPUI hosts when `with-quill` is disabled.
//!
//! Replaces the old hard-coded `quill_stub` without pulling `nsh-platform-macos`,
//! `dlopen`, or a second GPUI runtime into the process. Resolves `libtdjson` (1.8.73)
//! and the Quill executable (preferring `~/.freya/shared/runtime/quill/quill` and
//! the sibling `HibernalGlow/quill` build before falling back to `/Applications/Quill.app`),
//! never searches Homebrew, and never exposes `api_hash`.

use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;

use nsh_core::element::Registry;
use nsh_core::prelude::*;
use serde_json::{Value, json};

pub const TDLIB_VERSION: &str = "1.8.73";

static CHILD: Mutex<Option<Child>> = Mutex::new(None);
static LAST_ERROR: Mutex<Option<String>> = Mutex::new(None);

/// Standalone desktop launcher module matching `venire-quill-native`'s API surface.
#[module]
pub struct QuillNative;

#[module]
impl QuillNative {
    pub fn native_view_available() -> bool {
        false
    }

    pub fn view_dylib_path() -> String {
        String::new()
    }

    pub fn available() -> bool {
        resolve_quill_path().is_some() && resolve_tdjson_path().is_some()
    }

    pub fn status_json() -> String {
        let quill = resolve_quill_path();
        let tdjson = resolve_tdjson_path();
        let data_dir = default_data_dir()
            .map(|p| p.to_string_lossy().into_owned())
            .unwrap_or_default();
        let mut payload = json!({
            "ok": true,
            "available": quill.is_some() && tdjson.is_some(),
            "nativeViewAvailable": false,
            "platformSupported": true,
            "tdlibVersion": TDLIB_VERSION,
            "running": is_running(),
            "quillPath": quill
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default(),
            "viewDylibPath": "",
            "tdjsonPath": tdjson
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default(),
            "dataDir": data_dir,
            "credentialsConfigured": credentials_configured(),
        });
        if let Some(err) = LAST_ERROR.lock().ok().and_then(|g| g.clone())
            && let Some(obj) = payload.as_object_mut()
        {
            obj.insert("lastError".to_owned(), Value::String(err));
        }
        serde_json::to_string(&payload).unwrap_or_else(|_| r#"{"ok":false}"#.to_owned())
    }

    pub fn tdjson_path() -> String {
        resolve_tdjson_path()
            .map(|p| p.to_string_lossy().into_owned())
            .unwrap_or_default()
    }

    pub fn quill_path() -> String {
        resolve_quill_path()
            .map(|p| p.to_string_lossy().into_owned())
            .unwrap_or_default()
    }

    pub fn data_dir() -> String {
        default_data_dir()
            .map(|p| p.to_string_lossy().into_owned())
            .unwrap_or_default()
    }

    pub fn launch(options_json: String) -> String {
        launch_impl(&options_json)
    }

    pub fn stop() -> String {
        stop_impl()
    }
}

pub fn registry() -> Registry {
    let mut reg = Registry::ui_set("venire-quill-native");
    reg.module::<QuillNative>();
    reg
}

fn tdjson_filename() -> &'static str {
    if cfg!(target_os = "macos") {
        "libtdjson.dylib"
    } else if cfg!(windows) {
        "tdjson.dll"
    } else {
        "libtdjson.so"
    }
}

fn freya_home() -> Option<PathBuf> {
    if let Some(env) = std::env::var_os("FREYA_HOME")
        && !env.is_empty()
    {
        return Some(PathBuf::from(env));
    }
    std::env::var_os("HOME")
        .or_else(|| std::env::var_os("USERPROFILE"))
        .filter(|v| !v.is_empty())
        .map(|h| PathBuf::from(h).join(".freya"))
}

fn default_data_dir() -> Option<PathBuf> {
    let custom = std::env::var_os("QUILL_DATA_ROOT")
        .filter(|path| !path.is_empty())
        .map(PathBuf::from);
    #[cfg(target_os = "macos")]
    {
        custom
            .or_else(|| freya_home().map(|base| base.join("projects").join("quill")))
            .filter(|path| path.is_absolute())
    }
    #[cfg(not(target_os = "macos"))]
    {
        custom.or_else(|| freya_home().map(|h| h.join("projects").join("quill")))
    }
}

fn tdjson_candidates(
    env_override: Option<PathBuf>,
    freya: Option<&Path>,
    venire_root: Option<&Path>,
) -> Vec<PathBuf> {
    let mut out = Vec::new();
    if let Some(path) = env_override {
        out.push(path);
    }
    if let Some(home) = freya {
        out.push(
            home.join("shared")
                .join("runtime")
                .join("tdlib")
                .join(TDLIB_VERSION)
                .join(tdjson_filename()),
        );
    }
    if let Some(root) = venire_root {
        out.push(root.join("build").join("quill").join(tdjson_filename()));
    }
    out
}

fn resolve_tdjson_path() -> Option<PathBuf> {
    let env_override = std::env::var_os("QUILL_TDJSON_PATH")
        .filter(|v| !v.is_empty())
        .map(PathBuf::from);
    let freya = freya_home();
    let venire_root = std::env::var_os("VENIRE_ROOT")
        .filter(|v| !v.is_empty())
        .map(PathBuf::from);
    tdjson_candidates(env_override, freya.as_deref(), venire_root.as_deref())
        .into_iter()
        .find(|p| p.is_file())
}

fn resolve_quill_path() -> Option<PathBuf> {
    let bin_name = if cfg!(windows) { "quill.exe" } else { "quill" };
    let mut candidates = Vec::new();
    if let Some(env) = std::env::var_os("QUILL_BIN")
        && !env.is_empty()
    {
        candidates.push(PathBuf::from(env));
    }
    if let Some(freya) = freya_home() {
        candidates.push(
            freya
                .join("shared")
                .join("runtime")
                .join("quill")
                .join(bin_name),
        );
    }
    if let Ok(exe) = std::env::current_exe()
        && let Some(dir) = exe.parent()
    {
        candidates.push(dir.join(bin_name));
    }
    #[cfg(all(target_os = "macos", debug_assertions))]
    if let Some(workbench) = Path::new(env!("CARGO_MANIFEST_DIR")).ancestors().nth(2) {
        candidates.push(workbench.join("target/debug").join(bin_name));
    }
    candidates.push(PathBuf::from(format!(
        "/Users/glow/Base/Code/Freya/quill/target/release/{bin_name}"
    )));
    candidates.push(PathBuf::from(format!(
        "/Users/glow/Base/Code/Freya/quill/target/debug/{bin_name}"
    )));
    #[cfg(target_os = "macos")]
    {
        candidates.push(PathBuf::from("/Applications/Quill.app/Contents/MacOS/Quill"));
    }
    candidates.into_iter().find(|p| p.is_file())
}

fn credentials_configured() -> bool {
    let has = |k: &str| std::env::var_os(k).is_some_and(|v| !v.is_empty());
    (has("TELEGRAM_API_ID") || has("QUILL_API_ID"))
        && (has("TELEGRAM_API_HASH") || has("QUILL_API_HASH"))
}

fn is_running() -> bool {
    let Ok(mut guard) = CHILD.lock() else {
        return false;
    };
    let Some(child) = guard.as_mut() else {
        return false;
    };
    match child.try_wait() {
        Ok(None) => true,
        _ => {
            *guard = None;
            false
        }
    }
}

fn set_error(msg: String) -> String {
    if let Ok(mut guard) = LAST_ERROR.lock() {
        *guard = Some(msg.clone());
    }
    serde_json::to_string(&json!({ "ok": false, "error": msg }))
        .unwrap_or_else(|_| r#"{"ok":false}"#.to_owned())
}

fn launch_impl(options_json: &str) -> String {
    let opts: Value = if options_json.trim().is_empty() {
        json!({})
    } else {
        match serde_json::from_str(options_json) {
            Ok(v) => v,
            Err(e) => return set_error(format!("invalid launch options: {e}")),
        }
    };

    if is_running() {
        let pid = CHILD.lock().ok().and_then(|g| g.as_ref().map(Child::id));
        return serde_json::to_string(&json!({
            "ok": true,
            "pid": pid,
            "alreadyRunning": true,
        }))
        .unwrap_or_else(|_| r#"{"ok":true,"alreadyRunning":true}"#.to_owned());
    }

    let Some(quill_bin) = resolve_quill_path() else {
        return set_error(
            "Quill executable not found (set QUILL_BIN or place at ~/.freya/shared/runtime/quill/quill)"
                .to_owned(),
        );
    };
    let Some(tdjson) = resolve_tdjson_path() else {
        return set_error(format!(
            "TDLib {TDLIB_VERSION} ({}) not found (set QUILL_TDJSON_PATH or place at ~/.freya/shared/runtime/tdlib/{TDLIB_VERSION}/{})",
            tdjson_filename(),
            tdjson_filename(),
        ));
    };

    let data_dir = opts
        .get("dataDir")
        .and_then(Value::as_str)
        .filter(|s| !s.trim().is_empty())
        .map(PathBuf::from)
        .or_else(default_data_dir);

    let mut cmd = Command::new(&quill_bin);
    cmd.env("QUILL_TDJSON_PATH", &tdjson)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());

    if let Some(dir) = &data_dir {
        let _ = std::fs::create_dir_all(dir);
        cmd.env("QUILL_DATA_ROOT", dir);
    }
    if let Some(sock) = opts
        .get("ipcSocket")
        .and_then(Value::as_str)
        .filter(|s| !s.trim().is_empty())
    {
        cmd.env("VENIRE_QUILL_IPC_SOCKET", sock);
    }
    if let Some(link) = opts
        .get("deepLink")
        .and_then(Value::as_str)
        .filter(|s| !s.trim().is_empty())
    {
        cmd.arg(link);
    }

    match cmd.spawn() {
        Ok(child) => {
            let pid = child.id();
            if let Ok(mut guard) = LAST_ERROR.lock() {
                *guard = None;
            }
            if let Ok(mut guard) = CHILD.lock() {
                *guard = Some(child);
            }
            serde_json::to_string(&json!({
                "ok": true,
                "pid": pid,
                "alreadyRunning": false,
            }))
            .unwrap_or_else(|_| r#"{"ok":true}"#.to_owned())
        }
        Err(e) => set_error(format!("failed to spawn {}: {e}", quill_bin.display())),
    }
}

fn stop_impl() -> String {
    let Ok(mut guard) = CHILD.lock() else {
        return r#"{"ok":false,"error":"lock poisoned"}"#.to_owned();
    };
    let Some(mut child) = guard.take() else {
        return r#"{"ok":true,"stopped":false}"#.to_owned();
    };
    match child.kill() {
        Ok(()) => {
            let _ = child.wait();
            r#"{"ok":true,"stopped":true}"#.to_owned()
        }
        Err(e) => set_error(format!("failed to stop Quill: {e}")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tdjson_candidates_prefer_env_then_freya_and_never_homebrew() {
        let env_path = PathBuf::from("/custom/libtdjson.dylib");
        let freya = Path::new("/Users/tester/.freya");
        let root = Path::new("/repo/Venire");
        let list = tdjson_candidates(Some(env_path.clone()), Some(freya), Some(root));
        assert_eq!(list[0], env_path);
        assert_eq!(
            list[1],
            PathBuf::from("/Users/tester/.freya/shared/runtime/tdlib/1.8.73")
                .join(tdjson_filename())
        );
        assert_eq!(
            list[2],
            PathBuf::from("/repo/Venire/build/quill").join(tdjson_filename())
        );
        for p in list {
            let s = p.to_string_lossy();
            assert!(!s.contains("homebrew"), "must never search Homebrew: {s}");
            assert!(!s.starts_with("/usr/local"), "must never search /usr/local: {s}");
        }
    }

    #[test]
    fn status_json_contains_no_secret_fields_and_keeps_native_view_false() {
        let raw = QuillNative::status_json();
        assert!(!raw.contains("apiHash"));
        assert!(!raw.contains("api_hash"));
        assert!(raw.contains("\"tdlibVersion\":\"1.8.73\""));
        assert!(raw.contains("\"platformSupported\":true"));
        assert!(raw.contains("\"nativeViewAvailable\":false"));
        assert!(!QuillNative::native_view_available());
    }
}
