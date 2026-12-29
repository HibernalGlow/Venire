---
id: NSH-86
title: 'Ptilo NSH 点图进入新 Reader：全入口接入、在线图源链路与返回上下文恢复'
status: In Progress
assignee: []
created_date: '2026-12-29T15:30:00Z'
labels:
  - nsh
  - ptilo
  - reader
  - navigation
  - performance
  - p0
milestone: m-2
priority: high
ordinal: 86000
dependencies:
  - NSH-84
  - NSH-85
references:
  - nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx
  - nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx
  - nsh/packages/venire-ui/src/components/detail/PtiloDetailMedia.tsx
  - nsh/packages/venire-ui/src/components/detail/reader_detail_adapter_contract.ts
  - nsh/workbench/src/skwirReaderBridge.ts
  - nsh/workbench/src/WulfperlSkwirReaderPane.tsx
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
NSH Ptilo 中点击图片的行为要与 Flutter 版一致：Flutter 版经 `VenireImageReaderHost` 原地内嵌 Rossi `ComicReadPage`，这里改为进入 NSH-84 / NSH-85 的新 Reader。

### 入口（逐一核对 Flutter 版，不要遗漏）

- 作品详情页主图与多图作品（`PtiloDetailMedia` 等）、漫画 / 系列工作区、首页与发现流卡片中直接打开大图的入口、下载中心与本地已下载作品、Skwir 文件 / 归档 / 目录（`NSH-63` 现有的 `skwirReaderBridge` 改为指向新 Facade）。
- 图片详情侧栏（`NSH-62`）挂在新 Reader 上：桌面端是可调侧栏，移动端全屏并接入 Predictive Back。

### 数据源描述

- 统一使用 `sourceDescriptor`：在线作品传 Ptilo 作品 ID、页列表与当前页；本地文件或归档传路径。由 Rust 侧（Ptilo Rust core + NSH-83 引擎）负责拉取、带 Referer 的 HTTP、磁盘缓存与解码。TSX 不下载图片，也不搬运字节。
- 在线图要复用已有缩略图或中图缓存作为首帧占位，原图到达后无闪烁替换（参照 Rosier `thumbcache` 的 `stale` 机制）。
- 在线链路受网络影响，本卡单独记录从点击到占位图呈现、从点击到原图呈现的时间；与 Rosier 对标的部分只比较网络之外的环节（缓存命中后的解码与渲染）。

### 返回

- 关闭 Reader 后回到原页面，列表滚动位置、详情页状态与最后阅读页码都要恢复；阅读进度写入 Crux。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 入口清单与 Flutter 版逐项对照，全部在 NSH 中可以打开新 Reader，macOS 与 Android 实机验证并截图。
- [ ] #2 本地数据集 A 从 Ptilo 内打开到第 1 页呈现的时间 ≤ NSH-82 `startup.cold.open` 中 Reader 部分的耗时 + 1 帧，即入口层不额外增加开销。
- [ ] #3 在线作品命中缓存时的打开与翻页指标进入 NSH-87 报告；未命中缓存时记录占位图与原图的呈现时间。
- [ ] #4 返回后列表位置、详情状态与续读页码全部恢复，相关契约测试通过。
<!-- AC:END -->

## 2026-12-30 实施与后台验证

状态为 PARTIAL，四项验收均未升为 VERIFIED。接口与实测边界见 `nsh/migration/handoffs/nsh-86-reader-api.md`。

- Flutter 对照 `features/reader/ptilo_reader_handoff.dart`、`ptilo_manga_reader_view.dart`、`features/detail/ptilo_manga_series_workspace_host.dart`。NSH 详情主图逐页传 index，推荐和发现点图进入原地 Reader，系列按 Rust `illust.series` 顺序选章，下载栏打开已完成任务路径。Skwir 目录、文件和归档直接传路径，原页面保留挂载。
- 用户最新要求优先。Reader 只接收 Pixiv img-original、外站原始 fileUrl 或本地路径。拒绝中图、样图和缺页的压缩列表。会话默认 original 和 1 倍缩放，入口不传低清占位。屏幕物理像素、完整图像可平移范围和主动缩放的采样质量待 84、87 实测。
- 后台 Rust 3/3、Bun 17/17、NSH 无窗口纯契约 24/24。工作台 TypeScript 检查缺 venire-reader 生成声明，另见 NSH-48 类型错误。未启动图形应用，未验证真机滚动位置、网络请求、缓存命中或首帧时间。Crux 进度限当前进程，未验证重启恢复。

## 第二阶段 · 2026-12-30

进度和书签改为通过 NSH Storage 保存 Crux 当前作品投影，重开先恢复并校验，显式选页优先。顶栏与详情共用书签。返回详情从 Crux 读页码。原图在读取工作线程优先匹配 Pixiv 共享下载索引或外站完成记录，未命中复用原有 Ptilo 媒体缓存。保留原像素默认值。

后台 Rust 6/6、Bun 18/18、隔离 NSH 25/25。独立 Rust 进程快照往返与真实 NSH Storage 顺序写读已分层验证。完整宿主重启、在线请求、实体屏幕和性能未验，用户报告的持续加载尚未复现。工作台 TypeScript 仍有 10 项其他文件诊断。正式账本由总控合入，逐项证据及缺口在专属交接。维持 In Progress。
