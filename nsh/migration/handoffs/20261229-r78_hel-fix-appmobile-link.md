---
id: 20261229-r78_hel-fix-appmobile-link
from: hel-r78
to: coordinator
task: NSH-42
type: handoff
status: open
created: 2026-12-29 06:55
---

## 摘要

诊断并修复宿主实测 `nsh test --target macos --headless src/appMobileShell.test.ts` 构建失败（`expressive_motion.tsx: nsh-m3 is not linked for this target`）。未改动 `expressive_motion.tsx`（避免与并行任务冲突），未新增重复 `nsh/workbench/src/nsh.json`，未执行 `git commit`。

### 根因诊断

1. **项目根 / `nsh.json` 边界**：`nsh/workbench/src/nsh.json` **不存在**；`nsh test` 生成 `src/.nsh/test/appMobileShell.test.ts.run.js` 时将 `src/` 视为独立根目录，`src/.nsh/types/` 仅包含基础模块（`nsh`、`fs`、`net`、`os`、`process`、`standard`、`websocket`），**缺少 `nsh-m3`**（该依赖声明于 `nsh/workbench/nsh.json` 的 `"nsh-m3": "0.3.3"`，且仅存在于 `nsh/workbench/.nsh/types/`）。
2. **不必要的 `.tsx` / `nsh-m3` 传递依赖**：
   - `src/appMobileShell.test.ts` 与 `src/appMobileShell.ts` 从 `../../packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx` 导入纯布局常量/算术函数；而 `VenireEnergyFloatingDock.tsx` 当前工作区未提交改动新增了对 `../expressive/expressive_motion.tsx` 的导入，进而引入 `nsh-m3`。
   - `src/appMobileShell.ts` 同时从 `../PredictiveBackShowcase.tsx` 导入纯状态机函数 `resolvePredictiveBackStep`；而 `PredictiveBackShowcase.tsx` 导入 `../packages/venire-ui/src/components/expressive`（含 `expressive_theme.tsx` 与 `expressive_motion.tsx`），同样传递引入 `nsh-m3`。

### 最小修复

将上述两处纯常量/纯函数抽离为零依赖 `.ts` 模块，并由原 `.tsx` 文件做完整 re-export 保持向后兼容，不拆裂 `nsh.json`：

- 新增 `nsh/packages/venire-ui/src/components/mobile/mobileDockLayout.ts`：抽离 `MOBILE_DOCK_*` 常量、`SafeAreaBottomInput`、`ResolveMobileBottomPaddingOptions`、`normalizeSafeAreaBottom`、`resolveMobileDockBottomOffset`、`resolveMobileBottomPadding`。
- 新增 `nsh/workbench/src/predictiveBackPolicy.ts`：抽离 `PredictiveBackNavId`、`PredictiveBackSnapshot`、`PredictiveBackStepResult`、`resolvePredictiveBackStep`、`PredictiveBackDispatchOutcome`、`createPredictiveBackDispatcher`。
- 修改 `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`：保留工作区既有 motion 改动，改为从 `./mobileDockLayout` 导入并 re-export 上述纯布局符号。
- 修改 `nsh/workbench/PredictiveBackShowcase.tsx`：改为从 `./src/predictiveBackPolicy` 导入并 re-export 上述纯策略符号。
- 修改 `nsh/workbench/src/appMobileShell.ts` 与 `nsh/workbench/src/appMobileShell.test.ts`：直接从 `mobileDockLayout.ts` / `predictiveBackPolicy.ts` 导入。

## 实测与验收证据

- OpenSpec / DESIGN / AGENTS.md 核对：
  - 未改动 `expressive_motion.tsx`、`expressive_theme.tsx`、`App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
  - 未新增 `nsh/workbench/src/nsh.json`（避免将 `workbench` 拆成两个 NSH 工程）。
- 4-Panel Parity：`N/A`（纯导入边界解耦，无 UI 像素/布局变化）。
- Motion Keyframe Filmstrip：`N/A`。
- 验证命令与结果：
  - `/Users/glow/.local/zeron-cli/zeron status`：`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
  - 传递导入闭包检查（`python3` 扫描 `src/appMobileShell.test.ts` 全部相对 import/export）：
    - 仅涉及：`src/appMobileShell.test.ts`、`src/appMobileShell.ts`、`src/predictiveBackPolicy.ts`、`../packages/venire-ui/src/components/mobile/mobileDockLayout.ts`
    - 外部依赖仅剩：`nsh`、`nsh/mobile`、`nsh/test`（**0 处** `expressive_motion` / `expressive_theme` / `nsh-m3` 命中）。
  - `/Users/glow/.nsh/bin/nsh test --target macos --headless src/appMobileShell.test.ts`：沙箱拦截 `/Users/glow/.nsh/bin/nsh`（`Operation not permitted`），**待宿主复跑**。
  - `bun test`：当前环境 `bun: command not found`。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/mobile/mobileDockLayout.ts`（新增）
- `nsh/workbench/src/predictiveBackPolicy.ts`（新增）
- `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`（仅替换纯布局常量/函数为 `./mobileDockLayout` 导入并 re-export）
- `nsh/workbench/PredictiveBackShowcase.tsx`（仅替换纯策略类型为 `./src/predictiveBackPolicy` 导入并 re-export）
- `nsh/workbench/src/appMobileShell.ts`（改用纯模块导入）
- `nsh/workbench/src/appMobileShell.test.ts`（改用纯模块导入）
- `nsh/migration/handoffs/20261229-r78_hel-fix-appmobile-link.md`（新增）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主复跑：`cd nsh/workbench && nsh test --target macos --headless src/appMobileShell.test.ts` 确认 `expressive_motion.tsx: nsh-m3 is not linked for this target` 已彻底消除。
- [ ] 本任务未写入 `done_queue.jsonl`（按要求避免额外目录审批），请 coordinator 在宿主收口时登记。
