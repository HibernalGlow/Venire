---
id: NSH-39
title: '[自定义系统] 顶部功能区与全局自定义系统全量复原（多态配置、持久化与实时预览）'
status: In Progress
assignee:
  - group-customization-systems
created_date: '2026-12-28T12:39:00Z'
labels:
  - customization
  - topbar
  - p0
priority: highest
ordinal: 39000
dependencies: []
references:
  - backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md
  - backlog/tasks/nsh-37 - 小组件系统-VenireWidgetBoard-与-Settings-Bento-引擎移植.md
  - nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx
  - nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts
  - nsh/workbench/TopBarMultiStateShowcase.tsx
  - nsh/workbench/DockCustomizerShowcase.tsx
  - nsh/workbench/ShapeCustomizerShowcase.tsx
  - nsh/workbench/CardDensityCustomizerShowcase.tsx
  - nsh/workbench/WidgetBoardShowcase.tsx
  - nsh/workbench/SettingsStagePreviewShowcase.tsx
---

## Description

不能只复原单一默认静态外观——必须完整带回 Venire 的**自定义系统**，尤其是**顶部功能区（Top Bar）自定义**（最高优先级），包括不同作用域、显示/更多/隐藏规则、排序上下移、逐项 `shaped` 开关、气泡摆位、合并顶栏、草稿预览/重置/保存应用并写回 `~/.freya/`，以及 Dock/导航、控制转盘、看板、形状/密度等其它自定义系统的清点与对接。

## Global Customization Systems Acceptance Matrix (Consolidated R12 + Shape R13 + CardDensity R14 + R20 — 2026-12-28)

| 自定义系统 | 核心实现 / Showcase | 测试与退出码（实测口径） | 状态 | 缺失 / 剩余项 |
| --- | --- | --- | --- | --- |
| **顶部功能区（Top Bar）** | `ptilo_top_bar_config.ts`、`ptilo_top_bar_editor.tsx`、`PtiloTopBar.tsx`（`nsh-m3@0.3.3`）、`TopBarMultiStateShowcase.{tsx,test.tsx}` | `TopBarMultiStateShowcase.test.tsx`: **`2/2` 全绿（exit 0）**；R20 清零 7 处硬编码色值，`nsh check --offline` 过滤零 TS 错误 | **READY_FOR_INTEGRATION** | `PtiloVirtualTopBarSettingsPanel` 仅渲染 `PTILO_TOP_BAR_PAGE_IDS.slice(0, 8)`（8/19）；`group_p0_topcustom/nsh.json` 待声明 `nsh-m3@0.3.3`；待挂入 `App.tsx` |
| **Dock 与导航** | `VenireFloatingDock.tsx`（`nsh-m3@0.3.3`）、`DockCustomizerShowcase.{tsx,test.tsx}` | `DockCustomizerShowcase.test.tsx`: **`2/2` 全绿（exit 0）**；R20 清零 9 处硬编码色值并补 `DEFAULT_DOCK_CONFIG` reset 回环断言 | **READY_FOR_INTEGRATION** | `ptilo_dock_customization_dialog.gen.tsx` 仍为生成骨架；待正式接 `freyaSharedStore` 写回与 `App.tsx` |
| **小组件看板（Widget Board / NSH-37）** | `venire-ui/src/components/widget_board/*`（8 模块 + barrel）、`WidgetBoardShowcase.{tsx,test.tsx}` | `nsh test --offline WidgetBoardShowcase.test.tsx`: **`8/8` passed（exit 0）**；`--target macos --headless`: **`8/8` passed（exit 0）** | **PARTIAL** | 待 coordinator 在 `venire-ui/src/index.ts` re-export；Ptilo 搜索看板卡片仍为骨架；缺指针拖拽手柄与 Flutter golden 4-Panel 对账 |
| **形状系统 / 设置舞台预览** | `expressive_shapes.tsx`（35 个 M3E 形状、`VenireShapeScope`）、`ShapeCustomizerShowcase.{tsx,test.tsx}`、`SettingsStagePreviewShowcase.{tsx,test.tsx}` | `SettingsStagePreviewShowcase.test.tsx`: **`3/3` 全绿**；R20 清零 `ShapeCustomizerShowcase.tsx` 7 处硬编码色值并补 `DEFAULT_VENIRE_SHAPE_CONFIG` reset 回环断言（过滤零 TS 错误） | **PARTIAL** | `freyaSharedStore.ts` 尚未接入 `appearance.shape*` getter/setter；待挂入 `App.tsx` |
| **详情页自定义预览** | `DetailCustomizerPreviewShowcase.{tsx,test.tsx}` | 存在对应 Showcase/Test；`20261228-1235` handoff 曾记 1 处 `teal` preset 类型报错（待原 owner 复核） | **PARTIAL** | 待复核最新状态并接 `App.tsx` |
| **卡片信息密度 & 瀑布流列数** | `PtiloMasonryGrid.tsx`、`CardDensityCustomizerShowcase.{tsx,test.tsx}` | R20 清零 10 处硬编码色值并补 `DEFAULT_CARD_DENSITY_CONFIG` reset 回环断言（过滤零 TS 错误） | **PARTIAL** | `freyaSharedStore.ts` 仅暴露 `cardCornerRadiusDp()` / `cardGridSpacingDp()`，待补齐其余 `cards.*` 读写；`ptilo_feed_density_popover.gen.tsx`、`ptilo_layout_density_sheet.gen.tsx` 待接正式组件 |
| **控制转盘 / 表情转盘** | 无 `freyaSharedStore` 转盘读写 | 无独立多态 Showcase / 测试 | **MISSING_UI** | `ptilo_reaction_wheel_settings_section.gen.tsx`、`ptilo_reaction_custom_emoji_sheet.gen.tsx` 均为 `.gen.tsx` 骨架 |

