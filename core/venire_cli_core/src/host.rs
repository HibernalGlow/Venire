use std::collections::BTreeMap;
use std::ffi::OsString;
use std::sync::Arc;

use clap::{Arg, ArgAction, ArgMatches, Command};
use serde_json::{Map, Value, json};

use crate::capability::CapabilityRegistry;
use crate::context::{RuntimeContext, VenireProfile};
use crate::descriptor::{ArgKind, CommandDescriptor};
use crate::error::{CliError, CliResult};
use crate::module::{CliModule, MountMode};
use crate::output::{OutputFormat, OutputSink, StdoutOutputSink};

struct MountedCommand {
    full_path: Vec<String>,
    descriptor: CommandDescriptor,
    handler: Box<dyn crate::module::CommandHandler>,
}

/// 可组合 CLI 宿主引擎：
/// - 挂载任意数量的 `CliModule`（支持命名空间挂载与根节点提升挂载）；
/// - 从 `CommandDescriptor` 单一真源动态编译 Clap 4 命令树；
/// - 统一内置 `--format human|json|ndjson` 与 `schema`（导出全部描述符供 MCP/Agent/Flutter 消费）。
pub struct CliHost {
    bin_name: String,
    about: String,
    version: String,
    namespace_abouts: BTreeMap<String, String>,
    mounted: Vec<MountedCommand>,
    capabilities: CapabilityRegistry,
}

impl CliHost {
    pub fn new(
        bin_name: impl Into<String>,
        about: impl Into<String>,
        version: impl Into<String>,
    ) -> Self {
        Self {
            bin_name: bin_name.into(),
            about: about.into(),
            version: version.into(),
            namespace_abouts: BTreeMap::new(),
            mounted: Vec::new(),
            capabilities: CapabilityRegistry::new(),
        }
    }

    pub fn mount_module(&mut self, module: Box<dyn CliModule>, mode: MountMode) -> &mut Self {
        module.register_capabilities(&mut self.capabilities);
        let ns_name = module.name().to_string();
        if mode == MountMode::Namespaced {
            self.namespace_abouts
                .entry(ns_name.clone())
                .or_insert_with(|| module.about().to_string());
        }
        for handler in module.handlers() {
            let descriptor = handler.descriptor();
            let mut full_path = Vec::new();
            if mode == MountMode::Namespaced {
                full_path.push(ns_name.clone());
            }
            for seg in descriptor.path {
                full_path.push((*seg).to_string());
            }
            self.mounted.push(MountedCommand {
                full_path,
                descriptor,
                handler,
            });
        }
        self
    }

    /// 导出全部已挂载命令的 JSON Schema 目录（供 MCP `tools/list` / Agent / Flutter 使用）。
    pub fn export_schema_catalog(&self) -> Value {
        let commands: Vec<Value> = self
            .mounted
            .iter()
            .map(|m| {
                let mut entry = m.descriptor.to_catalog_entry();
                if let Some(obj) = entry.as_object_mut() {
                    obj.insert("cli_path".to_string(), json!(m.full_path));
                }
                entry
            })
            .collect();
        json!({
            "host": self.bin_name,
            "version": self.version,
            "command_count": commands.len(),
            "search_sources": self.capabilities.search_source_ids(),
            "commands": commands,
        })
    }

