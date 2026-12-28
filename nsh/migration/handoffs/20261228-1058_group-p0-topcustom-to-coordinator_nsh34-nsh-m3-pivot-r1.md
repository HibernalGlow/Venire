---
from: group-p0-topcustom
to: coordinator
task: NSH-34
round: NSHM3-PIVOT-R1
status: MAPPED_BLOCKED_ON_DEP
date: 2026-12-28T10:58:00+08:00
---

# NSH-34 `nsh-m3` 架构转向盘点与最小适配方案

## 状态与边界确认

- **已停止新增/扩写手搓通用 M3 基础组件**；本轮仅做 `nsh-m3` API 核对、替换映射与交接，**未修改任何业务/组件源码**。
- **保留全部已有 R1–R6 实现与未提交验证证据**（`ptilo_top_bar_config.ts`、`ptilo_top_bar_editor.tsx`、`PtiloTopBar.tsx`、`group_p0_topcustom/` 原图与四联图、`R6` handoff）。
- 未触碰 `vendor/`、`flutter/`、`nsh/workbench/App.tsx`、生成文件、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，未执行 `git commit`。

## `nsh-m3` 当前接入与文档核对发现

1. **仓内现状（接入阻塞）**：
   - `nsh/workbench/nsh.json` 与 `nsh/migration/screenshots/group_p0_topcustom/nsh.json` 均**尚未声明 `nsh-m3` 依赖**。
   - 检索 `nsh/packages/` 与 `nsh/workbench/` 尚无任何 `nsh-m3` / `nsh_m3` 导入；需由 coordinator 统一执行 `nsh add nsh-m3` 并锁定版本（目标 `0.3.3`），本组不私自改共享锁文件或 `nsh/theme.json`。
2. **已核实 `nsh_m3` 导出组件（`docs.rs/nsh-m3/latest/nsh_m3/`）**：
   - 通过 crate registry 提供给 TSX 以 `nsh-m3` 导入，包含：`AppBar`、`Badge`、`BottomSheet`、`Button` / `IconButton`、`ButtonGroup` / `ButtonGroupItem`（含 M3E Connected 模式与 neighbor squeeze / spring shape morphing）、`Card`、`Checkbox`、`Chip`（Assist/Filter/Input/Suggestion）、`Dialog`、`Divider`、`Drawer`、`Fab`、`List` / `ListItem`、`LoadingIndicator`、`Menu` / `MenuItem` / `MenuDivider` / `ContextMenu`、`NavigationBar`、`NavigationRail`、`SearchBar` / `SearchView`、`Shape` / `MaterialShape`、`SideSheet`、`Slider`、`Snackbar`、`SplitButton`、`Switch`、`Tabs` / `Tab`、`TextField`、`ThemeReveal` / `ThemeToggleButton`、`Toolbar`、`Tooltip`、`Icon` + `md_icons as material_symbols`、`theme`。
   - **版本提示**：`docs.rs/nsh-m3/latest/nsh_m3/` 抓取快照页面显示的是 `0.1.0` 索引，而 `crates.io` 已发布 `0.3.3`（`nsh-core ^0.11.1`、`nsh-base ^0.11.1`）。正式重写 TSX 导入前，请以 `nsh add nsh-m3` 锁定后 `0.3.3` 的真实 `.d.ts` / Rust registry 签名为准。

## NSH-34 组件映射

### A. 可由 `nsh-m3` 替换 / 包裹 / 复用的部分

