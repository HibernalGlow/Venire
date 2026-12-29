---
id: NSH-73
title: Ptilo 专属媒体组件迁移：Ugoira Player 帧播放器与 AI Compare Viewer 双图对比器
status: To Do
assignee: []
created_date: '2026-12-29 00:05'
updated_date: '2026-12-29 00:05'
labels:
  - nsh
  - ptilo
  - ugoira
  - media-ai
  - custom-ui
  - p2
dependencies:
  - NSH-4
  - NSH-60
  - NSH-67
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
全仓核查确认 `Ugoira Player` 与 `AI Compare Viewer` 尚无 NSH 侧实现，且无法仅靠 NSH 通用 `Image` 直接覆盖完整交互。本任务补齐这两个 Ptilo 专属媒体组件：

1. **Ugoira Player（可控帧动画播放器）**：
   - 对照原版 `ptilo_detail_ugoira_player.dart`，直接复用仓内已有 `core/ptilo_rust/crates/ptilo-engine/src/ugoira.rs`（ZIP 解包、帧延迟元数据、缓存与播放计划），通过薄 `nshm` 暴露帧资源句柄。
   - 在 `nsh/packages/venire-ui/` 实现 TSX 帧播放组件，支持播放/暂停、倍速控制、单帧步进、页面不可见自动暂停与缓存复用。
2. **AI Compare Viewer（双图分界拖动对比器）**：
   - 对照原版 `ptilo_ai_compare_viewer.dart`，在 `nsh/packages/venire-ui/` 使用 NSH 原生手势、裁切与动画实现原图/AI 超分图左右拖动分界对比视图。
   - 拖动分界线完全在 UI 线程 60 FPS 本地处理（零逐帧 RPC），可选将默认分割比例持久化至 Rust 配置。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `Ugoira Player` 接入 `ptilo-engine/src/ugoira.rs`（零帧像素 JSON 序列化），支持播放/暂停、调速、不可见暂停与清理释放
- [ ] #2 `AI Compare Viewer` 支持双图流畅拖动分界线、快捷键/按钮复位与深浅主题适配，并可接入 `venire_media_ai` 结果展示
- [ ] #3 两个组件沉淀于 `nsh/packages/venire-ui/`（复用 `nsh-m3` 控件），不向 `App.tsx` 堆叠
- [ ] #4 补齐组件单元测试与详情页集成测试，验证 `nsh check --offline` 通过
<!-- AC:END -->