## V28-CORE-NSH39-CUSTOM-R20 清理与 reset 回环加固（2026-12-28）

- **硬编码清零（4 个 Showcase 全清零，0 `numberOfLines`，0 内联 `<svg>`）**：
  - `TopBarMultiStateShowcase.tsx`：7 处 hex → `VENIRE_EXPRESSIVE_SURFACES.{dark,light}.*`（`remaining_hex=0`）。
  - `DockCustomizerShowcase.tsx`：9 处 hex → `VENIRE_EXPRESSIVE_SURFACES.{dark,light}.*`（`remaining_hex=0`）。
  - `ShapeCustomizerShowcase.tsx`：7 处 hex → `VENIRE_EXPRESSIVE_SURFACES.{dark,light}.*`（`remaining_hex=0`）。
  - `CardDensityCustomizerShowcase.tsx`：10 处 hex → `VENIRE_EXPRESSIVE_SURFACES.{dark,light}.*`（`remaining_hex=0`）。
- **reset 默认值持久化回环断言**：在 `DockCustomizerShowcase.test.tsx`、`ShapeCustomizerShowcase.test.tsx`、`CardDensityCustomizerShowcase.test.tsx` 分别补充写回 `DEFAULT_*_CONFIG` 并读回逐字段核对断言（`TopBarMultiStateShowcase.test.tsx` 已有 `clearTopBarPageOverride` + `floatingAboveDock` 回环）。
- **校验**：`nsh/workbench` 下 `nsh check --offline` 过滤 8 个文件为 **零 TS 错误**（整仓 raw exit `1` 仅因沙盒屏蔽 `nsh-m3/icons/rounded`）。
- **详单**：`nsh/migration/handoffs/20261228-2356_group-customization-systems-to-coordinator_v28-core-nsh39-custom-r20.md`。

## V28-CORE-NSH39-DOCK-R23 浮动 Dock 语义色清零与 4-Tab/高度避让断言（2026-12-28）

- **静态扫描与色值清零**：
  - `VenireFloatingDock.tsx`：`hex=0`、`numberOfLines=0`、`svg=0`。
  - `VenireEnergyFloatingDock.tsx`：**18 处**硬编码 hex（含注释 2 处 + 代码 16 处）全部收敛为 `VENIRE_ENERGY_SURFACES`、`VENIRE_ENERGY_FAMILIES`、`hexToRgba` 与 `resolveChromePalette(props.isDark(), "energy").onSurfaceVariant` → `hex=0`、`numberOfLines=0`、`svg=0`。
  - `DockCustomizerShowcase.tsx` / `DockCustomizerShowcase.test.tsx`：`hex=0`、`numberOfLines=0`、`svg=0`。
