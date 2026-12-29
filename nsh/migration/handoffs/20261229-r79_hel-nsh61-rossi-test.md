# 【V29-R79-HEL-NSH61-ROSSI-TEST】NSH-61 Rossi 顶栏/底栏 UI 契约与手势辅助函数纯契约单测

- **日期**：2026-12-29
- **模型通道**：Helium（`--neon-limited`，当前 5h Neon 额度 0%，00:57 重置）
- **关联任务卡**：`NSH-61`（联动 `NSH-62`）
- **承接前序交接**：`nsh/migration/handoffs/20261229-r78_hel-nsh61-rossi-diff.md`
- **新增文件**：`nsh/workbench/RossiChromeContract.test.ts`（348 行，使用 `nsh/test`）
- **红线核对**：未执行 `git commit`；未修改任何既有源码、`App.tsx`（437 行 `<= 600`）、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`；未写入 `done_queue.jsonl`。

---

## 1. 环境与自主验证状态

| 检查项 | 命令 / 对象 | 结果 |
| --- | --- | --- |
| Zeron CLI 连接 | `/Users/glow/.local/zeron-cli/zeron status` | `exit 0`；`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 沙箱 `nsh` CLI | `/Users/glow/.nsh/bin/nsh --version` | `Operation not permitted`（沙箱拦截 `~/.nsh`，**待宿主机终端复跑**） |
| 沙箱 `bun` / `node` | `which bun node` | 默认 `PATH` 未检出 |
| 行数红线检查 | `wc -l nsh/workbench/RossiChromeContract.test.ts nsh/workbench/App.tsx` | `RossiChromeContract.test.ts`: `348` 行；`App.tsx`: `437` 行（均合规） |

---

## 2. 只读核对范围

- `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`
- `nsh/packages/reader-kit/src/posture.ts`
- `nsh/packages/reader-kit/src/rossi/RossiReaderTopBar.tsx`
- `nsh/packages/reader-kit/src/rossi/RossiReaderBottomBar.tsx`
- `nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx`
- `nsh/packages/reader-kit/src/rossi/RossiReaderView.tsx`
- `nsh/packages/reader-kit/src/rossi/RossiReaderWithDetail.tsx`

---

## 3. 新增纯契约单测覆盖矩阵

文件：`nsh/workbench/RossiChromeContract.test.ts`（6 个 `test(...)` 用例，零 NSH 渲染 / 零源码改动）：

1. **顶栏断点契约**（`resolveRossiTopBarLayout`）：校验 `ROSSI_TOP_BAR_HORIZONTAL_MARGIN=8`、`ROSSI_MOBILE_BREAKPOINT_WIDTH=520`、移动端 `< 520` 双行、无外源扩展 `[880, 1320)` / `>= 1320` 切换、含外源扩展 `[600, 1560)` / `>= 1560` 切换，以及 `0/-100/NaN/Infinity` 回退至 `1280`。
2. **底栏宽度曲线与紧凑溢出规则**（`resolveRossiBottomBarMaxWidth` / `resolveRossiBottomBarLayout`）：校验 `< 600` 减去双侧 `10px`、`>= 600` 遵循 `clamp(580 + (w - 600) * 0.45, 580, 880)`、超窄 `< 400 && hasExternalActions` 按钮缩至 `40` 且设置项迁入更多菜单、宽屏 `48` / `92`。
3. **四姿态显隐与工作区切换**（`resolveChromeVisibilityForPosture` / `resolvePostureForWorkspaceChange` / `resolvePostureTransition`）：校验 `bar_only`、`mini_dock`、`docked`、`focus` 下顶底栏显隐与 `compactBottomBar`，以及 `docked -> mini_dock -> docked` 的 `previousPosture` 恢复路径。
4. **手势/视口隔离辅助函数**（`clampRossiPageIndex` / `clampRossiZoom` / `normalizeRossiRotationDeg` / `updateZoomPanIsolated`）：校验页码/缩放夹紧与四舍五入、旋转角归一化（`-90 -> 270`、`450 -> 90`）、非有限 `panX/panY` 忽略、`updateZoomPanIsolated` 不可变更新且仅递增 `transformRevision`（`chromeRevision` 保持不变）。
5. **双页 RTL 与详情载荷构建**（`resolveVisibleSpreadIndices` / `buildReaderDetailImagePayload`）：校验空页、单页、双页 LTR/RTL、奇数末页独显，以及 `title -> caption -> fileName -> 第 N 页` 回退和视口归一化。
6. **预加载窗口与纵向虚拟化不变量**（`computePrefetchWindow` / `selectNextPrefetchBatch` / `isStalePrefetchResult` / `computeVirtualizedViewport`）：校验 `FORWARD=8`/`BACKWARD=4` 交错优先序、并发上限 `3` 与 `epoch:pageIndex` 去重、陈旧结果判定，以及等比缩放高度与 `offsetTopPx + visibleSpan + offsetBottomPx === totalHeight`。

---

## 4. 待宿主机终端复跑

```bash
export PATH="$HOME/.nsh/bin:$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/bin:$PATH"
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
nsh check --offline
nsh test RossiChromeContract.test.ts
```

注：本轮按任务边界未改动 `r78` 列出的任何源码缺陷（`RossiReaderView.tsx` / `RossiReaderSurface.tsx` 的 `effect()` 包裹与整页点击冲突、`RossiReaderBottomBar.tsx` 双层结构拆解等仍按 `r78` 波次 A–D 推进）。
