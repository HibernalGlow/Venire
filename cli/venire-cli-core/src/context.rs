use std::path::PathBuf;
use std::sync::Arc;

use serde::Serialize;

use crate::capability::CapabilityRegistry;

/// 运行时配置与数据目录约定（由 Host 统一构造并向下透传给各模块）。
#[derive(Debug, Clone, Serialize)]
pub struct VenireProfile {
    pub host_name: String,
    pub data_dir: PathBuf,
    pub ptilo_socket_path: PathBuf,
    pub ptilo_daemon_cmd: Option<String>,
}

impl VenireProfile {
    pub fn default_for_host(host_name: impl Into<String>) -> Self {
        let home = std::env::var_os("HOME")
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("."));
        let data_dir = home.join(".venire");
        let ptilo_socket_path = data_dir.join("run").join("ptilo.sock");
        let ptilo_daemon_cmd = std::env::var("VENIRE_PTILO_DAEMON_CMD").ok();
        Self {
            host_name: host_name.into(),
            data_dir,
            ptilo_socket_path,
            ptilo_daemon_cmd,
        }
    }
}

/// 统一运行时上下文：避免 `venire` 与 `rossi` 各自初始化双套数据库/服务。
/// 重资源（Rossi 本地库/ONNX、Ptilo JVM Daemon 连接）在各模块内部按 `OnceCell` 惰性初始化。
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
