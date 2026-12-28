---
id: 20261227-1902_group-coomer-to-coordinator_nsh17-nsh-m3-pivot-r1
from: group-coomer
to: coordinator
task: NSH-17
type: handoff
status: open
created: 2026-12-27 19:02
---

## 摘要

已按指令**立即停止新增或扩写任何手搓通用 M3 基础组件**，完整保留 `NSH-17` 既有全部实现与未提交验证证据（`nsh/migration/screenshots/group_coomer/` 5 张实测截图与测试脚本、`backlog/tasks/nsh-17 - ...md` 及 R1 handoff `20261227-1820_group-coomer-to-coordinator_nsh17-v28-w17-r1-partial-and-flutter-blocker.md`），并完成 `nsh-m3` 导出 API 核对与 Coomer 隔离 harness / `creator_archive` 替换映射。

## `nsh-m3` 本地状态与导出 API 核对

- **本地状态实测**：
  - `/Users/glow/.cargo` 下未检出 `nsh-m3` / `nsh_m3` 缓存（`find /Users/glow/.cargo -maxdepth 4` 返回空）。
  - `nsh/workbench/nsh.json`、`nsh/workbench/nsh.lock` 与 `group_coomer/nsh.json` 均尚未声明 `nsh-m3` 依赖。
  - 按仓内 `nsh/README.md` 与 `20261228-1055_worker-to-coordinator_nsh-m3-pivot-r1.md` 记录：`crates.io` 实测最新版本为 `nsh-m3 0.3.3`（依赖 `nsh-core ^0.11.1` / `nsh-base ^0.11.1`，与本机 `nsh 0.11.1 (9b9260c)` 匹配）；`docs.rs` 快照索引滞后（`0.1.0`），正式合入前须由集成步运行 `nsh add nsh-m3` 并以锁定的 `0.3.3` 真实 `.d.ts` / Rust registry 签名为准。
- **已核实 `nsh_m3` 核心导出 API（仓库已归档 `docs.rs` / README 实测记录）**：
  - **导航与顶栏**：`AppBar` / `AppBarVariant`、`Toolbar` / `ToolbarVariant`、`NavigationRail` / `NavigationRailItem`、`NavigationBar` / `NavigationBarItem`、`Sidebar` / `SidebarGroup` / `SidebarItem`、`Tabs` / `Tab` / `TabsVariant`、`Drawer`
  - **按钮与分组**：`Button` / `IconButton` / `SplitButton`、`ButtonGroup` / `ButtonGroupItem` / `ButtonGroupVariant`（Standard / Connected）、`Fab` / `ExtendedFab` / `FabMenu`
  - **筛选、徽标与输入**：`Chip` / `ChipVariant`（Assist/Filter/Input/Suggestion）、`Badge`、`SearchBar` / `SearchView`、`TextField`、`Switch`、`Checkbox`、`RadioGroup` / `RadioButton`、`Slider`、`DatePicker` / `DatePickerDialog` / `DatePickerPopover`、`TimePicker`
  - **容器、列表与反馈**：`Card` / `CardVariant`、`List` / `ListItem`、`Carousel` / `CarouselItem`、`Divider`、`Dialog`、`BottomSheet` / `SideSheet`、`Menu` / `MenuItem` / `MenuDivider`、`ContextMenu` / `Submenu`、`Tooltip`、`Snackbar`、`LoadingIndicator` / `ContainedLoadingIndicator`、`CircularProgressIndicator` / `LinearProgressIndicator`
  - **图标、形状与主题**：`Icon` / `MaterialSymbol` / `md_icons as material_symbols`、`Shape` / `MaterialShape` / `SpinnerShape`、`ThemeReveal` / `ThemeToggleButton`、`theme`（`ThemeProvider`）

## Coomer Harness (`group_coomer/CoomerRealParity.tsx`) 替换映射

### A. 停止手搓，改由 `nsh-m3` 原语替换 / 包裹