- **高度避让与 4-Tab 断言**：
  - `VenireEnergyFloatingDock.tsx` 导出 `MOBILE_DOCK_OUTER_HEIGHT_PX=64`、`MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX=52`、`MOBILE_DOCK_ORB_SIZE_PX=56`、`MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX=14`、`MOBILE_DOCK_MAX_CLEARANCE_PX=104`（默认总避让 `64+14=78px <= 104px`）。
  - `DockCustomizerShowcase.test.tsx` 新增用例验证 4-Tab 切片（隐藏 `me` 后保持 4 项有序）与底部高度避让 `<= 104px`（既有 `DEFAULT_DOCK_CONFIG` reset 回环断言保留完好）。
- **审计缺口（诚实记录）**：`VenireFloatingDock` 与 `VenireEnergyFloatingDock` 的 destination 接口当前均未暴露 `badge`（角标）字段，若后续需 Dock 角标需在独立增量中扩展。
- **验证与阻塞**：括号平衡校验退出码 `0`；当前沙箱 `PATH` 未暴露 `nsh` 可执行文件，未在沙箱内执行 `nsh check --offline` 与 `nsh test --offline`（需宿主机/Zeron 复核）。任务保持 `status: In Progress`。
- **详单**：`nsh/migration/handoffs/20261228-0014_group-customization-systems-to-coordinator_v28-core-nsh39-dock-r23.md`。

## V28-BIG-NSH39-GLOBALCUSTOM-R27 全局自定义闭环收口（2026-12-28）

- **静态扫描（4 个 Showcase + 4 份 `.test.tsx` 全部 8 文件）**：全部 **`hex=0`、`numberOfLines=0`、内联 `<svg>=0`**。
- **无障碍补齐（`accessibilityLabel`）**：
  - `TopBarMultiStateShowcase.tsx`：新增 1 处（`a11y=1`）。
  - `DockCustomizerShowcase.tsx`：保留既有 3 处（`a11y=3`）。
  - `ShapeCustomizerShowcase.tsx`：新增 4 处（`a11y=4`）。
  - `CardDensityCustomizerShowcase.tsx`：新增 4 处（`a11y=4`）。
- **4 份测试统一对齐（序列化往返 + 非法 JSON/非法值兜底 + 一键 reset 默认值 + Dark/Light/Energy 三主题）**：
  - `TopBarMultiStateShowcase.test.tsx`：新增 `"top bar Dark/Light/Energy three-theme tokens stay distinct"`（使用 `resolveChromePalette` 校验）。
  - `DockCustomizerShowcase.test.tsx`：新增 `"dock invalid JSON fallback and Dark/Light/Energy three-theme tokens"`。
  - `ShapeCustomizerShowcase.test.tsx`：新增 `"shape invalid value fallback and Dark/Light/Energy three-theme tokens"`。
  - `CardDensityCustomizerShowcase.test.tsx`：新增 `"card density invalid value fallback and Dark/Light/Energy three-theme tokens"`。
- **校验与阻塞**：`python3` 扫描与语法核对退出码 `0`（注：3 份测试文件的 `braces=1` / `brackets=1` 仅来自测试断言中的故意损坏 JSON 字面量 `"{not-valid-json"` / `"[broken"` / `"{invalid-json"`）；待宿主机 / Zeron 复跑 `nsh check --offline` 与 `nsh test --offline` 及唯一 owner 合入 `App.tsx`。任务保持 `status: In Progress`。
- **详单**：`nsh/migration/handoffs/20261228-0033_group-customization-systems-to-coordinator_v28-big-nsh39-globalcustom-r27.md`。

## Single-Owner `nsh/workbench/App.tsx` Integration Checklist（待唯一集成 owner 串行合入）

