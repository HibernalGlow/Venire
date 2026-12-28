---
id: 20261228-1115_group-gelbooru-to-coordinator_nsh20-nshm3-pivot-r1
from: group-gelbooru
to: coordinator
task: NSH-20
type: handoff
status: open
created: 2026-12-28 11:15
---

## 摘要

已收到向 `nsh-m3` 转向的指令，**立即停止在 `NSH-20`（Gelbooru）域新增或扩写任何手搓通用 M3 基础组件**，完整保留 `nsh/migration/screenshots/group_gelbooru/` 全部已有 harness 实现、5 张 NSH 实拍截图与前序 handoff 证据（未提交、未修改共享热点文件）。本文件记录 `nsh-m3` 导出 API 实测核对结果与 Gelbooru 页面/组件替换映射。

## `nsh-m3` 版本与本地接入核对

- **本仓 CLI**：`nsh 0.11.1 (9b9260c)`。
- **本地 Cargo 缓存**（`/Users/glow/.cargo/registry/src/*/`）：**未缓存**（`NOT_IN_CARGO_CACHE`）。
- **本仓依赖声明**（`nsh/workbench/nsh.json`）：当前仅含 `venire-ptilo-native`、`venire-wulfperl-native`、`venire-skwir-native`，**尚未运行 `nsh add nsh-m3`**。
- **上游导出核实**（`docs.rs/nsh-m3/latest/nsh_m3/`，`0.3.3` 在 `crates.io`/`docs.rs` 真实存在且依赖 `nsh-core ^0.11.1` / `nsh-base ^0.11.1` / `material-colors ^0.5` / `md-icons ^0.4`）：
  - 确认导出原语：`AppBar`、`Badge`、`BottomSheet`、`Button`、`ButtonGroup`（含 Connected 变体替代 SegmentedButton）、`ButtonGroupItem`、`ButtonGroupVariant`、`Card`（`Filled` / `Elevated` / `Outlined`）、`Carousel`、`Checkbox`、`Chip`、`CircularProgressIndicator`、`ContainedLoadingIndicator`、`ContextMenu`、`IconButton`、`LinearProgressIndicator`、`List` / `ListItem`、`NavigationBar`、`NavigationBarItem`、`NavigationRail`（折叠 `80dp` / 展开 `240dp`）、`NavigationRailItem`、`RadioButton`、`Shape` / `shape`、`icon`（`md-icons` Material Symbols）、`theme`（`ThemeProvider`）。

## Gelbooru（`GelbooruRealParity.tsx` + 依赖的 `PtiloSiteHomeView.tsx`）替换映射

| 当前实现位置与元素 | 策略 | 目标 `nsh-m3` 导出 / 最小适配 | 说明与字段待确认项 |
| :--- | :--- | :--- | :--- |
| `PtiloSiteHomeView` 桌面左侧窄轨（`site-desktop-rail`，`68px`） | **替换** | `NavigationRail` + `NavigationRailItem` | `nsh-m3` 内置折叠/展开与弹簧高亮胶囊；待接入后核对窄轨宽度（Venire `68px` vs M3 默认 `80dp`） |
| `PtiloSiteHomeView` 移动端浮动底栏（`site-mobile-dock`，5 项） | **替换** | `NavigationBar` + `NavigationBarItem` | 复用 M3E spring active indicator pill；仅保留 Booru 原型 5 项顺序映射（`首页/搜索/收藏/下载/我的`） |
| `PtiloSiteHomeView` 顶栏分段 Tab（`site-home-tabs`：`最新` / `最高分` / `随机`） | **替换** | `ButtonGroup`（Connected 变体）+ `ButtonGroupItem` | 替换手写胶囊容器与选中态；保留 `resolveSiteHomeTabs(GELBOORU_SITE_PRESET)` 的 3 Tab 声明式数据源 |
| `PtiloSiteHomeView` 顶栏标题与操作条（`site-top-bar` / `site-page-actions`：`搜索` / `瀑布流` / `日期`） | **替换** | `AppBar` + `Button` / `IconButton` | 移除手搓圆形按钮样式；`日期` 仅在 `supportsDate: true` 时挂载（Gelbooru 3 个 Tab 均为 `false`） |
| `PtiloSiteHomeView` 原型徽标（`Booru`）与日期筛选胶囊（`site-date-chip-row`） | **替换** | `Badge`（原型标识）+ `Chip`（可关闭日期筛选） | 保留文案逻辑，不再手写 `borderRadius: 999` 胶囊 |
| `PtiloSiteHomeView` 配色与表面（`VENIRE_EXPRESSIVE_SURFACES`） | **包裹/复用** | `theme::ThemeProvider` | 待 coordinator 统一桥接 Venire `ptiloSage` / `energy` 双主题 tokens |
| `PtiloSiteHomeView` 瀑布流/排序网格（`site-feed-grid` / `site-feed-grid-ranking`）与 `PtiloOverlayArtworkCard` | **保留（领域层）** | 无对应 `nsh-m3` Masonry 原语 | 仅保留领域卡片封面/叠层元信息/排名 `#1` 角标与列排布，内部图标与小控件待统一切换 `nsh-m3` `icon` |
| `PtiloSiteGlyph`（Gelbooru `_gSiteGelbooru` 几何 G 轮廓） | **保留（领域品牌）** | `nsh-m3` 无第三方站点 Logo | 继续按 `ptilo_site_glyphs.dart:121-131` 渲染站点品牌字形，仅用于站点识别位 |
| `GELBOORU_SITE_PRESET` 与 DAPI/HTML 数据契约（`ptilo_qjs_gelbooru.dart` v1.2.1） | **保留（领域配置）** | 纯配置层 | 维持 `canonicalKey: "gelbooru"`、`accentColor: "#0E7490"`、`homeFeeds: ["latest"]`、`sorts` 5 项、`title: "#"+id` 等真源契约 |

## 保留的已有实现与未提交证据

- Harness 与配置（均原样保留）：`nsh/migration/screenshots/group_gelbooru/{nsh.json,tsconfig.json,App.tsx,GelbooruRealParity.tsx,GelbooruRealParity.test.tsx}`
- 实拍截图（5 张，均原样保留）：`nsh/migration/screenshots/group_gelbooru/nsh/gelbooru_*.png`
- 前序交接：`nsh/migration/handoffs/20261228-1016_group-gelbooru-to-coordinator_nsh20-r1-harness-and-baseline-blocker.md`
- 任务卡：`backlog/tasks/nsh-20 - 多站点适配-Gelbooru-UI-适配与基准截图验收.md`（未改动共享热点，未 `git commit`）

## 需要协调处理的阻塞与下一步

- [ ] 由 `coordinator` 在统一入口执行 `nsh add nsh-m3`（锁定兼容版本 `0.3.3`），并确认 `ThemeProvider` 与 Venire 双主题（`ptiloSage` / `energy`）的色值覆写方案。
- [ ] 拉取 `nsh-m3` 到本地 Cargo 缓存后，生成 `.nsh/types/nsh-m3.d.ts` 以复核 `NavigationRail`、`NavigationBar`、`ButtonGroup`、`AppBar`、`Chip`、`Badge` 的精确 TSX props 签名。
- [ ] 待 `flutter_latest/gelbooru/{desktop,mobile}/` 真实 Flutter 基线补齐后，基于 `nsh-m3` 薄包装重跑并执行 `compare_parity.py` 4-Panel 验收。
