use std::io::{self, Write};
use std::sync::Mutex;

use serde::Serialize;
use serde_json::Value;

/// CLI 输出模式：人类可读 / 完整 JSON / 流式 NDJSON。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum OutputFormat {
    #[default]
    Human,
    Json,
    Ndjson,
}

impl OutputFormat {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "human" | "text" => Some(Self::Human),
            "json" => Some(Self::Json),
            "ndjson" | "jsonl" => Some(Self::Ndjson),
            _ => None,
        }
    }
}

/// 流式进度或状态事件帧（对齐 ADR-0014 NDJSON 事件语义）。
#[derive(Debug, Clone, Serialize)]
pub struct StreamEvent {
    #[serde(rename = "type")]
    pub kind: &'static str,
    pub topic: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub progress: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub payload: Option<Value>,
}

impl StreamEvent {
    pub fn progress(topic: impl Into<String>, message: impl Into<String>, progress: f32) -> Self {
        Self {
            kind: "event",
            topic: topic.into(),
            message: message.into(),
            progress: Some(progress.clamp(0.0, 1.0)),
            payload: None,
        }
    }

    pub fn info(topic: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            kind: "event",
            topic: topic.into(),
            message: message.into(),
            progress: None,
            payload: None,
        }
    }
}

/// 统一输出汇：隔离业务执行与终端/管道/MCP 渲染细节。
pub trait OutputSink: Send + Sync {
    fn format(&self) -> OutputFormat;
    fn emit_event(&self, event: &StreamEvent);
    fn emit_result(&self, result: &Value);
}

/// 标准输出实现（线程安全，防止并发流式事件交错撕裂）。
pub struct StdoutOutputSink {
    format: OutputFormat,
    lock: Mutex<()>,
}

impl StdoutOutputSink {
    pub fn new(format: OutputFormat) -> Self {
        Self {
            format,
            lock: Mutex::new(()),
        }
    }
}

impl OutputSink for StdoutOutputSink {
    fn format(&self) -> OutputFormat {
        self.format
    }

    fn emit_event(&self, event: &StreamEvent) {
        let _guard = self.lock.lock().expect("stdout sink lock poisoned");
        match self.format {
            OutputFormat::Ndjson => {
                if let Ok(line) = serde_json::to_string(event) {
                    let mut out = io::stdout().lock();
                    let _ = writeln!(out, "{line}");
                    let _ = out.flush();
                }
            }
            OutputFormat::Human => {
                let mut err = io::stderr().lock();
                if let Some(p) = event.progress {
                    let _ = writeln!(err, "[{} {:.0}%] {}", event.topic, p * 100.0, event.message);
                } else {
                    let _ = writeln!(err, "[{}] {}", event.topic, event.message);
                }
            }
            OutputFormat::Json => {
                // 纯 JSON 模式下将进度事件写往 stderr，保持 stdout 为单一合法 JSON 文档。
                let mut err = io::stderr().lock();
                let _ = writeln!(err, "[{}] {}", event.topic, event.message);
            }
        }
    }

    fn emit_result(&self, result: &Value) {
        let _guard = self.lock.lock().expect("stdout sink lock poisoned");
        let mut out = io::stdout().lock();
        match self.format {
            OutputFormat::Json => {
                let sanitized = strip_human_output_field(result);
                if let Ok(pretty) = serde_json::to_string_pretty(&sanitized) {
                    let _ = writeln!(out, "{pretty}");
                }
            }
            OutputFormat::Ndjson => {
                let sanitized = strip_human_output_field(result);
                let envelope = serde_json::json!({
                    "type": "result",
                    "data": sanitized,
                });
                if let Ok(line) = serde_json::to_string(&envelope) {
                    let _ = writeln!(out, "{line}");
                }
            }
            OutputFormat::Human => {
                if let Some(rendered) = result.get("_human_output").and_then(Value::as_str) {
                    let _ = writeln!(out, "{rendered}");
                } else if let Ok(pretty) = serde_json::to_string_pretty(result) {
                    let _ = writeln!(out, "{pretty}");
                }
            }
        }
        let _ = out.flush();
    }
}

fn strip_human_output_field(result: &Value) -> Value {
    match result {
        Value::Object(map) if map.contains_key("_human_output") => {
            let mut cloned = map.clone();
            cloned.remove("_human_output");
            Value::Object(cloned)
        }
        other => other.clone(),
    }
}
