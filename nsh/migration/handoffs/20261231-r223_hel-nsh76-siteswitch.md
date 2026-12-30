---
id: 20261231-r223_hel-nsh76-siteswitch
from: hel-r223
to: coordinator
task: NSH-76 (站点切换联动)
type: handoff
status: open
created: 2026-12-31 03:20
---

## 摘要

已完成 `NSH-76` 站点切换联动的运行时接线修复：将既有纯模块 `src/siteArchetype.ts` 与 `src/siteSwitchCoordinator.ts` 接入 `freyaSharedStoreHelpers.ts`、`freyaSharedStore.ts` 与 `App.tsx`（保持 `555` 行 `<= 600`），并补齐运行时联动单测 `SiteSwitchRuntimeLinkage.test.ts`。在 `glow-air` 通过 Zeron CLI 实跑 6 个测试文件 **36/36 PASS**（exit 0）。因尚缺本轮修复后的真实桌面/移动端站点切换四联截图对比，**不标 `VERIFIED`**（状态：`CODE_AND_TESTS_PASS / PENDING_PARITY_SCREENSHOTS`）。

## 两张 `nsh-76` 重号卡核对

1. **本任务卡**：`backlog/tasks/nsh-76 - 修复站点切换联动-侧边栏导航结构与各侧栏对应界面随站点切换同步更新.md`（P0，本轮修复目标）。
2. **重号卡（未改动）**：`backlog/tasks/nsh-76 - 视觉对照修复-我的页登录态未透传、双未登录标签重复与引导卡冗余.md`（代码已在提交 `dce87ffc` 落地，参考 `20261230-r129_hel-nsh76a-close.md`）。

## 断链核对与本轮修复（对账 `20261230-r91_hel-nsh76b-siteswitch-ac1.md`）

| 断链点 | 修复前 | 本轮修复后 |
|---|---|---|
| `freyaSharedStoreHelpers.ts` `workspaceAllowsTab` | 仅靠 `visibleTabNames` / `features` 粗放过滤，未接入原型门控 | 接入 `resolveActiveSiteContext(ws)` + `allowsTabName(archetype, tabId, { allowDiscoverForLegacy: true })`；`creatorArchive` 下放行 `following`（关注创作者） |
| `freyaSharedStore.ts` `activeSiteContext` / 侧栏结构 / 文案 | 未暴露 `activeSiteContext`；侧栏文案静态写死；空列表与启动页硬编码回退 `"recommend"` | 新增并导出 `activeSiteContext(ws)`；`resolveDesktopDestinations` 与 `resolveMobileDockTabs` 接入 `resolveSidebarRouteLabel`（如 `creatorArchive` 下 `following` → `"关注创作者"`）；空列表与 `resolveStartupTab` 回退至 `resolveDefaultRouteForSite(siteCtx)` |
| `App.tsx` `handleSwitchWorkspace` | 切站后未关闭旧详情侧栏、未走 `coordinateSiteSwitch` 回退校验、未调用 `backend.triggerTabFeed` 刷新内容流 | 调用 `backend.closeDetail()`；经 `coordinateSiteSwitch` 校验目标路由并安全回退；调用 `backend.triggerTabFeed(normalizedTab, { restore: normalizedTab === "recommend", onEnter: true })`；`App.tsx` 行数 `543 -> 555`（`<= 600`） |
| `FreyaSharedStore.test.tsx` 断言对账 | 原测试断言 `wallhaven` / `minimal`（均为 `booru` 原型）回退到 `"recommend"` / `"discover"` | 同步更新为 `booru` 原型默认首页 `"search"` 并保留说明注释 |

## 实测与验收证据

- **测试命令（Zeron CLI / `glow-air`）**：
  ```bash
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
    SiteSwitchRuntimeLinkage.test.ts SiteSwitchCoordinator.test.ts SiteArchetypeTransition.test.ts \
    SiteArchetypeInvalidRoute.test.ts FreyaSharedStore.test.tsx Nsh42ShellContract.test.tsx
  ```
- **退出码与结果**：`exitCode: 0`，`36 tests: 36 passed, 0 failed (901ms)`（`durationMs: 2094`）。
- **`nsh check --offline`**：在 `timeout_secs: 120` 下超时（`CLIENT_TIMEOUT`），待宿主机或放宽超时复跑确认。
- **4-Panel Parity / 原图与四联图**：本轮未产出修复后站点切换实机截图及四联图（`MAE` / `Match(<=12)` 待补）。
- **`App.tsx` 行数**：`555` 行（`<= 600`）。

## 涉及改动文件

- `nsh/workbench/src/freyaSharedStoreHelpers.ts`
- `nsh/workbench/src/freyaSharedStore.ts`
- `nsh/workbench/App.tsx`
- `nsh/workbench/FreyaSharedStore.test.tsx`
- `nsh/workbench/SiteSwitchRuntimeLinkage.test.ts`（新增）
- `nsh/migration/handoffs/20261231-r223_hel-nsh76-siteswitch.md`（本交接文件，只追加）

## 边界核验与待续事项

- 未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 与 `backlog/tasks/`。
- 未执行 `git commit`、未重启应用、未打开新标签。
- 待续：
  - [ ] 复跑 `nsh check --offline`（建议增大超时）。
  - [ ] 补齐桌面端（`>=760px`）与移动端（`<760px`）跨原型站点切换（Pixiv ↔ Booru ↔ CreatorArchive ↔ Telegram/X）同尺寸实机截图及 `compare_parity.py` 四联图（`MAE` / `Match(<=12)`）。
  - [ ] 后续可在独立轮次为 `PtiloSearchBoardView` / `searchBackend.ts` 接入 `activeSourceId` 与按源筛选门控，以及在 `appBackendController.ts` 中为外部 Booru/CreatorArchive 站点路由至 `booru.popular` / `booru.search`。
