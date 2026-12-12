use std::collections::BTreeSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use async_trait::async_trait;
use serde_json::{Value, json};
use venire_cli_core::{
    ArgKind, ArgSpec, CliError, CliResult, CommandDescriptor, CommandHandler, OutputSink,
    Permissions, RuntimeContext,
};

const VALID_CONFIGS: &[&str] = &["debug", "profile", "release"];

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
enum LogLevel {
    Debug = 0,
    Info = 1,
    Warn = 2,
    Error = 3,
}

impl LogLevel {
    fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "d" | "debug" | "trace" => Some(Self::Debug),
            "i" | "info" => Some(Self::Info),
            "w" | "warn" | "warning" => Some(Self::Warn),
            "e" | "err" | "error" | "fatal" => Some(Self::Error),
            _ => None,
        }
    }

    fn as_str(self) -> &'static str {
        match self {
            Self::Debug => "debug",
            Self::Info => "info",
            Self::Warn => "warn",
            Self::Error => "error",
        }
    }

    fn all() -> [Self; 4] {
        [Self::Debug, Self::Info, Self::Warn, Self::Error]
    }
}

#[derive(Debug, Clone)]
struct LevelFilter {
    allowed: BTreeSet<LogLevel>,
}

impl LevelFilter {
    fn parse(level_raw: &str, min_level_raw: Option<&str>) -> CliResult<Self> {
        let mut allowed = BTreeSet::new();
        let trimmed = level_raw.trim();
        if trimmed.is_empty() || trimmed.eq_ignore_ascii_case("all") {
            allowed.extend(LogLevel::all());
        } else {
            for token in trimmed.split(',') {
                let part = token.trim();
                if part.is_empty() {
                    continue;
                }
                if part.eq_ignore_ascii_case("all") {
                    allowed.extend(LogLevel::all());
                    continue;
                }
                if let Some(base_raw) = part.strip_suffix('+') {
                    let base = LogLevel::parse(base_raw).ok_or_else(|| {
                        CliError::InvalidArgument(format!(
                            "未知日志等级 `{part}`，可选: all | debug | info | warn | error（支持逗号多选或 warn+）"
                        ))
                    })?;
                    for lvl in LogLevel::all() {
                        if lvl >= base {
                            allowed.insert(lvl);
                        }
                    }
                } else {
                    let lvl = LogLevel::parse(part).ok_or_else(|| {
                        CliError::InvalidArgument(format!(
                            "未知日志等级 `{part}`，可选: all | debug | info | warn | error（支持逗号多选或 warn+）"
                        ))
                    })?;
                    allowed.insert(lvl);
                }
            }
        }

        if let Some(min_raw) = min_level_raw.map(str::trim).filter(|s| !s.is_empty()) {
            let min_lvl = LogLevel::parse(min_raw).ok_or_else(|| {
                CliError::InvalidArgument(format!(
                    "未知最低日志等级 `{min_raw}`，可选: debug | info | warn | error"
                ))
            })?;
            allowed.retain(|lvl| *lvl >= min_lvl);
        }

        Ok(Self { allowed })
    }

    fn matches(&self, level: LogLevel) -> bool {
        self.allowed.contains(&level)
    }

    fn describe(&self) -> String {
        if self.allowed.len() == 4 {
            return "all".to_string();
        }
        self.allowed
            .iter()
            .map(|l| l.as_str())
            .collect::<Vec<_>>()
            .join(",")
    }
}

#[derive(Debug, Clone)]
struct ConfigFilter {
    allowed: BTreeSet<String>,
}

