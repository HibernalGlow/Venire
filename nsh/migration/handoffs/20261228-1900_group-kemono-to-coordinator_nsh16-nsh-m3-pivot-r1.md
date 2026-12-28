---
id: 20261228-1900_group-kemono-to-coordinator_nsh16-nsh-m3-pivot-r1
from: group-kemono
to: coordinator
task: NSH-16
type: handoff
status: open
created: 2026-12-28 19:00
---

## 摘要

已按指令**立即停止新增或扩写任何手搓通用 M3 基础组件**，完整保留 `NSH-16` 既有全部实现与未提交验证证据（`nsh/migration/screenshots/group_kemono/`、`backlog/tasks/nsh-16 - ...md` 及 R1 handoff），并完成 `nsh-m3` 导出 API 核对与 Kemono / `PtiloSiteHomeView` 替换映射。

## `nsh-m3` 本地状态与导出 API 核对

- **本地状态**：
  - `/Users/glow/.cargo/registry/src/*/nsh-m3*` → `NOT_IN_CARGO_CACHE`。
  - `Venire/nsh/packages/`、`nsh/workbench/` 与 `group_kemono/nsh.json` 均尚未声明 `nsh-m3` 依赖。
  - `crates.io` 实测最新版本为 `0.3.3`（依赖 `nsh-core ^0.11.1` / `nsh-base ^0.11.1`，与本仓 `nsh 0.11.1 (9b9260c)` 匹配）；`docs.rs/nsh-m3/latest/nsh_m3/` 当前快照索引为 `0.1.0`，正式迁移前须以 `nsh add nsh-m3` 锁定后 `0.3.3` 的真实 `.d.ts` / Rust registry 签名为准。
- **已核实 `nsh_m3` 核心导出 API（`docs.rs` re-exports）**：
  - 导航与顶栏：`AppBar` / `AppBarVariant`、`Toolbar` / `ToolbarVariant`、`NavigationRail` / `NavigationRailItem`、`NavigationBar` / `NavigationBarItem`、`Sidebar` / `SidebarGroup` / `SidebarItem`、`Tabs` / `Tab` / `TabsVariant`、`Drawer`
  - 按钮与分组：`Button` / `IconButton` / `SplitButton`、`ButtonGroup` / `ButtonGroupItem` / `ButtonGroupVariant`（Standard / Connected 弹簧形变与邻接挤压）、`Fab` / `ExtendedFab` / `FabMenu`
  - 筛选与输入：`Chip` / `ChipVariant`（Assist/Filter/Input/Suggestion）、`Badge`、`SearchBar` / `SearchView`、`TextField`、`Switch`、`Checkbox`、`RadioGroup` / `RadioButton`、`Slider`、`DatePicker` / `DatePickerDialog` / `DatePickerPopover` / `TimePicker`
  - 容器与反馈：`Card` / `CardVariant`、`List` / `ListItem`、`Carousel` / `CarouselItem`、`Divider`、`Dialog`、`BottomSheet` / `SideSheet`、`Menu` / `MenuItem` / `MenuDivider` / `ContextMenu` / `Submenu`、`Tooltip`、`Snackbar`、`LoadingIndicator` / `ContainedLoadingIndicator`、`CircularProgressIndicator` / `LinearProgressIndicator`
  - 图标 / 形状 / 主题：`Icon` / `MaterialSymbol` / `md_icons as material_symbols`、`Shape` / `MaterialShape` / `SpinnerShape`、`ThemeReveal` / `ThemeToggleButton`、`theme` 模块（`ThemeProvider`）

## Kemono / `PtiloSiteHomeView` 替换映射

### A. 改由 `nsh-m3` 原语替换 / 包裹（停止手搓）

