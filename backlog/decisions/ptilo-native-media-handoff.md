# NSH-101 至 NSH-105 播放交接实施方案

2026-12-31 · FEATURE / BEHAVIOR / ARCHITECTURE / INTEGRATION · In Progress

## 现状和取舍

两套自定义 GPUI 宿主的 nsh-platform-gpui 均关闭 video，且不挂载 Reader GpuView。仅用 TSX Video 和 onLoad seek 无法保障播放，交接还会重复解码、重复请求签名 URL。此决策修订 NSH-101..104 中关于重新挂载 Video、TS signal 业务状态的草案。沿用 ADR-0028、NSH-74 的 Rust 核心和 nshm，先保证一个真实播放器。缩略图不启动第二个播放器。

## 实施顺序

1. NSH-102 统一媒体描述，按站点、作品、附件区分身份，区分海报、原文件、MIME 与 Pixiv Ugoira。后者复用 Ptilo 的 illustration.ugoira_resolve_gif 与原始帧延迟。网络、本地、下载和无扩展名源共用入口。
2. NSH-103/104 在 Rust 维护唯一活动解码器，Reader 优先于下层详情。每个表面有独立租约。相同媒体换表面仅更换租约，保留解码器、播放时钟、暂停、音量、静音、循环及倍速。延迟卸载或失效命令不得影响新表面。不同媒体先停止旧实例，换页时保留有限进度，关闭最后表面释放。图像页保持原 Reader，混排按原始索引定位。失败保留返回与重试。
3. NSH-105 让两个 GPUI 宿主注册同名原生媒体表面，Rust 内传帧，JS 只收低频进度与控制。Quill 核实原生事件发出端选中的是实际视频文件，Skwir 核实 open 回调能消费视频，再验证 TS 路由与 Reader。普通 macOS 宿主也需覆盖。
4. 验收覆盖详情播放中和暂停中往返、缓冲中点击、快速连点、旧回调、换页、关闭、失败与重试。用带时间轴的本地素材检查真实解码帧和实例号，用站点样例校验 MIME、混排、动图和本地 URI。分开报告自动测试、真机和未覆盖站点，未实测不勾选。

动效沿用 venire.DESIGN 的 mediaStage 与 mediaChrome，播放面不重播入场动画，控件沿用语义色与触控尺寸。减少动态效果时保留媒体本身的时间轴。
