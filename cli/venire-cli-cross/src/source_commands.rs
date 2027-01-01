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

const IMAGE_EXTENSIONS: &[&str] = &["png", "jpg", "jpeg", "webp", "avif", "jxl", "gif", "bmp"];

#[derive(Debug, Default)]
struct ParsedComicMeta {
    work_id: String,
    title: String,
    artist_name: String,
    artist_id: String,
}

fn first_non_empty_str(obj: &serde_json::Map<String, Value>, keys: &[&str]) -> Option<String> {
    for key in keys {
        match obj.get(*key) {
            Some(Value::String(s)) if !s.trim().is_empty() => return Some(s.trim().to_string()),
            Some(Value::Number(n)) => return Some(n.to_string()),
            Some(Value::Array(arr)) => {
                for item in arr {
                    if let Some(s) = item.as_str().filter(|s| !s.trim().is_empty()) {
                        return Some(s.trim().to_string());
                    }
                    if let Some(name) = item
                        .get("name")
                        .and_then(|v| v.as_str())
                        .filter(|s| !s.trim().is_empty())
                    {
                        return Some(name.trim().to_string());
                    }
                }
            }
            _ => {}
        }
    }
    None
}

const COMIC_INFO_CANDIDATES: &[&str] = &[
    "processed_comic_info.json",
    "original_comic_info.json",
    "comic_info.json",
];

fn find_comic_info_file(dir: &Path) -> Option<std::path::PathBuf> {
    for name in COMIC_INFO_CANDIDATES {
        let p = dir.join(name);
        if p.is_file() {
            return Some(p);
        }
    }
    None
}

fn discover_work_dirs(
    downloads_root: &Path,
    skip_dirs: &std::collections::BTreeSet<String>,
) -> CliResult<Vec<(String, std::path::PathBuf)>> {
    let mut works: Vec<(String, std::path::PathBuf)> = Vec::new();
    let mut top_dirs: Vec<(String, std::path::PathBuf)> = Vec::new();
    for entry in std::fs::read_dir(downloads_root)? {
        let entry = entry?;
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        if name.starts_with('.') || skip_dirs.contains(name) {
            continue;
        }
        top_dirs.push((name.to_string(), path));
    }
    top_dirs.sort_by(|a, b| a.0.cmp(&b.0));

    for (top_name, top_path) in top_dirs {
        if find_comic_info_file(&top_path).is_some() {
            works.push((top_name, top_path));
            continue;
        }
        // Rossi stores downloads as <downloads_root>/<source_hash>/<comic_hash>/
        let mut sub_dirs: Vec<(String, std::path::PathBuf)> = Vec::new();
        for entry in std::fs::read_dir(&top_path)? {
            let entry = entry?;
            let sub_path = entry.path();
            if !sub_path.is_dir() {
                continue;
            }
            let Some(sub_name) = sub_path.file_name().and_then(|n| n.to_str()) else {
                continue;
            };
            if sub_name.starts_with('.') || skip_dirs.contains(sub_name) {
                continue;
            }
            sub_dirs.push((sub_name.to_string(), sub_path));
        }
        sub_dirs.sort_by(|a, b| a.0.cmp(&b.0));
        if sub_dirs.is_empty() {
            works.push((top_name, top_path));
            continue;
        }
        let has_nested_meta = sub_dirs.iter().any(|(_, p)| find_comic_info_file(p).is_some());
        if has_nested_meta {
            works.extend(sub_dirs);
        } else {
            works.push((top_name, top_path));
        }
    }
    Ok(works)
}

