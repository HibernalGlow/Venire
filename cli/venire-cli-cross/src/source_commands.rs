use std::path::Path;
use std::sync::Arc;

use async_trait::async_trait;
use serde_json::{Value, json};
use venire_cli_core::{
    ArgKind, ArgSpec, CliError, CliResult, CommandDescriptor, CommandHandler, OutputSink,
    Permissions, RuntimeContext, StreamEvent,
};
use venire_source_core::{
    DownloadStorageSink, ExportProjector, NativeSourceRegistry, PtiloNativeSourceDriver,
    RossiDownloadSink, TemplateMetadata, encode_rossi_path,
};

pub struct CrossSourceListHandler;

#[async_trait]
impl CommandHandler for CrossSourceListHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "cross.source.list",
            namespace: "cross",
            path: &["source", "list"],
            summary: "列出已注册的框架无关 Rust 原生内嵌源（绕过 QuickJS，ADR-0020）",
            args: &[],
            permissions: Permissions::ReadOnly,
            streaming: false,
            output_schema: json!({
                "type": "object",
                "properties": {
                    "total": {"type": "integer"},
                    "sources": {"type": "array"}
                }
            }),
        }
    }

    async fn execute(
        &self,
        _ctx: &RuntimeContext,
        _input: Value,
        _sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        let registry = NativeSourceRegistry::new();
        registry
            .register(Arc::new(PtiloNativeSourceDriver::new()))
            .map_err(|e| CliError::Internal(e.to_string()))?;
        let sources = registry.list();
        Ok(json!({
            "total": sources.len(),
            "sources": sources,
        }))
    }
}

pub struct CrossSourceLayoutHandler;

const LAYOUT_ARGS: &[ArgSpec] = &[
    ArgSpec::option("download_root", "download-root", "Rossi 下载根目录", ArgKind::Path),
    ArgSpec::option("source", "source", "原生源 ID（如 ptilo）", ArgKind::String)
        .with_default("ptilo"),
    ArgSpec::option("comic_id", "comic-id", "规范 comicId（如 illust:1001）", ArgKind::String),
];

#[async_trait]
impl CommandHandler for CrossSourceLayoutHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "cross.source.layout",
            namespace: "cross",
            path: &["source", "layout"],
            summary: "计算 Rossi 规范哈希下载目录并统计单源磁盘占用（ADR-0020）",
            args: LAYOUT_ARGS,
            permissions: Permissions::ReadOnly,
            streaming: false,
            output_schema: json!({"type": "object"}),
        }
    }

    async fn execute(
        &self,
        _ctx: &RuntimeContext,
        input: Value,
        _sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        let root = input["download_root"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| CliError::InvalidArgument("缺少 download_root 参数".to_string()))?;
        let source = input["source"].as_str().unwrap_or("ptilo");
        let comic_id = input["comic_id"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| CliError::InvalidArgument("缺少 comic_id 参数".to_string()))?;

        let sink = RossiDownloadSink::new(root);
        let comic_root = sink.comic_root(source, comic_id);
        let stat = sink
            .measure_comic(source, comic_id)
            .await
            .map_err(|e| CliError::Internal(e.to_string()))?;

        Ok(json!({
            "source_id": source,
            "comic_id": comic_id,
            "source_hash": encode_rossi_path(source),
            "comic_hash": encode_rossi_path(comic_id),
            "comic_root": comic_root.display().to_string(),
            "stat": stat,
        }))
    }
}

pub struct CrossSourceExportHandler;

const EXPORT_ARGS: &[ArgSpec] = &[
    ArgSpec::option("canonical_file", "canonical-file", "Rossi 规范文件路径", ArgKind::Path),
    ArgSpec::option("export_root", "export-root", "模板导出根目录", ArgKind::Path),
    ArgSpec::option("artist_name", "artist-name", "画师名", ArgKind::String),
    ArgSpec::option("artist_id", "artist-id", "画师 ID", ArgKind::String).with_default("0"),
    ArgSpec::option("work_id", "work-id", "作品 ID", ArgKind::String),
    ArgSpec::option("title", "title", "作品标题", ArgKind::String),
    ArgSpec::option("page", "page", "页码（0-based）", ArgKind::Integer).with_default("0"),
    ArgSpec::option("ext", "ext", "文件扩展名", ArgKind::String).with_default("png"),
    ArgSpec::option(
        "template",
        "template",
        "导出路径模板",
        ArgKind::String,
    )
    .with_default(ExportProjector::DEFAULT_TEMPLATE),
    ArgSpec::option(
        "allow_copy_fallback",
        "allow-copy-fallback",
        "跨卷无法硬链接/克隆时允许回退复制",
        ArgKind::Boolean,
    ),
];

#[async_trait]
impl CommandHandler for CrossSourceExportHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "cross.source.export",
            namespace: "cross",
            path: &["source", "export"],
            summary: "将 Rossi 规范文件零拷贝投影到模板导出目录（macOS APFS clonefile / 同卷硬链接）",
            args: EXPORT_ARGS,
            permissions: Permissions::LocalFsWrite,
            streaming: true,
            output_schema: json!({"type": "object"}),
        }
    }

    async fn execute(
        &self,
        _ctx: &RuntimeContext,
        input: Value,
        sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        let canonical_file = input["canonical_file"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| CliError::InvalidArgument("缺少 canonical_file 参数".to_string()))?;
        let export_root = input["export_root"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| CliError::InvalidArgument("缺少 export_root 参数".to_string()))?;
        let artist_name = input["artist_name"].as_str().unwrap_or("unknown");
        let artist_id = input["artist_id"].as_str().unwrap_or("0");
        let work_id = input["work_id"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| CliError::InvalidArgument("缺少 work_id 参数".to_string()))?;
        let title = input["title"].as_str().unwrap_or(work_id);
        let page = input["page"].as_u64().unwrap_or(0) as usize;
        let ext = input["ext"].as_str().unwrap_or("png");
        let template = input["template"]
            .as_str()
            .unwrap_or(ExportProjector::DEFAULT_TEMPLATE);
        let allow_copy = input["allow_copy_fallback"].as_bool().unwrap_or(false);

        sink.emit_event(&StreamEvent::info(
            "cross.source.export",
            format!("正在零拷贝导出作品 {work_id} 至 {export_root}"),
        ));

        let projector = ExportProjector::new(export_root, template);
        let projected = projector
            .project_file(
                Path::new(canonical_file),
                &TemplateMetadata {
                    artist_name: artist_name.to_string(),
                    artist_id: artist_id.to_string(),
                    work_id: work_id.to_string(),
                    title: title.to_string(),
                    page_index: page,
                    extension: ext.to_string(),
                },
                allow_copy,
            )
            .map_err(|e| CliError::Internal(e.to_string()))?;

        Ok(serde_json::to_value(projected)?)
    }
}