1. **顶栏集成**：将 `App.tsx` 顶栏切换为配置驱动的 `<PtiloTopBar>` + `<PtiloTopBarCustomizerPanel>`，直连 `freyaSharedStore.resolveTopBarConfigForPage(pageId)` 与 `saveTopBarCustomizationToStore`（同步补齐 `PtiloVirtualTopBarSettingsPanel` 全量 19 个 page ID）。
2. **Dock 与导航集成**：外层包裹 `<VenireExpressiveThemeProvider>` + `<VenireMotionScope>` + `<VenireShapeScope>`，将移动端浮动底栏接入 `<VenireFloatingDock>` 与 `navigation.mobileDockTabOrder` / `mobileDockHiddenTabs` / `labelMode` / `collapsed` / `showHub` 持久化读写。
3. **看板与设置舞台集成**：由 coordinator 在 `nsh/packages/venire-ui/src/index.ts` re-export `./components/widget_board` 后，将 Discover / Settings / Me / Following / Stats 接入 `VenireWidgetBoard` + `__widget_boards__` 持久化读写，并接 `SettingsStagePreview` 三态舞台。
4. **形状系统持久化接线**：在 `freyaSharedStore.ts` 补充 `createVenireShapeConfigFromKeyValues` 对 `appearance.shape*` 的读写，并透传给全局 `<VenireShapeScope>`。
5. **后续独立任务拆分**：
   - `CARD-DENSITY-COLUMNS`：重构 `ptilo_feed_density_popover.gen.tsx` + `ptilo_layout_density_sheet.gen.tsx`（含瀑布流列数）。
   - `CONTROL-WHEEL`：重构 `ptilo_reaction_wheel_settings_section.gen.tsx` + `ptilo_reaction_custom_emoji_sheet.gen.tsx`。
   - `SEARCH-BOARD-CARDS`：将 `ptilo_search_board_widgets.gen.tsx` / `ptilo_search_super_board.gen.tsx` 绑定至已移植的 `VenireWidgetBoard`。

## Acceptance Criteria

- [x] 顶部功能区自定义支持多态切换、实时预览、重置与 `~/.freya/` 持久化契约（`TopBarMultiStateShowcase.test.tsx` `2/2` 全绿）。
- [x] Dock 与导航定制支持 `labelMode` 三态、折叠态、槽位显隐/排序与持久化契约（`DockCustomizerShowcase.test.tsx` `2/2` 全绿）。
- [x] 4 个自定义 Showcase 硬编码色值 / `numberOfLines` / 内联 `<svg>` 清零，补充 reset 默认值回环断言（R20）。
- [x] 输出全部自定义系统（含控制转盘、看板、形状/密度）已验收状态矩阵与唯一 `App.tsx` 集成清单。
- [ ] 单一集成 owner 完成 `App.tsx` 串行合入与真机 headless 截图终验。
- [x] 新增只追加 handoff md，禁止 `git commit`。

## V29-R244BF-HEL-IMP-NSH39 顶栏 Crux 细粒度事件契约与纯 TS 适配器（2027-01-02）

- **新增 `nsh/packages/site-shell/src/shell/ptilo_top_bar_crux.ts`（`474` 行）**：1:1 对齐 `core/venire_state_core/src/domain/top_bar_config.rs` 的 serde 事件协议，补齐 7 个细粒度事件（`toggleShowSearchBox`、`toggleMergeHeaderRows`、`setTabDisplayMode`、`moveTopBarAction`、`setTopBarActionPlacement`、`setTopBarActionShaped`、`setAllTopBarActionsShaped`）与纯 TS fallback reducer（单调递增 `revision`、`isSlotPlaceholder` 保护、`commitDraft` 持久化副作用），并暴露 `dispatchTopBarConfigEvent` 薄桥接分发器。
- **新增 `nsh/packages/site-shell/src/shell/ptilo_top_bar_crux.test.ts`（`164` 行）**：`/opt/homebrew/bin/bun test` **`5 pass / 0 fail`**（37 expect()，exit `0`）。
- **代码核实**：`ptilo_top_bar_editor.tsx`（`954` 行）已渲染完整 21 项 `PTILO_TOP_BAR_PAGE_IDS`（19 Ptilo + 2 Rossi），不再存在 `.slice(0, 8)` 截断。
- **环境与复用对账**：`/System/Volumes/Data` 可用 `4.8Gi`（`99%`），未运行重型 Cargo/NSH 构建；`core/venire_state_core` 仍受 `src/domain/bubbles/tests.rs:436` 的 `E0515` 阻塞；本轮无 UI 像素改动，复用 `r244u` 四联图（Desktop `MAE=6.98` / `Match=89.3%`，Mobile `MAE=14.35` / `Match=82.4%`）。
- **详单**：`nsh/migration/handoffs/20270102-r244bf_hel-to-coordinator_nsh39-topbar-granular-events.md`。