| 当前手搓 / 占位实现 | 所在位置 | 映射 `nsh-m3` 导出 API |
| --- | --- | --- |
| 桌面端左侧窄轨（`site-desktop-rail`、`site-rail-tab-*`） | `PtiloSiteHomeView.tsx:114-184` | `NavigationRail` + `NavigationRailItem` |
| 顶栏标题容器（`site-top-bar`） | `PtiloSiteHomeView.tsx:188-203` | `AppBar`（或 `Toolbar`） |
| 站点原型徽标（`归档` 胶囊）与日期筛选徽章（`2026-12-27 ×`） | `PtiloSiteHomeView.tsx:227-244, 349-374` | `Badge` / `Chip`（Filter / Input 可关闭） |
| 首页 4 项分段 Tab（`[最新, 日榜, 周榜, 月榜]`） | `PtiloSiteHomeView.tsx:247-291` | `ButtonGroup` / `ButtonGroupItem`（Connected）或 `Tabs` / `Tab` |
| 右侧操作条（`搜索` / `日期` / `瀑布流·信息流`） | `PtiloSiteHomeView.tsx:294-345` | `Button` / `IconButton` + `DatePickerPopover`（日期筛选） |
| 移动端底部悬浮 Dock（`site-mobile-dock`） | `PtiloSiteHomeView.tsx:444-496` | `NavigationBar` + `NavigationBarItem` |
| 关注创作者页来源平台筛选（`all / fanbox / patreon / fantia`） | 待接入 `PtiloPawchiveCreatorsView` 对等视图 | `Tabs` / `Tab` 或 `Chip`（Filter） |
| 创作者归档列表与登录 Cookie 弹窗 | 待接入（对照 `ptilo_site_login_dialog.dart`） | `List` / `ListItem`、`Dialog`、`TextField`、`Button` |
| 通用系统图标与主题色角色 | `PtiloSiteHomeView.tsx` 硬编码 `VENIRE_EXPRESSIVE_SURFACES` | `Icon` + `material_symbols`、`theme::ThemeProvider` |

### B. 保留为 Kemono / Venire 领域逻辑（不交由 `nsh-m3`）

- `KEMONO_ISOLATED_PRESET`（`kemono` / `creator_archive` / `#C05621` / 4 项 `homeFeeds` / `contentTypes`）及 `resolveSiteHomeTabs`、`resolveSiteDockLayout`（含待合入的 `creator_archive` 移动端默认脊柱 `["recommend", "search", "following", "library", "me"]`）。
- Kemono 创作者归档搜索语法解析（`service:<id>` / `tag:<t>` 全文关键词方言，非 Booru 语法）与 QuickJS/Rust `creator_archive` 引擎数据映射。
- `PtiloSiteGlyph` 品牌专属图标（`_gSiteKemono` / `kemono.png`）与 `PtiloOverlayArtworkCard` 作品卡片复合布局。
- `cookieOnly` 认证验证逻辑（`getFavorites(type: 'artist')`）。

## 既有证据保留确认（未删除、未修改、未提交）

- `nsh/migration/screenshots/group_kemono/`（`nsh check --offline` exit `0`、`nsh build --offline` exit `0`、`nsh test` 沙箱 `com.apple.hiservices-xpcservice` 阻塞记录完整保留）
- `backlog/tasks/nsh-16 - 多站点适配-Kemono-UI-适配与基准截图验收.md`
- `nsh/migration/handoffs/20261228-1015_group-kemono-to-coordinator_nsh16-harness-and-blockers.md`

## 需要对方处理的事项 / 下一步

- [ ] 由 `coordinator` 统一执行 `nsh add nsh-m3`（锁定 `0.3.3` 或经验证兼容版本），核对实际 `.d.ts` 后将 `PtiloSiteHomeView` 通用控件切换至 `nsh-m3`。
- [ ] 待非沙箱环境或 Zeron Engine IPC 恢复后，补采真实 Kemono Flutter 桌面/移动基线与 NSH 截图，完成四联图验收（`Match(<=12px) >= 95%`）。
