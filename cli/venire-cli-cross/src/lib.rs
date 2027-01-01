mod log_commands;
mod source_commands;
mod translate_commands;

use std::path::Path;

use async_trait::async_trait;
use log_commands::CrossLogsHandler;
use serde_json::{Value, json};
use source_commands::{
    CrossSourceExportBatchHandler, CrossSourceExportHandler, CrossSourceLayoutHandler,
    CrossSourceListHandler,
};
use venire_cli_core::{
    ArgKind, ArgSpec, CliError, CliModule, CliResult, CommandDescriptor, CommandHandler,
    MediaSearchHit, OutputSink, Permissions, RuntimeContext, StreamEvent, TaskSummary,
};

struct CrossSearchHandler;

const CROSS_SEARCH_ARGS: &[ArgSpec] = &[
    ArgSpec::positional("query", "跨项目统一搜索关键词或标签", ArgKind::String),
    ArgSpec::option("source", "source", "指定来源：all | rossi | ptilo", ArgKind::String)
        .with_short('s')
        .with_default("all"),
    ArgSpec::option("limit", "limit", "每个来源的最大返回条数", ArgKind::Integer)
        .with_short('n')
        .with_default("20"),
];

#[async_trait]
impl CommandHandler for CrossSearchHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "cross.search",
            namespace: "cross",
            path: &["search"],
            summary: "跨项目统一搜索（通过 CapabilityRegistry 扇出至已注册来源）",
            args: CROSS_SEARCH_ARGS,
            permissions: Permissions::ReadOnly,
            streaming: true,
            output_schema: json!({
                "type": "object",
                "properties": {
                    "query": {"type": "string"},
                    "sources_queried": {"type": "array", "items": {"type": "string"}},
                    "total_hits": {"type": "integer"},
                    "hits": {"type": "array"}
                }
            }),
        }
    }

    async fn execute(
        &self,
        ctx: &RuntimeContext,
        input: Value,
        sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        let query = input["query"].as_str().unwrap_or_default();
        let source = input["source"].as_str().unwrap_or("all");
        let limit = input["limit"].as_u64().unwrap_or(20) as usize;

        let providers = if source == "all" {
            ctx.capabilities.all_search_providers()
        } else {
            let p = ctx.capabilities.search_provider(source).ok_or_else(|| {
                CliError::NotFound(format!(
                    "未注册搜索源 `{source}`，可用来源: {:?}",
                    ctx.capabilities.search_source_ids()
                ))
            })?;
            vec![p]
        };

        let mut sources_queried = Vec::with_capacity(providers.len());
        let mut all_hits: Vec<MediaSearchHit> = Vec::new();
        for provider in providers {
            let id = provider.source_id();
            sink.emit_event(&StreamEvent::info(
                "cross.search",
                format!("正在查询来源 `{id}`: {query}"),
            ));
            let hits = provider.search(query, limit).await?;
            sources_queried.push(id.to_string());
            all_hits.extend(hits);
        }

        Ok(json!({
            "query": query,
            "sources_queried": sources_queried,
            "total_hits": all_hits.len(),
            "hits": all_hits,
        }))
    }
}

struct CrossLibraryScanHandler;

const CROSS_LIBRARY_ARGS: &[ArgSpec] = &[ArgSpec::positional(
    "path",
    "本地媒体/漫画库根目录",
    ArgKind::Path,
)];

#[async_trait]
impl CommandHandler for CrossLibraryScanHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "cross.library.scan",
            namespace: "cross",
            path: &["library", "scan"],
            summary: "跨项目统一本地媒体库扫描（调用已注册的 LibraryScanProvider）",
            args: CROSS_LIBRARY_ARGS,
            permissions: Permissions::ReadOnly,
            streaming: true,
            output_schema: json!({"type": "object"}),
        }
    }

    async fn execute(
        &self,
        ctx: &RuntimeContext,
        input: Value,
        sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        let raw_path = input["path"]
            .as_str()
            .ok_or_else(|| CliError::InvalidArgument("缺少 path 参数".to_string()))?;
        let root = Path::new(raw_path);
        let providers = ctx.capabilities.all_library_providers();
        if providers.is_empty() {
            return Err(CliError::NotFound("当前宿主未注册任何 LibraryScanProvider".to_string()));
        }

        let mut reports = Vec::with_capacity(providers.len());
        for provider in providers {
            sink.emit_event(&StreamEvent::info(
                "cross.library.scan",
                format!("正在使用 `{}` 扫描 {}", provider.source_id(), root.display()),
            ));
            reports.push(provider.scan(root).await?);
        }
        Ok(json!({
            "root_path": root.display().to_string(),
            "reports": reports,
        }))
    }
}

struct CrossTaskListHandler;

#[async_trait]
impl CommandHandler for CrossTaskListHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "cross.task.list",
            namespace: "cross",
            path: &["task", "list"],
            summary: "聚合查看全部子项目的后台任务状态（下载、OCR、同步）",
            args: &[],
            permissions: Permissions::ReadOnly,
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
        let mut tasks: Vec<TaskSummary> = Vec::new();
        for provider in ctx.capabilities.all_task_providers() {
            tasks.extend(provider.list_tasks().await?);
        }
        Ok(json!({
            "total": tasks.len(),
            "tasks": tasks,
        }))
    }
}

/// 跨项目 CLI 模块：零耦合于 Rossi/Ptilo 内部实现，仅依赖 `CapabilityRegistry`。
pub struct CrossCliModule;

impl CliModule for CrossCliModule {
    fn name(&self) -> &'static str {
        "cross"
    }

    fn about(&self) -> &'static str {
        "Venire 跨项目统一搜索、媒体库与任务调度"
    }

    fn handlers(&self) -> Vec<Box<dyn CommandHandler>> {
        vec![
            Box::new(CrossSearchHandler),
            Box::new(CrossLibraryScanHandler),
            Box::new(CrossTaskListHandler),
            Box::new(CrossLogsHandler),
            Box::new(CrossSourceListHandler),
            Box::new(CrossSourceLayoutHandler),
            Box::new(CrossSourceExportHandler),
            Box::new(CrossSourceExportBatchHandler),
            Box::new(translate_commands::CrossTranslateHandler),
        ]
    }
}
