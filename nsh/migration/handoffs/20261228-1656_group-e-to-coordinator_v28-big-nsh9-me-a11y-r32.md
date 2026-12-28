# Handoff: Group E -> Coordinator (`V28-BIG-NSH9-ME-A11Y-R32`)

- **任务卡**: `NSH-9`（`backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md`，状态保持 `In Progress` / `PARTIAL`）
- **时间戳**: `2026-12-28 16:56`
- **写域确认**: 仅修改 `nsh/workbench/MeShowcase.tsx`、`nsh/workbench/MeStripParityShowcase.tsx`、`nsh/workbench/MeShowcase.test.tsx`、`nsh/workbench/MeStripParityShowcase.test.tsx`、更新 `nsh-9` 任务卡、新增本 handoff；未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 及自动生成 `*.gen.tsx`，未执行 `git commit`。

## 本轮改动

1. **`nsh/workbench/MeShowcase.tsx`（792 行）**
   - 复用 `nsh-m3@0.3.3` `Badge`、`Button`、`Card`、`LinearProgressIndicator`。
   - 新增 `isLoading` 与 `hasError` 状态信号，补充 `me-loading-banner`（同步提示 + 线性进度条）与 `me-error-banner`（`加载失败` 徽章 + 错误文案 + `me-error-retry-btn` 重试恢复）。
   - `me-showcase-root` `accessibilityLabel` 显式携带 `bottomInset:${bottomPadding()}`，便于移动端 `safeAreaBottom` 避让断言。
   - 为页面标题栏、工作台标题栏及全部 7 个测试控制按钮（含新增 `TOGGLE_LOADING` / `TOGGLE_ERROR`）补齐 `accessibilityLabel`（合计 **18** 处）。
2. **`nsh/workbench/MeStripParityShowcase.tsx`（205 行）**
   - 同样补齐 `isLoading` / `hasError`、`Badge` / `Card` / `LinearProgressIndicator` / `Button` 重试恢复与 `TOGGLE_LOADING` / `TOGGLE_ERROR`，累计 **12** 处 `accessibilityLabel`。
3. **`nsh/workbench/MeShowcase.test.tsx`（142 行）与 `nsh/workbench/MeStripParityShowcase.test.tsx`（61 行）**
   - 覆盖未登录 / 空态 / 加载中 / 错误及重试恢复、Dark / Light / Energy 三主题、以及移动端 `safeArea: { top: 47, bottom: 34, left: 0, right: 0 }` 避让断言。

## 验证结果

- **静态审计**: `MeShowcase.tsx`、`MeStripParityShowcase.tsx`、`MeShowcase.test.tsx`、`MeStripParityShowcase.test.tsx` 均 **`ZERO_HEX_NUMBEROFLINES_SVG`**，全部 `<= 1000` 行。
- **无障碍标签**: `MeShowcase.tsx` **18** 处，`MeStripParityShowcase.tsx` **12** 处。
- **TypeScript 校验**: `PATH="/opt/homebrew/bin:$PATH" .../tsc --noEmit -p nsh/workbench/tsconfig.json` 过滤 `components/me/|MeShowcase|MeStripParityShowcase|palette` → **`ZERO_ME_OR_PALETTE_TSC_ERRORS`**。

## 阻塞与剩余步骤（不伪造 `VERIFIED`）

- 沙箱限制：`/Users/glow/.local/bin/nsh --version` 返回 `Operation not permitted`，Zeron IPC `127.0.0.1:27654` 未监听，本轮未能执行无头渲染截图与 4-Panel `compare_parity.py`。
- 需在宿主机非沙箱终端执行：
  ```sh
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test --offline --target macos --headless
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/E && ./capture.sh
  ```
