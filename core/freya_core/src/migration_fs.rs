use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

use rusqlite::{Connection, OpenFlags, backup::Backup};
use serde_json::{Map, Number, Value};

use crate::{
    FreyaError, FreyaLayout,
    manifest::{now_epoch_millis, write_bytes_atomic},
    probe::{SqliteJournalStrategy, apply_sqlite_journal_pragmas},
    sha256::sha256_file,
};

pub(crate) fn unique_token(project: &str) -> String {
    format!("{project}-{}-{}", std::process::id(), now_epoch_millis())
}

/// Opens source SQLite read-only (`SQLITE_OPEN_READ_ONLY`) and copies a consistent
/// committed snapshot (including WAL) into `dst` via SQLite Backup API.
pub(crate) fn backup_sqlite_readonly(
    src: &Path,
    dst: &Path,
    target_strategy: SqliteJournalStrategy,
) -> Result<(), FreyaError> {
    if src.is_symlink() || !src.is_file() {
        return Err(FreyaError::DatabaseIntegrityFailed(format!(
            "missing or invalid source SQLite file: {}",
            src.display()
        )));
    }
    if let Some(parent) = dst.parent() {
        fs::create_dir_all(parent)?;
    }

    let src_conn = Connection::open_with_flags(
        src,
        OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
    )?;
    let mut dst_conn = Connection::open(dst)?;
    {
        let backup = Backup::new(&src_conn, &mut dst_conn)?;
        backup.run_to_completion(256, std::time::Duration::from_millis(5), None)?;
    }
    verify_sqlite_integrity(&dst_conn, dst)?;
    if target_strategy == SqliteJournalStrategy::Wal {
        let _ = dst_conn.execute_batch("PRAGMA wal_checkpoint(TRUNCATE);");
    } else {
        let _ = apply_sqlite_journal_pragmas(&dst_conn)?;
    }
    Ok(())
}

pub(crate) fn verify_sqlite_integrity(conn: &Connection, path: &Path) -> Result<(), FreyaError> {
    let status: String = conn.query_row("PRAGMA integrity_check;", [], |row| row.get(0))?;
    if status != "ok" {
        return Err(FreyaError::DatabaseIntegrityFailed(format!(
            "{}: integrity_check returned '{status}'",
            path.display()
        )));
    }
    let mut fk_stmt = conn.prepare("PRAGMA foreign_key_check;")?;
    if fk_stmt.exists([])? {
        return Err(FreyaError::DatabaseIntegrityFailed(format!(
            "{}: foreign_key_check failed",
            path.display()
        )));
    }
    Ok(())
}

pub(crate) fn should_skip_relative(rel_posix: &str, name: &str) -> bool {
    if name.ends_with("-shm")
        || name.ends_with("-wal")
        || name.ends_with(".lck")
        || name.ends_with(".lock")
        || name.ends_with(".log")
        || name.ends_with(".tmp")
    {
        return true;
    }
    matches!(
        rel_posix,
        "db/breeze_db/lock.mdb"
            | "files/mt_bench_models"
            | "image_cache"
            | "cache"
            | "crash-reports"
    )
}

/// Recursively copies files under `src_dir` to `dst_dir`, refusing symlinks and verifying SHA-256.
pub(crate) fn copy_tree_verified(
    src_dir: &Path,
    dst_dir: &Path,
    skip_predicate: &dyn Fn(&str, &str) -> bool,
) -> Result<BTreeMap<String, String>, FreyaError> {
    let mut digests = BTreeMap::new();
    if !src_dir.exists() {
        return Ok(digests);
    }
    if src_dir.is_symlink() || !src_dir.is_dir() {
        return Err(FreyaError::InvalidManifest(format!(
            "unsupported source directory: {}",
            src_dir.display()
        )));
    }
    copy_dir_recursive(src_dir, src_dir, dst_dir, skip_predicate, &mut digests)?;
    Ok(digests)
}

fn copy_dir_recursive(
    root: &Path,
    current: &Path,
    dst_root: &Path,
    skip_predicate: &dyn Fn(&str, &str) -> bool,
    digests: &mut BTreeMap<String, String>,
) -> Result<(), FreyaError> {
    let mut entries: Vec<PathBuf> = fs::read_dir(current)?
        .filter_map(|e| e.ok().map(|entry| entry.path()))
        .collect();
    entries.sort();

    for path in entries {
        let name = path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or_default()
            .to_string();
        let rel = path
            .strip_prefix(root)
            .unwrap_or(&path)
            .to_string_lossy()
            .replace('\\', "/");
        if skip_predicate(&rel, &name) {
            continue;
        }
        let meta = fs::symlink_metadata(&path)?;
        let ft = meta.file_type();
        if ft.is_symlink() {
            return Err(FreyaError::InvalidManifest(format!(
                "refusing symlink during migration: {}",
                path.display()
            )));
        }
        if ft.is_dir() {
            let target_sub = dst_root.join(path.strip_prefix(root).unwrap_or(&path));
            fs::create_dir_all(&target_sub)?;
            copy_dir_recursive(root, &path, dst_root, skip_predicate, digests)?;
        } else if ft.is_file() {
            let expected = sha256_file(&path)?;
            let target = dst_root.join(path.strip_prefix(root).unwrap_or(&path));
            if let Some(parent) = target.parent() {
                fs::create_dir_all(parent)?;
            }
            fs::copy(&path, &target)?;
            let actual = sha256_file(&target)?;
            if actual != expected {
                return Err(FreyaError::Io(std::io::Error::other(format!(
                    "SHA-256 verification failed copying {}",
                    path.display()
                ))));
            }
            digests.insert(rel, actual);
        }
    }
    Ok(())
}