impl ConfigFilter {
    fn parse(raw: &str) -> CliResult<Self> {
        let mut allowed = BTreeSet::new();
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed.eq_ignore_ascii_case("all") {
            for cfg in VALID_CONFIGS {
                allowed.insert((*cfg).to_string());
            }
            return Ok(Self { allowed });
        }
        for token in trimmed.split(',') {
            let norm = token.trim().to_ascii_lowercase();
            if norm.is_empty() {
                continue;
            }
            if norm == "all" {
                for cfg in VALID_CONFIGS {
                    allowed.insert((*cfg).to_string());
                }
                continue;
            }
            if VALID_CONFIGS.contains(&norm.as_str()) {
                allowed.insert(norm);
            } else {
                return Err(CliError::InvalidArgument(format!(
                    "未知构建配置 `{token}`，可选: all | debug | profile | release（支持逗号多选）"
                )));
            }
        }
        Ok(Self { allowed })
    }

    fn matches(&self, build_mode: &str) -> bool {
        let norm = build_mode.trim().to_ascii_lowercase();
        self.allowed.contains(&norm)
    }

    fn describe(&self) -> String {
        if self.allowed.len() == VALID_CONFIGS.len() {
            return "all".to_string();
        }
        self.allowed.iter().cloned().collect::<Vec<_>>().join(",")
    }
}

#[derive(Debug, Clone)]
struct SessionFile {
    app: String,
    session_id: String,
    build_mode: String,
    path: PathBuf,
    modified_ms: u64,
}

#[derive(Debug, Clone)]
struct ParsedLogEntry {
    id: String,
    session_id: String,
    app: String,
    build_mode: String,
    pid: Option<u64>,
    timestamp: String,
    timestamp_ms: i64,
    level: LogLevel,
    source: String,
    tag: String,
    message: String,
    error: Option<String>,
    stack_trace: Option<String>,
    duration_ms: Option<u64>,
}

impl ParsedLogEntry {
    fn to_json(&self) -> Value {
        let mut obj = json!({
            "id": self.id,
            "sessionId": self.session_id,
            "app": self.app,
            "buildMode": self.build_mode,
            "timestamp": self.timestamp,
            "timestampMs": self.timestamp_ms,
            "level": self.level.as_str(),
            "source": self.source,
            "tag": self.tag,
            "message": self.message,
        });
        if let Some(map) = obj.as_object_mut() {
            if let Some(pid) = self.pid {
                map.insert("pid".to_string(), json!(pid));
            }
            if let Some(ref err) = self.error {
                map.insert("error".to_string(), json!(err));
            }
            if let Some(ref st) = self.stack_trace {
                map.insert("stackTrace".to_string(), json!(st));
            }
            if let Some(dur) = self.duration_ms {
                map.insert("durationMs".to_string(), json!(dur));
            }
        }
        obj
    }

    fn format_human_line(&self) -> String {
        let time_short = self
            .timestamp
            .split('T')
            .nth(1)
            .map(|s| s.trim_end_matches('Z'))
            .unwrap_or(self.timestamp.as_str());
        let dur_part = self
            .duration_ms
            .map(|ms| format!(" ({ms}ms)"))
            .unwrap_or_default();
        let err_part = self
            .error
            .as_deref()
            .filter(|s| !s.is_empty())
            .map(|e| format!(" | {e}"))
            .unwrap_or_default();
        let mut line = format!(
            "[{}][{}][{}][{}][{}] {}{}{}",
            time_short,
            self.build_mode.to_ascii_uppercase(),
            self.source.to_ascii_uppercase(),
            self.level.as_str().to_ascii_uppercase(),
            self.tag,
            self.message,
            dur_part,
            err_part,
        );
        if let Some(ref st) = self.stack_trace {
            let trimmed = st.trim();
            if !trimmed.is_empty() {
                for stack_line in trimmed.lines() {
                    line.push('\n');
                    line.push_str("    ");
                    line.push_str(stack_line);
                }
            }
        }
        line
    }
}

pub struct CrossLogsHandler;

