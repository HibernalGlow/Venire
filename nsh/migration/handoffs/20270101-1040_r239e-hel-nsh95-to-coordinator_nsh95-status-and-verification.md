---
id: 20270101-1040_r239e-hel-nsh95-to-coordinator_nsh95-status-and-verification
from: r239e-hel-nsh95
to: coordinator
task: NSH-95
type: handoff
status: open
created: 2027-01-01 10:40
---

## 摘要

`[V29-R239E-HEL-NSH-95]` 完成 `NSH-95`（`[聚合工作区] Rossi 唯一总聚合站点、按源发现页、独立插件管理、书架与追更`，`ordinal: 95000`，`milestone: m-2`，`priority: high`）的现状核对、架构与切片消费审计、可执行验证与独立交接。

本轮**未修改任何源码、任务卡或共享热点文件**（尊重工作区现有未提交的 `SystemMaterial` 并行改动，且严格遵守不触碰 `App.tsx`、不启动 GUI 宿主的约束）。当前验收结论：**NOT VERIFIED**（存在 `nsh` 版本不匹配阻塞、`rossiFeed.test.ts` 缓存契约失败、`tools/nsh/` 3 份测试 Mock 导出不匹配、以及缺失真实 Flutter/NSH 基线截图）。

## 卡片与现有实现核对

- 任务卡 `backlog/tasks/nsh-95 - Rossi-总聚合工作区-按源浏览发现页-独立插件管理-书架与追更落地.md`：`status: In Progress`；AC #1/#2/#4 已勾选，AC #3/#5/#6 未勾选。
- 依赖：`NSH-92`、`NSH-93`；切片消费：`NSH-110` / `NSH-111` / `NSH-112` / `NSH-114` 通过 `nsh/workbench/src/rossiCruxBridge.ts` 消费 `StateFacade`（`project_cards`、`resolve_context_menu`、`rossi_shelf`、`rossi_reader_session`、`rossi_download`），无重复 TS 业务状态机。
- **`App.tsx` 行数红线**：当前 `nsh/workbench/App.tsx` 为 **693 行**（超出 `<= 600` 目标，低于 `<= 1000` 硬上限），且工作区处于 `M` 状态（+15/-6 行并行改动），本轮未修改。
- **独立模块落地现状**：
  - `nsh/workbench/pages/rossi/RossiWorkspaceHost.tsx`：统一子路由分发（`discover` / `search` / `updates` / `bookshelf` / `plugins`）。
  - `nsh/workbench/pages/rossi/RossiDiscoverWorkspace.tsx`：可调宽度页面栏（`left`/`right`/`top`/`bottom`）、保活面板（`RetainedPage`）、独立插件管理与搜索入口。
  - `nsh/workbench/pages/rossi/RossiPluginHome.tsx`：按源快捷入口、`BundleLinks` 按需补全、单源搜索、设置与浏览按钮，复用 `nsh-m3` `ButtonGroup`/`Card`/`Icon`。
  - `nsh/workbench/pages/rossi/RossiDiscoverPage.tsx`：承接源发现与云收藏选源、跳页弹窗、密度浮层及 `TopBarConfiguredActions`。
  - `nsh/workbench/pages/rossi/RossiPluginsPage.tsx` + `RossiPluginForm.tsx`：独立插件商店、本地安装、配置/登录弹窗、启停 `Switch`、排序与删除。
  - `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx`：收藏/历史/离线下载/云收藏 4 分段、文件夹 `Chip`、可展开搜索抽屉、复用 `RossiFeed`、`TopBarConfiguredActions` 与 Crux 文件夹同步/上下文菜单引擎。
  - `nsh/workbench/pages/rossi/RossiUpdatesPage.tsx`：追更漫画与搜索订阅双视图，`checkBreezeUpdates()` 刷新。
  - `nsh/packages/venire-ui/src/components/rossi/BreezeSchemeRenderer.tsx`：此前只读审计指出的 `node.key` 缺失问题**已修复**（`const key = node.key || node.dataKey || node.sourceKey;`），并具备 `resolveCover`、`onLoadMore` 与 `onRetryLoadMore`。

## 未提交并行改动（本轮未触碰）

`git status --short` 显示以下 8 个文件含 `SystemMaterial` 接入改动（共 `39 insertions(+), 15 deletions(-)`）：
`nsh/workbench/App.tsx`、`RossiBookshelfPage.tsx`、`RossiDiscoverPage.tsx`、`RossiDiscoverWorkspace.tsx`、`RossiPluginForm.tsx`、`RossiPluginsPage.tsx`、`RossiSearchPage.tsx`、`RossiUpdatesPage.tsx`。