/// Copies a single file verified by SHA-256.
pub(crate) fn copy_file_verified(src: &Path, dst: &Path) -> Result<String, FreyaError> {
    if src.is_symlink() || !src.is_file() {
        return Err(FreyaError::InvalidManifest(format!(
            "refusing non-regular file {}",
            src.display()
        )));
    }
    let expected = sha256_file(src)?;
    if let Some(parent) = dst.parent() {
        fs::create_dir_all(parent)?;
    }
    fs::copy(src, dst)?;
    let actual = sha256_file(dst)?;
    if actual != expected {
        return Err(FreyaError::Io(std::io::Error::other(format!(
            "SHA-256 verification failed copying {}",
            src.display()
        ))));
    }
    Ok(actual)
}

/// Converts legacy Android FreyaStoreProvider typed JSON `{"t": "Double", "v": 0}`
/// or flat JSON entries into canonical flat JSON preserving Dart double fidelity (`0.0`).
pub(crate) fn migrate_prefs_json(src: &Path, dst: &Path) -> Result<(), FreyaError> {
    let raw = fs::read_to_string(src)?;
    let parsed: Value = serde_json::from_str(&raw)?;
    let Some(obj) = parsed.as_object() else {
        return Err(FreyaError::InvalidManifest(format!(
            "prefs.json root is not an object: {}",
            src.display()
        )));
    };
    let mut out = Map::new();
    for (key, value) in obj {
        if let Some(inner) = value.as_object()
            && let (Some(t), Some(v)) = (inner.get("t").and_then(Value::as_str), inner.get("v"))
        {
            match t {
                "Double" => {
                    if let Some(f) = v.as_f64().and_then(Number::from_f64) {
                        out.insert(key.clone(), Value::Number(f));
                    }
                }
                "Int" => {
                    if let Some(i) = v.as_i64() {
                        out.insert(key.clone(), Value::Number(Number::from(i)));
                    }
                }
                "Bool" => {
                    if let Some(b) = v.as_bool() {
                        out.insert(key.clone(), Value::Bool(b));
                    }
                }
                "String" => {
                    out.insert(
                        key.clone(),
                        Value::String(
                            v.as_str()
                                .map(str::to_string)
                                .unwrap_or_else(|| v.to_string()),
                        ),
                    );
                }
                "StringList" => {
                    if let Some(arr) = v.as_array() {
                        let list = arr
                            .iter()
                            .map(|item| {
                                Value::String(
                                    item.as_str()
                                        .map(str::to_string)
                                        .unwrap_or_else(|| item.to_string()),
                                )
                            })
                            .collect();
                        out.insert(key.clone(), Value::Array(list));
                    }
                }
                _ => {
                    out.insert(key.clone(), v.clone());
                }
            }
        } else {
            out.insert(key.clone(), value.clone());
        }
    }
    if let Some(parent) = dst.parent() {
        fs::create_dir_all(parent)?;
    }
    let bytes = serde_json::to_vec_pretty(&Value::Object(out))?;
    write_bytes_atomic(dst.parent().unwrap_or_else(|| Path::new(".")), dst, &bytes)?;
    Ok(())
}

pub(crate) fn write_migration_receipt(
    layout: &FreyaLayout,
    token: &str,
    payload: &Value,
) -> Result<(), FreyaError> {
    let migrations_dir = layout.system_migrations_dir();
    fs::create_dir_all(&migrations_dir)?;
    let receipt_path = migrations_dir.join(format!("{token}.json"));
    let bytes = serde_json::to_vec_pretty(payload)?;
    write_bytes_atomic(&migrations_dir, &receipt_path, &bytes)?;
    Ok(())
}

/// Publishes `stage_project_dir` into `target_project_dir` while preserving any non-empty
/// existing target directory in `system/migrations/<project>-replaced-<token>` instead of deleting.
pub(crate) fn publish_staged_project_dir(
    layout: &FreyaLayout,
    stage_project_dir: &Path,
    target_project_dir: &Path,
    token: &str,
) -> Result<(), FreyaError> {
    if let Some(parent) = target_project_dir.parent() {
        fs::create_dir_all(parent)?;
    }
    if target_project_dir.exists() {
        let displaced = layout
            .system_migrations_dir()
            .join(format!("displaced-{token}"));
        fs::rename(target_project_dir, &displaced)?;
        if let Err(err) = fs::rename(stage_project_dir, target_project_dir) {
            let _ = fs::rename(&displaced, target_project_dir);
            return Err(FreyaError::Io(err));
        }
    } else {
        fs::rename(stage_project_dir, target_project_dir)?;
    }
    Ok(())
}
