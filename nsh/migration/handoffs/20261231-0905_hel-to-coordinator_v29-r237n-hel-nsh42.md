---
id: 20261231-0905_hel-to-coordinator_v29-r237n-hel-nsh42
from: hel
to: coordinator
task: NSH-42
type: implementation-and-test-report
status: open
created: 2026-12-31 09:05
tag: V29-R237N-HEL-NSH-42
---

## 摘要

已完成 `[V29-R237N-HEL-NSH-42]` 的任务卡、交接与移动端适配代码核对，并在**独立移动端适配组件** `VenireMobileWorkspaceSheet.tsx` 中补齐前序 `r223` 审计指出的 Safe Area 与触控热区缺口：
- **Safe Area 补齐**：为 `VenireMobileWorkspaceSheet.tsx` 新增可选 `safeAreaBottom?: number | (() => number)`，复用 `normalizeSafeAreaBottom`（`../mobile/mobileDockLayout`），将硬编码 `mb-[8px]` 替换为响应式 `marginBottom: sa > 0 ? sa + 8 : 8`，并同步扣除 `maxSheetH` / `scrollMaxH` 避免内容被手势条或顶部遮挡。
- **触控热区补齐**：将工作区管理按钮（原 `h-[32px]`）与分类筛选 Chip（原 `h-[28px]`）统一提升至 `min-h-[44px] h-[44px] px-[14px]`，达到移动端 44dp+ 触控标准。
- **边界遵守**：未修改 `App.tsx`（`555` 行）、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未改系统设置、未重启应用、未执行 `git commit`。
- **验收结论**：因 `FreyaAndroidAuthGuide.test.tsx` 截图用例仍受沙箱 dev server 端口限制（`os error 1`）、缺乏新采的 `585×1209` 真实 NSH 截图与 Flutter 四联图（`MAE` / `Match(<=12)`），**不宣称 `VERIFIED`**，任务卡保持 **`In Progress`**。

## 一、环境与 Zeron 状态

- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **已关联目录**：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
  - `Data dir: /Users/glow/.zeron`
  - `Mode: synced`
  - `Engine: running (pid 695)`
  - `IPC: listening on 127.0.0.1:27654`
- **构建目标目录**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **行数红线检查**：`wc -l` → `VenireMobileWorkspaceSheet.tsx` `331` 行、`App.tsx` `555` 行（均满足规范）。

## 二、本轮代码变更

- 修改：`nsh/packages/venire-ui/src/components/bubbles/VenireMobileWorkspaceSheet.tsx`（331 行）
  - 新增 `import { normalizeSafeAreaBottom } from "../mobile/mobileDockLayout";`
  - 新增可选 prop `readonly safeAreaBottom?: number | (() => number);`（向后兼容既有调用方）
  - 新增 `safeBottom()` / `sheetMarginBottom()`，用 `marginBottom: sheetMarginBottom()` 替换硬编码 `mb-[8px]`，并更新 `maxSheetH()` / `scrollMaxH()`
  - 管理按钮与分类筛选 Chip（「全部」与各分类项）高度从 `h-[32px]` / `h-[28px]` 提升为 `min-h-[44px] h-[44px] px-[14px]`
- 新增交接（只追加）：`nsh/migration/handoffs/20261231-0905_hel-to-coordinator_v29-r237n-hel-nsh42.md`

## 三、测试执行命令、退出码与结果

### 1. 隔离 harness 8 组全量基线（`r216_hel_nsh42_tests/`）

```bash
HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo \
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
Nsh42SafeArea.test.tsx Nsh42ShellContract.test.tsx Nsh42EdgeCases.test.ts Nsh42MobileParity.test.ts \
PredictiveBackShowcase.test.tsx FreyaAuthMigration.test.tsx BackendAuthState.test.tsx FreyaSharedStore.test.tsx
```

- **退出码**：`1`
- **结果**：`61 tests: 58 passed, 3 failed (1.7s)`
- **3 处既有失败根因**（非本轮改动引起）：`siteArchetype.ts` 的 `allowsTabName()` 已收紧为 `booru` 原型仅允许 `SEARCH`（及兼容 `DISCOVER`），不含 `RECOMMEND`，导致旧版隔离测试断言失配：
  - `FreyaSharedStore.test.tsx:333`：`minimal` 工作区期望 `"discover"`，实得 `"search"`
  - `FreyaSharedStore.test.tsx:372`：`wallhaven` 工作区期望 `"recommend"`，实得 `"search"`
  - `Nsh42MobileParity.test.ts:139`：`danbooru` 工作区期望 `["recommend","search","me"]`，实得 `["search","me"]`
- 未越界修改 `siteArchetype.ts` / `freyaSharedStoreHelpers.ts`（归属 `NSH-76` 站点切换规范）。

### 2. 隔离 harness 6 组核心 NSH-42 回归复跑（改动后）

```bash
HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo \
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
Nsh42SafeArea.test.tsx Nsh42ShellContract.test.tsx Nsh42EdgeCases.test.ts \
PredictiveBackShowcase.test.tsx FreyaAuthMigration.test.tsx BackendAuthState.test.tsx
```

- **退出码**：`0`
- **结果**：**`46 tests: 46 passed, 0 failed (455ms)`**

### 3. `FreyaAndroidAuthGuide.test.tsx`（隔离 harness）

```bash
HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo \
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline \
FreyaAndroidAuthGuide.test.tsx
```

- **退出码**：`1`
- **结果**：`3 tests: 2 passed, 1 failed (223ms)`
- **阻塞原文**：`open("./FreyaAndroidAuthGuideShowcase.tsx"): cannot start a dev server: Operation not permitted (os error 1)`

## 四、截图与四联图状态

- **本轮新截图**：未产出（受上述 `cannot start a dev server: Operation not permitted (os error 1)` 限制）。
- **四联图（`compare_parity.py`）**：未产出，无 `MAE` / `Match(<=12)`（不伪造）。

## 五、剩余待办（交协调者/后续窗口）

- [ ] 由协调者或宿主环境在无写冲突窗口决定是否在 `App.tsx` 调用 `<VenireMobileWorkspaceSheet safeAreaBottom={...} />` 传入原生安全区信号。
- [ ] 更新 `r216_hel_nsh42_tests/` 中 `FreyaSharedStore.test.tsx` 与 `Nsh42MobileParity.test.ts` 的 3 处 `booru`/`minimal` 旧断言以对齐 `siteArchetype.ts`。
- [ ] 补齐 `PtiloSettingsPage.tsx` 的底部 `safeAreaBottom` 与 `height: 24/28` 外层触控热区、`fontScale` 缩放防溢出回归测试。
- [ ] 在解除 dev server 端口限制的宿主环境补采 `585×1209` 真实 NSH 截图并与 `flutter_latest/ptilo/mobile/` 产出四联图后方可评估 `VERIFIED`。
