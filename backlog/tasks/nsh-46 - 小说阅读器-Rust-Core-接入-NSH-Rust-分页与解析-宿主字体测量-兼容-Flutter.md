---
id: NSH-46
title: 小说阅读器 Rust Core 接入 NSH（Rust 分页与解析 + 宿主字体测量，兼容 Flutter）
status: To Do
assignee: []
created_date: '2026-12-28 18:04'
updated_date: '2026-12-28 18:04'
labels:
  - rust-first
  - novel-reader
  - nsh
  - flutter-compat
  - p1
dependencies:
  - NSH-43
  - NSH-44
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
基于 ADR-0025 与 `core/venire_novel_core`，将小说阅读器的全部非视觉核心能力接入 NSH：

- **Rust 负责**：小说文本解析、Pixiv 特殊标记解析、章节识别、UTF-16 锚点、书签/高亮/批注模型、正文/正则搜索、句子分割与 TTS 文本分段、阅读进度、分页决策。
- **NSH 负责**：使用实际字体和渲染引擎执行文字宽度/换行/行高测量并回传 Rust，以及页面渲染与阅读交互 UI。

### 强约束
- **保持老版 Flutter 兼容**：Flutter 阅读器继续通过 `venire_novel_frb` 消费同一套 `venire_novel_core`。
- **独立提交**：本任务独立提交。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 NSH 阅读器实现「Rust 请求测量 → NSH 真实字体测量 → Rust 生成 Page/Line/Anchor」闭环，不在 TSX 重写分页算法。
- [ ] #2 阅读进度变更同步接入 Crux `NovelProgressState`（或对应兼容接口）。
- [ ] #3 `cargo test -p venire_novel_core` 与 NSH 阅读器基础回归用例通过，Flutter 兼容编译无回归。
<!-- AC:END -->
