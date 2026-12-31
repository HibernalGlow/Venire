# NSH-101 至 NSH-105 播放交接实施方案

2026-12-31 · FEATURE / BEHAVIOR / ARCHITECTURE / INTEGRATION · In Progress

## 决策

两套 GPUI 宿主关闭了 nsh-platform-gpui 的 video。详情和 Reader 都挂载 dev.venire/media，AppKit 通过 appkit-media 注册同名表面。NSH-74 的 venire_media_core 驱动 libmpv，ADR-0028 的 venire_state_core 仲裁租约，venire-reader 的 nshm 负责编排后台副作用。TSX 只展示投影、派发操作。禁止通过重新加载、页面时钟或定位补偿进行交接。

## 顺序与门禁

1. NSH-102 A 阶段统一 nsh/workbench/src/ptilo/readerLaunch.ts 的 ReaderLaunch。用站点、作品、附件标识区分内容，保留原序、选中索引、请求头及签名参数。依次检查显式类型、附件 MIME、响应 Content-Type 和路径。未知原件仅发起一次有界 Range 探测，核对文件签名，拒绝 HTML 与预览占位。401、403、410 由原站重新解析一次，按同一附件核对，丢弃过时结果。日志不含签名或认证信息。
2. NSH-102 B 阶段先测 Rust 租约和真帧。Reader 优先，同源只转移表面，保持唯一解码器、时钟、暂停、音量、静音、循环与倍速。不同源先关旧实例。静态页遮挡详情时暂停。最后一次卸载立即暂停，500 ms 内无人接管则释放。LRU 最多 32 条，仅保存播放参数和时间，命中续播，淘汰后从头开始。
3. NSH-103 只激活当前页，相邻页仅取海报。加载、缓冲、播放、暂停、失败、重试共用同一解析和播放任务。加载期间可打开 Reader，连点不重复导航。Pixiv 以作品 ID 调用 illustration.ugoira_resolve_gif，优先共享下载与缓存，按帧延时转换。仅有 metadata、离线缺帧或转换失败显示海报和重试，不缓存失败结果。
4. NSH-104 负责混排翻页、返回、重试及三种桌面宿主。NSH-100 提供 Rossi/Breeze 章节与视频页，复用同一表面和阅读会话。移动端的触控、前后台和缺少原生能力时的提示由 NSH-104 单独验收。
5. NSH-105 内嵌 Quill 的图片单击进入 Reader，视频单击或点图片、视频右上角的详情按钮展开当前消息或相册详情。视频可用原生渐进播放时，详情与 Reader 按播放位置读取已缓冲的原件范围，缺失范围由 Quill 请求，支持跳转，禁止等待完整下载或将缓存文件路径、封面冒充原件。不支持串流时回到 Quill 自身的播放流程。图片原件缺失时提示下载，取消、离开或重新选择后丢弃过时请求。关闭聊天、移除视图或切换工作区清理该聊天详情和租约。Skwir 把可用的同目录混排列表交给 ReaderLaunch，保留 SkwirBookNavigation 的目录与压缩包语义。无列表时单文件播放。返回核对路径、筛选、滚动和选中项。
6. NSH-101 分别记录自动测试、两个 with-full GPUI 和普通 AppKit 的编译、链接、启动、真机画面。用带时间轴视频和非均匀帧延时动画核对实例号、时钟、帧变化和音轨。逐站记录证据，未实测项保留未勾选。

动效沿用 venire.DESIGN 的 mediaStage 与 mediaChrome，播放面不重播入场动画，控件沿用语义色与触控尺寸。减少动态效果时保留媒体本身的时间轴。
