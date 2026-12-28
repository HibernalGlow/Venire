---
id: 20261228-1105_group-yandere-to-coordinator_nshm3-pivot-r1
from: group-yandere
to: coordinator
task: NSH-19
type: architecture-pivot
status: open
created: 2026-12-28 11:05
---

## 摘要

已按指令**立即停止新增或扩写手搓通用 M3 基础组件**，完整保留 `V28-W19-R1` 全部已有实现与未提交验证证据（`group_yandere/` harness、4 张 NSH 截图、`yandere_ui_audit.md`、更新后的 `NSH-19` 任务卡及上一份 handoff，未删除、未回退、未提交）。

本轮仅做 `nsh-m3` 本地接入状态核查、导出 API 对齐与 `NSH-19`（`group_yandere` + 其复用的 `PtiloSiteHomeView`）替换映射，**未修改任何业务/组件源码**。

## `nsh-m3` 本地核查与兼容性现状

- **本机 NSH 运行时**：`nsh 0.11.1 (9b9260c)`（`glow-air`）
- **本地 Cargo 缓存**：`/Users/glow/.cargo/registry/src/*/nsh-m3*` 与 `/Users/glow/.cargo/git/checkouts/*nsh-m3*` 均未命中（**`NOT_IN_CARGO_CACHE`**）
- **项目依赖声明**：`nsh/workbench/nsh.json` 仅含 `venire-ptilo-native`、`venire-wulfperl-native`、`venire-skwir-native`，**尚未声明 `nsh-m3`**
- **目标版本与文档依据**（依据仓内 `nsh/README.md` 与 `20261228-1055_worker-to-coordinator_nsh-m3-pivot-r1.md`、`20261228-1102_group-page-recommend-to-coordinator_nshm3-pivot-r1-recommend.md`、`20261228-1058_group-p0-topcustom-to-coordinator_nsh34-nsh-m3-pivot-r1.md`）：
  - 目标版本 `nsh-m3 0.3.3`（依赖 `nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`），接入方式为 `nsh add nsh-m3` 后由 `nsh check` 生成 `.nsh/types/nsh-m3.d.ts`。
  - **字段级核验阻塞**：因本地未拉取 `nsh-m3` 且策略限制未直接抓取外部 docs URL，字段级 props 签名须待 `coordinator` 统一执行 `nsh add nsh-m3` 后，以生成的 `.nsh/types/nsh-m3.d.ts` 为准。

## `NSH-19`（Yande.re）→ `nsh-m3` 导出 API 替换映射

### A. 停止手搓、改由 `nsh-m3` 替换 / 包裹 / 复用的通用 M3 部分

| 当前实现位置 | 现有手搓片段 | 目标 `nsh-m3` 导出 API | 说明 |
| :--- | :--- | :--- | :--- |
| `PtiloSiteHomeView.tsx` | `VENIRE_EXPRESSIVE_SURFACES` 暗/亮表面色直读 | `ThemeProvider` + `M3`（`theme`） | 接入 `venire.DESIGN` 双主题与 Dynamic Color，停止各组件手读色表 |
| `PtiloSiteHomeView.tsx` | 桌面 `68px` 手搓窄轨（`site-desktop-rail`） | `NavigationRail` | 替换通用 M3 侧栏容器、选中胶囊态与间距规范 |
| `PtiloSiteHomeView.tsx` | 移动浮动底栏（`site-mobile-dock`，实测 `293pt` 下 5 Tab 左右溢出） | `NavigationBar` | 替换手搓固定 `paddingHorizontal: 18` 底栏，原生解决窄屏溢出裁切 |
| `PtiloSiteHomeView.tsx` | 顶栏 5 组分段 Tab（`最新 / 日榜 / 周榜 / 月榜 / 随机`） | `Tabs` + `Tab`（或 `ButtonGroup` / `ButtonGroupItem` Connected） | 替换手搓圆角胶囊容器与选中高亮 |
| `PtiloSiteHomeView.tsx` | 右侧动作按钮（`搜索` / `日期` / `瀑布流`） | `IconButton` / `Button` + `Icon`（`material_symbols`） | 统一 M3 触控热区、状态层与图标字形 |
| `PtiloSiteHomeView.tsx` | 原型徽标（`Booru`）与日期筛选 Chip（`2026-12-27 ×`） | `Badge` / `Chip`（Filter / Input） | 替换手搓圆角文字胶囊与清除按钮 |
| `PtiloSiteHomeView.tsx` | 作品卡片容器（复用 `PtiloOverlayArtworkCard` 底层壳） | `Card` + `Badge` | 保留业务字段与多页/语义标题层，通用卡片壳复用 `nsh-m3` |
| `YandereRealParity.tsx` | 测试控制与主题切换 | `ThemeReveal` / `ThemeToggleButton`（可选） | 若需展示主题切换动效可复用原生 API |