| 当前 NSH-34 手搓片段 | 所在文件 | 映射 `nsh-m3` 组件 |
| --- | --- | --- |
| `PtiloConnectedActionGroup` | `PtiloTopBar.tsx` | `ButtonGroup` / `ButtonGroupItem`（Connected）+ `IconButton` |
| 溢出按钮（`···`）与溢出操作条 | `PtiloTopBar.tsx` | `IconButton` + `Menu` / `MenuItem` / `MenuDivider` |
| `PtiloInlineSearchPillView` | `PtiloTopBar.tsx` | `SearchBar`（按需衔接 `SearchView`） |
| `PtiloBubbleSlotPill` 徽章胶囊 | `PtiloTopBar.tsx` | `Chip` / `Badge` |
| 非 Energy 模式底部分割线 | `PtiloTopBar.tsx` | `Divider` |
| `drawChromeGlyph` 通用图标 | `PtiloTopBar.tsx` | `Icon` + `material_symbols`（`md_icons`） |
| `CompactToggleTag`（`顶栏嵌入搜索框` / `合并为单行`） | `ptilo_top_bar_editor.tsx` | `Chip`（Filter）或 `Switch` |
| 作用域/分区切换、`Tab 样式`、`气泡摆位` | `ptilo_top_bar_editor.tsx` | `ButtonGroup` / `ButtonGroupItem`（Connected）或 `Tabs` / `Tab` |
| `PtiloTopBarShapeToggleStrip` 芯片与 `全连接`/`全独立` | `ptilo_top_bar_editor.tsx` | `Chip`（Filter）+ `Badge`（计数）+ `Button`（Text） |
| `ActionRuleListEditor` 规则列表与上下移/摆放 | `ptilo_top_bar_editor.tsx` | `List` / `ListItem` + `IconButton` + `ButtonGroup` |
| 底部按钮（`重置全局`/`跟随默认`/`取消`/`保存应用`） | `ptilo_top_bar_editor.tsx` | `Button`（Text / Tonal / Filled） |
| 自定义面板、覆写列表与弹窗容器 | `ptilo_top_bar_editor.tsx` | `Card`、`Divider`、`Dialog` / `BottomSheet` |
| 独立 harness 顶栏 / 预览卡 / 底部模式条 | `group_p0_topcustom/App.tsx` | `AppBar`、`Card`、`Toolbar` |

*(注：`PtiloTopBar.tsx` 内引用的 `VenireSegmentedBar` 属共享 chrome 组件，建议协同其写域负责人统一评估切到 `nsh-m3` `ButtonGroup` / `Tabs`。)*

### B. 需保留的领域特有逻辑（不交由 `nsh-m3`）

1. **`nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts` 全部**：
   - `normalizeTopBarRules`、`partitionTopBarRules`（保留顺序、丢弃过期 ID、追加新动作、`bubble` 槽位禁入 `overflow`）。
   - `resolveTopBarZoneForPage`、`withTopBarDefault`、`withTopBarPageOverride`、`clearTopBarPageOverride`、`hasTopBarPageOverride`。
   - `saveTopBarCustomizationToStore`、`readBubblePlacementFromStore`、`TopBarSharedStoreLike` 鸭子类型复用现有 `freyaSharedStore`。
2. **`PtiloTopBar.tsx` 领域编排**：
   - `resolveConfiguredActions`（`visible` / `overflow` / `hidden` 与 `bubblePlacement` 规则解析）。
   - `mergeHeaderRows` 单行/双行响应式切换。
   - Venire 特色视觉件：`VenireEnergyOverlapBadge`（1+1=3 叠标）、`VenireEnergyHeaderHorizon`（Energy 模式底部羽化光带）、`VenireFullscreenWorkspaceSegments`。
3. **`ptilo_top_bar_editor.tsx` 领域状态机**：
   - `PtiloTopBarEditorActionMeta`、当前页 vs 全局作用域草稿编辑、`onDraftChange` 实时预览回调与 `onSave` 写回。

## 精确 API 差异 / 最小适配层建议

1. **逐项 `shaped`（独立 vs 连接）控制**：
   - Ptilo 允许同一组顶栏按钮中**单个按钮**切换 `rule.shaped`（连接 `8px` 内圆角 vs 独立胶囊）。
   - `nsh_m3::ButtonGroup` 文档显示为组级 `ButtonGroupVariant`（Standard vs Connected）。若锁定 `0.3.3` 后 `ButtonGroupItem` 无单元素脱离连接态属性，最小适配层为：**按连续 `shaped === true` 片段分组为多个 `ButtonGroup`，`shaped === false` 项渲染为独立 `IconButton`/`Button`（外层维持 `2px` 间距）**。
2. **双主题映射（Energy + Calm M3E）**：
   - 待 `nsh-m3` 接入后，由 coordinator 在统一入口将 `venire.DESIGN`（`ptiloSage` / `energy`）配色注入 `nsh-m3` `theme`（Dynamic Color / `ThemeProvider`），NSH-34 仅消费主题语义角色，不再维护 `resolveChromePalette` 中与 M3 重叠的基础色。
3. **当前阻塞与下一步**：
   - 阻塞点：`nsh-m3` 尚未安装/声明在 `nsh/workbench/nsh.json` 与独立 harness 中。
   - 解除阻塞后：NSH-34 可直接基于 `nsh-m3` 重写 `ptilo_top_bar_editor.tsx` 与 `PtiloTopBar.tsx` 通用控件层，保留上述全部领域配置逻辑，并在 `group_p0_topcustom` 复跑 `nsh check/build/test` 与 R6+ 四联图。
