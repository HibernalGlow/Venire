---
id: NSH-34
title: '[P0][基础组件] 顶部自定义区域配置、编辑与真实渲染复刻'
status: In Progress
assignee:
  - '@group-p0-topcustom'
created_date: '2026-12-28T01:30:00Z'
labels:
  - foundation
  - top-bar
  - settings
priority: high
ordinal: 34000
dependencies: []
---

## Description

依据 Flutter `ptilo_top_bar_customizer.dart`、`ptilo_virtual_top_bar_settings_page.dart`、`ptilo_top_bar_config.dart` 与 `ptilo_top_bar_host.dart`，补齐 NSH 顶部自定义区域。复用现有 `freyaSharedStore.resolveTopBarConfigForPage`，不建立第二份配置状态。支持可见/隐藏/溢出配置、全局与按页切换及 shaped 标记，并使编辑后的配置即时驱动 `PtiloTopBar` 重渲染。

## Acceptance Criteria

- [x] 实现位于 `nsh/packages/site-shell/src/shell/` 与 `nsh/packages/venire-ui/src/components/chrome/`，避开生成文件与共享公共 index。
- [ ] 编辑面板写入现有共享配置链路，并测试修改后即时生效、再次加载后恢复。
- [ ] 测试覆盖默认值、页面级覆盖、隐藏项与溢出行为，包含桌面和移动布局。
- [ ] 独立 harness 通过 check/build/test，保存原图并生成真实 Flutter 对照 4-Panel，记录 MAE 与 Match(<=12)。未达到 95% 时保持未验收并记录差异。
- [ ] 新增 coordinator handoff，注明改动文件、命令、退出码、图像路径、遗留工作。不得提交或修改共享 theme、公共 index、ledger、vendor、Flutter 源码。
