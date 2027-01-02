use std::path::Path;

use async_trait::async_trait;
use serde_json::{Value, json};
use venire_cli_core::{
    ArgKind, ArgSpec, CliError, CliResult, CommandDescriptor, CommandHandler, OutputSink,
    Permissions, RuntimeContext, StreamEvent,
};
use venire_translation_core::{Error as TranslateError, IndexModel, Provider, Request, Translator};

pub(crate) struct CrossTranslateHandler;

const MAX_BATCH_TEXTS: usize = 64;

const TRANSLATE_ARGS: &[ArgSpec] = &[
    ArgSpec::option(
        "provider",
        "provider",
        "翻译后端：index_translate | google | local_model",
        ArgKind::String,
    )
    .with_default("index_translate"),
    ArgSpec::option(
        "model",
        "model",
        "模型名（Index-Translate-2B / 9B / 35B-A3B 或 local_model 模型名）",
        ArgKind::String,
    )
    .with_default("Index-Translate-2B"),
    ArgSpec::option(
        "base_url",
        "base-url",
        "local_model 后端的本机 loopback OpenAI-compatible 地址",
        ArgKind::String,
    ),
    ArgSpec::option("source", "source", "源语言标签（如 ja / en / auto）", ArgKind::String),
    ArgSpec::option("target", "target", "目标语言标签（默认 zh）", ArgKind::String)
        .with_default("zh"),
    ArgSpec::option(
        "texts",
        "texts",
        "待翻译文本 JSON 数组字符串（如 '[\"hello\"]'）",
        ArgKind::String,
    ),
    ArgSpec::option(
        "input_file",
        "input-file",
        "待翻译文本文件路径（JSON 字符串数组或逐行纯文本）",
        ArgKind::Path,
    ),
    ArgSpec::option(
        "enable_thinking",
        "enable-thinking",
        "为 Index-Translate 开启思考模式",
        ArgKind::Boolean,
    ),
];

fn parse_index_model(raw: &str) -> CliResult<IndexModel> {
    match raw.trim() {
        "" | "Index-Translate-2B" | "2b" | "2B" => Ok(IndexModel::TwoB),
        "Index-Translate-9B" | "9b" | "9B" => Ok(IndexModel::NineB),
        "Index-Translate-35B-A3B" | "35b" | "35B" | "35B-A3B" => Ok(IndexModel::ThirtyFiveB),
        other => Err(CliError::InvalidArgument(format!(
            "不支持的 Index-Translate 模型: {other}（可选 Index-Translate-2B / Index-Translate-9B / Index-Translate-35B-A3B）"
        ))),
    }
}

fn build_provider(input: &Value) -> CliResult<(String, Provider)> {
    let kind = input["provider"]
        .as_str()
        .unwrap_or("index_translate")
        .trim()
        .to_ascii_lowercase();
    match kind.as_str() {
        "index_translate" | "index-translate" | "index" => {
            let model_raw = input["model"].as_str().unwrap_or("Index-Translate-2B");
            let model = parse_index_model(model_raw)?;
            let enable_thinking = input["enable_thinking"].as_bool().unwrap_or(false);
            Ok((
                "index_translate".to_string(),
                Provider::IndexTranslate {
                    model,
                    enable_thinking,
                },
            ))
        }
        "google" => Ok(("google".to_string(), Provider::Google)),
        "local_model" | "local-model" | "local" => {
            let base_url = input["base_url"]
                .as_str()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .ok_or_else(|| {
                    CliError::InvalidArgument("local_model 需要传入 --base-url".to_string())
                })?
                .to_string();
            let model = input["model"]
                .as_str()
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .ok_or_else(|| {
                    CliError::InvalidArgument("local_model 需要传入 --model".to_string())
                })?
                .to_string();
            Ok((
                "local_model".to_string(),
                Provider::LocalModel { base_url, model },
            ))
        }
        other => Err(CliError::InvalidArgument(format!(
            "不支持的翻译后端: {other}（可选 index_translate | google | local_model）"
        ))),
    }
}

