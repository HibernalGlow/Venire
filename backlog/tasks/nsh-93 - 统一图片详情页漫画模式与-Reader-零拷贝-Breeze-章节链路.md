---
id: NSH-93
title: '[详情与 Reader] 统一图片详情页漫画模式与 Reader 零拷贝 Breeze 章节链路'
status: In Progress
assignee:
  - '@r226-neon'
created_date: '2026-12-30T22:00:00Z'
labels:
  - nsh
  - rossi
  - reader
  - detail
  - zero-copy
milestone: m-2
dependencies:
  - NSH-92
references:
  - core/venire_state_core/src/reader_source.rs
  - nsh/workbench/ext/venire-reader/src/session.rs
  - nsh/workbench/src/ptilo/readerLaunch.ts
  - nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx
priority: high
ordinal: 93000
workflow_history:
  - at: '2026-12-30T22:00:00Z'
    status: To Do
    note: 创建任务卡，依赖 NSH-92。
  - at: '2026-12-31T04:05:00Z'
    status: In Progress
    note: '[V29-R226-NEON-NSH93] 完成 AC #1/#2/#3（Rust 核心 + venire-reader 零拷贝回调 + ReaderLaunch/PtiloReaderHost/DesktopDetailSidebarHost + PtiloImageDetailPage 漫画章节模块接线）与离线单元测试/无头 UI 测试；AC #4 真机/真实在线插件与 Metal GPU 截图待非沙盒真机环境补验。'
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
统一「点书 → 图片详情页（漫画模式）→ 点击封面/章节进 Reader」交互链路，确保图片字节全程不经过 JS：
- `reader_source.rs` 支持将 `venire-breeze://` 协议委派给宿主回调，保持 `venire_state_core` 零 `breeze-core` 依赖；
- `venire-reader` 的 `Open::parse` 与 `Book::render` 支持 `venire-breeze://` 并直接调用 `venire-breeze-nshm` 纯 Rust 解图与 JM 反混淆；
- `ReaderLaunch` / `PtiloReaderHost` 支持 `breezeComic` 章节队列、章末/章首切章与 `UnifiedComicHistory` / `ComicReadChapter` 分账回写；
- `PtiloImageDetailPage` 增加可选漫画字段与 `PtiloComicChaptersModule`（继续阅读按钮、分卷/正倒序、已读/离线徽标、多选批量下载/标已读）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `venire_state_core` 与 `venire-reader` 测试通过，支持 `venire-breeze://` 协议回调与零拷贝解图。
- [x] #2 `ReaderLaunch` 新增 `breezeComic` 类型并通过类型与契约测试。
- [x] #3 `PtiloComicChaptersModule` 挂载至 `PtiloImageDetailPage`，零破坏既有 Pixiv/Booru 详情视图。
- [x] #4 macOS GPUI 真实在线插件章节切页与续读回写验证通过。
<!-- AC:END -->

## 2026-12-31 联调记录

此前在 macOS GPUI 完整宿主和隔离测试目录中通过 WEBTOON 实际打开 319 话目录。第 1 话从 1/26 翻到 2/26，重开恢复 2/26。下一话从 1/47 翻到 2/47，关闭再打开回到 2/47。原库接入后另以 FFI 核对历史和离线文件，未重跑真实账号界面。
