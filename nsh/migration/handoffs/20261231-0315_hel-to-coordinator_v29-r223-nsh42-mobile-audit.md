---
id: 20261231-0315_hel-to-coordinator_v29-r223-nsh42-mobile-audit
from: hel
to: coordinator
task: NSH-42
type: audit-and-test-report
status: open
created: 2026-12-31 03:15
tag: V29-R223-HEL-NSH42
---

## 摘要

已完成 `[V29-R223-HEL-NSH42]` 的 **NSH-42 移动端适配（`585×1209` 基线）静态审计**与 **针对性单测复跑**：
- **静态审计**：覆盖 `nsh-m3@0.3.3` Expressive 浮栏、Energy 浮栏、移动端工作区面板、5 个主页面、`PtiloSettingsPage.tsx` 与 `App.tsx`（共 11 文件），核对紧凑布局、安全区、手势热区与字体缩放四维度，记录 **5 项未通过缺口**。
- **单测实跑**（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：
  - 隔离零原生依赖 harness（`nsh/migration/screenshots/r216_hel_nsh42_tests/`）8 组纯逻辑/契约单测：**61/61 通过（`exit_code: 0`，717ms）**。
  - `FreyaAndroidAuthGuide.test.tsx`：**2 passed / 1 failed（`exit_code: 1`，201ms）**，截图用例仍受沙箱限制 `cannot start a dev server: Operation not permitted (os error 1)`。
  - `nsh/workbench` 直接离线复跑 `Nsh42SafeArea.test.tsx`：**`exit_code: 1`**（`error File exists (os error 17)`）。
- **改动边界**：本轮仅新增本独立交接文件（只追加），未修改任何产品源码（`VenireMobileWorkspaceSheet.tsx`、`PtiloSettingsPage.tsx`、`App.tsx` 等近期改动/热点文件均保持只读，避免写冲突），未执行 `git commit`。
- **结论**：因缺乏新采集的 `585×1209` 真实 NSH 截图与对应 Flutter 基线四联图对比，**不宣称 `VERIFIED`**，任务卡保持 **`In Progress`**。

## 一、环境与 Zeron CLI 状态（`glow-air`）

- **已关联目录**：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
  - `Data dir: /Users/glow/.zeron`
  - `Mode: synced`
  - `Auth: signed in`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`（故本轮直接在 `glow-air` 终端执行 `nsh test` 与只读 Python 静态审计）
- **NSH 版本**：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`（`exit_code: 0`）
- **构建目标目录**：`/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`（已存在）

## 二、`585×1209` 移动端基线静态审计结果

覆盖文件与量化指标（`python3` 只读扫描）：

| 文件 | 行数 | Safe Area 引用 | 硬编码 `bottomInset`/`pb-[80..199px]` | `fontScale` 引用 | 偏小字号 (`<=11.5px`) | 偏小高度 (`<36px`) | 断点/模式 | 返回回调引用 |
|---|---:|---:|---:|---:|---|---|---|---:|
| `mobile/mobileDockLayout.ts` | 45 | 13 | 无 | 0 | 无 | 无 | — | 0 |
| `mobile/VenireEnergyFloatingDock.tsx` | 286 | 9 | 无 | 0 | 无 | 无 | — | 0 |
| `expressive/VenireFloatingDock.tsx` | 179 | 4 | 无 | 0 | 无 | 无 | `600` | 0 |
| `bubbles/VenireMobileWorkspaceSheet.tsx` | 324 | **0** | 无（但 `mb-[8px]` 硬编码） | 0 | `text-[10.5px]`, `text-[11px]`, `text-[11.5px]` | `h-[28px]`, `h-[32px]` | `600` | 2 |
| `pages/PtiloRecommendPage.tsx` | 530 | 3 | 无 | 0 | 无 | 无 | `isCompact`, `<760` | 0 |
| `pages/PtiloDiscoverPage.tsx` | 474 | 3 | 无 | 0 | 无 | 无 | `isCompact`, `<760` | 0 |
| `pages/PtiloFollowingPage.tsx` | 486 | 3 | 无 | 0 | 无 | 无 | `isCompact`, `<600` | 2 |
| `pages/PtiloLibraryPage.tsx` | 405 | 3 | 无 | 0 | 无 | 无 | `isCompact`, `<760` | 0 |
| `pages/PtiloMePage.tsx` | 592 | 3 | 无 | 0 | `fontSize: 10` | 无 | `isPhone` | 0 |
| `pages/PtiloSettingsPage.tsx` | 584 | **0** | 无 | 0 | `fontSize: 10`, `fontSize: 11` | `height: 24`, `height: 28` | `600`, `isCompact`, `<640`, `<1080` | 6 |
| `workbench/App.tsx` | 543 | 1 | 无 | 0 | 无 | 无 | `600`, `isCompact`, `<600`, `<760` | 5 |