const CROSS_LOGS_ARGS: &[ArgSpec] = &[
    ArgSpec::option(
        "level",
        "level",
        "日志等级筛选：all | debug | info | warn | error（支持逗号多选如 warn,error，或 warn+ 表示警告及以上）",
        ArgKind::String,
    )
    .with_short('l')
    .with_default("all"),
    ArgSpec::option(
        "min_level",
        "min-level",
        "最低日志等级阈值：debug | info | warn | error（例如 warn 表示仅输出 warn 与 error）",
        ArgKind::String,
    ),
    ArgSpec::option(
        "config",
        "config",
        "构建配置筛选：all | debug | profile | release（支持逗号多选如 debug,profile）",
        ArgKind::String,
    )
    .with_short('c')
    .with_default("all"),
    ArgSpec::option(
        "app",
        "app",
        "应用范围：all | venire | ptilo | rossi",
        ArgKind::String,
    )
    .with_short('a')
    .with_default("all"),
    ArgSpec::option(
        "source",
        "source",
        "来源通道：all | flutter | rust | rpc | network | system",
        ArgKind::String,
    )
    .with_default("all"),
    ArgSpec::option(
        "lines",
        "lines",
        "输出最后多少条匹配日志（默认 80）",
        ArgKind::Integer,
    )
    .with_short('n')
    .with_default("80"),
    ArgSpec::option(
        "session",
        "session",
        "会话选择：latest（默认，自动取最近一次运行/卡死前会话）| all | 指定会话文件名",
        ArgKind::String,
    )
    .with_default("latest"),
    ArgSpec::option(
        "query",
        "query",
        "关键词筛选（匹配 tag / message / error / stackTrace）",
        ArgKind::String,
    )
    .with_short('q'),
    ArgSpec::option(
        "no_crash_reports",
        "no-crash-reports",
        "跳过扫描 macOS DiagnosticReports 系统卡死/崩溃报告",
        ArgKind::Boolean,
    ),
];

#[async_trait]
impl CommandHandler for CrossLogsHandler {
    fn descriptor(&self) -> CommandDescriptor {
        CommandDescriptor {
            id: "cross.logs",
            namespace: "cross",
            path: &["logs"],
            summary: "自动获取应用卡死/崩溃前的最后日志（支持按日志等级与 debug/profile/release 配置筛选）",
            args: CROSS_LOGS_ARGS,
            permissions: Permissions::ReadOnly,
            streaming: false,
            output_schema: json!({
                "type": "object",
                "properties": {
                    "logs_dir": {"type": "string"},
                    "filters": {"type": "object"},
                    "sessions_scanned": {"type": "array"},
                    "matched_count": {"type": "integer"},
                    "returned_count": {"type": "integer"},
                    "entries": {"type": "array"},
                    "system_crash_reports": {"type": "array"}
                }
            }),
        }
    }

