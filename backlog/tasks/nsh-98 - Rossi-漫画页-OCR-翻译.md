---
id: NSH-98
title: 'Rossi 漫画页 OCR 与翻译'
status: In Progress
assignee: []
created_date: '2026-12-31T07:20:00Z'
labels: [nsh, rossi, reader]
milestone: m-2
dependencies: [NSH-93]
priority: medium
ordinal: 98000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
沿用原有翻译配置和页面处理缓存，连接 Reader 的翻译控制与实际处理状态。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 同页重开复用缓存，切书取消旧请求，离线或模型不可用时可继续阅读原图。
- [ ] #2 补齐后端、桥接和 Reader 交互回归，附上实机验收证据。
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2027-01-02（V29-R244AX-HEL-IMP-NSH98）：
- 新增纯 Rust 核心域 `core/venire_state_core/src/domain/rossi_ocr.rs` 的薄 NSHM 会话桥接 `nsh/workbench/ext/venire-state-nshm/src/rossi_ocr.rs`（复用 `SessionRegistry<RossiOcrState>`，锁外 JSON 编码、句柄释放后忽略晚到事件），在 `lib.rs` 注册并在 `facade.rs` 暴露 `StateFacade::rossi_ocr`。
- 新增薄 TS 适配器 `nsh/packages/reader-kit/src/rossi/rossi_ocr_bridge.ts`（并从 `index.ts` 导出），提供 `createRossiOcrBridge` 与 `toReaderTranslateStateFromOcrView`，消除并行 TS 业务状态。
- 新增 `nsh/packages/reader-kit/src/rossi/rossi_ocr_bridge.test.ts` 覆盖 Rust `rossi_ocr` 会话协议往返（缓存命中、切书 epoch 丢弃过期结果、离线/模型不可用回退原图、原图对比阻断恢复、释放后忽略晚到事件、无桥接降级）。
- 保留 `RossiNativeReader.tsx` 已接入的 `RossiOcrOverlay`、`RossiTranslatePopover` 及 NSH 全部既有功能。
- 实测阻塞（未标 `VERIFIED`）：磁盘可用空间 `6.1Gi`（`99%`），沙箱禁止访问 `/Users/glow/.rustup` / `/Users/glow/.cargo` / `/Users/glow/.local/paseo-cli`，`zeron` IPC 未监听 `127.0.0.1:27654`，且 `nsh/migration/screenshots/flutter_latest/` 缺少原版 Flutter Rossi OCR 基线图。
- 交接文件：`nsh/migration/handoffs/20270102-r244ax_hel-to-coordinator_nsh98-rossi-ocr-bridge.md`。
<!-- SECTION:NOTES:END -->