fn parse_comic_info_json(path: &Path, fallback_id: &str) -> Result<ParsedComicMeta, String> {
    let raw = std::fs::read_to_string(path).map_err(|e| format!("读取失败: {e}"))?;
    let value: Value = serde_json::from_str(&raw).map_err(|e| format!("JSON 解析失败: {e}"))?;
    let root_obj = value
        .as_object()
        .ok_or_else(|| "comic_info.json 根节点必须是对象".to_string())?;
    let obj = root_obj
        .get("comicInfo")
        .or_else(|| root_obj.get("comic_info"))
        .and_then(|v| v.as_object())
        .unwrap_or(root_obj);

    let work_id = first_non_empty_str(obj, &["work_id", "workId", "comic_id", "comicId", "id"])
        .unwrap_or_else(|| fallback_id.to_string());
    let title = first_non_empty_str(obj, &["title", "name", "originalTitle", "original_title"])
        .unwrap_or_else(|| work_id.clone());
    let mut artist_name = first_non_empty_str(
        obj,
        &[
            "artist_name",
            "artistName",
            "artist",
            "artists",
            "author",
            "authors",
            "creator",
        ],
    );
    if artist_name.is_none() {
        if let Some(creator_name) = obj
            .get("creator")
            .and_then(|v| v.get("name"))
            .and_then(|v| v.as_str())
            .filter(|s| !s.trim().is_empty())
        {
            artist_name = Some(creator_name.trim().to_string());
        }
    }
    let artist_name = artist_name.unwrap_or_else(|| "unknown".to_string());
    let artist_id = first_non_empty_str(obj, &["artist_id", "artistId", "author_id", "authorId"])
        .unwrap_or_else(|| "0".to_string());

    Ok(ParsedComicMeta {
        work_id,
        title,
        artist_name,
        artist_id,
    })
}

fn load_exported_keys(manifest_path: &Path) -> std::collections::BTreeSet<String> {
    let mut keys = std::collections::BTreeSet::new();
    let Ok(content) = std::fs::read_to_string(manifest_path) else {
        return keys;
    };
    for line in content.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let Ok(value) = serde_json::from_str::<Value>(trimmed) else {
            continue;
        };
        let Some(obj) = value.as_object() else {
            continue;
        };
        for key in [
            "dir_name",
            "dirName",
            "source_dir",
            "sourceDir",
            "work_id",
            "workId",
            "comic_id",
            "comicId",
            "id",
        ] {
            match obj.get(key) {
                Some(Value::String(raw)) => {
                    let s = raw.trim();
                    if !s.is_empty() {
                        keys.insert(s.to_string());
                        if let Some(name) = Path::new(s).file_name().and_then(|n| n.to_str()) {
                            if !name.is_empty() {
                                keys.insert(name.to_string());
                            }
                        }
                    }
                }
                Some(Value::Number(n)) => {
                    keys.insert(n.to_string());
                }
                _ => {}
            }
        }
    }
    keys
}

fn detect_image_ext(path: &Path) -> Option<String> {
    if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
        let lower = ext.to_ascii_lowercase();
        if IMAGE_EXTENSIONS.contains(&lower.as_str()) {
            return Some(lower);
        }
        return None;
    }
    // Extensionless files (Rossi hashed storage): sniff magic bytes.
    use std::io::Read;
    let mut file = std::fs::File::open(path).ok()?;
    let mut buf = [0u8; 16];
    let n = file.read(&mut buf).ok()?;
    let b = &buf[..n];
    if b.len() >= 8 && b.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some("png".to_string())
    } else if b.len() >= 3 && b.starts_with(&[0xFF, 0xD8, 0xFF]) {
        Some("jpg".to_string())
    } else if b.len() >= 6 && (b.starts_with(b"GIF87a") || b.starts_with(b"GIF89a")) {
        Some("gif".to_string())
    } else if b.len() >= 12 && &b[0..4] == b"RIFF" && &b[8..12] == b"WEBP" {
        Some("webp".to_string())
    } else if b.len() >= 2 && b.starts_with(b"BM") {
        Some("bmp".to_string())
    } else if b.len() >= 12
        && &b[4..8] == b"ftyp"
        && matches!(&b[8..12], b"avif" | b"avis" | b"heic" | b"heix")
    {
        Some("avif".to_string())
    } else if b.len() >= 2
        && (b.starts_with(&[0xFF, 0x0A])
            || (b.len() >= 12 && b.starts_with(b"\x00\x00\x00\x0CJXL ")))
    {
        Some("jxl".to_string())
    } else {
        None
    }
}