    async fn execute(
        &self,
        ctx: &RuntimeContext,
        input: Value,
        _sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        let level_raw = input["level"].as_str().unwrap_or("all");
        let min_level_raw = input["min_level"].as_str();
        let config_raw = input["config"].as_str().unwrap_or("all");
        let app_raw = input["app"].as_str().unwrap_or("all").trim().to_ascii_lowercase();
        let source_raw = input["source"].as_str().unwrap_or("all").trim().to_ascii_lowercase();
        let lines = input["lines"].as_i64().unwrap_or(80);
        if lines <= 0 {
            return Err(CliError::InvalidArgument("lines 必须大于 0".to_string()));
        }
        let limit = lines as usize;
        let session_sel = input["session"].as_str().unwrap_or("latest").trim();
        let query = input["query"]
            .as_str()
            .unwrap_or("")
            .trim()
            .to_ascii_lowercase();
        let no_crash_reports = input["no_crash_reports"].as_bool().unwrap_or(false);

        let level_filter = LevelFilter::parse(level_raw, min_level_raw)?;
        let config_filter = ConfigFilter::parse(config_raw)?;

        let logs_root = ctx.profile.freya_layout().logs_dir();
        let all_sessions = discover_sessions(&logs_root, &app_raw, &config_filter);
        let selected_sessions = select_sessions(&all_sessions, session_sel)?;

        let mut matched_entries = Vec::new();
        let mut truncated_lines = 0usize;
        for session in &selected_sessions {
            let (entries, skipped) = read_session_entries(session);
            truncated_lines += skipped;
            for entry in entries {
                if !config_filter.matches(&entry.build_mode) {
                    continue;
                }
                if !level_filter.matches(entry.level) {
                    continue;
                }
                if source_raw != "all" && !source_raw.is_empty() && entry.source != source_raw {
                    continue;
                }
                if !query.is_empty() && !entry_matches_query(&entry, &query) {
                    continue;
                }
                matched_entries.push(entry);
            }
        }

        if selected_sessions.len() > 1 {
            matched_entries.sort_by_key(|e| e.timestamp_ms);
        }

        let total_matched = matched_entries.len();
        let tail_start = total_matched.saturating_sub(limit);
        let returned: Vec<ParsedLogEntry> = matched_entries.into_iter().skip(tail_start).collect();

        let crash_reports = if no_crash_reports {
            Vec::new()
        } else {
            discover_macos_crash_reports(&app_raw)
        };

        let human_output = render_human_output(
            &logs_root,
            &selected_sessions,
            &level_filter,
            &config_filter,
            &app_raw,
            &source_raw,
            &query,
            total_matched,
            &returned,
            truncated_lines,
            &crash_reports,
        );

        let sessions_json: Vec<Value> = selected_sessions
            .iter()
            .map(|s| {
                json!({
                    "app": s.app,
                    "sessionId": s.session_id,
                    "buildMode": s.build_mode,
                    "path": s.path.display().to_string(),
                    "modifiedMs": s.modified_ms,
                })
            })
            .collect();

        let entries_json: Vec<Value> = returned.iter().map(ParsedLogEntry::to_json).collect();

        Ok(json!({
            "logs_dir": logs_root.display().to_string(),
            "filters": {
                "level": level_filter.describe(),
                "config": config_filter.describe(),
                "app": app_raw,
                "source": source_raw,
                "session": session_sel,
                "lines": limit,
                "query": query,
            },
            "available_sessions": all_sessions.len(),
            "sessions_scanned": sessions_json,
            "truncated_lines_skipped": truncated_lines,
            "matched_count": total_matched,
            "returned_count": entries_json.len(),
            "entries": entries_json,
            "system_crash_reports": crash_reports,
            "_human_output": human_output,
        }))
    }
}

fn discover_sessions(
    logs_root: &Path,
    app_filter: &str,
    config_filter: &ConfigFilter,
) -> Vec<SessionFile> {
    let mut sessions = Vec::new();
    let Ok(app_dirs) = fs::read_dir(logs_root) else {
        return sessions;
    };

    for dir_entry in app_dirs.flatten() {
        let path = dir_entry.path();
        if !path.is_dir() {
            continue;
        }
        let app_name = dir_entry.file_name().to_string_lossy().to_ascii_lowercase();
        if app_filter != "all" && !app_filter.is_empty() && app_name != app_filter {
            continue;
        }
        let Ok(files) = fs::read_dir(&path) else {
            continue;
        };
        for file_entry in files.flatten() {
            let file_path = file_entry.path();
            if !file_path.is_file() {
                continue;
            }
            let file_name = file_entry.file_name().to_string_lossy().to_string();
            if !file_name.starts_with("session_") || !file_name.ends_with(".jsonl") {
                continue;
            }
            let session_id = file_name.trim_end_matches(".jsonl").to_string();
            let build_mode = infer_session_build_mode(&session_id, &file_path);
            if !config_filter.matches(&build_mode) {
                continue;
            }
            let modified_ms = file_entry
                .metadata()
                .ok()
                .and_then(|m| m.modified().ok())
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .map(|d| d.as_millis() as u64)
                .unwrap_or(0);
            sessions.push(SessionFile {
                app: app_name.clone(),
                session_id,
                build_mode,
                path: file_path,
                modified_ms,
            });
        }
    }

    sessions.sort_by(|a, b| {
        b.modified_ms
            .cmp(&a.modified_ms)
            .then_with(|| b.session_id.cmp(&a.session_id))
    });
    sessions
}

