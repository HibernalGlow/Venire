---
id: 20270101-1111_r239r-hel-verify-nsh95-to-coordinator_nsh95-readonly-verify
from: r239r-hel-verify-nsh95
to: coordinator
task: NSH-95
type: handoff
status: open
created: 2027-01-01 11:11
---

## 摘要

`[V29-R239R-HEL-VERIFY-NSH-95]` 按只读防返工规范复核 `NSH-95`（`[聚合工作区] Rossi 唯一总聚合站点、按源发现页、独立插件管理、书架与追更`，`ordinal: 95000`，`milestone: m-2`，`priority: high`，依赖 `NSH-92`/`NSH-93`）。

本轮**未修改任何源码、`backlog/` 卡片或共享热点文件**，仅新增本独立交接文件。复核结论：**NOT VERIFIED**——Rossi 工作区各核心模块与 `nsh-m3 0.3.3` 已真实接入（未发现业务占位或空回调桩），但仍受 `nsh 0.11.1` 与 `nsh-m3` 要求 `nsh 0.12.0` 的版本冲突阻塞、`src/rossiFeed.test.ts` 2 项缓存契约失败、`tools/nsh/` 3 份回归测试导出/mock 不匹配、`App.tsx` 超 `600` 行目标，以及缺失真实 Flutter/NSH 双端同条件原图与四联图对比证据。

## 真实落地与 `nsh-m3 0.3.3` 核查

- **卡片与基线**：`backlog/tasks/nsh-95 - Rossi-总聚合工作区-按源浏览发现页-独立插件管理-书架与追更落地.md` 状态为 `In Progress`（AC #1/#2/#4 已勾，AC #3/#5/#6 未勾）；相关文件最新提交 `85770c13 2027-01-02 02:36:18 +0800 feat(nsh-rossi-wnacg): add WNACG detail, search, and comment components`。
- **占位/桩扫描**：扫描 `nsh/workbench/pages/rossi/` 与 `nsh/packages/venire-ui/src/components/rossi/` 的 `TODO|FIXME|placeholder|onPress={() => {}}|mock|fake|stub`，仅命中合法 `TextField` `placeholder` 属性与 `wnacg_contract.ts` 对旧 SDK 占位元组的过滤逻辑，未发现业务占位或空回调桩。
- **`nsh-m3 0.3.3` 接入**：`nsh/workbench/nsh.lock` 锁定 `nsh-m3`（`git+https://github.com/H2Sxxa/nsh-m3?rev=main`，`7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`），类型声明指向 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/`；`RossiDiscoverWorkspace.tsx`、`RossiPluginHome.tsx`、`RossiDiscoverPage.tsx`、`RossiPluginsPage.tsx`、`RossiPluginForm.tsx`、`RossiBookshelfPage.tsx`、`RossiUpdatesPage.tsx`、`RossiSearchPage.tsx`、`RossiPageRail.tsx`、`RossiComicPage.tsx`、`RossiScene.tsx` 与 `BreezeSchemeRenderer.tsx` 均真实导入并复用 `nsh-m3` 组件/图标。
- **行数与 AGENTS.md 合规核对**：
  - `nsh/workbench/App.tsx`：**697 行**（`M`，较此前 693 行增 4 行，超出 `<= 600` 行目标，低于 `<= 1000` 行硬上限）。
  - `nsh/workbench/src/rossiBackend.ts`：**993 行**（贴近 `<= 1000` 行硬上限，仅余 7 行余量）。
  - 其余核心模块均在限制内：`RossiDiscoverPage.tsx`（672，`M`）、`rossiCruxBridge.ts`（414）、`RossiBookshelfPage.tsx`（404，`M`）、`BreezeSchemeRenderer.tsx`（286）、`RossiPluginsPage.tsx`（264，`M`）、`RossiDiscoverWorkspace.tsx`（214，`M`）、`RossiUpdatesPage.tsx`（171，`M`）、`RossiWorkspaceHost.tsx`（143）、`RossiPluginForm.tsx`（126，`M`）、`RossiPluginHome.tsx`（121）、`rossiContract.ts`（114）。
- **未触碰的并行改动**：`git status --short` 显示 9 个 `M` 文件（`App.tsx`、`RossiBookshelfPage.tsx`、`RossiDiscoverPage.tsx`、`RossiDiscoverWorkspace.tsx`、`RossiPluginForm.tsx`、`RossiPluginsPage.tsx`、`RossiSearchPage.tsx`、`RossiSettingsPanels.tsx`、`RossiUpdatesPage.tsx`）与 1 个未跟踪文件 `nsh/workbench/src/rossiSyncState.ts`。

## 实测与验收证据

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiChromeContract.test.ts` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `bun test src/rossiContract.test.ts src/rossiCruxBridge.test.ts src/rossiFeed.test.ts src/rossiTopBar.test.ts pages/rossi/rossiSearchState.test.ts`（`cwd: nsh/workbench`） | `1` | **25 pass / 2 fail**（210 expect()）；仅 `src/rossiFeed.test.ts` 失败：`line 124 Expected: 3, Received: 2`、`line 154 Expected: 102, Received: 101` |
| `bun test src/rossiIntegration.test.ts src/rossiReaderPreview.test.ts`（`cwd: nsh/workbench`） | `0` | **10 pass / 0 fail**（63 expect()） |
| `bun test tools/nsh/rossi_resize.test.ts tools/nsh/rossi_feed_viewport.test.ts tools/nsh/rossi_append.test.ts tools/nsh/rossi_topbar_live.test.ts`（`cwd: repo root`） | `1` | **7 pass / 5 fail / 2 errors**；`rossi_append.test.ts` 7/7 通过，其余 3 份失败 |