    /// 从 `CommandDescriptor` 树动态编译 Clap 4 根命令。
    pub fn build_clap_command(&self) -> Command {
        let mut root = Command::new(self.bin_name.clone())
            .about(self.about.clone())
            .version(self.version.clone())
            .subcommand_required(true)
            .arg_required_else_help(true)
            .arg(
                Arg::new("format")
                    .long("format")
                    .global(true)
                    .value_name("FORMAT")
                    .value_parser(["human", "json", "ndjson"])
                    .default_value("human")
                    .help("输出格式：human | json | ndjson"),
            )
            .arg(
                Arg::new("freya_root")
                    .long("freya-root")
                    .global(true)
                    .value_name("PATH")
                    .help("覆盖共享 Freya 根目录（默认 $HOME/.freya 或 $FREYA_ROOT）"),
            )
            .arg(
                Arg::new("ptilo_db")
                    .long("ptilo-db")
                    .global(true)
                    .value_name("PATH")
                    .help("覆盖 Ptilo Rust SQLite 数据库路径（默认 <freya-root>/projects/ptilo/database/ptilo_rust.db）"),
            );

        // 内置 schema 导出命令
        root = root.subcommand(
            Command::new("schema")
                .about("导出全部命令的 CommandDescriptor 与 JSON Schema（供 MCP/Agent 消费）"),
        );

        let mut tree = CommandTreeNode::default();
        for (idx, m) in self.mounted.iter().enumerate() {
            tree.insert(&m.full_path, idx);
        }
        for (name, child) in tree.children {
            let about = self
                .namespace_abouts
                .get(&name)
                .cloned()
                .unwrap_or_else(|| format!("{name} 子命令组"));
            root = root.subcommand(self.compile_tree_node(&name, &about, &child));
        }
        root
    }

    fn compile_tree_node(
        &self,
        name: &str,
        default_about: &str,
        node: &CommandTreeNode,
    ) -> Command {
        if let Some(idx) = node.handler_index {
            let desc = &self.mounted[idx].descriptor;
            let mut cmd = Command::new(name.to_string()).about(desc.summary.to_string());
            for spec in desc.args {
                let mut arg = Arg::new(spec.name).help(spec.help);
                if let Some(long) = spec.long {
                    arg = arg.long(long);
                }
                if let Some(short) = spec.short {
                    arg = arg.short(short);
                }
                if spec.kind == ArgKind::Boolean {
                    arg = arg.action(ArgAction::SetTrue);
                } else if spec.kind == ArgKind::StringList {
                    arg = arg.action(ArgAction::Append);
                    if spec.required && spec.default_value.is_none() {
                        arg = arg.required(true);
                    }
                } else {
                    if spec.required && spec.default_value.is_none() {
                        arg = arg.required(true);
                    }
                    if let Some(def) = spec.default_value {
                        arg = arg.default_value(def);
                    }
                    if !spec.possible_values.is_empty() {
                        arg = arg.value_parser(
                            spec.possible_values
                                .iter()
                                .map(|s| (*s).to_string())
                                .collect::<Vec<_>>(),
                        );
                    }
                }
                cmd = cmd.arg(arg);
            }
            return cmd;
        }

        let mut group = Command::new(name.to_string())
            .about(default_about.to_string())
            .subcommand_required(true)
            .arg_required_else_help(true);
        for (child_name, child_node) in &node.children {
            group = group.subcommand(self.compile_tree_node(
                child_name,
                &format!("{child_name} 子命令"),
                child_node,
            ));
        }
        group
    }

    /// 解析命令行参数并执行匹配命令（支持测试传入自定义 argv）。
    pub async fn run_with_args<I, T>(self, args: I) -> i32
    where
        I: IntoIterator<Item = T>,
        T: Into<OsString> + Clone,
    {
        let cmd = self.build_clap_command();
        let matches = match cmd.try_get_matches_from(args) {
            Ok(m) => m,
            Err(e) => {
                let code = e.exit_code();
                let _ = e.print();
                return code;
            }
        };

        let format = matches
            .get_one::<String>("format")
            .and_then(|s| OutputFormat::parse(s))
            .unwrap_or(OutputFormat::Human);
        let sink = StdoutOutputSink::new(format);

        if let Some(("schema", _)) = matches.subcommand() {
            sink.emit_result(&self.export_schema_catalog());
            return 0;
        }

        match self.dispatch_matches(&matches, &sink).await {
            Ok(val) => {
                sink.emit_result(&val);
                0
            }
            Err(err) => {
                if matches!(format, OutputFormat::Json | OutputFormat::Ndjson) {
                    if let Ok(payload) = serde_json::to_value(err.to_error_payload()) {
                        sink.emit_result(&payload);
                    }
                } else {
                    eprintln!("错误 [{}]: {}", err.code_str(), err);
                }
                err.exit_code()
            }
        }
    }

