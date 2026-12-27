# Proposal

## Why

X 当前页面可以显示已验证账号，却没有首页或 Following 动态请求，因此登录后主内容仍为空。用户需要在复用 Venire 主侧栏的同时，以 X 自己的第二条侧栏切换动态与搜索，并在主栏查看媒体、点赞和关注。

## What Changes

- **FEATURE、BEHAVIOR、INTEGRATION**：在 Rust SocialProvider 中增加 Home 与 Following 时间线读取、游标分页和动态互动状态；继续使用当前生产 `TwikitTransport` 与既有 FRB 路由。
- **FEATURE、BEHAVIOR**：让 Ptilo X 首屏进入 Home 动态，支持 Home / Following 切换、刷新、继续加载、帖子媒体呈现、点赞/取消点赞，以及从作者入口关注/取消关注。
- **VISUAL**：桌面布局采用 VenireSidebar、X 站内导航侧栏与主内容栏，不创建最右侧搜索栏；搜索作为 X 站内导航目的地，在主栏中显示。
- 对登录态、加载、无内容、认证失效、限流和请求失败提供可理解状态；只有远端动作成功后才更新点赞/关注状态，结果未知时不自动重放。
- 保留现有账号导入、恢复、同步、撤销和站点切换路径，不改动 X 以外的 Ptilo 或并行工作区改动。

## Capabilities

### New Capabilities

- `social-provider`：新增 Home 与 Following 动态契约。该路径已由未归档的 `add-x-social-provider` 提案引入，本变更只补充时间线行为，不另建同义 capability。
- `ptilo-x-ui`：新增动态工作区行为。该路径已由未归档的 `add-ptilo-x-ui` 提案引入，本变更只补充动态页，不另建同义 capability。

### Modified Capabilities

无。两条 capability 尚未出现在已归档的 `openspec/specs/` 清单中，因此沿用其现有路径添加本次 requirements。

## Impact

影响 `core/venire_social_core`、`core/venire_twikit_adapter`、`vendor/ptilo/rust/crates/ptilo-engine` 的 X RPC、Ptilo X Flutter client/page、相关夹具与测试，以及本变更的规格与稳定 ID。新增 RPC 必须经 Rust core 和 FRB 生成绑定消费，不在 Dart 侧实现并行业务逻辑。真实账号验证仅读取动态；点赞或关注仅在目标与结果可由用户确认时进行。

## Out of Scope

本变更不实现发帖、回复、私信、通知中心、书签、X Premium、自动互动、风控绕过或真实账号自动点赞/关注；不修改 `venire.DESIGN` 的 locked 路径，不新增右侧搜索栏，不修改 X 以外工作或提交并行改动。
