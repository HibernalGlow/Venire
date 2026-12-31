---
id: NSH-102
title: '媒体描述、原生解码与租约前置门禁'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-30 23:40'
labels:
  - ptilo
  - media
  - video
  - ugoira
  - architecture
milestone: m-2
dependencies:
  - NSH-74
priority: high
ordinal: 102000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
阶段 A 由 nsh/workbench/src/ptiloBackendCodec.ts 将源数据投影为有序媒体描述。nsh/workbench/src/ptilo/readerLaunch.ts 的 ReaderLaunch 对齐 mediaItems、source.pages、requested。优先使用站点稳定身份（站点、作品、附件），临时签名和海报不作为作品 ID。保留原 URL 查询、合法请求头及本地路径。

阶段 B 为 NSH-103/104 前置门禁。core/venire_state_core/src/playback.rs 负责租约归属与事件，core/venire_media_core 复用 NSH-74 的 libmpv 驱动、命令翻译、帧输出。nsh/workbench/ext/venire-reader 负责后台串行调度、nshm 命令和原生表面。只保留一个活动解码器，TSX 不持有第二个播放时钟。先完成 A/B 的契约和真帧验证，再验收 UI。

无扩展名按站点显式类型、附件 MIME、Content-Type（忽略参数）、路径后缀判断。仍未知时由源适配器对原文件做一次有界 Range 探测，按响应类型或文件签名分类，复用解析中的请求。拒绝将 HTML 错误页、海报或不明文件冒充视频。401/403/410 由原站适配器重新获取作品与选中附件一次，仅当前请求可更新地址；失败显示可重试状态。严禁打印签名和鉴权头。

依据 [原生播放交接决策](../decisions/ptilo-native-media-handoff.md)。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 验证扩展名、无扩展名、签名 URL、响应 MIME、重定向、缺失原文件与失效重签，重签后仍能匹配同一附件，失败有界。
- [ ] #2 详情和 Reader 的媒体标识与页码相同。下载仅接受已完成文件，Pixiv Ugoira 走作品 ID 解析，静态图不回退到海报。
- [ ] #3 Rust 测试覆盖同源换手、迟到释放、失效 seek、Reader 优先、同页连点、异源切换、静态页遮挡、最后租约释放。
- [ ] #4 真实 libmpv 输出持续变化的帧，同源双向转移仅打开一次；缺库和损坏文件可退出并重试。JS 桥不传像素。
<!-- AC:END -->
