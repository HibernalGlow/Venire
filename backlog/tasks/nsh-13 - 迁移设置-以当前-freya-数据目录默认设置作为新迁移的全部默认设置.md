---
id: NSH-13
title: '[迁移设置] 以当前 ~/.freya/ 数据目录默认设置作为新迁移的全部默认设置'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-27T14:32:28Z'
labels:
  - settings
  - freya-defaults
  - migration
milestone: m-1
dependencies: []
references:
  - ~/.freya/projects/ptilo/config/
  - ~/.freya/projects/ptilo/database/
  - ~/.freya/projects/rossi/config/
  - ~/.freya/projects/venire/config/
  - nsh/packages/venire-ui/src/tokens/freya_defaults.ts
  - nsh/migration/docs/freya_defaults_mapping.md
priority: high
ordinal: 13000
workflow_history:
  - at: '2026-12-27T14:32:28Z'
    status: To Do
  - at: '2026-12-27T14:53:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
本次 Flutter-to-NSH 新迁移中，所有默认设置（包含外观/主题、导航与侧边栏排序、详情页模块顺序、工具栏布局、卡片信息样式、手势命令、阅读器/下载/筛选等可定制项）均应严格以用户当前 `~/.freya/` 数据目录下的真实默认设置为准，而非继续沿用硬编码的出厂默认值或占位配置。

待对齐的本地 `~/.freya/` 数据来源：
- `~/.freya/projects/ptilo/config/`（含 `comic-reader-v3/`、`novel-reader-v1/`、`quick-review-v1/`、`gesture_commands.json`、`rust_bridge_config.properties` 等；**注意**：严禁将 `sync-credentials.properties`、`x-session.v1.json` 等凭据/会话文件纳入代码库或快照）
- `~/.freya/projects/ptilo/database/`（含 `ptilo_rust.db`、`ptilo_room.db`、`ptilo_tag_user.db` 等真实用户设置与排序状态）
- `~/.freya/projects/rossi/` 与 `~/.freya/projects/venire/`（后续对应产品迁移时同理对齐）
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 梳理当前 `~/.freya/` 数据目录下所有非敏感默认设置项，形成字段映射清单（`nsh/migration/docs/freya_defaults_mapping.md`）并对齐到 `FREYA_PTILO_DEFAULTS`（含 `appearance`、`navigation`、`topBar`、`detail`、`cards`、`search`、`download`、`quickReview`、`comicReader`、`novelReader`、`localRanking`）
- [x] #2 审计现有已迁移组件中仍使用硬编码出厂默认值的项，统一替换为 `FREYA_PTILO_DEFAULTS.appearance.themeMode`（已替换 `PtiloSearchTypeSwitcher.tsx`、`VenireSegmentedBar.tsx`、`VenireDetailIdentityActionCard.tsx`、`VenireDetailThumbnailDockPill.tsx`、`VenireDetailTagChip.tsx`、`VenireDetailBentoSurface.tsx` 共 10 处硬编码 `"energy"`），并通过 4 套无头回归测试
- [ ] #3 新迁移页面与组件（`NSH-15`..`NSH-31` 等）在基线采集和 NSH Showcase 渲染时，默认加载同一套 `~/.freya/` 默认设置，并在各组 task/handoff 中注明所依据的配置文件
- [x] #4 确保不向仓库提交任何真实凭据、Cookie 或个人会话信息（仅迁移脱敏后的默认设置结构与值，已排除 `sync-credentials.properties`、`x-session.v1.json`、`secrets.json` 及敏感 KV 键）
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- 2026-12-27：AC #1/#4 完成，已落盘 `freya_defaults.ts` 与 `nsh/migration/docs/freya_defaults_mapping.md`。
- 2026-12-27：AC #2 完成，替换 6 个组件共 10 处硬编码 `"energy"` 默认主题为 `FREYA_PTILO_DEFAULTS.appearance.themeMode`。
- Zeron 宿主回归测试（`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：`BubblesShowcase.test.tsx`、`DetailShowcase.test.tsx`、`SearchWorkspaceShowcase.test.tsx`、`TopBarShowcase.test.tsx` -> **`4 passed, 0 failed`（14.8s）**。
- 剩余未勾选项为 AC #3（随 `NSH-15`..`NSH-31` 多站点迁移逐项落地）。
- **2026-12-27 架构纠偏（见 `NSH-32`）**：`freya_defaults.ts` 仅作为无后端单测兜底，**禁止在 NSH 侧自建第二套独立配置**；运行时必须直连原版 Rust 后端（`settings.*` / `workspace.*`）与原版共享读写 `~/.freya/`，详见新建高优修复任务 `NSH-32`（修复实时共享配置、推荐页自动刷新与 Tab 配置）。
<!-- SECTION:NOTES:END -->
