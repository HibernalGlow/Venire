//! Rossi v2 database backups. No arbitrary extraction and no replacement of existing files.
use serde_json::{Value, json};
use std::{
    fs::File,
    io::{Read, Write},
    path::Path,
};
use zip::{ZipArchive, ZipWriter, write::SimpleFileOptions};

const LIMIT: u64 = 256 * 1024 * 1024;
type Result<T> = std::io::Result<T>;

pub fn export(path: &Path, data: &Value) -> Result<()> {
    let mut file = tempfile::NamedTempFile::new_in(path.parent().unwrap_or(Path::new(".")))?;
    let mut archive = ZipWriter::new(file.as_file_mut());
    let options = SimpleFileOptions::default().compression_method(zip::CompressionMethod::Stored);
    archive.start_file("config.json", options)?;
    serde_json::to_writer(
        &mut archive,
        &json!({
            "format":"rossi-data-backup", "formatVersion":2,
            "version":env!("CARGO_PKG_VERSION"), "includeDownloads":false
        }),
    )?;
    archive.start_file("objectbox.json", options)?;
    let bytes = serde_json::to_vec(data)?;
    if bytes.len() as u64 > LIMIT {
        return Err(std::io::Error::other("oversize backup"));
    }
    archive.write_all(&bytes)?;
    archive.finish()?.sync_all()?;
    file.persist_noclobber(path)?;
    Ok(())
}

pub fn read(path: &Path) -> Result<Value> {
    let mut archive = ZipArchive::new(File::open(path)?)?;
    let mut read = |name: &str, max: u64| -> Result<Value> {
        let entry = archive.by_name(name)?;
        if entry.size() > max {
            return Err(std::io::Error::other("oversize backup"));
        }
        let mut bytes = Vec::new();
        entry.take(max + 1).read_to_end(&mut bytes)?;
        if bytes.len() as u64 > max {
            return Err(std::io::Error::other("oversize backup"));
        }
        Ok(serde_json::from_slice(&bytes)?)
    };
    let config = read("config.json", 65536)?;
    if config["format"] != "rossi-data-backup"
        || config["formatVersion"] != 2
        || !config["version"].is_string()
        || config["includeDownloads"] != false
    {
        return Err(std::io::Error::other("unsupported Rossi backup"));
    }
    read("objectbox.json", LIMIT)
}

#[test]
fn stored_archive_round_trip_and_no_clobber() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("test.zip");
    let data = json!({"unifiedComicFavorite":[{"title":"测试"}]});
    export(&path, &data).unwrap();
    assert!(export(&path, &json!({})).is_err());
    assert_eq!(read(&path).unwrap(), data);
    std::fs::write(&path, b"invalid").unwrap();
    assert!(read(&path).is_err());
}
