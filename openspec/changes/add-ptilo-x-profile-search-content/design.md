# Design

## Context

See `proposal.md` for motivation and `specs/` for observable behavior. X 页面已有 `x.account`、`x.userTimeline`、帖子/用户搜索、游标分页、媒体卡片和会话管理。Flare 的 `social/xqt` 提供参考，搜索页面先收集明确查询，再呈现分页结果；个人资料上下文展示用户信息和该用户动态。Venire 的两侧栏与主栏布局及 `venire.DESIGN` 保持不变。

## Goals / Non-Goals

**Goals:**

- 将账号管理区补为可浏览的本人资料和本人动态，同时保留安全会话操作。
- 搜索页准确区分空查询、查询中、空结果、结果和错误。
- 复用已有 Rust RPC、FRB、Ptilo 帖子卡片、图片加载和 `VideoPageSurface`。

**Non-Goals:**

- 不添加 Rust 请求、存储或 Cookie 流程。
- 不创建 Flare 源码副本或引入 Flare 依赖。
- 不改动 `venire.DESIGN`、双侧栏布局或最右侧栏约束。

## Decisions

1. 本人动态通过已验证账号 DTO 的 `id` 调用现有 `userTimeline`。资料摘要和会话管理留在同一入口，动态使用独立列表与游标，避免干扰 Home/Following 的分页状态。
2. 仅在用户提交有效查询后显示“无结果”。首次进入搜索页显示操作提示，提交后根据 `_busy`、错误码和结果集合展示相应状态。继续使用现有帖子/用户/用户动态模式，不自动发起无条件搜索。
3. 搜索与资料动态复用现有内容卡片和媒体实现。交互状态由现有 capability 与在线验证结果决定，失败响应不得折叠为空结果。
4. 视觉延续 `venire.DESIGN` 的 M3 Expressive、语义色、超椭圆卡片和现有可访问触控尺寸。Flare 仅用于校准内容层级和查询行为，不复制其组件树或主题。

## Risks / Trade-offs

- [Risk] 本人账号时间线可能为空或受 X 查询限制 → 明确显示空态或错误并保留重试，不把它解释为会话失效。
- [Risk] 多个 X 内容列表容易串用游标 → 本人动态维持独立 items/cursor，并按帖子 ID 去重。
- [Risk] 搜索结果旧请求可能在模式切换后返回 → 新查询/模式变化时清空旧结果与游标，并仅允许当前查询结果更新主栏。

## Migration Plan

不需要数据迁移。页面通过现有 `PtiloXClient` RPC 读取资料和动态；若会话被 X 拒绝，沿现有认证失效处理清除无效会话并展示恢复入口。

## Out of Scope

不实现 Flare 的关注者列表、趋势、推荐、通知、私信、发帖或书签，也不改动其他站点和 X 右侧搜索栏。
