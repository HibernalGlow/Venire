# 20261230-r111_hel-sidebar-target-diag

- **任务**: V29-R111-HEL-SIDEBAR-DIAG（极简只读诊断，未改源码、未运行 `nsh test` / `cargo build`、未 `git commit`）
- **目标失败项**: `nsh/workbench/src/DesktopDetailSidebarHost.test.ts`
- **报错**: `DesktopDetailSidebarHost.tsx: nsh-m3 is not linked for this target`

## 1. 只读对照结论

| 对比维度 | `nsh/workbench/src/DesktopDetailSidebarHost.test.ts`（FAIL） | `nsh/workbench/src/appMobileShell.test.ts`（5/5 PASS） |
| --- | --- | --- |
| 所在目录 | `nsh/workbench/src/` | `nsh/workbench/src/` |
| 直接导入 | `"nsh/test"`、`./DesktopDetailSidebarHost` | `"nsh"`、`"nsh/test"`、`../../packages/venire-ui/src/components/mobile/mobileDockLayout`、`./appMobileShell` |
| 被测模块 `nsh-m3` 依赖 | **有**：`src/DesktopDetailSidebarHost.tsx:2` 直接 `import { Button } from "nsh-m3";`（并在渲染中使用 `<Button>`） | **无**：`src/appMobileShell.ts` 仅导入 `"nsh"`、`"nsh/mobile"`、`mobileDockLayout`、`./predictiveBackPolicy` |
| `nsh/workbench/nsh.json` | 根目录已声明 `"dependencies": { ..., "nsh-m3": "0.3.3" }` | 同上 |

## 2. 根因

1. **`nsh/workbench/nsh.json` 本身并不缺 `nsh-m3`**：根目录 `nsh/workbench/nsh.json` 第 25 行已明确声明 `"nsh-m3": "0.3.3"`。
2. **`DesktopDetailSidebarHost.test.ts` 直接拉入了 `nsh-m3` 运行时依赖**：该测试从 `./DesktopDetailSidebarHost` 导入了纯函数及组件 `DesktopDetailSidebarHost`（第 4 个用例调用了 `DesktopDetailSidebarHost.toString()`），而 `src/DesktopDetailSidebarHost.tsx` 第 2 行有顶层值导入 `import { Button } from "nsh-m3";`。
3. **对比 `appMobileShell.test.ts` 全绿的原因**：两个测试同样位于 `nsh/workbench/src/`，但 `appMobileShell.test.ts` 及其依赖 `appMobileShell.ts` 的静态导入图中**完全不包含 `"nsh-m3"`**（仅依赖 `"nsh"` / `"nsh/test"` / `"nsh/mobile"` 和纯 TS 辅助模块），因此不会触发 `nsh-m3` 的 target 链接检查。
4. **目录位置与现有测试惯例不一致**：`nsh/workbench/` 根目录放置了大量与 `nsh.json` 同级的 `.test.ts` / `.test.tsx` 测试文件（如 `App.test.tsx`、`SidebarShowcase.test.tsx`、`Nsh42MobileParity.test.ts` 等）。当测试在 `src/` 子目录被按子 target 解析/执行时，`nsh-m3` 未链接到该 target，直接报错。

## 3. 最小修复建议（供后续写入任务采纳）

- **方案 A（推荐，最小改动且符合仓库惯例）**：
  - 将 `nsh/workbench/src/DesktopDetailSidebarHost.test.ts` 移至 `nsh/workbench/DesktopDetailSidebarHost.test.ts`（与 `nsh.json` 同级）。
  - 仅修改其中 1 处相对路径：`from "./DesktopDetailSidebarHost"` -> `from "./src/DesktopDetailSidebarHost"`。
  - 无需改动 `nsh/workbench/nsh.json` 或任何业务源码。
- **方案 B（备选：若必须保留在 `src/` 下）**：
  - 将纯函数/常量（`DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH`、`resolveDesktopSidebarPresentationState`、`resolveDesktopSidebarHeaderDensity`、`resolveDesktopSidebarActiveWidth`）抽离至不导入 `nsh-m3` 的纯 TS 模块（如 `src/desktopDetailSidebarLayout.ts`），让 `src/` 下的测试仅依赖该纯模块（与 `appMobileShell.test.ts` 保持同一模式）；涉及 `DesktopDetailSidebarHost.toString()` 的契约断言放到 `workbench/` 根目录测试文件中。
- **不建议**：在 `nsh/workbench/nsh.json` 中重复调整依赖或创建额外的 `src/nsh.json`（根目录已声明 `"nsh-m3": "0.3.3"`）。

## 4. 约束自检

- 未修改任何源码文件或 `nsh.json` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `vendor/`。
- 未执行 `nsh test` 或 `cargo build`。
- 未执行 `git commit`。
- 未写入 `done_queue.jsonl`（按要求）。