fn collect_image_files(root: &Path) -> CliResult<Vec<(std::path::PathBuf, String)>> {
    let mut files = Vec::new();
    let mut stack = vec![root.to_path_buf()];
    while let Some(dir) = stack.pop() {
        for entry in std::fs::read_dir(&dir)? {
            let entry = entry?;
            let path = entry.path();
            if path.is_dir() {
                stack.push(path);
            } else if path.is_file() {
                if let Some(ext) = detect_image_ext(&path) {
                    files.push((path, ext));
                }
            }
        }
    }
    files.sort_by(|a, b| a.0.cmp(&b.0));
    Ok(files)
}

fn append_manifest_line(manifest_path: &Path, record: &Value) -> CliResult<()> {
    use std::io::Write;
    if let Some(parent) = manifest_path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let mut file = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(manifest_path)?;
    let line = serde_json::to_string(record)?;
    writeln!(file, "{line}")?;
    file.flush()?;
    Ok(())
}

pub struct CrossSourceExportBatchHandler;

const EXPORT_BATCH_ARGS: &[ArgSpec] = &[
    ArgSpec::option(
        "downloads_root",
        "downloads-root",
        "Rossi 下载根目录（默认 <freya_root>/projects/rossi/downloads）",
        ArgKind::Path,
    ),
    ArgSpec::option(
        "export_root",
        "export-root",
        "模板导出根目录",
        ArgKind::Path,
    ),
    ArgSpec::option(
        "manifest",
        "manifest",
        "增量去重 manifest.jsonl 路径（默认 <export_root>/manifest.jsonl）",
        ArgKind::Path,
    ),
    ArgSpec::option(
        "template",
        "template",
        "导出路径模板",
        ArgKind::String,
    )
    .with_default(ExportProjector::DEFAULT_TEMPLATE),
    ArgSpec::option(
        "skip_dirs",
        "skip-dirs",
        "排除的子目录名（逗号分隔）",
        ArgKind::String,
    )
    .with_default("venire-chapters"),
    ArgSpec::option(
        "allow_copy_fallback",
        "allow-copy-fallback",
        "跨卷无法硬链接/克隆时允许回退复制",
        ArgKind::Boolean,
    ),
    ArgSpec::option(
        "dry_run",
        "dry-run",
        "仅扫描统计与输出待导出清单，不写入文件或 manifest",
        ArgKind::Boolean,
    ),
];

