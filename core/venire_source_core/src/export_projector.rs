use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::error::{SourceCoreError, SourceResult};
use crate::storage_sink::sanitize_segment;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TemplateMetadata {
    pub artist_name: String,
    pub artist_id: String,
    pub work_id: String,
    pub title: String,
    pub page_index: usize,
    pub extension: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ExportProjectionMode {
    ApfsClone,
    HardLink,
    CopyFallback,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectedExport {
    pub canonical_path: PathBuf,
    pub exported_path: PathBuf,
    pub mode: ExportProjectionMode,
    pub extra_disk_bytes: u64,
}

/// Zero-copy human-readable template exporter (Phase 4, ADR-0020).
/// Projects files from Rossi's canonical download layout into a user-browsable
/// directory using macOS APFS `clonefile` (0 extra blocks, independent CoW deletion),
/// same-volume `hard_link` on Linux/Windows, or explicit copy fallback across volumes.
#[derive(Debug, Clone)]
pub struct ExportProjector {
    export_root: PathBuf,
    template: String,
}

impl ExportProjector {
    pub const DEFAULT_TEMPLATE: &'static str = "{artist_name}/{work_id}_{title}_p{page}.{ext}";

    pub fn new(export_root: impl Into<PathBuf>, template: impl Into<String>) -> Self {
        Self {
            export_root: export_root.into(),
            template: template.into(),
        }
    }

    pub fn with_default_template(export_root: impl Into<PathBuf>) -> Self {
        Self::new(export_root, Self::DEFAULT_TEMPLATE)
    }

    pub fn render_relative_path(&self, meta: &TemplateMetadata) -> PathBuf {
        let ext = sanitize_segment(meta.extension.trim_start_matches('.'));
        let rendered = self
            .template
            .replace("{artist_name}", &sanitize_segment(&meta.artist_name))
            .replace("{artist_id}", &sanitize_segment(&meta.artist_id))
            .replace("{work_id}", &sanitize_segment(&meta.work_id))
            .replace("{title}", &sanitize_segment(&meta.title))
            .replace("{page}", &format!("{:02}", meta.page_index))
            .replace("{ext}", &ext);

        let mut rel = PathBuf::new();
        for part in rendered.split(['/', '\\']) {
            let trimmed = part.trim();
            if trimmed.is_empty() || trimmed == "." || trimmed == ".." {
                continue;
            }
            rel.push(sanitize_segment(trimmed));
        }
        if rel.as_os_str().is_empty() {
            rel.push(format!("{}_p{:02}.{ext}", sanitize_segment(&meta.work_id), meta.page_index));
        }
        rel
    }

    pub fn project_file(
        &self,
        canonical_path: &Path,
        meta: &TemplateMetadata,
        allow_copy_fallback: bool,
    ) -> SourceResult<ProjectedExport> {
        if !canonical_path.exists() {
            return Err(SourceCoreError::NotFound {
                message: format!("canonical file not found: {}", canonical_path.display()),
            });
        }

        let exported_path = self.export_root.join(self.render_relative_path(meta));
        if let Some(parent) = exported_path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| SourceCoreError::Export {
                message: format!("failed to create export dir {}: {e}", parent.display()),
            })?;
        }
        if exported_path.exists() {
            std::fs::remove_file(&exported_path).map_err(|e| SourceCoreError::Export {
                message: format!("failed to replace existing export {}: {e}", exported_path.display()),
            })?;
        }

        #[cfg(target_os = "macos")]
        {
            if try_apfs_clonefile(canonical_path, &exported_path).is_ok() {
                return Ok(ProjectedExport {
                    canonical_path: canonical_path.to_path_buf(),
                    exported_path,
                    mode: ExportProjectionMode::ApfsClone,
                    extra_disk_bytes: 0,
                });
            }
        }

        if std::fs::hard_link(canonical_path, &exported_path).is_ok() {
            return Ok(ProjectedExport {
                canonical_path: canonical_path.to_path_buf(),
                exported_path,
                mode: ExportProjectionMode::HardLink,
                extra_disk_bytes: 0,
            });
        }

        if !allow_copy_fallback {
            return Err(SourceCoreError::Export {
                message: format!(
                    "zero-copy projection failed between {} and {} (cross-volume copy disabled)",
                    canonical_path.display(),
                    exported_path.display()
                ),
            });
        }

        let copied = std::fs::copy(canonical_path, &exported_path).map_err(|e| {
            SourceCoreError::Export {
                message: format!("copy fallback failed: {e}"),
            }
        })?;
        Ok(ProjectedExport {
            canonical_path: canonical_path.to_path_buf(),
            exported_path,
            mode: ExportProjectionMode::CopyFallback,
            extra_disk_bytes: copied,
        })
    }
}

#[cfg(target_os = "macos")]
fn try_apfs_clonefile(src: &Path, dst: &Path) -> std::io::Result<()> {
    use std::ffi::CString;
    use std::os::unix::ffi::OsStrExt;

    let c_src = CString::new(src.as_os_str().as_bytes())
        .map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidInput, e))?;
    let c_dst = CString::new(dst.as_os_str().as_bytes())
        .map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidInput, e))?;

    // macOS APFS copy-on-write clonefile(src, dst, 0): 0 extra data blocks,
    // independent inode so deleting either file never affects the other.
    let rc = unsafe { libc::clonefile(c_src.as_ptr(), c_dst.as_ptr(), 0) };
    if rc == 0 {
        Ok(())
    } else {
        Err(std::io::Error::last_os_error())
    }
}
