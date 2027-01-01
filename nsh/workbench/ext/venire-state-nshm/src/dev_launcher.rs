//! Desktop development launcher handshake. No file path or command comes from JS.
use nsh_core::prelude::*;
use std::path::{Path, PathBuf};

/// One-shot reload requests for a supervised Venire development session.
#[module]
pub struct DevLauncher;

#[module]
impl DevLauncher {
    /// Whether this host inherited a reload channel from the development launcher.
    pub fn available() -> bool {
        session_dir().is_some()
    }

    /// Arm exactly one relaunch. Only a successful request permits the UI to quit.
    pub async fn request_reload() -> bool {
        #[cfg(not(target_arch = "wasm32"))]
        if let Some(dir) = session_dir() {
            return blocking(move || arm(&dir)).await.unwrap_or(false);
        }
        false
    }
}

fn session_dir() -> Option<PathBuf> {
    let dir = PathBuf::from(std::env::var_os("VENIRE_NSH_RELOAD_DIR")?);
    dir.is_absolute().then_some(dir)
}

fn arm(dir: &Path) -> bool {
    std::fs::File::create_new(dir.join("reload")).is_ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_an_active_session_accepts_a_single_request() {
        let dir = std::env::temp_dir().join(format!("venire-reload-test-{}", std::process::id()));
        std::fs::create_dir(&dir).unwrap();
        assert!(arm(&dir));
        assert!(!arm(&dir));
        std::fs::remove_file(dir.join("reload")).unwrap();
        std::fs::remove_dir(&dir).unwrap();
        assert!(!arm(&dir));
    }
}