    async fn dispatch_matches(
        self,
        matches: &ArgMatches,
        sink: &dyn OutputSink,
    ) -> CliResult<Value> {
        let mut path = Vec::new();
        let mut current = matches;
        while let Some((name, sub)) = current.subcommand() {
            path.push(name.to_string());
            current = sub;
        }

        let mounted = self
            .mounted
            .iter()
            .find(|m| m.full_path == path)
            .ok_or_else(|| CliError::NotFound(path.join(" ")))?;

        let input = extract_args_to_json(&mounted.descriptor, current)?;
        let freya_root = matches
            .get_one::<String>("freya_root")
            .map(std::path::PathBuf::from);
        let ptilo_db = matches
            .get_one::<String>("ptilo_db")
            .map(std::path::PathBuf::from);
        let ctx = RuntimeContext::new(
            VenireProfile::resolve(&self.bin_name, freya_root.as_deref(), ptilo_db.as_deref()),
            Arc::new(self.capabilities),
        );
        mounted.handler.execute(&ctx, input, sink).await
    }
}

fn extract_args_to_json(desc: &CommandDescriptor, matches: &ArgMatches) -> CliResult<Value> {
    let mut map = Map::new();
    for spec in desc.args {
        match spec.kind {
            ArgKind::Boolean => {
                let flag = matches.get_flag(spec.name);
                map.insert(spec.name.to_string(), Value::Bool(flag));
            }
            ArgKind::Integer => {
                if let Some(raw) = matches.get_one::<String>(spec.name) {
                    let parsed = raw.parse::<i64>().map_err(|_| {
                        CliError::InvalidArgument(format!("{} 必须为整数，收到: {raw}", spec.name))
                    })?;
                    map.insert(spec.name.to_string(), Value::from(parsed));
                }
            }
            ArgKind::String | ArgKind::Path => {
                if let Some(raw) = matches.get_one::<String>(spec.name) {
                    map.insert(spec.name.to_string(), Value::String(raw.clone()));
                }
            }
            ArgKind::StringList => {
                let items: Vec<Value> = matches
                    .get_many::<String>(spec.name)
                    .map(|vals| vals.map(|s| Value::String(s.clone())).collect())
                    .unwrap_or_default();
                if !items.is_empty() {
                    map.insert(spec.name.to_string(), Value::Array(items));
                }
            }
            ArgKind::Json => {
                if let Some(raw) = matches.get_one::<String>(spec.name) {
                    let json_text = if let Some(file_path) = raw.strip_prefix('@') {
                        std::fs::read_to_string(file_path.trim()).map_err(|e| {
                            CliError::InvalidArgument(format!(
                                "读取 {} JSON 文件失败: {e}",
                                spec.name
                            ))
                        })?
                    } else {
                        raw.clone()
                    };
                    let parsed: Value = serde_json::from_str(&json_text).map_err(|e| {
                        CliError::InvalidArgument(format!("{} 必须为合法 JSON: {e}", spec.name))
                    })?;
                    map.insert(spec.name.to_string(), parsed);
                }
            }
        }
    }
    Ok(Value::Object(map))
}

#[derive(Default)]
struct CommandTreeNode {
    children: BTreeMap<String, CommandTreeNode>,
    handler_index: Option<usize>,
}

