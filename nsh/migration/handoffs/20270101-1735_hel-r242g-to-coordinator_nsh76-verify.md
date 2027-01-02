---
id: 20270101-1735_hel-r242g-to-coordinator_nsh76-verify
from: hel-r242g
to: coordinator
task: NSH-76 (站点切换联动 · 视觉对照核查)
type: handoff
status: open
created: 2027-01-01 17:35
unique_tag: V29-R242G-HEL-VERIFY-NSH76
---

## 摘要

按要求完成 `NSH-76`（站点切换联动、侧边栏导航结构与各侧栏对应界面随站点切换同步更新）的源码静态对账、现有四联截图视觉核查与 1 处轻量分组修复。本机磁盘可用仅 **`4.1Gi`**（`/System/Volumes/Data` `100%`），严格遵守禁令**未触发 Cargo/nsh 全量构建或大规模截图采样**，未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/`）与 `App.tsx`。

状态结论：**非 `VERIFIED`**（`STATIC_AUDIT_AND_LIGHT_FIX / PENDING_HOST_TESTS_AND_MULTISITE_SCREENSHOTS`）。

## 环境与磁盘实测

- `df -h / /Users/glow/Base/Code/Freya/Venire`（exit `0`）：`/` 与 `/System/Volumes/Data` 可用均仅 **`4.1Gi`**（Data 分区已用 `427Gi / 460Gi`，`100%`）。
- `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`。
- 关键文件行数（`wc -l`）：`App.tsx` = `711`、`freyaSharedStore.ts` = `736`（修复后 `738`）、`freyaSharedStorePersistence.ts` = `768`、`directSiteCatalog.ts` = `567`。

## 现有四联截图视觉核查（只读复核 `v29_r241i_hel_nsh1`）

| 对照图路径 | 规格 | MAE | Match(`<=12px`) | 视觉核查结论 |
| :--- | :--- | ---: | ---: | :--- |
| `nsh/migration/screenshots/v29_r241i_hel_nsh1/compare/venire_sidebar_energy_dark_compare.png` | Expanded Bare Dark (`220×800`, 2×) | `8.73` | `93.9%` | 布局、选中高亮胶囊、图标、快捷条（`Ptilo \| BF \| UN \| +`）与底部行（`Dock 与导航定制` / `收起`）对齐良好；主差异为头部徽章 NSH 渲染单字 `P` 统一图标 vs Flutter 基线 `PT`，以及中文渲染亚像素/底部边框权重差异 |
| `nsh/migration/screenshots/v29_r241i_hel_nsh1/compare/venire_sidebar_shapes_dark_compare.png` | Expanded Shapes+Overlap Dark (`220×800`, 2×) | `9.63` | `91.4%` | M3E 形状剪影与叠层位置吻合；差异同上（`P` vs `PT` 及字体渲染细节） |
| `nsh/migration/screenshots/v29_r241i_hel_nsh1/compare/venire_sidebar_collapsed_shapes_dark_compare.png` | Collapsed Shapes+Overlap Dark (`64×800`, 2×) | `9.02` | `86%`（图右缘微裁） | 收起态图标与形状垂直对齐准确；主要差异同为徽章 `P` vs `PT` 与字体/形状边缘抗锯齿 |

多站点基准缺口：`nsh/migration/screenshots/flutter_latest/wallhaven/desktop/` 为空目录（`0` 文件），尚无跨 archetype（`booru` / `creatorArchive` / `telegram` / `x`）的切站态 Flutter/NSH 原图与四联图。

## 源码逐项核对（相对旧版 `r237d` 审计的现状更新）

### 1. 已在当前源码落地（无需重复修）

- **D-1 直达站点目录与自动物化**：`nsh/workbench/src/directSiteCatalog.ts`（`567` 行，内置 31 项模板）已接入 `freyaSharedStore.ts` `popoverWorkspaces()` 与 `freyaSharedStorePersistence.ts` `switchActiveWorkspace()`（自动调用 `materializeDirectSiteWorkspace`）。
- **D-3 侧栏「站点浏览 / 全局资产」分组**：`freyaSharedStore.ts` `resolveDesktopDestinations()` 已在非自定义排序且非 `pixiv` 时调用 `classifySidebarRoute`。
- **D-5 `canonicalKey` 级 `siteDockLayouts`**：`freyaSharedStore.ts` `siteDockLayoutFor()` 已优先按 `canonicalSiteKeyForWorkspace(ws)` 读取，回退 `ws.id`。
- **纯 Rust Crux 切片**：`core/venire_state_core/src/domain/site_switch.rs`（`569` 行）已实现 `SiteArchetype`、`SidebarSection`、`canonical_site_key`、`allows_tab`、`tab_label`、`classify_sidebar_section`、`SiteSwitchModel`/`Event`/`Effect`/`ViewModel` 及单元测试。

### 2. 仍存差异清单（待后续轮次修复/验收）

| 编号 | 位置 | 差异 / 风险 | 本轮处理 |
| :--- | :--- | :--- | :--- |
| G-1 | `nsh/workbench/src/freyaSharedStore.ts` | `creatorArchive`（`pawchive`/`kemono`）因 `allowDiscoverForLegacy: true` 保留 `discover`，但 `isSiteBrowseTab("creatorArchive", "discover")` 为 `false`，导致 `discover` 落入 `"other"` 并回退成意外的 `"探索"` 分组（与 Flutter 两段式「站点浏览 / 全局资产」不一致） | **已轻量修复**（将 `creatorArchive` 遗留 `discover` 归入 `"站点浏览"`，未删减入口） |
| G-2 | `nsh/workbench/src/freyaSharedStore.ts` | `booru` 下 `TAB_CATALOG` 顺序中 `discover` 排在默认首页 `search` 之前 | 未改（需配合单测确认排序契约） |
| G-3 | `nsh/workbench/src/AppWorkspacePages.tsx` / `appBackendController.ts` | 主内容页与 `loadFeed` / `hydrateArtworkCovers` 未显式透传 `activeSiteContext` / `sourceId`（如 `creatorArchive` 点「关注创作者」仍走 Pixiv `following` 流） | 待后续独立轮次接通 |
| G-4 | `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader.tsx` | 徽章 NSH 使用统一站点 glyph（`P`）vs 旧基线 `PT`；`VenireSidebarWorkspaceSpec` 尚缺 `badgeText` / `onEditNetwork` / `onOpenInNewWindow` | 待 `shared-file-request` 评估 |
| G-5 | `nsh/workbench/App.tsx` | `App.tsx` 当前 `711` 行（高于 `600` 软目标，低于 `1000` 硬上限）；`isTelegramWorkspace()` 仍限定 `!isMobileOs` | 未改 |
| G-6 | `nsh/workbench/src/appNavHelpers.ts:139` | `normalizeNavId` 将 `ranking` / `keep` / `watchLater` 静默回退为 `recommend` | 待确认页面路由后修复 |

## 变更文件

- 修改：`nsh/workbench/src/freyaSharedStore.ts`（+3/-1 行，修复 `creatorArchive` 遗留 `discover` 误落入 `"探索"` 分组）
- 新增：`nsh/migration/handoffs/20270101-1735_hel-r242g-to-coordinator_nsh76-verify.md`（本独立交接文件）

## 待磁盘释放（`>10Gi`）与 Zeron IPC 恢复后复跑命令

```bash
# 1. 纯 Rust Crux 核心单测
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml --lib site_switch

# 2. NSH 站点切换单测（nsh-m3 0.4.3 需 nsh 0.12.0）
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/.nsh/bin/nsh test --target macos --offline \
  SiteSwitchRuntimeLinkage.test.ts SiteSwitchCoordinator.test.ts \
  SiteArchetypeTransition.test.ts SiteArchetypeInvalidRoute.test.ts \
  FreyaSharedStore.test.tsx Nsh42ShellContract.test.tsx

# 3. 补齐多站点 Flutter/NSH 原图后生成四联图
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  <flutter.png> <nsh.png> <out_quad.png> "NSH-76 Site Switch Parity"
```