fn load_texts(input: &Value) -> CliResult<Vec<String>> {
    if let Some(raw_json) = input["texts"].as_str().filter(|s| !s.trim().is_empty()) {
        let parsed: Vec<String> = serde_json::from_str(raw_json).map_err(|e| {
            CliError::InvalidArgument(format!("--texts 必须是合法的 JSON 字符串数组: {e}"))
        })?;
        return Ok(parsed);
    }
    if let Some(file_path) = input["input_file"]
        .as_str()
        .filter(|s| !s.trim().is_empty())
    {
        let content = std::fs::read_to_string(Path::new(file_path)).map_err(CliError::Io)?;
        let trimmed = content.trim();
        if trimmed.starts_with('[') {
            let parsed: Vec<String> = serde_json::from_str(trimmed).map_err(|e| {
                CliError::InvalidArgument(format!("--input-file JSON 数组解析失败: {e}"))
            })?;
            return Ok(parsed);
        }
        return Ok(content.lines().map(str::to_owned).collect());
    }
    Err(CliError::InvalidArgument(
        "必须提供 --texts 或 --input-file".to_string(),
    ))
}

fn map_error(err: TranslateError) -> CliError {
    CliError::Internal(format!("翻译失败: {err}"))
}

fn run_batch_sync(
    provider: Provider,
    source: Option<String>,
    target: String,
    texts: Vec<String>,
) -> CliResult<Vec<String>> {
    let rt = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .map_err(CliError::Io)?;
    let translator = Translator::default();
    let req = Request {
        provider,
        source,
        target,
        texts,
    };
    rt.block_on(translator.translate(&req)).map_err(map_error)
}

#[async_trait]
impl CommandHandler for CrossTranslateHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "cross.translate",
            namespace: "cross",
            path: &["translate"],
            summary: "调用 Venire/Ptilo 共享 Rust 翻译综合引擎批量翻译文本",
            args: TRANSLATE_ARGS,
            permissions: Permissions::ReadOnly,
            streaming: true,
            output_schema: json!({
                "type": "object",
                "properties": {
                    "provider": {"type": "string"},
                    "target": {"type": "string"},
                    "count": {"type": "integer"},
                    "texts": {"type": "array", "items": {"type": "string"}}
                }
            }),
        }
    }

    async fn execute(
        &self,
        _ctx: &RuntimeContext,
        input: Value,
        sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        let (provider_name, provider) = build_provider(&input)?;
        let source = input["source"]
            .as_str()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_owned);
        let target = input["target"].as_str().unwrap_or("zh").trim().to_string();
        let texts = load_texts(&input)?;

        if texts.is_empty() {
            return Ok(json!({
                "provider": provider_name,
                "target": target,
                "count": 0,
                "texts": [],
            }));
        }

        let total = texts.len();
        let mut out: Vec<String> = Vec::with_capacity(total);
        for (idx, chunk) in texts.chunks(MAX_BATCH_TEXTS).enumerate() {
            let done = idx * MAX_BATCH_TEXTS;
            sink.emit_event(&StreamEvent::progress(
                "cross.translate",
                format!("正在翻译 {}/{total}...", (done + chunk.len()).min(total)),
                (done as f32) / (total as f32),
            ));
            let prov = provider.clone();
            let src = source.clone();
            let tgt = target.clone();
            let batch = chunk.to_vec();
            let translated = tokio::task::spawn_blocking(move || {
                run_batch_sync(prov, src, tgt, batch)
            })
            .await
            .map_err(|e| CliError::Internal(format!("翻译任务线程异常: {e}")))??;
            out.extend(translated);
        }

        Ok(json!({
            "provider": provider_name,
            "target": target,
            "count": out.len(),
            "texts": out,
        }))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_provider_defaults_to_index_translate() {
        let (name, prov) = build_provider(&json!({})).unwrap();
        assert_eq!(name, "index_translate");
        assert!(matches!(prov, Provider::IndexTranslate { .. }));
    }

    #[test]
    fn parse_provider_rejects_unknown_model() {
        let err = build_provider(&json!({
            "provider": "index_translate",
            "model": "unknown-model"
        }))
        .unwrap_err();
        assert!(err.to_string().contains("Index-Translate"));
    }

    #[test]
    fn load_texts_parses_json_array() {
        let items = load_texts(&json!({"texts": "[\"foo\",\"bar\"]"})).unwrap();
        assert_eq!(items, vec!["foo", "bar"]);
    }
}