### 四维度核对明细与未通过项

1. **紧凑布局（`585×1209`）**：
   - **通过**：`VenireEnergyFloatingDock` 胶囊 `maxWidth: 340` + `8px` 间距 + `56px` 工作区球 + `28px` 水平内边距 = `432px <= 585px`；`VenireFloatingDock`（Expressive `nsh-m3@0.3.3` `<Toolbar variant="floating">`）设置 `maxWidth: "100%"`、`paddingHorizontal: 8`。5 个主页面均在 `<600` 或 `<760` 下进入紧凑模式。
   - **观察**：断点阈值在 `<600`、`<640`、`<760` 间不完全统一，但 `585` 均落在紧凑区间内。
2. **安全区（Safe Area）**：
   - **通过**：`App.tsx` 及 5 个主页面、两套 FloatingDock 均已移除旧版 `bottomInset={20}` / `pb-[88px]`，改用 `safeAreaBottom` / `normalizeSafeAreaBottom` / `resolveMobileBottomPadding`。
   - **未通过项 #1**：`VenireMobileWorkspaceSheet.tsx` 未接入 `safeAreaBottom`，底部仅硬编码 `mb-[8px]`，在 `safeArea.bottom > 0`（如 Android 手势条 24/34px）时存在压住系统手势条风险。（因该文件 `2026-12-31` 刚被并行任务改动，本轮不直接编辑以避免写冲突。）
   - **未通过项 #2**：`PtiloSettingsPage.tsx` 内部未直接消费 `safeAreaBottom`（0 命中），需确认外部壳层或自身滚动容器底部留白在手势条场景下不遮挡末项。
3. **手势热区（Touch Targets）**：
   - **通过**：`VenireFloatingDock`（Expressive `nsh-m3@0.3.3`）项固定 `minWidth: 48, minHeight: 48, height: 48`；`VenireEnergyFloatingDock` Tab 高 `52px`、工作区切换球 `56×56px`，均达 Material 3 48dp 下限。
   - **未通过项 #3**：`VenireMobileWorkspaceSheet.tsx` 内分类筛选 Chip 为 `h-[28px]`、管理按钮为 `h-[32px]`，低于 44/48px 移动端触控热区标准。
   - **未通过项 #4**：`PtiloSettingsPage.tsx` 存在 `height: 24`、`height: 28` 元素，需核查其外层可点击容器是否已扩充至 >=44/48px。
4. **字体缩放（`fontScale`）**：
   - **未通过项 #5**：11 个审计文件中 `fontScale` / `minimumFontScale` / `setFontScale` 命中数均为 `0`（全 `venire-ui/src` 仅 `components/detail/ptilo_danmaku_overlay.tsx` 显式消费 `fontScale`）；同时 `VenireMobileWorkspaceSheet.tsx`（`10.5px`/`11px`/`11.5px`）、`PtiloMePage.tsx`（`10px`）、`PtiloSettingsPage.tsx`（`10px`/`11px`）存在偏小字号，缺乏 `fontScale > 1.0` 溢出与最小可读性回归测试。

