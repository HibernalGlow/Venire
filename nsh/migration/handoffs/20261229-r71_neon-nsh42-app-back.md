# V29-R71-NEON-NSH42-BACK-SAFEAREA Handoff (`NSH-42`)

- **任务**: `V29-R71-NEON-NSH42-BACK-SAFEAREA`
- **关联卡片**: `NSH-42`（前置缺口来源：`nsh/migration/handoffs/20261228-r64_nsh42-apk-rebuild.md`）
- **Git HEAD**: `2c556bc4`
- **日期**: `2026-12-29`
- **状态**: `READY_FOR_HOST_NSH_VERIFY`（已完成 NSH 0.11.1 真实 API 核查、`App.tsx` 两项缺口接线、独立 mobile helper 与契约单测，且 `bun` 转译与 `13/13` 契约单测全通过；因沙箱拦截 `/Users/glow/.nsh/bin`，`nsh check --offline` 与 `nsh test` 尚未在宿主原生 runner 复跑，**不得标为 `VERIFIED`**）
- **Git 提交**: 按要求**未执行 `git commit`**；严格仅修改 `nsh/workbench/App.tsx` 并新增 `nsh/workbench/src/appMobileShell.ts`、`nsh/workbench/src/appMobileShell.test.ts` 与本 handoff，未碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`

## 1. NSH 0.11.1 真实 API 核查（以 `.nsh/types/nsh/` 为权威真源）

1. **原生安全区与软键盘**（`nsh/workbench/.nsh/types/nsh/index.d.ts`）:
   - `safeArea: Accessor<Edges>`（line 588）：响应式读取 `{ top, right, bottom, left }` 系统安全区 insets（单位 pt）。
   - `keyboardFrame: Accessor<{ height: number; duration: number }>`（line 594）：响应式读取软键盘覆盖高度（收起时为 `0`）。
   - `cleanup(fn: () => void): void`（line 689）：组件卸载时自动释放监听。
2. **Android 原生返回回调**（`nsh/workbench/.nsh/types/nsh/mobile.d.ts`）:
   - `BackHandler`（line 149，`from "nsh/mobile"`）：
     - `BackHandler.on("press", () => boolean | void): () => void`（line 119）：在弹窗之后、导航栈之前响应 Android 返回键；返回 `true` 消费事件，返回 `false` 交回系统（触发 Android 预测性返回/退回桌面）；同时返回取消订阅函数。
     - 未盲目挂载空 `BackHandler.on("progress", ...)` 监听，避免在根节点拦截 Android 14+ 原生预测性返回动画预览。

## 2. 代码变更摘要

| 文件 | 变更说明 | 行数 |
| :--- | :--- | :--- |
| `nsh/workbench/src/appMobileShell.ts`（新增） | 抽出 `createAppMobileSafeArea`（消费 `safeArea()` + `keyboardFrame()`，联动 `resolveMobileDockBottomOffset` / `resolveMobileBottomPadding`）、`normalizeSafeAreaEdge` / `normalizeSafeAreaEdges`、`toPredictiveBackNavId`、`createAppRootBackHandler`、`bindAppRootBackHandler`（挂接 `BackHandler.on("press", ...)` 并注册幂等 `cleanup(dispose)`） | `189` 行 |
| `nsh/workbench/App.tsx`（修改） | ① 移除 `safeTop = () => (isMobileOs ? 32 : 0)`、`safeBottom = () => (isMobileOs ? 20 : 0)` 硬编码回退，改为 `const mobileShell = createAppMobileSafeArea()`，为移动详情页、移动壳层容器、顶栏定制浮层应用真实四边安全区，并向 `VenireEnergyFloatingDock` 传入响应式 `safeAreaBottom={mobileShell.safeBottom}` 且在软键盘弹出时通过 `mobileShell.dockVisible()` 隐藏 Dock；② 移除 `void handleRootBackPress;`，改为调用 `bindAppRootBackHandler(...)` 挂接 `BackHandler.on("press", ...)`，按「顶栏定制弹窗 → 工作区切换 Popover → 详情覆层 → 非推荐子 Tab → 交回系统 (`false`)」逐级消费 | `437` 行（`<= 460` 行目标线，`<= 600` 行红线） |
| `nsh/workbench/src/appMobileShell.test.ts`（新增） | 5 组契约单测：非法/负值/小数安全区归一化、零值/挖孔手势条/三键导航/横屏刘海/IME 软键盘动态响应（无 32/20 硬编码回退）、非推荐 Tab 映射、5 级返回链消费顺序与幂等注销清理、无 `BackHandler` 环境降级保护 | `232` 行 |

## 3. 实测验证命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| Zeron CLI 连接检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| 行数与接线核查 | `wc -l App.tsx src/appMobileShell.ts src/appMobileShell.test.ts && grep -nE "safeTop\|safeBottom\|void handleRootBackPress\|BackHandler\|mobileShell" App.tsx` | `0` | `App.tsx` = `437` 行；`void handleRootBackPress` 已消除；所有安全区点位均经 `mobileShell` |
| TSX 语法转译验证 | `bun` `Bun.Transpiler({ loader: "tsx" })` 校验 `App.tsx` / `src/appMobileShell.ts` / `src/appMobileShell.test.ts` | `0` | `TRANSPILE_OK`（3/3 全部通过） |
| 契约单测执行（含回归） | `/opt/homebrew/bin/bun test --preload /tmp/r71_nsh_preload.ts src/appMobileShell.test.ts Nsh42SafeArea.test.tsx`（临时 shim 已清理） | `0` | `13 pass, 0 fail, 165 expect() calls`（`appMobileShell.test.ts` 5/5 + `Nsh42SafeArea.test.tsx` 8/8） |
| NSH 离线类型检查 | `PATH="/Users/glow/.nsh/bin:/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$PATH" nsh check --offline --format json` | `127` | **沙箱拦截**：`ls /Users/glow/.nsh/bin/` 返回 `Operation not permitted`，`nsh: command not found`（待宿主复跑） |

## 4. 待宿主复跑清单（无沙箱终端）

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
PATH="$HOME/.nsh/bin:/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$PATH" nsh check --offline --format json
PATH="$HOME/.nsh/bin:/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$PATH" nsh test src/appMobileShell.test.ts Nsh42SafeArea.test.tsx Nsh42ShellContract.test.tsx PredictiveBackShowcase.test.tsx
```