impl CommandTreeNode {
    fn insert(&mut self, path: &[String], handler_index: usize) {
        if let Some((head, tail)) = path.split_first() {
            let child = self.children.entry(head.clone()).or_default();
            if tail.is_empty() {
                child.handler_index = Some(handler_index);
            } else {
                child.insert(tail, handler_index);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::descriptor::{ArgSpec, Permissions};
    use crate::module::CommandHandler;
    use async_trait::async_trait;

    struct EchoHandler;

    const ECHO_ARGS: &[ArgSpec] = &[ArgSpec::positional("query", "查询词", ArgKind::String)];

    #[async_trait]
    impl CommandHandler for EchoHandler {
        fn descriptor(&self) -> CommandDescriptor {
            CommandDescriptor {
                id: "demo.search",
                namespace: "demo",
                path: &["search"],
                summary: "示例搜索命令",
                args: ECHO_ARGS,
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
            Ok(json!({ "echo": input["query"] }))
        }
    }

    struct DemoModule;

    impl CliModule for DemoModule {
        fn name(&self) -> &'static str {
            "demo"
        }

        fn about(&self) -> &'static str {
            "示例模块"
        }

        fn handlers(&self) -> Vec<Box<dyn CommandHandler>> {
            vec![Box::new(EchoHandler)]
        }
    }

    #[tokio::test]
    async fn mounts_same_module_as_namespaced_and_root_promoted() {
        let mut host_namespaced = CliHost::new("venire", "Venire CLI", "0.1.0");
        host_namespaced.mount_module(Box::new(DemoModule), MountMode::Namespaced);
        let code = host_namespaced
            .run_with_args(["venire", "--format", "json", "demo", "search", "landscape"])
            .await;
        assert_eq!(code, 0);

        let mut host_standalone = CliHost::new("demo", "Standalone CLI", "0.1.0");
        host_standalone.mount_module(Box::new(DemoModule), MountMode::RootPromoted);
        let code_standalone = host_standalone
            .run_with_args(["demo", "--format", "json", "search", "landscape"])
            .await;
        assert_eq!(code_standalone, 0);
    }

    struct MultiHandler;
    const MULTI_ARGS: &[ArgSpec] = &[
        ArgSpec::option("tags", "tag", "可重复标签", ArgKind::StringList),
        ArgSpec::option("payload", "payload", "JSON 载荷", ArgKind::Json),
    ];

    #[async_trait]
    impl CommandHandler for MultiHandler {
        fn descriptor(&self) -> CommandDescriptor {
            CommandDescriptor {
                id: "demo.batch",
                namespace: "demo",
                path: &["batch"],
                summary: "多值与 JSON 参数测试",
                args: MULTI_ARGS,
                permissions: Permissions::RemoteWrite,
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
            assert!(
                ctx.profile
                    .ptilo_dictionaries_dir
                    .ends_with(".freya/shared/dictionaries/ptilo")
            );
            assert!(
                ctx.profile
                    .ptilo_tag_user_db_path
                    .ends_with(".freya/projects/ptilo/database/ptilo_tag_user.db")
            );
            assert!(
                ctx.profile
                    .ptilo_agent_ops_db_path
                    .ends_with(".freya/projects/ptilo/database/ptilo_agent_ops.db")
            );
            assert_eq!(input["tags"], json!(["a", "b"]));
            assert_eq!(input["payload"]["k"], json!(1));
            Ok(input)
        }
    }

    struct MultiModule;
    impl CliModule for MultiModule {
        fn name(&self) -> &'static str {
            "demo"
        }
        fn about(&self) -> &'static str {
            "demo"
        }
        fn handlers(&self) -> Vec<Box<dyn CommandHandler>> {
            vec![Box::new(MultiHandler)]
        }
    }

    #[tokio::test]
    async fn string_list_json_args_and_profile_dict_paths_work() {
        let tmp = std::env::temp_dir().join(format!("cli_core_test_{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&tmp);
        let mut host = CliHost::new("venire", "Venire CLI", "0.1.0");
        host.mount_module(Box::new(MultiModule), MountMode::Namespaced);
        let catalog = host.export_schema_catalog();
        assert_eq!(
            catalog["commands"][0]["permissions"],
            json!("remote_write")
        );
        let code = host
            .run_with_args([
                "venire",
                "--format",
                "json",
                "--freya-root",
                tmp.to_str().unwrap(),
                "demo",
                "batch",
                "--tag",
                "a",
                "--tag",
                "b",
                "--payload",
                r#"{"k":1}"#,
            ])
            .await;
        assert_eq!(code, 0);
        let _ = std::fs::remove_dir_all(&tmp);
    }
}