## 三、测试执行命令、退出码与结果

### 1. 隔离零原生依赖 harness（8 组纯逻辑/契约单测）

- **工作目录**：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r216_hel_nsh42_tests`
- **命令**：
  ```bash
  HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh42SafeArea.test.tsx Nsh42ShellContract.test.tsx Nsh42EdgeCases.test.ts Nsh42MobileParity.test.ts PredictiveBackShowcase.test.tsx FreyaAuthMigration.test.tsx BackendAuthState.test.tsx FreyaSharedStore.test.tsx
  ```
- **退出码**：`0`
- **结果**：**`61 tests: 61 passed, 0 failed (717ms)`**
  - `BackendAuthState.test.tsx`：5 passed / 0 failed
  - `FreyaAuthMigration.test.tsx`：9 passed / 0 failed
  - `FreyaSharedStore.test.tsx`：7 passed / 0 failed
  - `Nsh42EdgeCases.test.ts`：6 passed / 0 failed
  - `Nsh42MobileParity.test.ts`：8 passed / 0 failed
  - `Nsh42SafeArea.test.tsx`：8 passed / 0 failed
  - `Nsh42ShellContract.test.tsx`：11 passed / 0 failed
  - `PredictiveBackShowcase.test.tsx`：7 passed / 0 failed

### 2. `FreyaAndroidAuthGuide.test.tsx`（隔离 harness）

- **命令**：
  ```bash
  HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FreyaAndroidAuthGuide.test.tsx
  ```
- **退出码**：`1`
- **结果**：**`3 tests: 2 passed, 1 failed (201ms)`**
  - 失败用例：`NSH-42 R54: FreyaAndroidAuthGuideShowcase Desktop & Mobile UI parity, redaction, and screenshots`
  - 错误原文：`open("./FreyaAndroidAuthGuideShowcase.tsx"): cannot start a dev server: Operation not permitted (os error 1)`

### 3. `nsh/workbench` 直接离线复跑

- **工作目录**：`/Users/glow/Base/Code/Freya/Venire/nsh/workbench`
- **命令**：
  ```bash
  HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh42SafeArea.test.tsx
  ```
- **退出码**：`1`
- **错误原文**：`error File exists (os error 17)`

## 四、截图与四联图状态

- **本轮新截图**：未产出（受沙箱禁止 dev server 端口绑定限制，`open()` 报错 `Operation not permitted (os error 1)`）。
- **四联图（`compare_parity.py`）**：未产出，无本轮 `MAE` / `Match(<=12)` 数值（严格不伪造）。
- **既有移动端 Flutter 基线目录**：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/`（73 张真实应用 `585×1209` 截图就绪，可供宿主机解除 dev server 限制后对齐）。

## 五、后续建议

- [ ] 无写冲突窗口下，为 `VenireMobileWorkspaceSheet.tsx` 补齐 `safeAreaBottom` 注入并将分类 Chip / 管理按钮触控高度提升至 `>=44/48px`。
- [ ] 为 `PtiloSettingsPage.tsx` 核查底部 `safeAreaBottom` 避让与 `height: 24/28` 控件外层触控热区。
- [ ] 为 `585×1209` 移动端关键组件与页面补充 `fontScale`（如 `1.0 / 1.3 / 1.5`）布局防溢出单测。
- [ ] 宿主机解除本地端口/XPC 限制后重跑 `FreyaAndroidAuthGuide.test.tsx` 并按 `585×1209` 生成真实 NSH 截图与 Flutter 基线四联图。
- [ ] 排查 `nsh/workbench` 直接执行 `nsh test` 的 `os error 17` 及前序记录的离线 `Wulfperl.git` 依赖缺失问题。

## 变更/交接文件

- 新增（只追加）：`nsh/migration/handoffs/20261231-0315_hel-to-coordinator_v29-r223-nsh42-mobile-audit.md`
- 未修改任何源码文件，未执行 `git commit`。
