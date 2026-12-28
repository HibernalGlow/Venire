---
id: 20261228-1228_group-page-discover-to-coordinator_v28-fix-discover-bento-r2
from: group-page-discover
to: coordinator
task: V28-FIX-DISCOVER-BENTO-R2
type: handoff
status: open
created: 2026-12-28 12:28
---

## 摘要

已在 `nsh/workbench/pages/PtiloDiscoverPage.tsx` 接入 Batch 2 全部真实组件（`VenireExpressiveThemeProvider`、`VenireSuperellipseSurface` / `VENIRE_SHAPE_TOKENS`、`deriveCoverTintedSurface` / `guardDarkCalmContainer` / `contrastRatio`、`VenireCoverTintedBentoCard`），并在独立目录 `group_page_discover/` 补齐真实 `nsh-m3.d.ts` 路径映射与 Batch 2 断言。离线类型检查已通过（`exit_code: 0`）；运行时截图因沙箱无 `cargo` 权限及 `nsh-m3` 原生包解析阻塞维持 `PARTIAL`。

## 实测与验收证据

- **类型检查（PASS）**：
  - `group_page_discover/` 执行 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（`tsconfig.json` 将 `nsh-m3` 映射至真实生成的 `../../../workbench/.nsh/types/nsh-m3.d.ts`）→ **`exit_code: 0`**（`✓ No type errors in .`）。
- **工作台检查（阻塞）**：
  - `nsh/workbench/` 执行 `nsh check --offline` → **`exit_code: 1`**，`error run cargo metadata: No such file or directory (os error 2)`（沙箱限制 `ls: /Users/glow/.cargo/bin: Operation not permitted`）。
- **UI 测试与截图（阻塞）**：
  - `group_page_discover/` 执行 `nsh test --offline --target macos DiscoverPage.test.tsx` → **`exit_code: 1`**，`[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`（`group_page_discover/nsh.json` 未声明原生 `nshm` 依赖 `nsh-m3@0.3.3`，且沙箱无 `cargo` 权限无法编译挂载）。
  - `zeron status` → `Engine: running (pid 47117)`，但 **`IPC: not listening on 127.0.0.1:27654`**。
- **禁改边界核对**：
  - `git status --short` 确认本轮仅修改 `nsh/workbench/pages/PtiloDiscoverPage.tsx` 与 `nsh/migration/screenshots/group_page_discover/`，并新增本 handoff；未触碰 `App.tsx`、其他 `pages/`、`expressive/` 源码、`theme.json`、`index.ts`、`ledger/`、`vendor/`、`flutter/`，未 `git commit`。
- **Parity / Motion**：待宿主具备 `cargo` 与 macOS GUI 权限后跑通 `DiscoverPage.test.tsx` 并生成 4 联图对比。

## 涉及改动文件

- `nsh/workbench/pages/PtiloDiscoverPage.tsx`
- `nsh/migration/screenshots/group_page_discover/tsconfig.json`
- `nsh/migration/screenshots/group_page_discover/nsh-m3-bridge.d.ts`
- `nsh/migration/screenshots/group_page_discover/DiscoverPage.test.tsx`
- `nsh/migration/handoffs/20261228-1228_group-page-discover-to-coordinator_v28-fix-discover-bento-r2.md`

## Batch 2 接入清单

- **`VenireExpressiveThemeProvider` / `useVenireExpressiveTheme`**：替换页面根部裸 `ThemeProvider`，为 `VenireCoverTintedBentoCard` 与 `deriveCoverTintedSurface` 提供响应式 `colors` 与 `appearanceOverride`。
- **`VenireCoverTintedBentoCard`**（Cookie12 印章 + `0.30` 染色护栏 + Connected `ButtonGroup`）：
  - `DiscoverHottestHeroBento` `#1` 主卡接入 `variant="rankHero"`（含 `详情` / `收藏` Connected `ButtonGroup` 与 `#1` Cookie12 徽章）。
  - `#2` / `#3` 副卡接入 `variant="rankSubCard"`。
- **`VenireSuperellipseSurface` + `VENIRE_SHAPE_TOKENS`**：
  - 替换 `DiscoverArtworkHeroTile`、`DiscoverHotTagsShelf` 拼贴图框、`DiscoverLatestPulseStrip` 外壳与内卡、`DiscoverMonthlyCuratedBento` 外壳、`DiscoverPixivisionShelf` 文章卡、`DiscoverShaftRanksBento` 榜单入口卡、`DiscoverShaftRankBoardView` 画师预览卡、`DiscoverSubChannelView` 网格卡、`WidgetEditHeader` 与编辑态横幅。
- **`deriveCoverTintedSurface` / `guardDarkCalmContainer` / `contrastRatio`**：
  - `getSemanticPalette` 与 `pickContrastInk` 使用 `guardDarkCalmContainer` + `contrastRatio`（WCAG >= 4.5 护栏）。
  - `DiscoverPixivisionShelf`、`DiscoverShaftRanksBento`、`DiscoverShaftRankBoardView` 使用 `deriveCoverTintedSurface` 派生表面与前景色。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **宿主终端复核**：在具备 `cargo` 与 macOS GUI 的终端中：
  1. 在 `nsh/workbench/` 跑 `nsh check --offline`；
  2. 为 `group_page_discover/nsh.json`（或通过 `nsh/workbench` 集成测试入口）接入 `nsh-m3@0.3.3` 后执行 `nsh test --offline --target macos DiscoverPage.test.tsx` 采集桌面/移动截图并生成 4 联图对比。
- [ ] **Zeron IPC**：本机 `zeron status` 当前显示 `IPC: not listening on 127.0.0.1:27654`，恢复后即可由 Zeron 接管真实截图验证。