### B. 必须保留的 Yande.re / Venire 领域特有逻辑

1. **`yandere_preset.ts`（配置驱动，零单站硬编码）**：
   - `canonicalKey: "yandere"`、`providerId: "moebooru"`、`accentColor: "#B83254"`、`contentTypes: ["illustration"]`、`sorts: ["date_desc", "date_asc", "score_desc", "random"]`、`homeFeeds: ["latest", "day", "week", "month"]`。
2. **`resolveSiteHomeTabs` / `resolveSiteDockLayout` / `resolveBooruCardTitle`**（`site_archetype_config.ts`）：
   - 对齐 `yandereQjsManifest`、`~/.freya/` `siteDockLayouts` 定制及 `character · copyright` 语义标题解析。
3. **品牌专属矢量 Glyph `_gSiteYandere`**（`YandereGlyphPreview`，对照 `ptilo_site_glyphs.dart:150-161`）：
   - 站点品牌徽标不属于 Material Symbols 通用图标，**保留** 24×24 几何绘制（仍建议 `coordinator` 合入共享 `PtiloSiteGlyph.tsx`，消除顶栏圆角方框回退）。
4. **Moebooru API/字段映射边界**（详见 `yandere_ui_audit.md`）：
   - `author` 为 `uploaderName`、`api_version=2&include_tags=1` 提取真实画师、`faults`/`style` 折叠为 `meta`、评级 `s/q/e`。

## 既有未提交验证证据（全部保留）

- `nsh/migration/screenshots/group_yandere/`（`nsh.json`、`tsconfig.json`、`App.tsx`、`yandere_preset.ts`、`YandereRealParity.tsx`、`YandereRealParity.test.tsx`、`yandere_ui_audit.md`）
- `nsh/migration/screenshots/group_yandere/nsh/yandere_desktop_dark_latest.png`（`1920×1208`）
- `nsh/migration/screenshots/group_yandere/nsh/yandere_desktop_dark_day_dated.png`（`1920×1208`）
- `nsh/migration/screenshots/group_yandere/nsh/yandere_desktop_light_day.png`（`1920×1208`）
- `nsh/migration/screenshots/group_yandere/nsh/yandere_mobile_dark_latest.png`（`586×1208`）
- `V28-W19-R1` 实测：`nsh build --offline` / `nsh check --offline` / `nsh test --offline --target macos --headless` 均 `exit 0`（`1 passed, 0 failed, 3.4s`）。

## 写域核对与下一步阻塞

- 本轮**仅新增**本 handoff 文件：`nsh/migration/handoffs/20261228-1105_group-yandere-to-coordinator_nshm3-pivot-r1.md`。
- 未修改任何共享热点、`vendor/`、`flutter/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，未执行 `git commit`。
- **后续阻塞解除条件**：
  1. `coordinator` 统一执行 `nsh add nsh-m3` 锁定 `0.3.3` 并生成 `.nsh/types/nsh-m3.d.ts` 后，逐项核对 `NavigationBar`、`NavigationRail`、`Tabs`/`ButtonGroup`、`Chip`、`Badge`、`Icon` 的真实 props 签名并迁移 `PtiloSiteHomeView.tsx`。
  2. 补齐 `nsh/migration/screenshots/flutter_latest/yandere/{desktop,mobile}/` 真实 Flutter 基线后执行 `compare_parity.py` 四联图验收（`Match(<=12) >= 95%`）。
