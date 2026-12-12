use std::fs;
use std::path::Path;
use std::time::Duration;

use rusqlite::Connection;
use serde::{Deserialize, Serialize};

use crate::{FreyaError, FreyaLayout, manifest::now_epoch_millis};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SqliteJournalStrategy {
    Wal,
    Delete,
}

impl SqliteJournalStrategy {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Wal => "wal",
            Self::Delete => "delete",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct StorageCapabilities {
    pub writable: bool,
    pub journal_strategy: SqliteJournalStrategy,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
}

/// Applies WAL journal mode if supported by the filesystem, otherwise falls back cleanly
/// to `DELETE` + `FULL` synchronous mode (required on Android FUSE `/storage/emulated/0`).
pub fn apply_sqlite_journal_pragmas(
    conn: &Connection,
) -> Result<SqliteJournalStrategy, FreyaError> {
    conn.busy_timeout(Duration::from_secs(5))?;
    let wal_ok = conn
        .query_row("PRAGMA journal_mode=WAL;", [], |row| {
            row.get::<_, String>(0)
        })
        .map(|mode| mode.eq_ignore_ascii_case("wal"))
        .unwrap_or(false);
    if wal_ok {
        let _ = conn.execute_batch("PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON;");
        return Ok(SqliteJournalStrategy::Wal);
    }

    let _ = conn.execute_batch(
        "PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON;",
    );
    Ok(SqliteJournalStrategy::Delete)
}

/// Verifies basic file read/write/rename plus SQLite WAL vs DELETE capability under `.freya/system/locks/`.
pub fn probe_storage_capabilities(layout: &FreyaLayout) -> Result<StorageCapabilities, FreyaError> {
    let locks_dir = layout.system_locks_dir();
    fs::create_dir_all(&locks_dir)?;

    let token = format!("{}-{}", std::process::id(), now_epoch_millis());
    let probe_tmp = locks_dir.join(format!(".probe-{token}.tmp"));
    let probe_dst = locks_dir.join(format!(".probe-{token}.txt"));
    fs::write(&probe_tmp, b"freya-probe")?;
    fs::rename(&probe_tmp, &probe_dst)?;
    let _ = fs::remove_file(&probe_dst);

    let db_path = locks_dir.join(format!(".sqlite-probe-{token}.db"));
    let strategy = {
        let conn = Connection::open(&db_path)?;
        let strategy = apply_sqlite_journal_pragmas(&conn)?;
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS _probe (id INTEGER PRIMARY KEY); INSERT INTO _probe (id) VALUES (1);",
        )?;
        strategy
    };
    cleanup_sqlite_artifacts(&db_path);

    let detail = if strategy == SqliteJournalStrategy::Delete {
        Some("filesystem does not support SQLite WAL; using DELETE journal mode".to_string())
    } else {
        None
    };

    Ok(StorageCapabilities {
        writable: true,
        journal_strategy: strategy,
        detail,
    })
}

fn cleanup_sqlite_artifacts(db_path: &Path) {
    let _ = fs::remove_file(db_path);
    for suffix in ["-wal", "-shm", "-journal"] {
        let sidecar = format!("{}{suffix}", db_path.display());
        let _ = fs::remove_file(sidecar);
    }
}
