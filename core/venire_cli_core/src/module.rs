use async_trait::async_trait;
use serde_json::Value;

use crate::capability::CapabilityRegistry;
use crate::context::RuntimeContext;
use crate::descriptor::CommandDescriptor;
use crate::error::CliResult;
use crate::output::OutputSink;

/// 单条可执行命令处理器（同时服务 Clap CLI、MCP Tool 与 JSON-RPC）。
#[async_trait]
pub trait CommandHandler: Send + Sync {
    fn descriptor(&self) -> CommandDescriptor;

    async fn execute(
        &self,
        ctx: &RuntimeContext,
        input: Value,
        sink: &dyn OutputSink,
    ) -> CliResult<Value>;
}

/// 模块挂载策略：
/// - `Namespaced`：挂载为 `host <module> <cmd...>`（例如 `venire rossi library scan`）
/// - `RootPromoted`：直接提升挂载到根节点（例如 `venire search` 或独立 `rossi library scan`）
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MountMode {
    Namespaced,
    RootPromoted,
}

/// 可组合 CLI 模块契约：Rossi / Ptilo / Cross 各自实现本 Trait。
pub trait CliModule: Send + Sync {
    fn name(&self) -> &'static str;
    fn about(&self) -> &'static str;
    fn handlers(&self) -> Vec<Box<dyn CommandHandler>>;
    fn register_capabilities(&self, _registry: &mut CapabilityRegistry) {}
}
