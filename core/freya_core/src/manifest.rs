use std::collections::BTreeMap;
use std::fs;
use std::io::Write;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use tempfile::NamedTempFile;

use crate::{FREYA_DATA_LAYOUT_VERSION, FREYA_PRODUCT_NAME, FreyaError, FreyaLayout};

pub const PROJECT_STATUS_ACTIVE: &str = "active";
pub const PROJECT_STATUS_ROLLED_BACK: &str = "rolled_back";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ProjectManifestEntry {
    pub schema_version: u32,
    pub data_version: u32,
    pub status: String,
    pub mode: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub migrated_from: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub migrated_at: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cutover_token: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FreyaManifest {
    pub product: String,
    pub data_layout_version: u32,
    #[serde(default)]
    pub created_at: String,
    #[serde(default)]
    pub updated_at: String,
    #[serde(default)]
    pub projects: BTreeMap<String, ProjectManifestEntry>,
}

impl Default for FreyaManifest {
    fn default() -> Self {
        let now = now_timestamp_string();
        Self {
            product: FREYA_PRODUCT_NAME.to_string(),
            data_layout_version: FREYA_DATA_LAYOUT_VERSION,
            created_at: now.clone(),
            updated_at: now,
            projects: BTreeMap::new(),
        }
    }
}

pub fn now_epoch_millis() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}

pub fn now_timestamp_string() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    format!("epoch:{secs}")
}

pub fn validate_manifest(manifest: &FreyaManifest) -> Result<(), FreyaError> {
    if manifest.product != FREYA_PRODUCT_NAME {
        return Err(FreyaError::InvalidManifest(format!(
            "unexpected product '{}'",
            manifest.product
        )));
    }
    if manifest.data_layout_version == 0 {
        return Err(FreyaError::InvalidManifest(
            "data_layout_version must be >= 1".into(),
        ));
    }
    if manifest.data_layout_version > FREYA_DATA_LAYOUT_VERSION {
        return Err(FreyaError::IncompatibleLayoutVersion {
            found: manifest.data_layout_version,
            supported: FREYA_DATA_LAYOUT_VERSION,
        });
    }
    Ok(())
}

pub fn load_manifest(layout: &FreyaLayout) -> Result<Option<FreyaManifest>, FreyaError> {
    let path = layout.manifest_path();
    if path.is_symlink() {
        return Err(FreyaError::InvalidManifest(format!(
            "manifest.json must not be a symlink: {}",
            path.display()
        )));
    }
    if !path.exists() {
        return Ok(None);
    }
    let raw = fs::read_to_string(&path)?;
    let manifest: FreyaManifest = serde_json::from_str(&raw)?;
    validate_manifest(&manifest)?;
    Ok(Some(manifest))
}

pub fn load_or_default_manifest(layout: &FreyaLayout) -> Result<FreyaManifest, FreyaError> {
    Ok(load_manifest(layout)?.unwrap_or_default())
}

pub fn save_manifest_atomic(
    layout: &FreyaLayout,
    manifest: &mut FreyaManifest,
) -> Result<(), FreyaError> {
    validate_manifest(manifest)?;
    if manifest.created_at.is_empty() {
        manifest.created_at = now_timestamp_string();
    }
    manifest.updated_at = now_timestamp_string();

    let parent = layout.root();
    fs::create_dir_all(parent)?;
    let bytes = serde_json::to_vec_pretty(manifest)?;
    write_bytes_atomic(parent, &layout.manifest_path(), &bytes)?;
    Ok(())
}

pub(crate) fn write_bytes_atomic(
    dir: &Path,
    target: &Path,
    bytes: &[u8],
) -> Result<(), FreyaError> {
    let mut temp = NamedTempFile::new_in(dir)?;
    temp.write_all(bytes)?;
    temp.write_all(b"\n")?;
    temp.as_file().sync_all()?;
    temp.persist(target).map_err(|e| FreyaError::Io(e.error))?;
    #[cfg(unix)]
    {
        if let Ok(dir_handle) = fs::File::open(dir) {
            let _ = dir_handle.sync_all();
        }
    }
    Ok(())
}
