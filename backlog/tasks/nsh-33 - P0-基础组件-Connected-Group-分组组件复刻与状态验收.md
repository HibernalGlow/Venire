---
id: NSH-33
title: '[P0][基础组件] Connected Group 分组组件复刻与首/中/末/单项状态验收'
status: In Progress
assignee: []
created_date: '2026-12-28T01:30:00Z'
labels:
  - foundation
  - connected-group
  - design-system
priority: high
ordinal: 33000
dependencies: []
---

## Description

实现可复用 NSH Connected Group 基础组件，依据 Flutter 的 `venire_connected_button_group.dart`、`venire_connected_button_models.dart` 与 `PtiloConnectedPillGroup`。统一首项、中间项、末项、单项的外圆角、内部接缝、分隔线、图标、选中与禁用状态。优先组合现有基础组件，避免每个页面重复绘制。

## Acceptance Criteria

- [x] 新组件位于 `nsh/packages/venire-ui/src/components/chrome/`，不改生成文件和公共 index 热点。
- [x] 单测覆盖首/中/末/单项、选中/禁用，以及窄宽度或紧凑模式（R3：`ConnectedGroup.test.tsx` 4/4 passed，exit 0）。
- [x] 至少在一个真实 NSH 设置控制或工具栏中接入，交互状态可见（`ConnectedSettingsToolbar.tsx` 接入 `PtiloConnectedPillGroup` + `ConnectedButtonGroup`，桌面交互验证 `below · latest` -> `overlay · score`）。
- [ ] 独立桌面与移动 harness 通过 check/build/test，保存原图并生成真实 Flutter 对照 4-Panel，记录 MAE 与 Match(<=12)。未达到 95% 时保持未验收并记录差异。（**R3 桌面达标：`MAE=4.33`, `Match(<=12)=95.8%`** [较 R2 `8.25 / 87.5%` +8.3pp、较 R1 `17.39 / 80.6%` +15.2pp]；**R3 移动未达标：`MAE=21.06`, `Match(<=12)=68.3%`** [`586×1210` vs `585×1209`，`--headless` 已解决竖屏窗口比例与 `AppMobile` 双重挂载，剩余差异来自标题折行差异与设置卡 `PtiloConnectedPillGroup` 在 `compact` 模式下未折叠为 `iconOnly`]，因此整体仍保持 `PARTIAL`。）
- [x] 新增 coordinator handoff，注明改动文件、命令、退出码、图像路径、遗留工作。不得提交或修改共享 theme、公共 index、ledger、vendor、Flutter 源码。

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
- 2026-12-28 源码复核（见 [NSH-36](nsh-36%20-%20M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md) 与 handoff `20261228-1215_orchestrator-neon-to-coordinator_m3e-audit-and-expressive-batch1.md`）：`nsh-m3 0.3.3` `button_group.rs` 确认 `ButtonGroup variant="connected"` 已提供 2dp 接缝、外胶囊裁切、选中全圆角与 `FastSpatial` 弹簧形变，必须继续复用。
- 仍属缺失/仅薄适配覆盖的能力：`axis/direction="vertical"`、多选/禁用组合语义、`maxVisibleItems`/`autoOverflow` 溢出菜单、`equalWidth`、单项 `expressiveShape` 轮廓、`onLongPress`/锚定菜单及临界阻尼（无过冲）弹簧参数（`nsh-m3` `FastSpatial` 阻尼比 `ζ=0.6`）。

## V28-CORE-CONNECTED-R2 审计与优化（2026-12-28）

- 见 handoff `20261228-1435_group-p0-connected-to-coordinator_v28-core-connected-r2.md`。
- **水平模式复用确认**：`ConnectedButtonGroup.tsx` 水平分支 100% 委托 `nsh-m3@0.3.3` `<ButtonGroup variant="connected">` 与 `<ButtonGroupItem>`，零重复手搓圆角形变动画；已移除 `<ButtonGroup>` 上冗余的 `props.spacing ?? spacing()` 双重空值合并。
- **薄适配统一**：`PtiloConnectedPillGroup` 已移除 `expand === false` 时手写 `<View flexWrap="wrap">` 独立 `<Button>` 胶囊的旧分支，改为无条件委托 `ConnectedButtonGroup`（透传可选 `displayMode`、`availableWidth` 与 `equalWidth={expand}`），使全部水平胶囊分组统一走 `nsh-m3` `<ButtonGroup variant="connected">`。
- **依赖锁定补齐**：`nsh/migration/screenshots/group_p0_connected/nsh.json` 补齐 `"dependencies": { "nsh-m3": "0.3.3" }` 并同步复制 `nsh.lock`。
- **验证结果**：Zeron CLI（`glow-air`）执行 `nsh check --offline && nsh build --offline` 退出码 `0`（`561 ms`，`25.6 KB js, 58.1 KB bytecode, 50ms`，零 TS 错误）。
- **状态维持**：桌面端 R3 四联图 `MAE=4.33 / Match(<=12)=95.8%` 达标；移动端 R3 四联图 `MAE=21.06 / Match(<=12)=68.3%` 未达 `95%`（标题折行位移 + `ConnectedSettingsToolbar.tsx` 在 `compact` 模式下尚未向 `PtiloConnectedPillGroup` 传入 `displayMode="iconOnly"`），整体维持 `In Progress` / `PARTIAL`。