| 当前手搓实现（`CoomerRealParity.tsx`） | 对应用途 | 映射 `nsh-m3` 导出 API |
| --- | --- | --- |
| 桌面端左侧窄轨（`DESKTOP_RAIL_ITEMS`、`rail-*`） | 桌面导航（`首页` / `关注创作者` / `搜索` / `我的` / `设置`） | `NavigationRail` + `NavigationRailItem` |
| 顶栏容器（`archiveHome` / `archiveFollowing`） | 顶部标题栏与页头 | `AppBar`（或 `Toolbar`） |
| 站点原型徽标（`归档` 胶囊）与排名角标（`#1`） | 轻量计数/状态徽章 | `Badge` |
| 首页 4 项分段 Tab（`[最新, 日榜, 周榜, 月榜]`，`site-home-tab-*`） | `creator_archive` 首页视图切换 | `ButtonGroup` / `ButtonGroupItem`（Connected）或 `Tabs` / `Tab` |
| 来源平台筛选胶囊（`全部 / OnlyFans / Fansly / CandFans`，`service-tab-*` / `creator-service-*`） | 多平台筛选 | `Chip`（Filter）或 `Tabs` / `Tab` |
| 投稿卡片容器与关注创作者卡片容器 | 列表/网格卡片表面 | `Card` / `CardVariant`（内部复合布局保留为 Venire 领域组件） |
| 关注创作者条目与站点设置项（`边看边存：开启`） | 行级条目与开关 | `List` / `ListItem`、`Switch` |
| 移动端底部悬浮 Dock（`MOBILE_DOCK_ITEMS`、`dock-*`） | 移动底部 5 项导航（`首页/搜索/关注创作者/收藏/我的`） | `NavigationBar` + `NavigationBarItem` |
| 日期筛选 / 搜索 / 登录 Cookie 弹窗（后续完整页面阶段） | 交互弹窗与输入 | `DatePickerPopover`、`SearchBar` / `SearchView`、`Dialog`、`TextField`、`Button` |
| 手写明暗主题表（`getPalette(dark)`） | 通用 M3 颜色角色 | `theme::ThemeProvider`（承载 `venire.DESIGN` 双主题） |
| 通用系统图标（`★` 等占位符号） | 系统 UI 图标 | `Icon` + `material_symbols` |

### B. 保留为 Coomer / Venire 领域逻辑（不由 `nsh-m3` 承担）

- `CoomerGlyph`（`_gSiteCoomer`：C 弯月弧 + 右侧双星点，`ptilo_site_glyphs.dart:347-352`，`<Canvas>` 24×24 矢量绘制）
- `COOMER` 站点配置（`canonicalKey: "coomer"`、`archetype: "creator_archive"`、`homeFeeds: ["latest", "day", "week", "month"]`、`topBarPageId: "archiveHome" | "archiveFollowing"`、`FREYA_PTILO_DEFAULTS.download.saveWhileReading.coomer = true`）
- `creator_archive` 移动 Dock 默认脊柱顺序（`[recommend, search, following, library, me]`）与 `service:` / `tag:` 搜索词元解析
- 投稿卡片上的业务角标组合（媒体类型 `图集/视频/附件 · 数量`、来源平台标签、收藏数与发布日期）

## 既有证据保留确认（未删除、未修改、未提交）

- `nsh/migration/screenshots/group_coomer/`（含 `CoomerRealParity.tsx`、`CoomerRealParity.test.tsx`、`nsh.json`、`App.tsx`、`assets/*.png`、及 5 张实测截图 `nsh/*.png`）
- `backlog/tasks/nsh-17 - 多站点适配-Coomer-UI-适配与基准截图验收.md`
- `nsh/migration/handoffs/20261227-1820_group-coomer-to-coordinator_nsh17-v28-w17-r1-partial-and-flutter-blocker.md`
- 仍处于 `PARTIAL` / `BLOCKED`（缺 `nsh/migration/screenshots/flutter_latest/coomer/` 真实 Flutter 基线，未标 `VERIFIED`）。

## 需要对方处理的事项

- [ ] 由 `coordinator` 统一执行 `nsh add nsh-m3`（锁定 `0.3.3` 或经验证兼容版本），核对真实 `.d.ts` 后再将 Coomer / `PtiloSiteHomeView` 通用控件切换至 `nsh-m3`。
- [ ] 待补齐 `nsh/migration/screenshots/flutter_latest/coomer/{desktop,mobile}/` 真实 Flutter 基线后执行 `compare_parity.py` 四联对比验收。
