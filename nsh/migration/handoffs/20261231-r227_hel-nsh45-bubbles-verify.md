# 【V29-R227-HEL-NSH45】`NSH-45` 工作区气泡后端化迁移实跑验证与边界复核

- **Task**: `NSH-45`（工作区气泡后端化迁移：`venire_bubbles_core` 驱动 NSH 气泡 UI 并兼容 Flutter）
- **Card**: `backlog/tasks/nsh-45 - 工作区气泡后端化迁移-venire_bubbles_core-驱动-NSH-气泡-UI-并兼容-Flutter.md`（status: `To Do`，dependencies: `NSH-43`、`NSH-44`，priority: `medium`）
- **From**: `worker (r227-hel)`
- **To**: `coordinator`
- **Date**: `2026-12-31`
- **Status**: `PARTIAL`（**不标为 `VERIFIED`**：Rust 单测与动效测试已通过，`BubblesFacadeContract.test.ts` 与 `BubblesShowcase.test.tsx` 存在断言失败与沙箱端口限制，四联图 `Match(<=12)=93.0% < 95%`，且 `appBubblesController.ts` 尚未切流至 `venire-bubbles-nshm`）
- **Constraints Check**:
  - 仅新增本独立 handoff 与独立四联图产物 `nsh/migration/screenshots/parity_r227_nsh45/bubbles_dark_4panel.png`。
  - 未修改任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/nsh.json`）。
  - 未修改系统设置、未重启应用、未打开新标签、未执行 `git commit`。
  - 所有 Cargo / NSH 命令均显式使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。

## 1. 架构与 ADR-0028 边界核对

- **任务卡与依赖**：`NSH-45` 依赖 `NSH-43`、`NSH-44`，要求 `BubbleState` / 状态机 / 回退栈 / LRU 休眠 / 保留策略 / 持久化 / 手机端位置裁决留在纯 Rust `core/venire_bubbles_core`，动画与命中测试留在 NSH，老版 Flutter `flutter/packages/venire_workspace_bubbles` 兼容保持不变。
- **核心边界门禁**：`python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` 实跑退出码 `0`，确认 `16` 个 `core/` crate 均满足零 FRB 污染红线。
- **Facade 层现状**：`nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml` 以 `default-features = false` 依赖 `core/venire_bubbles_core`，通过 `BubblesFacade` 暴露 `engine_create` / `engine_dispose` / `engine_dispatch` / `engine_snapshot` / `resolve_placement` / `estimate_bytes`（共 6 个导出），复用 `venire_bubbles_core::ffi` 既有 JSON 契约。
- **Flutter 兼容层核对**：`flutter/packages/venire_workspace_bubbles`（`bubble_controller.dart`、`rust_bubble_ffi_native.dart`、`workspace_retention_policy.dart`、`rust/frb_generated.dart`）共 14 处引用 `venire_bubbles_core`，通过 FRB feature 保持向后兼容，未被破坏。

## 2. 本轮实跑命令、退出码与证据

- **Zeron 状态检查**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`；故本轮通过已关联目录的本地终端在 `glow-air` 直接执行）。
- **Rust 单测（stable-aarch64-apple-darwin）**：
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_bubbles_core/Cargo.toml` → 退出码 **`0`**，**`11 passed; 0 failed`**（0.00s）。
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml` → 退出码 **`0`**，**`2 passed; 0 failed`**（0.00s）。
- **边界校验**：
  - `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` → 退出码 **`0`**，`PASS: NSH-43 boundary contract verified across 16 core/ crates`。
- **NSH 测试（nightly-aarch64-apple-darwin + `build/nsh/nsh-latest/bin/nsh test --target macos --offline`）**：
  - `VenireBubbleInlineEntryMotion.test.tsx` → 退出码 **`0`**，**`4 passed, 0 failed`**（macOS dev host 构建完成）。
  - `BubblesFacadeContract.test.ts` → 退出码 **`1`**，**`3 passed, 1 failed`**：
    - 失败点：`BubblesFacadeContract.test.ts:832:57`（`expected true to be false`），原因：`appBubblesController.ts` 已导出 `trimUnderMemoryPressure`，旧测试仍断言 `keys.includes("trimUnderMemoryPressure") === false`。
  - `BubblesShowcase.test.tsx` → 退出码 **`1`**，**`11 passed, 4 failed`**：
    - 3 项因沙箱端口绑定限制失败：`open("./BubblesShowcase.tsx"): cannot start a dev server: Operation not permitted (os error 1)`。
    - 1 项真实断言失败：`BubblesShowcase.test.tsx:419:39`（`expected "#F2F3F5" not to be "#F2F3F5"`），即 `energyDark.primary` 与 `calmDark.primary` 同为 `#F2F3F5`。
  - `src/appBubblesController.test.ts` → 退出码 **`1`**，构建失败：`src/ptiloBackend.ts` 提示 `venire-ptilo-native is not linked for this target`（`nsh.json` 依赖 target 配置限制，未改动共享热点文件）。
- **四联图对比（`compare_parity.py`）**：
  - 命令：`/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_dark.png nsh/migration/screenshots/parity_r227_nsh45/bubbles_dark_4panel.png "NSH-45 Bubbles Dark (r227)"`
  - 退出码：**`0`**
  - 原图 Flutter：`nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png`
  - 原图 NSH：`nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_nsh_crop_dark.png`
  - 四联图输出：`nsh/migration/screenshots/parity_r227_nsh45/bubbles_dark_4panel.png`
  - 指标：**`MAE=8.79`**，**`Match(<=12)=93.0%`**（低于 `95.0%` 门禁，且仅基于既有 `2026-12-27` 桌面深色裁剪基线，缺最新同时间移动端与亮色双端截图）。

## 3. 剩余工作与阻塞项（交由 `coordinator` / 下轮跟进）

1. **共享配置注册**：由 `coordinator` 评估在 `nsh/workbench/nsh.json` 中注册 `venire-bubbles-nshm` 及处理 `venire-ptilo-native` 的 test target alias。
2. **`appBubblesController.ts` 切流**：将 `appBubblesController.ts` 接入 `BubblesFacade`（补齐 `openArtist` / `openLocalDetail` / `navigateBackInWorkspace` / `setBarState("stashed")`），消除 `stashed -> collapsed` 降级与 TS/Rust 双重状态机。
3. **测试断言对齐**：更新 `BubblesFacadeContract.test.ts:832` 中已实现的 `trimUnderMemoryPressure` 断言；核查 `BubblesShowcase.test.tsx:419` 中 `energyDark.primary` 与 `calmDark.primary` 同值（`#F2F3F5`）是否为预期主题调整。
4. **双端最新截图补齐**：在允许启动 dev server 的宿主环境重跑 `BubblesShowcase.test.tsx` 的 3 项 UI 用例，并补齐桌面/移动端、亮色/暗色同时间真实 Flutter vs NSH 四联图，全部达成 `Match(<=12) >= 95%` 后再标记 `VERIFIED`。
