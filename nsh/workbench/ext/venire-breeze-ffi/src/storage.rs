//! Storage initialization and SQLite v5 handle management for `venire-breeze-nshm`.
//!
//! Keeps comic tables isolated under `~/.freya/projects/rossi/database/breeze_db.sqlite3`
//! (schema v5, compatible with upstream Breeze / Rossi per ADR-0015 & ADR-0019).

use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

use anyhow::{Context, Result, anyhow};
use breeze_core::db::{schema, sql};
use breeze_core::qjs;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageState {
    pub db_handle: i64,
    pub db_path: PathBuf,
    pub cache_dir: PathBuf,
    pub downloads_dir: PathBuf,
}

static STORAGE: OnceLock<Mutex<Option<StorageState>>> = OnceLock::new();
static RUNTIME_INIT: OnceLock<()> = OnceLock::new();

fn cell() -> &'static Mutex<Option<StorageState>> {
    STORAGE.get_or_init(|| Mutex::new(None))
}

/// Ensures QuickJS host tools and built-in Rust routes are registered once per process.
pub fn ensure_qjs_host_initialized(app_version: Option<&str>) -> Result<()> {
    if let Some(version) = app_version.map(str::trim).filter(|s| !s.is_empty()) {
        qjs::set_bytecode_app_version(version.to_string());
    }
    if RUNTIME_INIT.get().is_none() {
        qjs::init_rust_functions()?;
        qjs::register_headless_host_tools()?;
        qjs::set_host_cache_gc_enabled(true);
        let _ = RUNTIME_INIT.set(());
    }
    Ok(())
}

/// Opens (or re-uses) the Rossi SQLite database at `db_path`, migrates to schema v5,
/// and records cache/download roots.
pub fn init_storage(
    db_path: PathBuf,
    cache_dir: PathBuf,
    downloads_dir: PathBuf,
    app_version: Option<&str>,
) -> Result<StorageState> {
    if let Some(parent) = db_path.parent() {
        std::fs::create_dir_all(parent)
            .with_context(|| format!("create db parent dir {}", parent.display()))?;
    }
    std::fs::create_dir_all(&cache_dir)
        .with_context(|| format!("create cache dir {}", cache_dir.display()))?;
    std::fs::create_dir_all(&downloads_dir)
        .with_context(|| format!("create downloads dir {}", downloads_dir.display()))?;

    let path_str = db_path
        .to_str()
        .ok_or_else(|| anyhow!("db path is not valid UTF-8"))?;
    let handle = sql::open(path_str)?;
    schema::ensure_schema(handle)?;
    ensure_qjs_host_initialized(app_version)?;

    let state = StorageState {
        db_handle: handle,
        db_path,
        cache_dir,
        downloads_dir,
    };
    let mut guard = cell().lock().unwrap_or_else(|e| e.into_inner());
    *guard = Some(state.clone());
    Ok(state)
}

pub fn current() -> Result<StorageState> {
    cell()
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .clone()
        .ok_or_else(|| anyhow!("venire-breeze-nshm storage is not initialized"))
}

pub fn handle() -> Result<i64> {
    Ok(current()?.db_handle)
}

pub fn default_root_dir() -> Result<PathBuf> {
    if let Some(root) = std::env::var_os("FREYA_HOME").filter(|s| !s.is_empty()) {
        return Ok(PathBuf::from(root).join("projects").join("rossi"));
    }
    let home = std::env::var_os("HOME")
        .or_else(|| std::env::var_os("USERPROFILE"))
        .ok_or_else(|| anyhow!("cannot resolve user home directory"))?;
    Ok(PathBuf::from(home)
        .join(".freya")
        .join("projects")
        .join("rossi"))
}

pub fn default_paths(base_dir: &Path) -> (PathBuf, PathBuf, PathBuf) {
    // Use the same v5 database as Rossi. Respect an existing standalone NSH
    // database when there is no upstream database, without moving either file.
    let upstream = base_dir.join("database").join("breeze_db.sqlite3");
    let previous = base_dir.join("breeze.sqlite");
    let database = if !upstream.exists() && previous.is_file() {
        previous
    } else {
        upstream
    };
    (
        database,
        base_dir.join("cache").join("images"),
        base_dir.join("downloads"),
    )
}

#[cfg(test)]
pub fn reset_for_test() {
    let mut guard = cell().lock().unwrap_or_else(|e| e.into_inner());
    if let Some(prev) = guard.take() {
        let _ = sql::close(prev.db_handle);
    }
}
