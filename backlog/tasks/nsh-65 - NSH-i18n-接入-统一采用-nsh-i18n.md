---
id: NSH-65
title: NSH i18n 接入（统一采用 nsh-i18n，淘汰 strings*.gen.tsx 占位）
status: In Progress
assignee:
  - '@neon-r54'
created_date: '2026-12-28 18:54'
updated_date: '2026-12-28 19:28'
labels:
  - nsh
  - i18n
  - nsh-i18n
  - p1
dependencies: []
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
NSH 侧国际化统一接入官方/社区标准 **`nsh-i18n`**，不再维护旧版 `strings.g.gen.tsx` / `strings_zh_CN.g.gen.tsx` 占位壳或硬编码散落文案：

1. 将 Venire 现有中英文文案（对齐 Flutter slang 源词条，只读 `flutter/`）迁移至 `nsh-i18n` 资源格式。
2. 支持跟随系统语言与用户在 `~/.freya/` 中保存的语言偏好实时切换（字段与老版 Flutter 保持一致）。
3. **兼容老版 Flutter**：不修改或删除 Flutter 原有 slang 词条与生成代码。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 完成 `nsh-i18n` 接入与中/英最小闭环切换验证（`nsh_i18n.ts` + `FreyaSharedStore` 双向 `~/.freya/` `ui.language` 同步 + `PtiloSettingsPage` / `PtiloMePage` / `ptilo_locale_host` 实时切换）。
- [x] #2 清理 `nsh/packages/venire-ui/src/i18n/` 中旧 `bulk_emit.py` / `*.gen.tsx` 遗留引用。
- [ ] #3 `nsh check --offline` 零报错，语言切换与缺失回退单测通过（隔离 `nsh check --offline` 退出码 `0`、`Nsh65I18n.test.tsx` 5/5 通过且己方文件在主工作台 0 TS 错误；主工作台整体 `nsh check --offline` 仍受并行任务 `quick_review/`、`FreyaAndroidAuthGuideDialog.tsx`、`src/app/main.tsx`、`src/skwirReaderBridge.test.ts` 既有 TS 错误阻塞）。
<!-- AC:END -->

## Implementation Notes

- R54 Handoff: `nsh/migration/handoffs/20261228-r54_neon-nsh65-i18n-wire.md`
- 隔离截图与四联图：`nsh/migration/screenshots/r54_nsh65_i18n/`（Desktop `MAE=23.38, Match(<=12)=48.3%`；Mobile `MAE=32.34, Match(<=12)=38.9%`，因 Showcase 含顶部 i18n 状态诊断栏且不含全应用外框，故维持 `In Progress` 未标 `VERIFIED`）。