#[async_trait]
impl CommandHandler for CrossSourceExportBatchHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "cross.source.export_batch",
            namespace: "cross",
            path: &["source", "export-batch"],
            summary: "批量扫描 comic_info.json 并按 manifest.jsonl 增量零拷贝导出作品",
            args: EXPORT_BATCH_ARGS,
            permissions: Permissions::LocalFsWrite,
            streaming: true,
            output_schema: json!({
                "type": "object",
                "properties": {
                    "downloads_root": {"type": "string"},
                    "export_root": {"type": "string"},
                    "manifest_path": {"type": "string"},
                    "dry_run": {"type": "boolean"},
                    "total_dirs": {"type": "integer"},
                    "already_exported": {"type": "integer"},
                    "missing_metadata": {"type": "integer"},
                    "no_images": {"type": "integer"},
                    "exported_works": {"type": "integer"},
                    "exported_files": {"type": "integer"},
                    "extra_disk_bytes": {"type": "integer"},
                    "works": {"type": "array"}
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
        let downloads_root = input["downloads_root"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .map(std::path::PathBuf::from)
            .unwrap_or_else(|| {
                ctx.profile
                    .freya_root
                    .join("projects")
                    .join("rossi")
                    .join("downloads")
            });
        if !downloads_root.is_dir() {
            return Err(CliError::NotFound(format!(
                "downloads_root 不存在或不是目录: {}",
                downloads_root.display()
            )));
        }

        let export_root_str = input["export_root"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| CliError::InvalidArgument("缺少 export_root 参数".to_string()))?;
        let export_root = std::path::PathBuf::from(export_root_str);

        let manifest_path = input["manifest"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .map(std::path::PathBuf::from)
            .unwrap_or_else(|| export_root.join("manifest.jsonl"));

        let template = input["template"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or(ExportProjector::DEFAULT_TEMPLATE);
        let skip_dirs: std::collections::BTreeSet<String> = input["skip_dirs"]
            .as_str()
            .unwrap_or("venire-chapters")
            .split(',')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();
        let allow_copy = input["allow_copy_fallback"].as_bool().unwrap_or(false);
        let dry_run = input["dry_run"].as_bool().unwrap_or(false);

        let mut exported_keys = load_exported_keys(&manifest_path);
        let projector = ExportProjector::new(&export_root, template);

        let dirs = discover_work_dirs(&downloads_root, &skip_dirs)?;

        let total_dirs = dirs.len();
        let mut already_exported = 0usize;
        let mut missing_metadata = 0usize;
        let mut no_images = 0usize;
        let mut exported_works = 0usize;
        let mut exported_files_total = 0usize;
        let mut extra_disk_bytes_total = 0u64;
        let mut works_report = Vec::new();

        for (idx, (dir_name, dir_path)) in dirs.iter().enumerate() {
            if total_dirs > 0 {
                let ratio = (idx as f32) / (total_dirs as f32);
                sink.emit_event(&StreamEvent::progress(
                    "cross.source.export_batch",
                    format!("[{}/{}] 检查 {dir_name}", idx + 1, total_dirs),
                    ratio,
                ));
            }

            if exported_keys.contains(dir_name) {
                already_exported += 1;
                continue;
            }

            let Some(comic_info_path) = find_comic_info_file(dir_path) else {
                missing_metadata += 1;
                continue;
            };
            let meta = match parse_comic_info_json(&comic_info_path, dir_name) {
                Ok(m) => m,
                Err(reason) => {
                    missing_metadata += 1;
                    works_report.push(json!({
                        "dir_name": dir_name,
                        "status": "invalid_metadata",
                        "reason": reason,
                    }));
                    continue;
                }
            };

            if exported_keys.contains(&meta.work_id) {
                already_exported += 1;
                continue;
            }

            let images = collect_image_files(dir_path)?;
            if images.is_empty() {
                no_images += 1;
                works_report.push(json!({
                    "dir_name": dir_name,
                    "work_id": meta.work_id,
                    "status": "no_images",
                }));
                continue;
            }

            if dry_run {
                exported_works += 1;
                exported_files_total += images.len();
                works_report.push(json!({
                    "dir_name": dir_name,
                    "work_id": meta.work_id,
                    "title": meta.title,
                    "artist_name": meta.artist_name,
                    "artist_id": meta.artist_id,
                    "page_count": images.len(),
                    "status": "would_export",
                }));
                continue;
            }

            let mut exported_paths = Vec::with_capacity(images.len());
            let mut work_extra_bytes = 0u64;
            for (page_index, (img_path, ext)) in images.iter().enumerate() {
                let projected = projector
                    .project_file(
                        img_path,
                        &TemplateMetadata {
                            artist_name: meta.artist_name.clone(),
                            artist_id: meta.artist_id.clone(),
                            work_id: meta.work_id.clone(),
                            title: meta.title.clone(),
                            page_index,
                            extension: ext.clone(),
                        },
                        allow_copy,
                    )
                    .map_err(|e| CliError::Internal(e.to_string()))?;
                work_extra_bytes += projected.extra_disk_bytes;
                exported_paths.push(projected.exported_path.display().to_string());
            }

            let record = json!({
                "dir_name": dir_name,
                "work_id": meta.work_id,
                "title": meta.title,
                "artist_name": meta.artist_name,
                "artist_id": meta.artist_id,
                "source_dir": dir_path.display().to_string(),
                "page_count": exported_paths.len(),
                "exported_files": exported_paths,
                "extra_disk_bytes": work_extra_bytes,
            });
            append_manifest_line(&manifest_path, &record)?;
            exported_keys.insert(dir_name.clone());
            exported_keys.insert(meta.work_id.clone());

            exported_works += 1;
            exported_files_total += images.len();
            extra_disk_bytes_total += work_extra_bytes;
            works_report.push(json!({
                "dir_name": dir_name,
                "work_id": meta.work_id,
                "title": meta.title,
                "artist_name": meta.artist_name,
                "page_count": images.len(),
                "extra_disk_bytes": work_extra_bytes,
                "status": "exported",
            }));
        }

        sink.emit_event(&StreamEvent::progress(
            "cross.source.export_batch",
            format!(
                "{}完成：扫描 {total_dirs}，已存在 {already_exported}，缺元数据 {missing_metadata}，无图 {no_images}，本次{} {exported_works}（{exported_files_total} 文件）",
                if dry_run { "预演" } else { "导出" },
                if dry_run { "拟导出" } else { "导出" },
            ),
            1.0,
        ));

        Ok(json!({
            "downloads_root": downloads_root.display().to_string(),
            "export_root": export_root.display().to_string(),
            "manifest_path": manifest_path.display().to_string(),
            "dry_run": dry_run,
            "total_dirs": total_dirs,
            "already_exported": already_exported,
            "missing_metadata": missing_metadata,
            "no_images": no_images,
            "exported_works": exported_works,
            "exported_files": exported_files_total,
            "extra_disk_bytes": extra_disk_bytes_total,
            "works": works_report,
        }))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;
    use venire_cli_core::{CapabilityRegistry, OutputFormat, VenireProfile};

    struct NoopSink;
    impl OutputSink for NoopSink {
        fn format(&self) -> OutputFormat {
            OutputFormat::Json
        }
        fn emit_event(&self, _event: &StreamEvent) {}
        fn emit_result(&self, _result: &Value) {}
    }

    fn make_ctx(freya_root: &Path) -> RuntimeContext {
        let profile = VenireProfile::resolve("test", Some(freya_root), None);
        RuntimeContext::new(profile, Arc::new(CapabilityRegistry::new()))
    }

    fn make_temp_dir(label: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "venire_export_batch_{label}_{}",
            std::process::id()
        ));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[tokio::test]
    async fn export_batch_respects_skip_dirs_manifest_and_dry_run() {
        let base = make_temp_dir("flow");
        let downloads = base.join("downloads");
        let export_root = base.join("export");
        let manifest = export_root.join("manifest.jsonl");
        std::fs::create_dir_all(&downloads).unwrap();

        // Excluded dir
        std::fs::create_dir_all(downloads.join("venire-chapters")).unwrap();

        // Already exported work
        let w_done = downloads.join("work_done");
        std::fs::create_dir_all(&w_done).unwrap();
        std::fs::write(
            w_done.join("comic_info.json"),
            r#"{"work_id":"100","title":"Done","artist":"ArtistA"}"#,
        )
        .unwrap();
        std::fs::write(w_done.join("01.png"), b"png").unwrap();

        // Missing comic_info.json
        let w_no_meta = downloads.join("work_no_meta");
        std::fs::create_dir_all(&w_no_meta).unwrap();
        std::fs::write(w_no_meta.join("01.png"), b"png").unwrap();

        // New work ready to export
        let w_new = downloads.join("work_new");
        std::fs::create_dir_all(&w_new).unwrap();
        std::fs::write(
            w_new.join("comic_info.json"),
            r#"{"comicId":"200","title":"New Work","artists":["ArtistB"]}"#,
        )
        .unwrap();
        std::fs::write(w_new.join("01.png"), b"img1").unwrap();
        std::fs::write(w_new.join("02.jpg"), b"img2").unwrap();

        std::fs::create_dir_all(&export_root).unwrap();
        std::fs::write(&manifest, "{\"workId\":\"100\"}\n").unwrap();

        let ctx = make_ctx(&base);
        let handler = CrossSourceExportBatchHandler;

        // Dry run first
        let dry = handler
            .execute(
                &ctx,
                json!({
                    "downloads_root": downloads,
                    "export_root": export_root,
                    "manifest": manifest,
                    "dry_run": true,
                }),
                &NoopSink,
            )
            .await
            .unwrap();
        assert_eq!(dry["total_dirs"], 3);
        assert_eq!(dry["already_exported"], 1);
        assert_eq!(dry["missing_metadata"], 1);
        assert_eq!(dry["exported_works"], 1);
        assert_eq!(dry["exported_files"], 2);
        assert!(!export_root.join("ArtistB").exists());

        // Real export
        let real = handler
            .execute(
                &ctx,
                json!({
                    "downloads_root": downloads,
                    "export_root": export_root,
                    "manifest": manifest,
                    "allow_copy_fallback": true,
                }),
                &NoopSink,
            )
            .await
            .unwrap();
        assert_eq!(real["exported_works"], 1);
        assert_eq!(real["exported_files"], 2);
        assert!(export_root.join("ArtistB/200_New Work_p00.png").is_file());
        assert!(export_root.join("ArtistB/200_New Work_p01.jpg").is_file());

        // Re-run is idempotent
        let second = handler
            .execute(
                &ctx,
                json!({
                    "downloads_root": downloads,
                    "export_root": export_root,
                    "manifest": manifest,
                    "allow_copy_fallback": true,
                }),
                &NoopSink,
            )
            .await
            .unwrap();
        assert_eq!(second["already_exported"], 2);
        assert_eq!(second["exported_works"], 0);

        let _ = std::fs::remove_dir_all(&base);
    }

    #[tokio::test]
    async fn export_batch_supports_nested_rossi_layout_and_magic_bytes() {
        let base = make_temp_dir("nested_rossi");
        let downloads = base.join("downloads");
        let export_root = base.join("export");
        let manifest = export_root.join("manifest.jsonl");
        let work = downloads.join("f_src_hash").join("f_comic_hash");
        let pages = work.join("f_chapter_hash");
        std::fs::create_dir_all(&pages).unwrap();

        std::fs::write(
            work.join("processed_comic_info.json"),
            r#"{"comicInfo":{"id":"374566","title":"Demo Comic","creator":{"name":"ArtistR"}}}"#,
        )
        .unwrap();
        // Extensionless JPEG and PNG magic bytes
        std::fs::write(pages.join("f_page_1"), b"\xFF\xD8\xFF\xE0demo").unwrap();
        std::fs::write(pages.join("f_page_2"), b"\x89PNG\r\n\x1a\ndemo").unwrap();

        let ctx = make_ctx(&base);
        let handler = CrossSourceExportBatchHandler;
        let out = handler
            .execute(
                &ctx,
                json!({
                    "downloads_root": downloads,
                    "export_root": export_root,
                    "manifest": manifest,
                    "allow_copy_fallback": true,
                }),
                &NoopSink,
            )
            .await
            .unwrap();
        assert_eq!(out["total_dirs"], 1);
        assert_eq!(out["exported_works"], 1);
        assert_eq!(out["exported_files"], 2);
        assert!(export_root.join("ArtistR/374566_Demo Comic_p00.jpg").is_file());
        assert!(export_root.join("ArtistR/374566_Demo Comic_p01.png").is_file());

        let _ = std::fs::remove_dir_all(&base);
    }
}
