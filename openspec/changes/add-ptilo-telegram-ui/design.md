# Design

## Context

Ptilo 的直达站点默认生成作品工作区。Telegram 提供会话与消息，其状态和内容应留在专用页面。

## Goals / Non-Goals

兼容聚合与独立 Flutter 宿主。保留来源工作区、原有主导航顺序和滚动断点。

## Decisions

- `screen.ptilo.telegram` 在共享站点目录中注册独立消息站点，沿用 `venire.DESIGN` 的 `components.floating_navigation`、`patterns.retained_workspace_switch` 与宿主主题。沿用 workspace.upsert 和 workspace.switch，首次选择时创建 telegram 工作区，无图源绑定，首页为 CHATS。桌面保留侧栏，手机在标题处切站。原图源页面保活，Telegram 离开时销毁，工作区快照只记首页。
- `contract.backend.ptilo_rust_first` 沿用工作区 PtiloCoreClient 的 Telegram 扩展。界面只处理表单、查询、布局和当前请求，认证与发送结果以 Rust 返回为准。
- 对应 `data.ptilo.telegram_session_isolation`，页面内持有短期状态，离开或退出后丢弃。失败只映射可公开的提示。

- 只有包含图片或视频的消息视为作品，点击消息主体、媒体预览、播放/剧透按钮或全局搜索中的作品入口即可打开详情；纯文本消息不视为作品、不显示作品入口。消息头显示发送者、时间和可用回复号，下方为等比预览、视频时长与播放按钮、原说明。我的收藏显示专用标题与书签图标，保留账户名称。全局搜索点主行进会话，含图片或视频的结果额外提供作品入口。
- 消息作品详情消费 `PtiloIllustDetail`，直接挂载在 Telegram 会话页外层的 `PtiloDetailOverlayHost` 与 `VenireSideDetailShell`（复用 `PtiloDetailStyleSwitcher`、`PtiloDockedDetailRow`、共享 Bento 和 `VideoPageSurface`），并读取宿主 `PtiloSettingsStore` 中的详情呈现配置，不再弹出全屏 `DialogRoute`。宽屏默认以停靠侧栏与会话并列，支持拖拽调宽、多作品标签与形态切换；窄屏自动适配为居中浮层或圆顶展开。详情内展示可缩放图片或按需播放的视频以及作者、日期、转发来源、消息号、尺寸、可用浏览数、正文和标签。点标签在来源范围内搜索，关闭则保留原位置。媒体可全屏切换，关闭、切换会话、切站或退出时释放私有播放，不写入公共播放历史，不提供跨站收藏动作。
- Telegram 界面层抽离为独立可复用的 Flutter 包 `flutter/packages/venire_telegram_ui`，仅依赖 `venire_design_system`、`venire_shapes` 与 `venire_side_detail`，通过纯抽象接口 `TelegramUiClient` 与宿主后端解耦，不反向依赖 `ptilo_flutter` 或 `ptilo_bridge`，便于未来独立为 Flutter Telegram 客户端。
- 视觉语言以参考仓库 `ref/pingogram-android`（Material 3 Expressive）为基线并通过合成截图对照验收，同时将通用 M3E 容器与会话原语提升至 `venire_design_system`（`VenireContentSheet`、`VenireSegmentedListTile`、`VenireExpressiveAvatar`、`VenireMessageBubble`、`VenireFloatingComposer`），最大限度减少 Telegram 私有组件。

## Risks / Trade-offs

2026-12-14 访问 Telegram Web A（https://web.telegram.org/a/）未取得可核对的登录后界面。以现有客户端契约界定范围。已使用现有授权只读验证收藏与频道。首次授权、共享凭据长期可用性与两端实机视觉待核。

## Out of Scope

不引入新设计系统、平台绑定、协议实现或后台轮询。

## 入口与验证

| 功能 | 进入与返回 | 数据与操作 | 证据及缺口 |
| --- | --- | --- | --- |
| Ptilo 站点切换 | 站点目录第五项，原四项不变。桌面侧栏可横滚，紧凑小组件经完整列表进入。手机点页首切回 | 首次注册，后续按活动站点恢复 | navigation 与 native 测试覆盖选中、独立及嵌入布局、数据库重读，实机待核 |
| 账号 | 未授权时显示登录步骤，已登录时从页首确认退出 | telegram.auth 状态、请求验证码、提交验证码、两步验证、退出 | page 测试覆盖模拟认证，真实验证码和退出待核 |
| 会话 | 桌面侧栏或手机分段控件选择会话，输入名称后提交。窄屏返回列表，宽屏保留列表 | telegram.chats.list 与 telegram.chats.search | page 与 navigation 测试，已读已授权会话，受限会话待核 |
| 消息查询 | 切到消息搜索全部会话，或在会话内点搜索。关闭会话搜索回到历史 | telegram.messages.search 与 telegram.messages.history | page 测试覆盖分页与过期响应，CLI 验证真实历史 |
| 发送 | 正常历史视图底部输入，明确点击发送。未确认时刷新核对 | telegram.messages.send | page 与 FRB 测试覆盖单次提交和禁止自动重放，未向私人账号发信 |
| 消息图片 | 列表内按比例预览，点击在详情侧栏查看大图与缩放，关闭留在原位 | telegram.messages.image，仅在内存显示。图片预览直接嵌入共用的详情侧栏与 InteractiveViewer | 合成图和真实账号图像解码已验证 |
| 消息视频 | 点击封面或播放按钮在详情侧栏打开，全屏可切换，关闭后回原位 | telegram.messages.video 和 telegram.messages.video.close，私有流与共享播放器 | 收藏与频道静音播放实测，移动端待核 |
| 消息作品 | 仅含图片或视频的消息视为作品，点击消息或搜索作品入口在共用详情侧栏打开，点标签在来源范围内搜索 | 作品资料来自消息页，不再请求 Pixiv；复用 PtiloDetailOverlayHost 与 VenireSideDetailShell | work 测试验证停靠侧栏、多标签、纯文本无入口、回到会话、剧透和释放 |
