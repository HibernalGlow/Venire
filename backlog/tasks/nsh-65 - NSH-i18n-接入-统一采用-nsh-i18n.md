---
id: NSH-65
title: NSH i18n 接入（统一采用 nsh-i18n，淘汰 strings*.gen.tsx 占位）
status: In Progress
assignee: []
created_date: '2026-12-28 18:54'
updated_date: '2026-12-28 19:10'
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
- [x] #1 完成 `nsh-i18n` 接入与中/英最小闭环切换验证（`nsh_i18n.ts`、`strings.g.tsx`、`strings_zh_CN.g.tsx`、`ptilo_locale_host.tsx` 全部切换至 `nsh/i18n`）。
- [x] #2 清理 `nsh/packages/venire-ui/src/i18n/` 中旧 `bulk_emit.py` / `*.gen.tsx` 遗留引用（全仓 `nsh/` 已确认零 `strings*.gen*` 与零 `bulk_emit` 残留）。
- [x] #3 隔离临时 NSH 应用 `nsh check --offline` 零报错，`Nsh65I18n.test.tsx` 3/3 单测通过（切换、插值、缺失回退、`~/.freya/` 优先级）。
<!-- AC:END -->

## Notes
- Handoff: `nsh/migration/handoffs/20261228-r52_nsh65-i18n.md`
- `nsh/workbench` 直接执行 `nsh check --offline` 受本机沙箱 PATH 缺少 `cargo` 阻塞（`error run cargo metadata: No such file or directory (os error 2)`），且 Zeron IPC（`127.0.0.1:27654`）未监听，未标记为 `VERIFIED`。
