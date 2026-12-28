---
id: 20261228-1115_group-unified-to-coordinator_nsh31-nshm3-pivot-r1
from: group-unified
to: coordinator
task: NSH-31
type: handoff
status: open
created: 2026-12-28 11:15
---

## 摘要

已按指令**立即停止新增或扩写任何手搓通用 M3 基础组件**，**完整保留全部已有 `NSH-31` 实现与未提交验证证据**（`nsh/migration/screenshots/group_unified/` 下隔离 harness 与 4 张实拍、`nsh-31` 任务卡与首轮 handoff），未做任何 `git commit` 或共享文件修改。本轮完成 `nsh-m3` 导出 API 核对及 `NSH-31` 范围的替换映射，当前状态为 **`MAPPED_BLOCKED_ON_DEP`**（待 `coordinator` 统一接入 `nsh-m3`）。

## `nsh-m3` 接入与导出 API 核对结果

1. **仓内与本机现状（当前阻塞点）**：
   - `nsh/workbench/nsh.json`：仅声明 `venire-ptilo-native`、`venire-wulfperl-native`、`venire-skwir-native`，**尚未声明 `nsh-m3` 依赖**。
   - `nsh/migration/screenshots/group_unified/nsh.json`：**尚未声明 `nsh-m3` 依赖**。
   - `/Users/glow/.cargo/registry`：**未缓存 `nsh-m3` crate**（`find` 无匹配）。
   - `nsh/packages/` 下未检索到 `nsh-m3` 本地包（仅 `reader-kit`、`site-shell`、`venire-ui`）。
2. **已核实的 `nsh-m3` 导出组件（引用本仓 `20261228-1055` / `20261228-1058` 实测交接记录）**：
   - `crates.io` 最新为 `nsh-m3 0.3.3`（匹配本仓 `nsh 0.11.1`：`nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`）。
   - `#[native_module("nsh-m3")]` / `nsh_m3::registry` 已确认导出原语：
     - 导航与栏：`AppBar`、`NavigationRail`、`NavigationBar`、`Toolbar`、`Tabs` / `Tab`、`BottomSheet`、`SideSheet`、`Drawer`
     - 按钮与分组：`Button`、`IconButton`、`ButtonGroup` / `ButtonGroupItem`（含 Connected 分段与 M3E spring shape morphing）、`SplitButton`、`Fab`
     - 胶囊与标识：`Chip`（Assist/Filter/Input/Suggestion）、`Badge`
     - 通用展示与交互：`Card`、`Divider`、`List` / `ListItem`、`Menu` / `MenuItem` / `MenuDivider`、`Dialog`、`SearchBar` / `SearchView`、`Switch`、`Checkbox`、`Slider`、`TextField`、`Tooltip`、`Snackbar`、`LoadingIndicator`
     - 图标与主题/形状：`Icon` + `md_icons as material_symbols`、`Shape` / `MaterialShape`、`ThemeProvider` / `theme`、`ThemeReveal` / `ThemeToggleButton`
   - **字段级核对提示**：正式重写 TSX 导入前，需在 `coordinator` 执行 `nsh add nsh-m3` 并锁定 `0.3.3` 后，以真实生成的 `.d.ts` 与 Rust registry 签名为准。

## `NSH-31`（Unified）替换映射：`nsh-m3` 原语 vs 领域保留

### A. 可由 `nsh-m3` 替换 / 包裹的通用 M3 基础件

