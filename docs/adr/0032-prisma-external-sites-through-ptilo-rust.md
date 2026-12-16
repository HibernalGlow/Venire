# ADR-0032：外部站点后端收敛至 Ptilo Rust

- **状态**：已采纳（2026-12-16）
- **关联**：[ADR-0003](./0003-per-module-vendor-and-upstream-sync.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)、[ADR-0006](./0006-parity-and-verification-gates.md)、[ADR-0012](./0012-behavioral-ui-parity-infrastructure.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0026](./0026-ptilo-multi-source-artist-workspace.md)
- **详细设计**：[外部站点 Pixiv 同级适配设计 D5/T6](../design/external-sites-pixiv-parity.md)

## 背景

Prisma 的 Pawchive、Kemono/Coomer 与 Booru 后端能力已在 Ptilo Rust 引擎中实现，并通过 FRB JSON RPC 暴露。Ptilo 工作区也已使用 Rust 来源描述和外站 RPC，但 Ptilo 与 unified 启动仍依赖 `module_prisma` 的注册器、账户类型或搜索辅助代码。`module_prisma` 带有 Riverpod 2 依赖，与 Rossi 的 Riverpod 3 依赖无法在同一 Pub workspace 中解析。

ADR-0003、ADR-0004 中 Prisma 直接承担外站运行时适配器的条款由本 ADR 修订。ADR-0012 关于 Prisma 站点能力融入 Ptilo 工作区的产品方向保持有效，后端执行统一由 Ptilo Rust 承担。

## 决策

1. **运行时后端单一真源**：Ptilo 外站搜索、方言处理、创作者目录与资料、Pawchive 远端收藏操作由 `vendor/ptilo/rust` 实现。Flutter 通过生成 FRB JSON dispatcher 和 `PtiloCoreClient` 消费；来源展示及 UI 组合继续使用 `venire_source_contracts` 等稳定共享契约。
2. **账号界面与安全边界保留**：Ptilo 保留现有 Pawchive 账号、创作者目录/资料和收藏同步 UI。Cookie 继续由 `venire_secure_store` 持久保存。密码登录按现有 Pawchive wire contract 由 Rust 执行，密码仅随单次 RPC 请求传入，不落库、不记录日志。cookie 登录、会话校验及同步也调用 Rust RPC。
3. **移除重复运行时依赖**：当且仅当 app、Ptilo 源码和测试中的每个 `module_prisma` 引用均有可测的替代实现后，才从 app manifests 和 Pub workspace 中移除其依赖。Prisma 的 UI 源码或测试不可因依赖退役而被静默删除。不得通过 Riverpod 覆盖、降级 Rossi 或编辑 `vendor/rossi` 规避冲突。
4. **验证边界**：Rust 单元测试、桥接测试及 Flutter 账户/搜索行为测试必须覆盖替换路径。Pub 依赖解析通过只证明 workspace 可解析，不证明站点运行时或 T6 UI 对等完成。T6 仍须满足其依赖、行为冒烟与所需视觉证据。

## 迁移与退役条件

- 先验证 Rust RPC 和生成 FRB 通路，再迁移 Ptilo controller、search helpers 与测试。
- 确认 Ptilo 的 Rust 来源注册在启动时独立生效后，移除 app 启动中的 `PrismaSourceRegistrar` 调用。
- 对 `vendor/ptilo/flutter/lib`、`vendor/ptilo/flutter/test`、`flutter/apps/unified/lib`、Pub manifests 和 workspace 执行完整引用扫描。
- 若任一账号路径、UI 行为、测试或站点注册仍依赖 Prisma 且无替代，保留 `module_prisma` 依赖并记录具体缺口。
- 完成所有必要验证后再更新迁移文档状态。不得仅凭 source grep 宣告 T6 完成。

## 非目标

- 本 ADR 不改变页面视觉设计或移除 Pawchive 登录和收藏同步功能。
- 本 ADR 不承诺 T1–T5 所列外站能力对等已全部验证。
- 本 ADR 不解决 Rossi 与 Ptilo FRB 生成版本差异，也不修改 `vendor/rossi`。