fn infer_session_build_mode(session_id: &str, path: &Path) -> String {
    // 格式: session_<YYYYMMDDTHHMMSS_mmm>_<debug|profile|release>_pid<pid>
    for cfg in VALID_CONFIGS {
        let marker = format!("_{cfg}_pid");
        if session_id.contains(&marker) || session_id.ends_with(&format!("_{cfg}")) {
            return (*cfg).to_string();
        }
    }
    if let Ok(content) = fs::read_to_string(path) {
        for line in content.lines() {
            let trimmed = line.trim();
            if trimmed.is_empty() {
                continue;
            }
            if let Ok(val) = serde_json::from_str::<Value>(trimmed)
                && let Some(mode) = val.get("buildMode").and_then(Value::as_str)
            {
                let norm = mode.trim().to_ascii_lowercase();
                if VALID_CONFIGS.contains(&norm.as_str()) {
                    return norm;
                }
            }
            break;
        }
    }
    "unknown".to_string()
}

fn select_sessions(sessions: &[SessionFile], selector: &str) -> CliResult<Vec<SessionFile>> {
    if sessions.is_empty() {
        return Ok(Vec::new());
    }
    if selector.is_empty() || selector.eq_ignore_ascii_case("latest") {
        return Ok(vec![sessions[0].clone()]);
    }
    if selector.eq_ignore_ascii_case("all") {
        return Ok(sessions.to_vec());
    }
    let needle = selector.trim_end_matches(".jsonl").to_ascii_lowercase();
    let matched: Vec<SessionFile> = sessions
        .iter()
        .filter(|s| s.session_id.to_ascii_lowercase().contains(&needle))
        .cloned()
        .collect();
    if matched.is_empty() {
        return Err(CliError::NotFound(format!(
            "未找到匹配的日志会话 `{selector}`"
        )));
    }
    Ok(matched)
}

fn read_session_entries(session: &SessionFile) -> (Vec<ParsedLogEntry>, usize) {
    let Ok(raw) = fs::read_to_string(&session.path) else {
        return (Vec::new(), 0);
    };
    let mut entries = Vec::new();
    let mut skipped = 0usize;
    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let Ok(val) = serde_json::from_str::<Value>(trimmed) else {
            // 卡死或强杀时最后一行可能写入半截，跳过损坏行不影响前面日志提取。
            skipped += 1;
            continue;
        };
        let Some(level) = val
            .get("level")
            .and_then(Value::as_str)
            .and_then(LogLevel::parse)
        else {
            skipped += 1;
            continue;
        };
        entries.push(ParsedLogEntry {
            id: val
                .get("id")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string(),
            session_id: val
                .get("sessionId")
                .and_then(Value::as_str)
                .unwrap_or(&session.session_id)
                .to_string(),
            app: val
                .get("app")
                .and_then(Value::as_str)
                .unwrap_or(&session.app)
                .to_ascii_lowercase(),
            build_mode: val
                .get("buildMode")
                .and_then(Value::as_str)
                .unwrap_or(&session.build_mode)
                .to_ascii_lowercase(),
            pid: val.get("pid").and_then(Value::as_u64),
            timestamp: val
                .get("timestamp")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string(),
            timestamp_ms: val.get("timestampMs").and_then(Value::as_i64).unwrap_or(0),
            level,
            source: val
                .get("source")
                .and_then(Value::as_str)
                .unwrap_or("flutter")
                .to_ascii_lowercase(),
            tag: val
                .get("tag")
                .and_then(Value::as_str)
                .unwrap_or("app")
                .to_string(),
            message: val
                .get("message")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string(),
            error: val
                .get("error")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            stack_trace: val
                .get("stackTrace")
                .and_then(Value::as_str)
                .map(ToString::to_string),
            duration_ms: val.get("durationMs").and_then(Value::as_u64),
        });
    }
    (entries, skipped)
}

