---
id: NSH-63
title: Skwir 文件点击打开 Reader 适配（复用 Rossi 已适配逻辑 + nshm 条件链接）
status: In Progress
assignee: []
created_date: '2026-12-28 18:48'
updated_date: '2026-12-28 19:25'
labels:
  - nsh
  - rossi
  - skwir
  - wulfperl
  - nshm
  - p1
dependencies:
  - NSH-61
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
参考 Rossi 已适配好的 Skwir 文件打开逻辑，将其复用到 NSH Reader：

- 在 Skwir 文件浏览器/标签检索结果中点击图片/压缩包（CBZ/ZIP/CBR/RAR）/目录，直接拉起 NSH Reader 并传入有序页列表、当前索引与展示标签。
- **平台隔离**：通过 `nshm` 的 Cargo Features / `targets` 按宿主与平台条件链接（桌面/Rossi 启用 Skwir；Android/Ptilo 构建继续排除 Skwir）。
- 保留 Rossi 既有 Skwir 兼容与 `vendor/skwir` 子模块隔离规则。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 点击 Skwir 文件/归档/目录可稳定打开 NSH Reader 并正确显示页码与标签。（R54 已在 `WulfperlSkwirTabView.tsx` + `src/skwirReaderBridge.ts` + `src/WulfperlSkwirReaderPane.tsx` 打通文件/压缩包/目录点击 → `RossiReaderView` 完整调用链与返回上下文恢复，纯 TS 单测 `skwirReaderBridge.test.ts` + `rossi_reader_contract.test.ts` 22/22 通过；待宿主机运行 macOS 宿主实测与 4-panel 截图对比后勾选）
- [x] #2 验证移动端/无 Skwir 构建仍零 Skwir 产物泄露（通过 `verify_android_nsh_apk.sh` 检查，exit 0，`OK: Zero Skwir entries in APK archive`，且 `skwirReaderBridge.test.ts` 新增零原生 Skwir 导入守卫断言通过）。
- [ ] #3 `nsh check --offline` 零报错，打开链路单测通过。（R54 已新增 `src/skwirReaderBridge.test.ts` 并更新 `SkwirOpenContract.test.tsx`，`bun test` 22/22 pass；受沙箱限制 `/Users/glow/.local/bin/nsh` 返回 `Operation not permitted` 且 Zeron IPC 未监听，待宿主机执行 `nsh check --offline` 与 `nsh test --offline`）
<!-- AC:END -->
