---
id: 20261228-1105_group-aibooru-to-coordinator_nsh21-nsh-m3-pivot-r1
from: group-aibooru
to: coordinator
task: NSH-21
round: NSHM3-PIVOT-R1
type: handoff
status: open
created: 2026-12-28 11:05
---

## 摘要

已按指令**立即停止新增或扩写手搓通用 M3 基础组件**，保留 `NSH-21`（`V28-W21-R1`）全部已有实现与未提交验证证据（未删未改未提交），并完成面向 `NSH-21` / `PtiloSiteHomeView` / `group_aibooru` 的 `nsh-m3` 导出 API 核对与替换映射。当前状态：**`MAPPED_BLOCKED_ON_DEP`**（待 `coordinator` 统一接入 `nsh-m3` 并锁定版本）。

## `nsh-m3` 仓内现状与版本核对

1. **仓内未安装（阻塞项）**：
   - `nsh/workbench/nsh.json` 仅声明 `venire-ptilo-native`、`venire-wulfperl-native`、`venire-skwir-native`，**未声明 `nsh-m3`**。
   - `nsh/migration/screenshots/group_aibooru/nsh.json` 尚未声明 `nsh-m3`。
   - `/Users/glow/.cargo` 下未检出 `nsh-m3` 本地缓存，因此本轮未修改任何 TSX 源码或锁文件。
2. **已核实版本与导出 API**（依据仓内 `20261228-1055_worker-to-coordinator_nsh-m3-pivot-r1.md` 与 `20261228-1058_group-p0-topcustom-to-coordinator_nsh34-nsh-m3-pivot-r1.md` 实测记录）：
   - `crates.io` 最新版本 `0.3.3`（`yanked: false`，依赖 `nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`，与本仓 `nsh 0.11.1` 匹配）；回退基线 `0.3.0`。
   - 已核实导出组件集合：`AppBar`、`Badge`、`BottomSheet`、`Button` / `IconButton`、`ButtonGroup` / `ButtonGroupItem`（含 M3E Connected 模式）、`Card`、`Checkbox`、`Chip`、`Dialog`、`Divider`、`Drawer`、`Fab`、`List` / `ListItem`、`LoadingIndicator`、`Menu` / `MenuItem` / `MenuDivider` / `ContextMenu`、`NavigationBar`、`NavigationRail`、`SearchBar` / `SearchView`、`Shape` / `MaterialShape`、`SideSheet`、`Slider`、`Snackbar`、`SplitButton`、`Switch`、`Tabs` / `Tab`、`TextField`、`ThemeReveal` / `ThemeToggleButton`、`Toolbar`、`Tooltip`、`Icon` + `md_icons as material_symbols`、`theme`。
   - **版本提示**：`docs.rs` 索引快照曾滞后显示 `0.1.0`，正式替换前须以 `nsh add nsh-m3` 锁定 `0.3.3` 后的真实 `.d.ts` / Rust registry 签名为准。

## `NSH-21` / `PtiloSiteHomeView` 替换映射

### A. 可由 `nsh-m3` 替换 / 包裹的通用基础组件

| 当前手搓位置 | 当前实现 / 缺陷 | 映射 `nsh-m3` 导出组件 |
| :--- | :--- | :--- |
| `PtiloSiteHomeView.tsx` 桌面左侧轨 (`site-desktop-rail`) | 手写 `68px` `View` 容器 + 文本按钮列表 | `NavigationRail` |
| `PtiloSiteHomeView.tsx` 移动端底栏 (`site-mobile-dock`) | 手写 `View` 胶囊底栏；`293pt` 5 项因 `paddingHorizontal: 18` + `columnGap: 12` **左右溢出** | `NavigationBar`（自带 M3 5 项自适应间距与选中指示器，直接消除溢出） |
| `PtiloSiteHomeView.tsx` 顶栏分段 Tab (`site-home-tabs`) | 手写 `View` 胶囊容器 + `map()` 文本按钮 | `ButtonGroup` / `ButtonGroupItem`（Connected）或 `Tabs` / `Tab` |
| `PtiloSiteHomeView.tsx` 顶栏原型徽标 (`Booru`) | 手写圆角胶囊 `View` + `Text` | `Badge` 或 `Chip` |
| `PtiloSiteHomeView.tsx` 右侧动作条 (`搜索` / `日期` / `瀑布流`) | 手写 `View` 胶囊按钮 | `IconButton` / `Button`（Tonal）或 `Chip`（Filter，适合日期态） |
| `PtiloSiteHomeView.tsx` 日期筛选 Chip (`2026-12-27 ×`) | 手写 `tertiaryContainer` 胶囊 `View` | `Chip`（Input / Filter，含关闭动作） |
| `PtiloSiteHomeView.tsx` 顶栏骨架 | 手写三栏 `View` | `AppBar` |
| `PtiloSiteHomeView.tsx` 瀑布流卡片容器 | `PtiloOverlayArtworkCard` 底座手写卡片表面与徽标 | `Card` + `Badge` / `Chip`（标签与 `#1..#4` 排名 / `AI` / 评级角标） |
| `AibooruRealParity.tsx` / `group_aibooru` harness | 独立验收页外框与切换控件 | `ThemeProvider` / `theme`（接入 `ptiloSage` / `energy` 语义色） |

### B. 需保留的领域特有逻辑（不交由 `nsh-m3`）

- `site_archetype_config.ts`：`SitePresetConfig`、`resolveSiteHomeTabs`（AIBooru 声明式 5 Tab `latest / day / week / month / random`）、`resolveSiteDockLayout`、`resolveBooruCardTitle`、`FREYA_SITE_DOCK_LAYOUTS`。
- `PtiloSiteGlyph.tsx`：AIBooru 专属品牌矢量图标 `_gSiteAibooru`（对照 `ptilo_site_glyphs.dart:99-119`，叠放圆角卡片 + 中心 AI 四角星芒；`material_symbols` 不含各站点品牌 Logo）。
- AIBooru 站点契约：Danbooru2 引擎映射、`loginApiKey` 认证、`Referer` 图片头、HTTP 422 `tag_limit` 处理与 `aibooru` 专属卡片宽响应式策略。

## 已保留的既有产物与证据（零修改）

- `nsh/migration/screenshots/group_aibooru/`（harness、`nsh.json`、`tsconfig.json`、`App.tsx`、`AibooruRealParity.tsx`、`AibooruRealParity.test.tsx`、`aibooru_ui_audit.md`、`assets/` 及 5 张 NSH 截图）
- `backlog/tasks/nsh-21 - 多站点适配-AIBooru-UI-适配与基准截图验收.md`
- `nsh/migration/handoffs/20261228-1028_group-aibooru-to-coordinator_nsh21-v28-w21-r1-partial-and-flutter-blocker.md`

## 下一步依赖（解除阻塞后）

- [ ] 由 `coordinator` 统一执行 `nsh add nsh-m3`（锁定 `0.3.3`）并在统一入口注入双主题语义色。
- [ ] 待 `nsh-m3` `.d.ts` 落盘后，将 `PtiloSiteHomeView` 通用外壳/导航/Tab/Chip/Badge 切换至上述 `nsh-m3` 组件并重跑 `group_aibooru` 截图与 `compare_parity.py` 四联图。