fn entry_matches_query(entry: &ParsedLogEntry, needle_lower: &str) -> bool {
    entry.tag.to_ascii_lowercase().contains(needle_lower)
        || entry.message.to_ascii_lowercase().contains(needle_lower)
        || entry
            .error
            .as_deref()
            .is_some_and(|e| e.to_ascii_lowercase().contains(needle_lower))
        || entry
            .stack_trace
            .as_deref()
            .is_some_and(|s| s.to_ascii_lowercase().contains(needle_lower))
}

fn discover_macos_crash_reports(app_filter: &str) -> Vec<Value> {
    if !cfg!(target_os = "macos") {
        return Vec::new();
    }
    let mut dirs = Vec::new();
    if let Some(home) = std::env::var_os("HOME") {
        dirs.push(PathBuf::from(home).join("Library/Logs/DiagnosticReports"));
    }
    dirs.push(PathBuf::from("/Library/Logs/DiagnosticReports"));

    let prefixes: Vec<&str> = match app_filter {
        "ptilo" => vec!["ptilo"],
        "rossi" => vec!["rossi"],
        "venire" => vec!["venire"],
        _ => vec!["venire", "ptilo", "rossi"],
    };

    let mut found: Vec<(u64, String, PathBuf)> = Vec::new();
    for dir in dirs {
        let Ok(entries) = fs::read_dir(&dir) else {
            continue;
        };
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            let name = entry.file_name().to_string_lossy().to_string();
            let lower = name.to_ascii_lowercase();
            let is_report = lower.ends_with(".ips")
                || lower.ends_with(".hang")
                || lower.ends_with(".spin")
                || lower.ends_with(".crash")
                || lower.ends_with(".diag");
            if !is_report || !prefixes.iter().any(|p| lower.contains(p)) {
                continue;
            }
            let modified_ms = entry
                .metadata()
                .ok()
                .and_then(|m| m.modified().ok())
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .map(|d| d.as_millis() as u64)
                .unwrap_or(0);
            found.push((modified_ms, name, path));
        }
    }

    found.sort_by(|a, b| b.0.cmp(&a.0));
    found.truncate(3);
    found
        .into_iter()
        .map(|(modified_ms, name, path)| {
            json!({
                "name": name,
                "path": path.display().to_string(),
                "modifiedMs": modified_ms,
            })
        })
        .collect()
}

#[allow(clippy::too_many_arguments)]
fn render_human_output(
    logs_root: &Path,
    sessions: &[SessionFile],
    level_filter: &LevelFilter,
    config_filter: &ConfigFilter,
    app_filter: &str,
    source_filter: &str,
    query: &str,
    total_matched: usize,
    returned: &[ParsedLogEntry],
    truncated_lines: usize,
    crash_reports: &[Value],
) -> String {
    let mut out = String::new();
    out.push_str(&format!(
        "=== Venire 持久化诊断日志（等级: {} | 配置: {} | 应用: {} | 来源: {}）===\n",
        level_filter.describe(),
        config_filter.describe(),
        app_filter,
        source_filter,
    ));
    if !query.is_empty() {
        out.push_str(&format!("关键词筛选: {query}\n"));
    }

    if sessions.is_empty() {
        out.push_str(&format!(
            "未在 {} 下找到匹配的持久化日志会话。\n提示：请确认应用已运行并启用了 VenireLogHub，或调整 --config / --app 筛选条件。",
            logs_root.display()
        ));
    } else {
        if sessions.len() == 1 {
            let s = &sessions[0];
            out.push_str(&format!(
                "会话: {} ({} · {})\n文件: {}\n",
                s.session_id,
                s.app,
                s.build_mode,
                s.path.display()
            ));
        } else {
            out.push_str(&format!("已合并 {} 个会话文件\n", sessions.len()));
        }
        out.push_str(&format!(
            "显示最后 {}/{} 条匹配日志",
            returned.len(),
            total_matched
        ));
        if truncated_lines > 0 {
            out.push_str(&format!("（已跳过 {truncated_lines} 行未写完的截断记录）"));
        }
        out.push('\n');

        if returned.is_empty() {
            out.push_str("(当前筛选条件下无匹配日志)\n");
        } else {
            for entry in returned {
                out.push_str(&entry.format_human_line());
                out.push('\n');
            }
        }
    }

    if !crash_reports.is_empty() {
        out.push_str("\n--- macOS 系统卡死/崩溃报告（DiagnosticReports）---\n");
        for report in crash_reports {
            if let Some(path) = report.get("path").and_then(Value::as_str) {
                out.push_str(&format!("- {path}\n"));
            }
        }
    }

    out.trim_end().to_string()
}

