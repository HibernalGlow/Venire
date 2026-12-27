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
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/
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
- [ ] #1 梳理当前 `~/.freya/` 数据目录下所有非敏感默认设置项，形成字段映射清单并对齐到 NSH 默认配置（排除凭据/token/会话文件）
- [ ] #2 审计现有已迁移组件（如 `freya_defaults.ts`、侧边栏、发现/榜单/详情页及设置页）中仍使用硬编码出厂默认值的项，统一替换为来自 `~/.freya/` 的默认设置
- [ ] #3 新迁移页面与组件在基线采集和 NSH Showcase 渲染时，默认加载同一套 `~/.freya/` 默认设置，并在各组 task/handoff 中注明所依据的配置文件
- [ ] #4 确保不向仓库提交任何真实凭据、Cookie 或个人会话信息（仅迁移脱敏后的默认设置结构与值）
<!-- AC:END -->
