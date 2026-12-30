//! Desktop-only NSH native bridge for launching the external `HibernalGlow/quill`
//! process (Mode 2, `NSH-88`).
//!
//! Isolation guarantees:
//! - Top-level `[dependencies]` contains ONLY `nsh-core = "0.11.1"`.
//! - Zero `quill`, `tdlib`, `tdjson`, `openssl`, or `nsh-platform-macos` deps.
//! - Android / iOS / Web targets compile only a tiny stub returning `false`.
//! - Startup performs zero `dlopen` and zero network/TDLib initialization.
//! - TDLib `1.8.73` is NEVER bundled and Homebrew prefixes are NEVER searched;
//!   the host resolves `QUILL_TDJSON_PATH` or `~/.freya/shared/runtime/tdlib/1.8.73/libtdjson.dylib`
//!   and passes it explicitly to the spawned child process.

use nsh_core::prelude::*;

/// Desktop Quill launcher and runtime status probe (`NSH-88` Mode 2).
#[module]
pub struct QuillNative;

#[module]
impl QuillNative {
    /// True only on desktop hosts when both a Quill executable and TDLib `1.8.73`
    /// shared library are resolved. Performs filesystem checks only (no `dlopen`).
    pub fn available() -> bool {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::is_available()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            false
        }
    }

    /// Returns a redacted JSON status snapshot (never includes `api_hash`, phone, or codes).
    pub fn status_json() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::status_json()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            r#"{"ok":true,"available":false,"platformSupported":false,"tdlibVersion":"1.8.73","running":false,"quillPath":"","tdjsonPath":"","dataDir":"","credentialsConfigured":false}"#.to_owned()
        }
    }

    /// Resolved path to `libtdjson` (empty when missing). Never searches Homebrew.
    pub fn tdjson_path() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::resolve_tdjson_path()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            String::new()
        }
    }

    /// Resolved path to the Quill desktop executable (empty when missing).
    pub fn quill_path() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::resolve_quill_path()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            String::new()
        }
    }

    /// Isolated Venire data directory for Quill (`~/.freya/projects/quill`).
    pub fn data_dir() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::default_data_dir()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            String::new()
        }
    }

    /// Launches Quill in an isolated child process with explicit `QUILL_TDJSON_PATH`,
    /// `QUILL_DATA_ROOT`, and optional `deepLink` / `ipcSocket`.
    pub fn launch(options_json: String) -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::launch(&options_json)
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            let _ = options_json;
            r#"{"ok":false,"error":"Quill is supported on desktop hosts only"}"#.to_owned()
        }
    }

    /// Stops the child Quill process launched by this host, if running.
    pub fn stop() -> String {
        #[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
        {
            desktop::stop()
        }
        #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
        {
            r#"{"ok":false,"error":"Quill is supported on desktop hosts only"}"#.to_owned()
        }
    }
}

#[native_module("venire-quill-native")]
fn native(registry: &mut Registry) {
    registry.module::<QuillNative>();
}

#[cfg(any(target_os = "macos", target_os = "linux", target_os = "windows"))]
mod desktop {
    use std::path::{Path, PathBuf};
    use std::process::{Child, Command, Stdio};
    use std::sync::Mutex;

    use serde::{Deserialize, Serialize};

    pub const TDLIB_VERSION: &str = "1.8.73";

    static CHILD: Mutex<Option<Child>> = Mutex::new(None);
    static LAST_ERROR: Mutex<Option<String>> = Mutex::new(None);

    #[derive(Debug, Serialize)]
    #[serde(rename_all = "camelCase")]
    pub struct QuillStatus {
        pub ok: bool,
        pub available: bool,
        pub platform_supported: bool,
        pub tdlib_version: &'static str,
        pub running: bool,
        pub quill_path: String,
        pub tdjson_path: String,
        pub data_dir: String,
        pub credentials_configured: bool,
        #[serde(skip_serializing_if = "Option::is_none")]
        pub last_error: Option<String>,
    }

    #[derive(Debug, Default, Deserialize)]
    #[serde(rename_all = "camelCase")]
    pub struct LaunchOptions {
        #[serde(default)]
        pub deep_link: Option<String>,
        #[serde(default)]
        pub ipc_socket: Option<String>,
        #[serde(default)]
        pub data_dir: Option<String>,
    }

    #[derive(Debug, Serialize)]
    #[serde(rename_all = "camelCase")]
    struct LaunchResult {
        ok: bool,
        #[serde(skip_serializing_if = "Option::is_none")]
        pid: Option<u32>,
        #[serde(skip_serializing_if = "Option::is_none")]
        already_running: Option<bool>,
        #[serde(skip_serializing_if = "Option::is_none")]
        error: Option<String>,
    }