| 当前组件 / 片段 | 所在文件 | 映射策略 | 目标 `nsh-m3` API |
| --- | --- | --- | --- |
| `unified-scope-badge` 浮动胶囊容器 | `group_unified/UnifiedRealParity.tsx` | **替换** | `Chip`（Assist / 容器）或 `Surface`/`Card` |
| `toggle-md5-dedupe` 开关胶囊（`MD5 去重: 开/关`） | `group_unified/UnifiedRealParity.tsx` | **替换** | `Chip`（Filter，selected 绑定 `md5Dedupe`）或 `Switch` |
| 桌面左侧窄轨（`site-desktop-rail`） | `venire-ui/.../PtiloSiteHomeView.tsx` | **替换（共享域）** | `NavigationRail` |
| 顶栏主体（`site-top-bar`） | `venire-ui/.../PtiloSiteHomeView.tsx` | **替换（共享域）** | `AppBar` / `Toolbar` |
| 顶栏分段切换（`site-home-tabs`：`最新 / 最高分`） | `venire-ui/.../PtiloSiteHomeView.tsx` | **替换（共享域）** | `ButtonGroup` / `ButtonGroupItem`（Connected）或 `Tabs` / `Tab` |
| 右侧操作按钮（`搜索` / `日期` / `瀑布流`） | `venire-ui/.../PtiloSiteHomeView.tsx` | **替换（共享域）** | `Button`（Tonal） / `IconButton` + `Chip`（日期筛选清除） |
| 原型角标（`多源` Badge） | `venire-ui/.../PtiloSiteHomeView.tsx` | **替换（共享域）** | `Badge` / `Chip` |
| 移动端浮动底栏（`site-mobile-dock`） | `venire-ui/.../PtiloSiteHomeView.tsx` | **替换（共享域，顺带修复 293pt 水平裁切）** | `NavigationBar`（自适应 5 项宽度，替代手写 `paddingHorizontal: 18`） |
| 暗/亮双主题底色（`VENIRE_EXPRESSIVE_SURFACES`） | `PtiloSiteHomeView.tsx` / `UnifiedRealParity.tsx` | **包裹/复用** | `ThemeProvider` / `theme`（由 `coordinator` 统一桥接 `venire.DESIGN`） |

### B. 必须保留的 Venire/Ptilo 多源领域逻辑（不交由 `nsh-m3`）

1. **多源空间目录与身份契约**：`multi:<ws.id>`、`instanceId: "all_prisma"`、`providerId: "multi"`、`isCustomMultiSource: true`（禁用新窗口打开、单站启停与单站网络覆盖配置）。
2. **默认图源与会话恢复**：`resolvePtiloWorkspaceSearchSourceId`（多源空间默认 `all_prisma` 与会话已启用来源恢复）及 `MD5 去重` 业务状态绑定（`ptilo_search_md5_dedupe_chip`）。
3. **跨站卡片与站点标志**：`resolveBooruCardTitle` 语义标题解析、多源混合来源角标（`PX`/`DB`/`GB`/`KM`）及 `PtiloSiteGlyph` 站点矢量图标。
4. **验证 harness 控制层**：`toggle-theme` / `toggle-compact` 测试桩、`UnifiedRealParity.test.tsx` 桌面 `1920×1208` 与移动 `586×1208` 采集逻辑。

## 已保留的现有证据与未变动边界

- **完整保留（未删未改）**：
  - `nsh/migration/screenshots/group_unified/{nsh.json,tsconfig.json,App.tsx,UnifiedRealParity.tsx,UnifiedRealParity.test.tsx}`
  - `nsh/migration/screenshots/group_unified/assets/*.png`
  - `nsh/migration/screenshots/group_unified/nsh/{unified_desktop_dark_latest,unified_desktop_dark_score,unified_desktop_light_latest,unified_mobile_dark_latest}.png`
  - `backlog/tasks/nsh-31 - 多站点适配-Unified-UI-适配与基准截图验收.md`
  - `nsh/migration/handoffs/20261228-1030_group-unified-to-coordinator_nsh31-r1-harness-and-baseline-blocker.md`
- **未修改任何共享热点文件或上游源码**，未执行 `git commit`。

## 待 `coordinator` 解除阻塞后继续的最小步骤

- [ ] 统一执行 `nsh add nsh-m3` 并锁定兼容版本（目标 `0.3.3`），同步 `ThemeProvider` 与 `venire.DESIGN` 双主题桥接。
- [ ] 在 `site_archetype_config.ts` 评估新增 `SiteArchetypeId: "custom_multi"` 并导出 `UNIFIED_SITE_PRESET`；在 `PtiloSiteGlyph.tsx` 补齐 `multi:*` 图标分支。
- [ ] 共享组件 `PtiloSiteHomeView.tsx` 切至 `nsh-m3` `NavigationRail` / `NavigationBar` / `ButtonGroup` 时，同步消除移动端 `293pt`（`586px @2x`）5 项 Dock 水平溢出。
- [ ] 补齐 `nsh/migration/screenshots/flutter_latest/unified/{desktop,mobile}/` 真实 Flutter 基准图后复跑 `compare_parity.py` 产出四联图与 `MAE` / `Match(<=12)`。
