# Design

## Context

Ptilo 的直达站点默认生成作品工作区。Telegram 提供会话与消息，其状态和内容应留在专用页面。

## Goals / Non-Goals

兼容聚合与独立 Flutter 宿主。保留来源工作区、原有主导航顺序和滚动断点。

## Decisions

- `screen.ptilo.telegram` 在共享站点目录中注册独立消息站点，沿用 `venire.DESIGN` 的 `components.floating_navigation`、`patterns.retained_workspace_switch` 与宿主主题。沿用 workspace.upsert 和 workspace.switch，首次选择时创建 telegram 工作区，无图源绑定，首页为 CHATS。桌面保留侧栏，手机在标题处切站。原图源页面保活，Telegram 离开时销毁，工作区快照只记首页。
- `contract.backend.ptilo_rust_first` 沿用工作区 PtiloCoreClient 的 Telegram 扩展。界面只处理表单、查询、布局和当前请求，认证与发送结果以 Rust 返回为准。
- 对应 `data.ptilo.telegram_session_isolation`，页面内持有短期状态，离开或退出后丢弃。失败只映射可公开的提示。

- 每条消息都有详情按钮。图片和视频还可点媒体进入。消息头显示发送者、时间和可用回复号，下方为等比预览、视频时长与播放按钮、原说明。我的收藏显示专用标题与书签图标，保留账户名称。全局搜索点主行进会话，点详情按钮查看命中作品。
- 消息详情消费 `PtiloIllustDetail`，复用 `PtiloDockedDetailRow`、共享 Bento 和 `VideoPageSurface`。桌面右侧资料栏显示作者、日期、转发来源、消息号、尺寸、可用浏览数、正文和标签，主区呈现媒体。窄屏纵向排列，纯文字内容居中。点标签在来源范围内搜索，关闭则保留原位置。媒体可隐藏资料栏，图片可缩放。关闭和切站释放私有播放，不写入公共播放历史，不提供跨站收藏动作。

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
| 消息图片 | 列表内按比例预览，点击查看大图，关闭留在原位 | telegram.messages.image，仅在内存显示。VenireImageReaderHost 面向 OpenMediaRequest，缺少私有消息内存源，单图预览复用 SDK Dialog.fullscreen 和 InteractiveViewer | 合成图和真实账号图像解码已验证 |
| 消息视频 | 点击封面或播放按钮进入详情，全屏可切换，关闭后回原位 | telegram.messages.video 和 telegram.messages.video.close，私有流与共享播放器 | 收藏与频道静音播放实测，移动端待核 |
| 消息作品 | 列表或搜索的详情按钮进入，点标签在当前范围内搜索 | 作品资料来自消息页，不再请求 Pixiv | work 测试验证侧栏、纯文本、回到会话、剧透和释放 |
