use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use freya_core::{
    FreyaLayout, FreyaPlatform, PROJECT_PTILO, PROJECT_ROSSI, legacy_ptilo_app_roots,
    resolve_host_root,
};
use serde::Serialize;

use crate::capability::CapabilityRegistry;

/// 运行时配置与 Freya 共享数据目录约定（ADR-0023，由 Host 统一构造并向下透传给各模块）。
#[derive(Debug, Clone, Serialize)]
pub struct VenireProfile {
    pub host_name: String,
    pub freya_root: PathBuf,
    pub data_dir: PathBuf,
    pub ptilo_db_path: PathBuf,
    pub ptilo_room_db_path: PathBuf,
    pub ptilo_dictionaries_dir: PathBuf,
    pub ptilo_tag_user_db_path: PathBuf,
    pub ptilo_agent_ops_db_path: PathBuf,
    pub legacy_ptilo_roots: Vec<PathBuf>,
    pub rossi_db_dir: PathBuf,
    pub shared_downloads_dir: PathBuf,
}

impl VenireProfile {
    pub fn default_for_host(host_name: impl Into<String>) -> Self {
        Self::resolve(host_name, None, None)
    }

    pub fn resolve(
        host_name: impl Into<String>,
        freya_root_override: Option<&Path>,
        ptilo_db_override: Option<&Path>,
    ) -> Self {
        let env: BTreeMap<String, String> = std::env::vars().collect();
        let platform = FreyaPlatform::current().unwrap_or(FreyaPlatform::MacOS);
        let env_freya = env
            .get("FREYA_ROOT")
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .map(PathBuf::from);
        let effective_override = freya_root_override.or(env_freya.as_deref());

        let freya_root =
            resolve_host_root(platform, &env, effective_override).unwrap_or_else(|_| {
                std::env::var_os("HOME")
                    .map(PathBuf::from)
                    .unwrap_or_else(|| PathBuf::from("."))
                    .join(".freya")
            });

        let layout = FreyaLayout::new(&freya_root);
        let ptilo_db_dir = layout.project_database_dir(PROJECT_PTILO);
        let env_ptilo_db = env
            .get("PTILO_RUST_DB_PATH")
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .map(PathBuf::from);
        let has_ptilo_db_override = ptilo_db_override.is_some() || env_ptilo_db.is_some();
        let ptilo_db_path = ptilo_db_override
            .map(Path::to_path_buf)
            .or(env_ptilo_db)
            .unwrap_or_else(|| layout.ptilo_rust_db_path());
        let ptilo_room_db_path = ptilo_db_dir.join("ptilo_room.db");
        let ptilo_dictionaries_dir = layout.shared_ptilo_dictionaries_dir();
        let (ptilo_tag_user_db_path, ptilo_agent_ops_db_path) = if has_ptilo_db_override {
            let parent = ptilo_db_path.parent().unwrap_or(&ptilo_db_dir);
            (
                parent.join("ptilo_tag_user.db"),
                parent.join("ptilo_agent_ops.db"),
            )
        } else {
            (
                layout.ptilo_tag_user_db_path(),
                layout.ptilo_agent_ops_db_path(),
            )
        };
        let legacy_ptilo_roots = legacy_ptilo_app_roots(platform, &env);
        let rossi_db_dir = layout.project_database_dir(PROJECT_ROSSI);
        let shared_downloads_dir = layout.shared_downloads_dir();

        Self {
            host_name: host_name.into(),
            data_dir: freya_root.clone(),
            freya_root,
            ptilo_db_path,
            ptilo_room_db_path,
            ptilo_dictionaries_dir,
            ptilo_tag_user_db_path,
            ptilo_agent_ops_db_path,
            legacy_ptilo_roots,
            rossi_db_dir,
            shared_downloads_dir,
        }
    }

    pub fn freya_layout(&self) -> FreyaLayout {
        FreyaLayout::new(&self.freya_root)
    }

    /// 自动探测老版本 Ptilo 的 `ptilo_room.db`（优先 Freya 同级，其次 `~/.ptilo/ptilo_room.db`）。
    pub fn discover_legacy_room_db(&self) -> Option<PathBuf> {
        if self.ptilo_room_db_path.is_file() {
            return Some(self.ptilo_room_db_path.clone());
        }
        if let Some(parent) = self.ptilo_db_path.parent() {
            let sibling = parent.join("ptilo_room.db");
            if sibling.is_file() {
                return Some(sibling);
            }
        }
        for root in &self.legacy_ptilo_roots {
            let candidate = root.join("ptilo_room.db");
            if candidate.is_file() {
                return Some(candidate);
            }
        }
        None
    }
}

/// 统一运行时上下文：在单 Rust 架构下由各模块直接接入 `freya_core` 与本地引擎。
pub struct RuntimeContext {
    pub profile: VenireProfile,
    pub capabilities: Arc<CapabilityRegistry>,
}

impl RuntimeContext {
    pub fn new(profile: VenireProfile, capabilities: Arc<CapabilityRegistry>) -> Self {
        Self {
            profile,
            capabilities,
        }
    }
}