### 缺失证据与回退/阻塞项

1. **NSH 工具链版本不匹配（阻塞 `nsh test`）**：`build/nsh/nsh-latest/bin/nsh --version` 为 `nsh 0.11.1 (9b9260c)`，而 `nsh-m3` 依赖 `nsh-core` 要求 `nsh 0.12.0`。另 `/Users/glow/.nsh/bin/` 在当前终端沙箱下返回 `Operation not permitted`。
2. **`src/rossiFeed.test.ts` 2 项缓存契约失败**：
   - `card and detail share a single in-flight request, without side effects or sticky failures`（`line 124`: `Expected: 3, Received: 2`）
   - `long feeds evict stale chapter payloads, retaining recent items and rejecting invalid replies`（`line 154`: `Expected: 102, Received: 101`）
3. **`tools/nsh/` 3 份回归测试在 `bun test` 下失败**：
   - `tools/nsh/rossi_topbar_live.test.ts`：`Export named 'context' not found in module 'nsh'.`
   - `tools/nsh/rossi_feed_viewport.test.ts`：`layout.layoutMode.set` undefined；`backend.setBreezeFacadeForRuntime is not a function`
   - `tools/nsh/rossi_resize.test.ts`：`Export named 'mutateBookshelf' not found in module '/Users/glow/Base/Code/Freya/Venire/nsh/workbench/src/rossiBackend.ts'.`
4. **截图与四联图缺失**：
   - `nsh/migration/screenshots/flutter_latest/rossi/`：空目录（无 Flutter Rossi 原图）。
   - `nsh/migration/screenshots/rossi_latest/macos/`：空目录（无 NSH Rossi 原图）。
   - 未执行 `compare_parity.py`，**MAE**：`N/A`，**Match(<=12)**：`N/A`。
5. **Motion Keyframe Filmstrip**：`N/A`。

## 涉及改动文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270101-1111_r239r-hel-verify-nsh95-to-coordinator_nsh95-readonly-verify.md`
- 未修改任何源码、配置、`backlog/` 任务卡或共享热点文件。

## 需要对方处理的事项

- [ ] 提供可用的 `nsh 0.12.0` 二进制（或对齐 `nsh-m3` 与 `nsh` 版本），重跑 `nsh test --target macos --offline RossiChromeContract.test.ts` 及相关 `.test.tsx`。
- [ ] 对齐 `rossiBackend.ts` 持久缓存清理策略与 `src/rossiFeed.test.ts` 断言（同时留意 `rossiBackend.ts` 已达 993 行）。
- [ ] 修复 `tools/nsh/rossi_topbar_live.test.ts`、`rossi_feed_viewport.test.ts`、`rossi_resize.test.ts` 的导出/mock 不匹配。
- [ ] 将 `nsh/workbench/App.tsx` 从 697 行回落至 `<= 600` 行目标。
- [ ] 在隔离图形环境采集同尺寸同主题同状态的 Flutter 与 NSH Rossi 桌面/移动端原图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图、补齐 `MAE` 与 `Match(<=12)` 后再升级 `VERIFIED`。
