# 【V28-R63-NSH61-READER-POSTURE-CHECK】`posture.ts` 与 Roselle/Rossi 阅读器顶底栏协同契约核查及姿态手势单测

- **日期**：2026-12-28
- **关联任务卡**：`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`（`NSH-61`，`priority: high`，`status: To Do`，依赖 `NSH-60`）
- **承接前序交接**：
  - `nsh/migration/handoffs/20261228-r51_nsh61-roselle-reader.md`
  - `nsh/migration/handoffs/20261228-r53_neon-nsh61-reader-impl.md`
  - `nsh/migration/handoffs/20261228-r56_nsh61-reader-preload.md`
  - `nsh/migration/handoffs/20261228-r60_nsh61-rossi-bars.md`
  - `nsh/migration/handoffs/20261228-r61_nsh62-reader-wire.md`
- **结论状态**：`PARTIAL`（`posture.ts` 与 Rossi 顶底栏/手势协同契约核查已完成，新增 `rossi_reader_posture_gesture.test.ts` 并与既有契约/集成单测合并实跑 **`46/46` 全部通过（`334 expect()`）**；因当前沙箱 `/Users/glow/.local/bin/nsh` 报 `Operation not permitted`、`/Users/glow/.cargo/bin/cargo` 不可见，且 Zeron IPC `127.0.0.1:27654` 未监听、缺少真实 Rossi Reader 页面 `flutter_latest` 基准截图，未执行 `nsh check --offline` 与四联图对比，**未**标为 `VERIFIED`）
- **边界声明**：仅新增 `nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts` 与本 handoff 文件；未修改 `nsh/packages/reader-kit/src/posture.ts`、`RossiReader*.tsx`、`rossi_reader_contract.ts`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 核查结果：`posture.ts` 与 Roselle/Rossi 顶底栏协同契约

### 1.1 `nsh/packages/reader-kit/src/posture.ts` 现状
- **类型与函数**：纯 TS 实现（零 NSH / DOM / FRB 依赖，便于后续下沉 Crux `venire_state_core` / `nshm`），包含：
  - `ReaderPosture`: `'docked' | 'focus' | 'mini_dock' | 'bar_only'`
  - `InspectorTab`: `'details' | 'render_params' | 'inline_ai'`
  - `ReaderSessionSummary`: `sessionId` / `mediaSourceId` / `title` / `originLabel` / `currentPage` / `totalPages`
  - `ReaderShellState`: `posture` / `inspectorOpen` / `activeInspectorTab` / `activeSession`
  - `resolvePostureForWorkspaceChange(current, requiresWideWorkspace)`: 仅在 `requiresWideWorkspace && current === 'docked'` 时将 `docked` 退让为 `mini_dock`，其余姿态原样保留；幂等且无隐式回弹。
- **全仓引用审计**：`grep -rnE "posture|resolvePostureForWorkspaceChange|ReaderPosture|InspectorTab|ReaderShellState|mini_dock|bar_only" nsh/packages/reader-kit/src nsh/packages/site-shell/src nsh/packages/venire-ui/src backlog/tasks/nsh-61*` 仅命中 `nsh/packages/reader-kit/src/posture.ts` 本身（及 `README.md` 描述）。**目前仍为孤立 Stub，未被 `rossi/index.ts` 再导出，也未被 `RossiReaderView.tsx` 或 `site-shell` 消费。**

### 1.2 协同契约矩阵与待收口缺口

| 协同维度 | 当前实现（`RossiReader*`） | 与 `posture.ts` 对齐结论 / 缺口 |
| --- | --- | --- |
| 四态姿态与顶底栏显隐 | `RossiReaderView.tsx` 用本地 `chromeVisible = signal(true)` 同步切换 `RossiReaderTopBar` 与 `RossiReaderBottomBar` 显隐，点击画布背景 `onToggleChrome` 触发。 | **缺口 1**：`chromeVisible` 未与 `ReaderPosture`（`docked` / `focus` / `mini_dock` / `bar_only`）双向映射，无法表达 `bar_only`（仅底栏）、`mini_dock`（悬浮迷你条）与 `focus`（全窗沉浸）差异化顶底栏可见性。 |
| 缩放/平移手势隔离 | `RossiReaderSurface.tsx` 将 `zoom` / `panX` / `panY` / `scrollY` 收口为内部信号；`updateZoomPanIsolated` 仅递增 `transformRevision`，保持 `chromeRevision` 不变；`zoom <= ROSSI_ZOOM_DEFAULT` 时自动复位 `panX/panY`。 | **已对齐**：缩放/平移手势不会触发顶底栏重渲染，且 `clampRossiZoom` / `normalizeRossiRotationDeg` 安全处理 `NaN`、`Infinity` 与越界值。 |
| 翻页/双页 RTL 与响应式断点 | `resolveRossiTopBarLayout`（`<520` 移动双行；常规 `>=1320` / 含外部动作 `>=1560` 单行）与 `resolveRossiBottomBarLayout`（`clamp(580 + (w - 600) * 0.45, 580, 880)`、`safeAreaBottom >= 10`）协同一致；RTL 缩略图与双页配对顺序一致。 | **已对齐**；**缺口 2**：无 `posture === 'mini_dock'` 时的紧凑尺寸覆盖契约（当前仅按 `viewportWidth` 计算断点）。 |
| 分屏退让与恢复 | `resolvePostureForWorkspaceChange(current, requiresWideWorkspace)` 仅处理 `docked -> mini_dock`。 | **缺口 3**：退出分屏/全屏库（`requiresWideWorkspace === false`）时无 `previousPosture` 记录或显式恢复契约。 |
| 顶栏二级面板与 Inspector 互斥 | `RossiReaderTopBar.tsx` 内置互斥二级工具面板 `activePanel`（`sort` / `zoom` / `rotate` / `layout` / `slideshow` / `magnifier`）与关闭按钮 `rossi-topbar-panel-close-btn`。 | **缺口 4**：`activePanel` 与 `ReaderShellState.inspectorOpen` / `activeInspectorTab`（及 `NSH-62` 详情抽屉）之间尚无互斥收起或焦点转移契约。 |
| 统一导出入口 | `nsh/packages/reader-kit/src/rossi/index.ts` 仅导出 `rossi_reader_contract`、`rossi_reader_lru` 与 4 个 `RossiReader*.tsx` 组件。 | **缺口 5**：缺少 `reader-kit` 顶层导出或 `rossi/index.ts` 再导出 `../posture`。 |