#[allow(dead_code)]
fn _now_epoch_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;
    use venire_cli_core::{CapabilityRegistry, OutputFormat, StreamEvent, VenireProfile};

    struct NullSink;

    impl OutputSink for NullSink {
        fn format(&self) -> OutputFormat {
            OutputFormat::Json
        }
        fn emit_event(&self, _event: &StreamEvent) {}
        fn emit_result(&self, _result: &Value) {}
    }

    fn write_sample_sessions(root: &Path) {
        let venire_dir = root.join("logs").join("venire");
        fs::create_dir_all(&venire_dir).unwrap();

        let debug_session = venire_dir.join("session_20261211T100000_000_debug_pid101.jsonl");
        fs::write(
            &debug_session,
            concat!(
                r#"{"id":"fl_1","sessionId":"session_20261211T100000_000_debug_pid101","app":"venire","buildMode":"debug","pid":101,"timestamp":"2026-12-11T10:00:01.000Z","timestampMs":1765447201000,"level":"debug","source":"flutter","tag":"boot","message":"debug boot"}"#,
                "\n",
                r#"{"id":"fl_2","sessionId":"session_20261211T100000_000_debug_pid101","app":"venire","buildMode":"debug","pid":101,"timestamp":"2026-12-11T10:00:02.000Z","timestampMs":1765447202000,"level":"warn","source":"system","tag":"watchdog.stall","message":"UI isolate stall detected (2400ms)","durationMs":2400}"#,
                "\n",
                r#"{"id":"fl_3","sessionId":"session_20261211T100000_000_debug_pid101","app":"venire","buildMode":"debug","pid":101,"timestamp":"2026-12-11T10:00:03.000Z","timestampMs":1765447203000,"level":"error","source":"rpc","tag":"bookmark.add","message":"bookmark.add failed","error":"timeout"}"#,
                "\n"
            ),
        )
        .unwrap();

        // 模拟 profile 会话，并在末尾附带一行卡死强杀导致的半截损坏 JSON。
        let profile_session = venire_dir.join("session_20261211T110000_000_profile_pid202.jsonl");
        fs::write(
            &profile_session,
            concat!(
                r#"{"id":"fl_10","sessionId":"session_20261211T110000_000_profile_pid202","app":"venire","buildMode":"profile","pid":202,"timestamp":"2026-12-11T11:00:01.000Z","timestampMs":1765450801000,"level":"info","source":"system","tag":"boot","message":"profile boot"}"#,
                "\n",
                r#"{"id":"fl_11","sessionId":"session_20261211T110000_000_profile_pid202","app":"venire","buildMode":"profile","pid":202,"timestamp":"2026-12-11T11:00:05.000Z","timestampMs":1765450805000,"level":"warn","source":"system","tag":"watchdog.stall","message":"UI isolate stall detected (3100ms)","durationMs":3100}"#,
                "\n",
                r#"{"id":"fl_12","sessionId":"session_20261211T110000_000_profile_pid202","app":"venire","buildMode":"profile","pid":202,"timestamp":"2026-12-11T11:00:09.000Z","timestampMs":1765450809000,"level":"error","source":"flutter","tag":"platform.dispatcher","message":"deadlock before hang","error":"StateError"}"#,
                "\n",
                r#"{"id":"fl_13","message":"half written before SIGKILL"#,
                "\n"
            ),
        )
        .unwrap();

        let release_session = venire_dir.join("session_20261211T090000_000_release_pid303.jsonl");
        fs::write(
            &release_session,
            concat!(
                r#"{"id":"fl_20","sessionId":"session_20261211T090000_000_release_pid303","app":"venire","buildMode":"release","pid":303,"timestamp":"2026-12-11T09:00:01.000Z","timestampMs":1765443601000,"level":"info","source":"system","tag":"boot","message":"release boot"}"#,
                "\n",
                r#"{"id":"fl_21","sessionId":"session_20261211T090000_000_release_pid303","app":"venire","buildMode":"release","pid":303,"timestamp":"2026-12-11T09:00:08.000Z","timestampMs":1765443608000,"level":"error","source":"rust","tag":"panic","message":"release panic before freeze"}"#,
                "\n"
            ),
        )
        .unwrap();
    }

    #[tokio::test]
    async fn filters_by_level_and_build_config_and_tolerates_truncated_tail() {
        let tmp = std::env::temp_dir().join(format!(
            "venire_logs_cmd_test_{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&tmp);
        let freya_root = tmp.join(".freya");
        write_sample_sessions(&freya_root);

        let ctx = RuntimeContext::new(
            VenireProfile::resolve("venire", Some(&freya_root), None),
            Arc::new(CapabilityRegistry::new()),
        );
        let handler = CrossLogsHandler;
        let sink = NullSink;

        // 1. 按 profile 配置 + warn,error 等级筛选，同时容忍末尾截断行
        let res = handler
            .execute(
                &ctx,
                json!({
                    "level": "warn,error",
                    "config": "profile",
                    "app": "venire",
                    "source": "all",
                    "lines": 50,
                    "session": "latest",
                    "no_crash_reports": true
                }),
                &sink,
            )
            .await
            .expect("profile warn,error query");

        assert_eq!(res["returned_count"], 2);
        assert_eq!(res["truncated_lines_skipped"], 1);
        let entries = res["entries"].as_array().unwrap();
        assert_eq!(entries[0]["level"], "warn");
        assert_eq!(entries[0]["buildMode"], "profile");
        assert_eq!(entries[1]["level"], "error");
        assert_eq!(entries[1]["tag"], "platform.dispatcher");

        // 2. 按 release 配置 + min_level=error 筛选
        let rel = handler
            .execute(
                &ctx,
                json!({
                    "level": "all",
                    "min_level": "error",
                    "config": "release",
                    "app": "all",
                    "source": "all",
                    "lines": 10,
                    "session": "latest",
                    "no_crash_reports": true
                }),
                &sink,
            )
            .await
            .expect("release error query");

        assert_eq!(rel["returned_count"], 1);
        assert_eq!(rel["entries"][0]["buildMode"], "release");
        assert_eq!(rel["entries"][0]["message"], "release panic before freeze");

        // 3. 按 debug 配置 + warn+ 筛选 + lines=1 取最后一条
        let dbg = handler
            .execute(
                &ctx,
                json!({
                    "level": "warn+",
                    "config": "debug",
                    "app": "all",
                    "source": "all",
                    "lines": 1,
                    "session": "latest",
                    "no_crash_reports": true
                }),
                &sink,
            )
            .await
            .expect("debug warn+ query");

        assert_eq!(dbg["matched_count"], 2);
        assert_eq!(dbg["returned_count"], 1);
        assert_eq!(dbg["entries"][0]["id"], "fl_3");
        assert_eq!(dbg["entries"][0]["buildMode"], "debug");

        let _ = fs::remove_dir_all(&tmp);
    }
}
