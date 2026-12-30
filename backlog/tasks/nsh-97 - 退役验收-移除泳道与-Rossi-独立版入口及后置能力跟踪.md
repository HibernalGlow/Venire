---
id: NSH-97
title: '[退役验收] 移除泳道与 Rossi 独立版入口及后置能力跟踪'
status: To Do
assignee: []
created_date: '2026-12-30T22:00:00Z'
labels:
  - nsh
  - rossi
  - retirement
  - deferred
milestone: m-2
dependencies:
  - NSH-93
  - NSH-94
  - NSH-95
  - NSH-96
references:
  - vendor/rossi/CONTEXT.md
  - backlog/decisions/rossi-aggregator-site-in-ptilo-and-breeze-core-trim.md
priority: medium
ordinal: 97000
workflow_history:
  - at: '2026-12-30T22:00:00Z'
    status: To Do
    note: 仅在 NSH-93..96 全部实机验收通过后执行退役清理；后置能力（OCR/超分/上色/libmpv）独立跟踪。
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
退役 Rossi Flutter 独立版入口与 `venire_swimlane` 泳道壳的最终清理任务（含 `vendor/rossi` 已知 FlClash GPL-3.0 导航源码随独立壳退场）。

### 后置渐进能力跟踪（不阻塞本轮核心落地）
- **OCR 翻译**：从 `windcore` 拆出 `ocr_core` 为可选成品页后处理 crate，挂载 `venire-reader`。
- **ONNX 超分 / 黑白漫画上色**：依托 `core/venire_model_runtime` 接入成品页缓存位。
- **视频页（`libmpv`）**：复用 `nsh-three-layer-architecture-and-native-primitives.md` 规划，接入统一 `PtiloReaderHost`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `NSH-93`、`NSH-94`、`NSH-95`、`NSH-96` 全部实机验证达标（含操作绑定 + 九宫格硬门槛）。
- [ ] #2 确认无遗留用户数据未迁移且 WebDAV/S3 与上游 Breeze 互通验收通过。
- [ ] #3 移除 `venire_swimlane` 泳道壳、`module_rossi` 与 Rossi 独立 Flutter 壳入口（保留 `vendor/rossi/rust/{breeze-core, rquickjs_playground, wulfperl, reader_engine, rosier_backend, operation_binding_core}` 上游跟踪）。
- [ ] #4 完成全量构建、回归测试及后置能力（OCR/超分/上色/libmpv）独立任务拆分。
<!-- AC:END -->
