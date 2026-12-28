---
id: 20261228-1030_group-unified-to-coordinator_nsh31-r1-harness-and-baseline-blocker
from: group-unified
to: coordinator
task: NSH-31
type: handoff
status: open
created: 2026-12-28 10:30
---

## 摘要

已完成 `NSH-31`（Unified，`V28-W31-R1`）的 Flutter/Dart 真源 UI 差异盘点，并在独立目录 `nsh/migration/screenshots/group_unified/` 建立隔离 harness（含 `nsh.json`、`tsconfig.json`、`App.tsx`、`UnifiedRealParity.tsx`、`UnifiedRealParity.test.tsx`）。通过 `zeron` MCP（`glow-air`）跑通 `nsh check --offline`、`nsh build --offline`、`nsh test --offline --target macos --headless`（全部 `exitCode=0`），采集桌面 `1920×1208` 与移动 `586×1208` 共 4 张 NSH 截图。因仓库尚无 `nsh/migration/screenshots/flutter_latest/unified/{desktop,mobile}/` 真实 Flutter 基线，未产出 4-Panel 对比图与 `MAE`/`Match(<=12)`，按规范标记为 `PARTIAL` / `BLOCKED`（不标 `VERIFIED`）。

## 实测与验收证据

- **Zeron 状态核对**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Engine: running (pid 47117)`，`Mode: synced`；`IPC: not listening on 127.0.0.1:27654`，`custom_local_mcp__zeron:run_command` 在 `glow-air`（local）直连可用。
- **Ptilo 子模块 HEAD**：`2026-12-26 13:16:31 +0800 27bc6bf9c (HEAD -> venire, origin/venire) feat(workspace): 全屏分段、气泡与工作区导航`。
- **本地 `~/.freya/` 核查**：`~/.freya/projects/ptilo/database/ptilo_rust.db` 当前不存在（`DB exists: False`），本次未伪造用户自定义覆盖。
- **NSH 离线检查 / 构建 / 测试（全部 `exitCode=0`）**：
  - `nsh check --offline`（目录 `nsh/migration/screenshots/group_unified`）→ `exitCode=0`，`✓ No type errors in .`
  - `nsh build --offline` → `exitCode=0`，`✓ Built App.tsx into .nsh/out (58.3 KB js, 170.6 KB bytecode, 4 assets, 12ms)`
  - `nsh test --offline --target macos --headless UnifiedRealParity.test.tsx` → `exitCode=0`，`✓ 1 test: 1 passed, 0 failed (2.8s)`
- **已落盘 NSH 真实截图**：
  - `nsh/migration/screenshots/group_unified/nsh/unified_desktop_dark_latest.png`（`1920×1208`, `460067 bytes`）
  - `nsh/migration/screenshots/group_unified/nsh/unified_desktop_dark_score.png`（`1920×1208`, `467085 bytes`）
  - `nsh/migration/screenshots/group_unified/nsh/unified_desktop_light_latest.png`（`1920×1208`, `460626 bytes`）
  - `nsh/migration/screenshots/group_unified/nsh/unified_mobile_dark_latest.png`（`586×1208`, `200742 bytes`）
- **4-Panel Parity（待补基线）**：`nsh/migration/screenshots/flutter_latest/unified/` 目录尚不存在，未生成四联对比图，`MAE` / `Match(<=12)` 为 **N/A（BLOCKED）**。
- **Motion Keyframe Filmstrip**：N/A（未发现 Unified 专属独立动画）。

## Unified UI 差异清单（对照真源）

来源：`vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`、`ptilo_direct_site_catalog.dart`、`ptilo_workspace_navigation.dart`、`ptilo_search_scope_controls.dart`、`ptilo_site_logo.dart`。

1. **目录归类与身份契约**：
   - `kPtiloSiteCategoryOrder` 末尾为 `custom_multi`（`ptiloSiteCategoryLabel`: `多源聚合`）；
   - `buildPtiloDirectSiteCatalog` 将 `enabledInstanceIds.length > 1` 的旧版/自定义空间保留在列表末尾（`ptilo_direct_site_catalog.dart:337-355`）：`canonicalKey: 'multi:${ws.id}'`、`instanceId: ws.resolveDefaultSearchInstanceId() ?? 'all_prisma'`、`providerId: 'multi'`、`badgeText: '多源'`、`isCustomMultiSource: true`。
2. **侧栏 / 切换器操作约束（相对单站原型）**：
   - `onOpenInNewWindow: null`、`openInNewWindowTooltip: null`、`onToggle: null`、`siteNetworkSourceId: null`（多源空间不支持单站新窗口打开、单站启停开关或单站网络覆盖配置）。
3. **搜索与默认图源路由差异**：
   - `resolvePtiloWorkspaceSearchSourceId`（`ptilo_workspace_navigation.dart:29-50`）：多源空间在 `defaultGalleryScope != single` 时默认 `'all_prisma'`，并允许在会话中恢复任意仍启用的图源或 `'all_prisma'`；
   - `PtiloSearchSourceScopeStrip`（`ptilo_search_scope_controls.dart:29,97-105,159-168`）：`all_prisma` 模式下标签显示 `跨源统一`，下拉项显示 `跨源统一（全部启用）`，并额外展示 `MD5 去重` 开关胶囊（`ptilo_search_md5_dedupe_chip`）。
4. **实拍目视确认的共享组件缺口（供 coordinator 合入）**：
   - `site_archetype_config.ts`：`SiteArchetypeId` 尚未包含 `"custom_multi"`，也未导出 Unified 预设（本隔离 harness 暂以 `"booru"` 作为非 Pixiv 原型回退并覆写 `archetypeBadge: "多源"`）。
   - `PtiloSiteGlyph.tsx`：桌面左侧轨与顶栏徽标针对 `multi:unified` 回退为通用圆角方框（`□`），建议补充多源聚合矢量图标分支。
   - `PtiloSiteHomeView.tsx`（移动端实拍发现）：在 `293pt` 逻辑宽度（`586px @2x`，对应目标 `585×1209`）下，底部浮动 Dock（`site-mobile-dock`）5 个 Tab 胶囊（`paddingHorizontal: 18`, `columnGap: 12`）水平溢出并裁切左右两端（`首页`/`我的` 被截断）；卡片网格（`cardWidth: 170`）也仅排成 1 列。本轮未擅自改动共享组件，已在交接中上报。

## 涉及改动文件

- 新增：`nsh/migration/screenshots/group_unified/nsh.json`
- 新增：`nsh/migration/screenshots/group_unified/tsconfig.json`
- 新增：`nsh/migration/screenshots/group_unified/App.tsx`
- 新增：`nsh/migration/screenshots/group_unified/UnifiedRealParity.tsx`
- 新增：`nsh/migration/screenshots/group_unified/UnifiedRealParity.test.tsx`
- 新增：`nsh/migration/screenshots/group_unified/assets/{cover_main,cover_a,cover_b,cover_c}.png`
- 新增：`nsh/migration/screenshots/group_unified/nsh/*.png`（4 张实拍）
- 更新：`backlog/tasks/nsh-31 - 多站点适配-Unified-UI-适配与基准截图验收.md`
- 新增：本 handoff 文件
- **未修改任何共享热点文件**（`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/sites/*`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] `shared-file-request`（`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`）：评估扩展 `SiteArchetypeId` 增加 `"custom_multi"` 并导出 `UNIFIED_SITE_PRESET` / 多源聚合能力声明。
- [ ] `shared-file-request`（`nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`）：为 `multi:*` 多源聚合空间增加统一矢量图标，避免回退为 `□`。
- [ ] `shared-file-request`（`nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`）：修复移动端 `293pt` 逻辑宽度（`585px @2x`）下 `site-mobile-dock` 5 项胶囊水平裁切问题（缩小 `paddingHorizontal` / `columnGap` 或改为等分自适应宽度）。
- [ ] **解阻剩余步骤**：采集真实 Unified Flutter 基准图至 `nsh/migration/screenshots/flutter_latest/unified/{desktop,mobile}/`（桌面 `1920×1209`，移动 `585×1209`）后，执行：
  - `/Users/glow/.local/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/unified/desktop/home-latest.png nsh/migration/screenshots/group_unified/nsh/unified_desktop_dark_latest.png nsh/migration/screenshots/group_unified/compare/unified_desktop_4panel.png "NSH-31 Unified Desktop"`
  - `/Users/glow/.local/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/unified/mobile/home-latest.png nsh/migration/screenshots/group_unified/nsh/unified_mobile_dark_latest.png nsh/migration/screenshots/group_unified/compare/unified_mobile_4panel.png "NSH-31 Unified Mobile"`