## 可执行验证记录（glow-air）

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `bun test src/rossiContract.test.ts src/rossiCruxBridge.test.ts src/rossiFeed.test.ts src/rossiTopBar.test.ts pages/rossi/rossiSearchState.test.ts`（`cwd: nsh/workbench`） | `1` | **25 pass / 2 fail**（210 expect() calls）。`rossiCruxBridge` 5/5、`rossiContract` 8/8、`rossiTopBar` 3/3、`rossiSearchState` 4/4 全过；`rossiFeed.test.ts` 2 项失败（见下方根因） |
| `bun test src/rossiIntegration.test.ts src/rossiReaderPreview.test.ts`（`cwd: nsh/workbench`） | `0` | **10 pass / 0 fail**（63 expect() calls） |
| `bun test tools/nsh/rossi_resize.test.ts tools/nsh/rossi_feed_viewport.test.ts tools/nsh/rossi_append.test.ts tools/nsh/rossi_topbar_live.test.ts`（`cwd: repo root`） | `1` | **7 pass / 5 fail / 2 errors**（`rossi_append.test.ts` 7/7 通过；其余 3 份因 Bun 运行时 mock/导出不匹配失败） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiChromeContract.test.ts`（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`） | `1` | **`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`** |

### 失败根因详情

1. **NSH 工具链版本不匹配（阻塞）**：`build/nsh/nsh-latest/bin/nsh --version` 为 `nsh 0.11.1 (9b9260c)`，而 `nsh-m3` 的 `Cargo.toml` 要求 `nsh-core` / `nsh 0.12.0`，且 `/Users/glow/.nsh/bin/` 与 `PATH` 中均无 `nsh 0.12.0`。
2. **`src/rossiFeed.test.ts` 2 项失败（缓存契约不一致）**：
   - `card and detail share a single in-flight request, without side effects or sticky failures`：`Expected: 3, Received: 2`。
   - `long feeds evict stale chapter payloads, retaining recent items and rejecting invalid replies`：`Expected: 102, Received: 101`。
   - 根因：`nsh/workbench/src/rossiBackend.ts` 中 `requestComicInfo` 已包裹 `withPersistentCache({ scope: "rossi.detail", ttlMs: 30 * 60_000, ... })`，而 `releaseBreezeCard()` 与 `viewportRequests`（`MAX_CARD_DETAILS = 48`）只清理内存 `Map`，未清理持久缓存，导致测试预期重新请求 `facade.callPlugin` 时命中持久缓存。因 `rossiBackend.ts` 为多切片共享模块，本轮仅记录不盲改生产缓存策略。
3. **`tools/nsh/` 3 份脚本在直接 `bun test` 下失败**：
   - `rossi_topbar_live.test.ts`：`SyntaxError: Export named 'context' not found in module 'nsh'.`
   - `rossi_feed_viewport.test.ts`：`backend.setBreezeFacadeForRuntime is not a function` / `layout.layoutMode.set` undefined。
   - `rossi_resize.test.ts`：`SyntaxError: Export named 'mutateBookshelf' not found in module 'nsh/workbench/src/rossiBackend.ts'.`
4. **本地 `tsc` 路径缺失**：`nsh/workbench/node_modules/.bin/tsc` 不存在，未能运行全量 TypeScript 类型检查。

## 截图与四联图对比

- `nsh/migration/screenshots/flutter_latest/rossi/`：空目录（无真实 Flutter Rossi 基线原图）。
- `nsh/migration/screenshots/rossi_latest/macos/`：空目录（无真实 NSH Rossi 原图）。
- 受后台桌面隔离约束（禁止在用户桌面启动任何图形应用或 GUI 宿主），本轮未采集新截图，亦未执行 `compare_parity.py`。
- **MAE**：`N/A`；**Match(<=12)**：`N/A`。

## 涉及变更文件

- 仅新增本交接文件：`nsh/migration/handoffs/20270101-1040_r239e-hel-nsh95-to-coordinator_nsh95-status-and-verification.md`
- 未修改任何源码、`backlog/` 卡片或共享热点文件。

## 后续推进建议

- [ ] 升级或提供 `nsh 0.12.0` 二进制后重跑 `nsh test --target macos --offline RossiChromeContract.test.ts` 及相关 `.test.tsx`。
- [ ] 由协调者或模块负责人确认 `rossiBackend.ts` 中 `releaseBreezeCard()` / `requestComicInfo()` 与 `withPersistentCache("rossi.detail")` 的契约预期，并同步修正 `src/rossiFeed.test.ts`（或仅在 `releaseBreezeCard` 清理内存引用而由测试显式清缓存）。
- [ ] 修复 `tools/nsh/rossi_*.test.ts` 的 `nsh`/`rossiBackend` mock 导出或明确其专用运行入口。
- [ ] 推进 `nsh/workbench/App.tsx` 拆解回 `<= 600` 行目标（当前 693 行）。
- [ ] 在隔离图形环境采集同尺寸同主题同状态的 Rossi Flutter 与 NSH 桌面/移动端原图，执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并记录 `MAE` / `Match(<=12)` 后再评估 `VERIFIED`。