    pub fn tdjson_filename() -> &'static str {
        if cfg!(target_os = "macos") {
            "libtdjson.dylib"
        } else if cfg!(windows) {
            "tdjson.dll"
        } else {
            "libtdjson.so"
        }
    }

    pub fn freya_home() -> Option<PathBuf> {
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

    pub fn default_data_dir() -> Option<PathBuf> {
        freya_home().map(|h| h.join("projects").join("quill"))
    }

    /// Strict search order:
    /// 1. Explicit `QUILL_TDJSON_PATH` env override
    /// 2. Shared Freya runtime `~/.freya/shared/runtime/tdlib/1.8.73/<lib>`
    /// 3. Optional sibling dev build under `$VENIRE_ROOT/build/quill/`
    ///
    /// Homebrew prefixes (`/opt/homebrew`, `/usr/local`) are NEVER searched.
    pub fn tdjson_candidates(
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

    pub fn resolve_tdjson_path() -> Option<PathBuf> {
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

    pub fn resolve_quill_path() -> Option<PathBuf> {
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
                    .join(if cfg!(windows) { "quill.exe" } else { "quill" }),
            );
        }
        if let Ok(exe) = std::env::current_exe()
            && let Some(dir) = exe.parent()
        {
            candidates.push(dir.join(if cfg!(windows) { "quill.exe" } else { "quill" }));
        }
        // Standard local sibling checkout beside Venire (`../quill`).
        let bin_name = if cfg!(windows) { "quill.exe" } else { "quill" };
        candidates.push(PathBuf::from(format!("/Users/glow/Base/Code/Freya/quill/target/release/{bin_name}")));
        candidates.push(PathBuf::from(format!("/Users/glow/Base/Code/Freya/quill/target/debug/{bin_name}")));
        #[cfg(target_os = "macos")]
        {
            candidates.push(PathBuf::from("/Applications/Quill.app/Contents/MacOS/Quill"));
        }
        candidates.into_iter().find(|p| p.is_file())
    }

    /// Checks whether non-empty Telegram API credentials exist without reading or returning secrets.
    pub fn credentials_configured() -> bool {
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

    pub fn is_available() -> bool {
        resolve_quill_path().is_some() && resolve_tdjson_path().is_some()
    }

    pub fn status_json() -> String {
        let quill = resolve_quill_path();
        let tdjson = resolve_tdjson_path();
        let status = QuillStatus {
            ok: true,
            available: quill.is_some() && tdjson.is_some(),
            platform_supported: true,
            tdlib_version: TDLIB_VERSION,
            running: is_running(),
            quill_path: quill
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default(),
            tdjson_path: tdjson
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default(),
            data_dir: default_data_dir()
                .map(|p| p.to_string_lossy().into_owned())
                .unwrap_or_default(),
            credentials_configured: credentials_configured(),
            last_error: LAST_ERROR.lock().ok().and_then(|g| g.clone()),
        };
        serde_json::to_string(&status).unwrap_or_else(|_| r#"{"ok":false}"#.to_owned())
    }

    fn set_error(msg: String) -> String {
        if let Ok(mut guard) = LAST_ERROR.lock() {
            *guard = Some(msg.clone());
        }
        serde_json::to_string(&LaunchResult {
            ok: false,
            pid: None,
            already_running: None,
            error: Some(msg),
        })
        .unwrap_or_else(|_| r#"{"ok":false}"#.to_owned())
    }

    pub fn launch(options_json: &str) -> String {
        let opts: LaunchOptions = if options_json.trim().is_empty() {
            LaunchOptions::default()
        } else {
            match serde_json::from_str(options_json) {
                Ok(v) => v,
                Err(e) => return set_error(format!("invalid launch options: {e}")),
            }
        };

        if is_running() {
            return serde_json::to_string(&LaunchResult {
                ok: true,
                pid: CHILD.lock().ok().and_then(|g| g.as_ref().map(Child::id)),
                already_running: Some(true),
                error: None,
            })
            .unwrap_or_else(|_| r#"{"ok":true,"alreadyRunning":true}"#.to_owned());
        }

        let Some(quill_bin) = resolve_quill_path() else {
            return set_error("Quill executable not found (set QUILL_BIN or build HibernalGlow/quill)".to_owned());
        };
        let Some(tdjson) = resolve_tdjson_path() else {
            return set_error(format!(
                "TDLib {TDLIB_VERSION} ({}) not found (set QUILL_TDJSON_PATH or place at ~/.freya/shared/runtime/tdlib/{TDLIB_VERSION}/{})",
                tdjson_filename(),
                tdjson_filename(),
            ));
        };

        let data_dir = opts
            .data_dir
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
            // Reuses Quill's native `QUILL_DATA_ROOT` env var (enabled in `HibernalGlow/quill:venire`).
            cmd.env("QUILL_DATA_ROOT", dir);
        }
        if let Some(sock) = opts.ipc_socket.filter(|s| !s.trim().is_empty()) {
            cmd.env("VENIRE_QUILL_IPC_SOCKET", sock);
        }
        if let Some(link) = opts.deep_link.filter(|s| !s.trim().is_empty()) {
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
                serde_json::to_string(&LaunchResult {
                    ok: true,
                    pid: Some(pid),
                    already_running: Some(false),
                    error: None,
                })
                .unwrap_or_else(|_| r#"{"ok":true}"#.to_owned())
            }
            Err(e) => set_error(format!("failed to spawn {}: {e}", quill_bin.display())),
        }
    }

    pub fn stop() -> String {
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
        fn status_json_contains_no_secret_fields() {
            let raw = status_json();
            assert!(!raw.contains("apiHash"));
            assert!(!raw.contains("api_hash"));
            assert!(raw.contains("\"tdlibVersion\":\"1.8.73\""));
            assert!(raw.contains("\"platformSupported\":true"));
        }
    }
}
