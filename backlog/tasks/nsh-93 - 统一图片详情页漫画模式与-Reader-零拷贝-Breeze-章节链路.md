---
id: NSH-93
title: '[详情与 Reader] 统一图片详情页漫画模式与 Reader 零拷贝 Breeze 章节链路'
status: To Do
assignee: []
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
- [ ] #1 `venire_state_core` 与 `venire-reader` 测试通过，支持 `venire-breeze://` 协议回调与零拷贝解图。
- [ ] #2 `ReaderLaunch` 新增 `breezeComic` 类型并通过类型与契约测试。
- [ ] #3 `PtiloComicChaptersModule` 挂载至 `PtiloImageDetailPage`，零破坏既有 Pixiv/Booru 详情视图。
- [ ] #4 真机/真实在线插件章节切页与续读回写验证通过。
<!-- AC:END -->