## 2. 新增单测文件

- `nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts`（12 个用例）：
  1. `posture.ts` 状态机（6 例）：`docked -> mini_dock` 退让、非 `docked` 姿态保留、`requiresWideWorkspace=false` 无隐式回弹、重复触发幂等、`ReaderShellState`/`InspectorTab` 会话字段契约、纯 TS 无 NSH/DOM/FRB 依赖审计。
  2. 手势隔离与顶底栏协同（5 例）：连续缩放/平移/旋转手势保持 `chromeRevision` 恒定、`NaN`/`Infinity`/越界夹紧、单双页 RTL 夹紧与配对、移动端（含/不含外部动作）与桌面端顶底栏断点一致性、点击图片详情快照保留手势 `transform`。
  3. 静态源码协同审计（1 例）：校验 `RossiReaderView.tsx`、`RossiReaderSurface.tsx`、`RossiReaderTopBar.tsx`、`RossiReaderBottomBar.tsx` 协同接线点，并显式锁定当前 `posture.ts` 未接入现状作为后续收口基线。

## 3. 实跑命令与结果

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| `posture` 引用审计 | `grep -rnE "posture\|resolvePostureForWorkspaceChange\|ReaderPosture\|InspectorTab\|ReaderShellState\|mini_dock\|bar_only" nsh/packages/reader-kit/src nsh/packages/site-shell/src nsh/packages/venire-ui/src backlog/tasks/nsh-61*` | `0` | 仅命中 `nsh/packages/reader-kit/src/posture.ts` 本身（孤立未接线） |
| 姿态与手势单测 + 既有契约/集成回归 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_pipeline_integration.test.ts` | `0` | **`46 pass, 0 fail, 334 expect() calls`**（4 个测试文件，`34.57s`） |
| 工具链探测 | `ls -la /Users/glow/.local/bin/nsh /Users/glow/.cargo/bin/cargo` | `0` | `nsh`: `Operation not permitted`；`cargo`: `No such file or directory`；`bun`: `1.4.5` 可用 |

**四联图与视觉 Parity**：
- 原图 / 四联图路径：无（缺少真实 Rossi Reader 页面 `flutter_latest` 基准截图，且 Zeron IPC `127.0.0.1:27654` 未监听）。
- `MAE` / `Match(<=12)`：未产生（`N/A`）。

## 4. 阻塞项与建议后续步骤

1. **宿主机补跑 `nsh check` 与 TSX 组件测试**（恢复 `nsh` / `cargo` 权限后）：
   ```bash
   export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
   cd nsh/workbench && nsh check --offline
   nsh test nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx
   ```
2. **建议总控单开小卡收口 `posture.ts` 接线**（避免覆盖并行工作）：
   - 在 `nsh/packages/reader-kit/src/index.ts`（或 `rossi/index.ts`）统一导出 `posture.ts`。
   - 定义 `resolveChromeVisibilityForPosture(posture)` 映射，将 `RossiReaderView.tsx` 的单一 `chromeVisible` 与 `ReaderPosture`（含 `bar_only` / `focus` / `mini_dock` / `docked`）、`activePanel`、`inspectorOpen` 协同规则对齐，并后续下沉至 Crux `venire_state_core` / `nshm`。
   - 为分屏退出补齐可选 `previousPosture` 恢复语义。
3. **四联图验收门禁**：待 Zeron IPC 恢复并补齐 Rossi Reader 桌面/移动端 `flutter_latest` 基准图后，运行 `nsh/migration/tools/compare_parity.py` 达成 `Match(<=12) >= 95%` 后方可升级为 `VERIFIED`。
