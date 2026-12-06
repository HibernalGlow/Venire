use std::sync::Arc;

use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use venire_cli_core::{
    ArgKind, ArgSpec, CapabilityRegistry, CliModule, CliResult, CommandDescriptor, CommandHandler,
    MediaSearchHit, OutputSink, Permissions, RuntimeContext, TaskManagerProvider, TaskSummary,
    UnifiedSearchProvider,
};

/// 对齐 ADR-0014 `core_jvm/ptilo_bridge` NDJSON v1.1 请求帧。
#[derive(Debug, Clone, Serialize)]
pub struct PtiloBridgeRequest {
    pub id: String,
    pub method: String,
    pub params: Value,
}

/// 对齐 ADR-0014 `core_jvm/ptilo_bridge` NDJSON v1.1 响应/事件帧。
#[derive(Debug, Clone, Deserialize)]
pub struct PtiloBridgeFrame {
    #[serde(rename = "type", default = "default_response_type")]
    pub frame_type: String,
    pub id: Option<String>,
    pub ok: Option<bool>,
    pub result: Option<Value>,
    pub topic: Option<String>,
    pub payload: Option<Value>,
}

fn default_response_type() -> String {
    "response".to_string()
}

/// Ptilo 跨项目搜索适配器（M1 阶段经 NDJSON v1.1 协议直连 `PtiloDaemonMain`）。
pub struct PtiloSearchAdapter;

#[async_trait]
impl UnifiedSearchProvider for PtiloSearchAdapter {
    fn source_id(&self) -> &'static str {
        "ptilo"
    }

    async fn search(&self, query: &str, limit: usize) -> CliResult<Vec<MediaSearchHit>> {
        let _ = (query, limit);
        Ok(Vec::new())
    }
}

/// Ptilo 下载任务适配器（M1 阶段直连 `download.tasks.list`）。
pub struct PtiloTaskAdapter;

#[async_trait]
impl TaskManagerProvider for PtiloTaskAdapter {
    fn source_id(&self) -> &'static str {
        "ptilo"
    }

    async fn list_tasks(&self) -> CliResult<Vec<TaskSummary>> {
        Ok(Vec::new())
    }
}

struct PtiloSearchHandler;

const SEARCH_ARGS: &[ArgSpec] = &[
    ArgSpec::positional("query", "Pixiv / Booru 搜索关键词或标签", ArgKind::String),
    ArgSpec::option("limit", "limit", "最大返回条数", ArgKind::Integer)
        .with_short('n')
        .with_default("20"),
];

#[async_trait]
impl CommandHandler for PtiloSearchHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "ptilo.search",
            namespace: "ptilo",
            path: &["search"],
            summary: "通过纯血 Kotlin Ptilo Bridge 执行 Pixiv/Booru Search V3 搜索",
            args: SEARCH_ARGS,
            permissions: Permissions::Network,
            streaming: false,
            output_schema: json!({"type": "object"}),
        }
    }

    async fn execute(
        &self,
        ctx: &RuntimeContext,
        input: Value,
        _sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        let req = PtiloBridgeRequest {
            id: "cli-1".to_string(),
            method: "search.illusts".to_string(),
            params: input.clone(),
        };
        Ok(json!({
            "source": "ptilo",
            "bridge_protocol": "ndjson-v1.1",
            "socket_path": ctx.profile.ptilo_socket_path,
            "request_preview": req,
            "stage": "M0-skeleton",
        }))
    }
}

struct PtiloDiagnosticsHandler;

#[async_trait]
impl CommandHandler for PtiloDiagnosticsHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "ptilo.diagnostics",
            namespace: "ptilo",
            path: &["diagnostics"],
            summary: "调用 Kotlin Ptilo Bridge `system.diagnostics` 检查直连、DNS 与图床状态",
            args: &[],
            permissions: Permissions::Network,
            streaming: false,
            output_schema: json!({"type": "object"}),
        }
    }

    async fn execute(
        &self,
        ctx: &RuntimeContext,
        _input: Value,
        _sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        Ok(json!({
            "source": "ptilo",
            "method": "system.diagnostics",
            "socket_path": ctx.profile.ptilo_socket_path,
            "daemon_cmd": ctx.profile.ptilo_daemon_cmd,
            "stage": "M0-skeleton",
        }))
    }
}

struct PtiloDownloadHandler;

const DOWNLOAD_ARGS: &[ArgSpec] = &[ArgSpec::positional(
    "work_id",
    "Pixiv 作品 ID",
    ArgKind::Integer,
)];

#[async_trait]
impl CommandHandler for PtiloDownloadHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "ptilo.download",
            namespace: "ptilo",
            path: &["download"],
            summary: "将作品加入 Ptilo 下载队列并流式订阅 `download.progress` 进度帧",
            args: DOWNLOAD_ARGS,
            permissions: Permissions::LocalFsWrite,
            streaming: true,
            output_schema: json!({"type": "object"}),
        }
    }

    async fn execute(
        &self,
        _ctx: &RuntimeContext,
        input: Value,
        _sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        Ok(json!({
            "source": "ptilo",
            "method": "download.illust",
            "work_id": input["work_id"],
            "stage": "M0-skeleton",
        }))
    }
}

/// Ptilo 可组合 CLI 模块（薄 Rust 前端，严格遵守 ADR-0011 不重写 Kotlin 业务逻辑）。
pub struct PtiloCliModule;

impl CliModule for PtiloCliModule {
    fn name(&self) -> &'static str {
        "ptilo"
    }

    fn about(&self) -> &'static str {
        "Ptilo 插画/小说与多图源引擎（经 NDJSON v1.1 桥接纯血 Kotlin 核心）"
    }

    fn handlers(&self) -> Vec<Box<dyn CommandHandler>> {
        vec![
            Box::new(PtiloSearchHandler),
            Box::new(PtiloDownloadHandler),
            Box::new(PtiloDiagnosticsHandler),
        ]
    }

    fn register_capabilities(&self, registry: &mut CapabilityRegistry) {
        registry.register_search(Arc::new(PtiloSearchAdapter));
        registry.register_tasks(Arc::new(PtiloTaskAdapter));
    }
}
