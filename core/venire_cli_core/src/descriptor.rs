use serde::Serialize;
use serde_json::{Value, json};

/// 命令权限声明（供 MCP / Agent / Flutter UI 决定是否需要用户确认）。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Permissions {
    ReadOnly,
    LocalFsWrite,
    Network,
    RemoteWrite,
    Destructive,
}

/// 参数值类型。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum ArgKind {
    String,
    Integer,
    Boolean,
    Path,
    StringList,
    Json,
}

impl ArgKind {
    pub fn json_schema_type(self) -> &'static str {
        match self {
            ArgKind::String | ArgKind::Path => "string",
            ArgKind::Integer => "integer",
            ArgKind::Boolean => "boolean",
            ArgKind::StringList => "array",
            ArgKind::Json => "object",
        }
    }
}

/// 单条位置参数或选项声明。
#[derive(Debug, Clone, Serialize)]
pub struct ArgSpec {
    pub name: &'static str,
    pub long: Option<&'static str>,
    pub short: Option<char>,
    pub help: &'static str,
    pub kind: ArgKind,
    pub required: bool,
    pub default_value: Option<&'static str>,
    pub possible_values: &'static [&'static str],
}

impl ArgSpec {
    pub const fn positional(name: &'static str, help: &'static str, kind: ArgKind) -> Self {
        Self {
            name,
            long: None,
            short: None,
            help,
            kind,
            required: true,
            default_value: None,
            possible_values: &[],
        }
    }

    pub const fn option(
        name: &'static str,
        long: &'static str,
        help: &'static str,
        kind: ArgKind,
    ) -> Self {
        Self {
            name,
            long: Some(long),
            short: None,
            help,
            kind,
            required: false,
            default_value: None,
            possible_values: &[],
        }
    }

    pub const fn with_short(mut self, short: char) -> Self {
        self.short = Some(short);
        self
    }

    pub const fn with_default(mut self, value: &'static str) -> Self {
        self.default_value = Some(value);
        self
    }

    pub const fn with_choices(mut self, choices: &'static [&'static str]) -> Self {
        self.possible_values = choices;
        self
    }

    pub const fn optional(mut self) -> Self {
        self.required = false;
        self
    }
}

/// 单一真源命令描述符：同时驱动 Clap 4 命令树、MCP Tool Schema、JSON-RPC 与 Flutter UI。
#[derive(Debug, Clone, Serialize)]
pub struct CommandDescriptor {
    /// 全局唯一稳定 ID，例如 `rossi.library.scan`、`ptilo.search`、`cross.search`。
    pub id: &'static str,
    /// 所属模块命名空间：`rossi` | `ptilo` | `cross`。
    pub namespace: &'static str,
    /// 命令路径段（支持多级子命令，如 `&["library", "scan"]` 或 `&["search"]`）。
    pub path: &'static [&'static str],
    /// 简短摘要（同时用于 Clap about 与 MCP description）。
    pub summary: &'static str,
    /// 参数与选项列表。
    pub args: &'static [ArgSpec],
    /// 权限等级。
    pub permissions: Permissions,
    /// 是否会通过 `OutputSink::emit_event` 推送流式进度事件。
    pub streaming: bool,
    /// 输出结果 JSON Schema（供 MCP / Agent / Flutter 消费）。
    pub output_schema: Value,
}

impl CommandDescriptor {
    /// 自动派生符合 JSON Schema Draft 2020-12 的输入参数 Schema（供 MCP `inputSchema` 使用）。
    pub fn input_schema(&self) -> Value {
        let mut properties = serde_json::Map::new();
        let mut required = Vec::new();
        for arg in self.args {
            let mut prop = serde_json::Map::new();
            prop.insert(
                "type".to_string(),
                Value::String(arg.kind.json_schema_type().to_string()),
            );
            if arg.kind == ArgKind::StringList {
                prop.insert("items".to_string(), json!({ "type": "string" }));
            }
            prop.insert(
                "description".to_string(),
                Value::String(arg.help.to_string()),
            );
            if let Some(def) = arg.default_value {
                prop.insert("default".to_string(), Value::String(def.to_string()));
            }
            if !arg.possible_values.is_empty() {
                prop.insert(
                    "enum".to_string(),
                    Value::Array(
                        arg.possible_values
                            .iter()
                            .map(|v| Value::String((*v).to_string()))
                            .collect(),
                    ),
                );
            }
            properties.insert(arg.name.to_string(), Value::Object(prop));
            if arg.required && arg.default_value.is_none() {
                required.push(Value::String(arg.name.to_string()));
            }
        }
        json!({
            "type": "object",
            "properties": properties,
            "required": required,
            "additionalProperties": false
        })
    }

    /// 导出供 `venire schema` / MCP `tools/list` 消费的完整 JSON 描述。
    pub fn to_catalog_entry(&self) -> Value {
        json!({
            "id": self.id,
            "namespace": self.namespace,
            "path": self.path,
            "summary": self.summary,
            "permissions": self.permissions,
            "streaming": self.streaming,
            "input_schema": self.input_schema(),
            "output_schema": self.output_schema,
        })
    }
}