## V28-CORE-CONNECTED-R3 垂直/溢出/equalWidth 核验（2026-12-28）

- 见 handoff `20261228-1445_group-p0-connected-to-coordinator_v28-core-connected-r3.md`。
- **垂直溢出缺陷修复**：`ConnectedButtonGroup.tsx` 垂直分支此前在 `maxVisibleItems < items.length` 时仅计入 `renderedCount()`（含 `+1` 溢出位）却未渲染触发按钮，导致溢出菜单无法打开且末项圆角错误。已补齐尾部 `connected-segment-__overflow__` `<Button>`（使用 `trailing` 静态圆角、`selected: overflowOpen()` 与 `onPress` 切换）。
- **溢出菜单锚定**：`renderOverflowMenu()` 增加 `alignSelf: direction() === "horizontal" ? "flex-end" : "stretch"`、`minWidth: 120` 与 `rowGap: 4`，水平模式下对齐尾部 `⋯` 触发器，不再铺满整行。
- **`equalWidth` 边界确认**：水平模式仅透传 `style={props.equalWidth ? { flex: 1 } : undefined}` 到 `<ButtonGroupItem>`，`nsh-m3@0.3.3` `ButtonGroup variant="connected"` 复用边界清晰。
- **边界测试补充**：`ConnectedGroup.test.tsx` 新增 2 个用例（垂直 `middle`/`trailing` 溢出槽位与展开态圆角、桌面端 `connected-tonal` 溢出菜单开关与 `我的`/`设置` 可见性）。
- **验证结果**：Zeron CLI（`glow-air`）`nsh check --offline && nsh build --offline` 退出码 `0`（`678 ms`，`27.0 KB js, 65.1 KB bytecode, 61ms`，零 TS 错误）。
- **状态维持**：因移动端 R3 四联图仍为 `MAE=21.06 / Match(<=12)=68.3%` 且本轮未重跑宿主 `nsh test --headless` 实图采集（冷启动易触碰 Zeron 120s 硬超时），整体维持 `In Progress` / `PARTIAL`。

## V28-CORE-NSH33-CONN-R21 硬编码色值清零与状态/尺寸断言补齐（2026-12-28）

- 见 handoff `20261228-1525_group-p0-connected-to-coordinator_v28-core-connected-r21.md`。
- **审计结论**：`ConnectedButtonGroup.tsx`、`ConnectedSettingsToolbar.tsx`、`ConnectedScene.tsx`、`ConnectedGroup.test.tsx` 均 **`numberOfLines: 0`**；水平模式与 `PtiloConnectedPillGroup` 100% 复用 `nsh-m3@0.3.3` `<ButtonGroup variant="connected">`。
- **硬编码色值清零**：
  - `ConnectedSettingsToolbar.tsx:49`：`isDark() ? "#1A1D16" : "#F3F5EA"` → `palette().surfaceContainer`。
  - `ConnectedScene.tsx:32,39`：`#E2E3D8` / `#191D16` / `#11140E` / `#F9FAEF` → 接入 `VENIRE_EXPRESSIVE_SURFACES`（`palette().onSurface` / `palette().canvas`）。
- **断言补充**（`ConnectedGroup.test.tsx`）：
  1. `Connected Group size specs scale monotonically across xs/s/m/l/xl`（校验 5 档尺寸高度/内边距/图标/字号单调递增及 `xs=32 / m=40 / xl=56` 基准）。
  2. `Connected Group R21 disabled segment ignores press while selected state updates`（校验点击 `score` 更新为 `below · score`，再点击禁用项 `locked` 保持 `below · score` 不变）。
- **验证结果**：Zeron CLI（`glow-air`）`nsh check --offline && nsh build --offline` → **`exit 0`**（`533 ms`，`27.1 KB js, 65.2 KB bytecode, 32ms`，零 TS 错误）。
- **状态维持**：移动端 R3 四联图仍为 `MAE=21.06 / Match(<=12)=68.3%`，维持 `In Progress` / `PARTIAL`。
