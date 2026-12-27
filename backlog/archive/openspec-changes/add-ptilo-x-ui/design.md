# Design

## Context

Ptilo 已有 `PtiloSiteArchetype` 与直达站点切换器（桌面 `VenireSidebar`、移动端 `PtiloMobileWorkspacePill`），并已通过 Telegram 独立站点验证了「无图源独立站点 + 原图库保活 + 离开释放私有状态」的模式。当前 `xsh` 与 Go Hub 处于停编期（见 ADR-0031），`x.capabilities` 返回 `transport = "none"`、`available = false`，而本地会话导入、安全存储恢复、WebDAV 加密同步与撤销仍完整可用。

## Goals / Non-Goals

- 兼容独立版 Ptilo 与聚合版 Venire 的桌面/移动端宿主，保持前 5 项站点目录顺序（Pixiv / Pawchive / Danbooru / Yande.re / Telegram）与原有 13 个主导航 Tab 不变。
- 严格遵循 `venire.DESIGN`：复用 `venire_design_system` 宿主主题、超椭圆圆角（`RoundedSuperellipseBorder`）、`VenireSidebar`、`PtiloMobileWorkspacePill` 与 `voice.errors` 错误文案规范（说明发生了什么及下一步怎么做，不裸露错误代号）。
- Non-Goals：不恢复 Go/xsh 编译，不将 `venire_twikit_adapter` 接入生产路径，不新增 WebView 或系统浏览器 Cookie 提取，不修改 `venire.DESIGN` 锁定 token。

## Decisions

- **独立站点注册（`screen.ptilo.x`）**：在 `PtiloSiteArchetype` 新增 `social` 原型（`id: 'social'`、`defaultHomeTabName: 'FEED'`），并在 `kPtiloQuickSiteTemplates` 第 6 位（紧接 `telegram` 之后）注册 `id: 'x'`、`name: 'X'` 模板。工作区判定 `isX => id == 'x' && providers.isEmpty`；与 Telegram 共享「独立非图库站点」分支（冷启动不初始化图库、切出保留原图库 `PtiloRetainedSurface`、离开销毁 X 页面丢弃内存输入、工作区快照只记 `{'home': 'FEED'}`）。
- **双端布局对齐**：桌面端（`>= 600dp`）保留 `VenireSidebar` 站点切换与分区（概览与会话 / 检索），移动端（`< 600dp`）在 `AppBar` 标题位挂载 `PtiloMobileWorkspacePill` 切换站点，并使用紧凑分段控件或纵向流式卡片布局，点击目标不小于 44x44dp。
- **能力驱动与停编降级态**：进入 X 站点时先尝试 `PtiloXClient.restore()` 恢复本机安全存储中的会话，再调用 `x.capabilities` 获取实时能力。当 `available != true` 时，顶部清晰展示停编降级提示卡（说明当前 X 在线后端已暂停编译，以及用户仍可导入/同步/撤销本地会话），所有在线能力（搜帖、搜用户、用户动态、点赞、关注）置为不可用且不发起无效在线请求。
- **凭据隔离与 FRB 异常脱敏**：导入输入框使用遮蔽/禁用 IME 学习设置，提交后立即清空控制器；离开页面自动销毁状态。在 `PtiloRustFrbTransport.invoke` 的 `catch` 分支对 `x.*` 与 `telegram.*` 同样执行敏感错误脱敏（不回传原始异常文本），并将 `x.like` / `x.unlike` / `x.follow` / `x.unfollow` 的异常映射为不可重试的 `X_RESULT_UNKNOWN`，其余 `x.*` 传输异常映射为 `X_UNAVAILABLE`。
- **双语国际化**：遵循 `vendor/ptilo/flutter/lib/features/telegram/telegram_strings.dart` 的轻量中英双语模式，在 `vendor/ptilo/flutter/lib/features/x/x_strings.dart` 维护完整中英文本，避免在 UI 组件中硬编码中文。

## Risks / Trade-offs

- xsh / Go Hub 停编期间，在线查询与互动分支只能通过模拟 `PtiloCoreTransport` 的 Widget 测试验证，真实线上接口行为仍待生产 transport 恢复或替换后实测。
- 独立版与聚合版目前均无 `ios/` Flutter 壳目录，本轮移动端覆盖以 Android + Flutter 窄屏（360dp / 400dp）测试为准。

## Out of Scope

不引入新设计系统、不修改 `venire.DESIGN` locked 路径、不接入 Twikit、不恢复 Go 构建、不改动 Telegram 或图库功能。
