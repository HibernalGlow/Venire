# NSH-54 R234 — Quick Review Control Dial `config` Passthrough & Verification Handoff

- **Task**: `V29-R234-HEL-NSH54`
- **Card**: `backlog/tasks/nsh-54 - 回顾功能-Quick-Review-完整功能复原-含可自定义轮盘操作.md`
- **Related Slice**: `backlog/tasks/nsh-71 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md`
- **Predecessors**:
  - `nsh/migration/handoffs/20261230-r213f_hel-nsh54-quickreview.md`
  - `nsh/migration/handoffs/20261229-r79_hel-nsh71b-qr-test.md`
  - `nsh/migration/handoffs/20261229-r78_hel-nsh54-qr-dial.md`
  - `nsh/migration/handoffs/20261229-r74_neon-nsh71b-qr-impl.md`
- **Date**: `2026-12-31`
- **Status**: `PARTIAL`（补齐 `PtiloQuickReviewPageAdapter` / `PtiloScopedQuickReviewAdapter` 的轮盘 `config` 透传缺口，12/12 轮盘与配置单测实跑通过；因当前会话 `nsh-macos-host` 受 `com.apple.hiservices-xpcservice` 失效阻塞、`nsh/workbench` 存在 `os error 17` 锁/已存在文件冲突、且 `cargo` 未在沙箱 PATH 中暴露，未能生成新 NSH 截图与 `compare_parity.py` 四联图，按证据门禁不标 `VERIFIED`）

## 1. 本轮代码改动（补齐 R78 / R79 记录的上游透传缺口）

仅修改 **`nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx`**（5 行新增，共 `535` 行 `<= 1000`）：

1. 从 `./ptilo_quick_review_models` 引入 `type PtiloQuickReviewControlConfig`。
2. 在 `PtiloQuickReviewPageAdapterProps` 新增可选 `readonly config?: () => PtiloQuickReviewControlConfig | undefined;`，并在 `<PtiloQuickReviewControlDialAdapter ... />` 透传 `config={props.config}`。
3. 在 `PtiloScopedQuickReviewProps` 新增可选 `readonly config?: () => PtiloQuickReviewControlConfig | undefined;`，并在内部 `<PtiloQuickReviewPageAdapter ... />` 透传 `config={props.config}`。

未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`.nsh/` 或 `done_queue.jsonl`；未执行 `git commit`。

## 2. 行数与边界核对

| 文件 | 行数 | 规范上限 |
| --- | --- | --- |
| `nsh/workbench/App.tsx` | `555` | `<= 600` |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx` | `535` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter.tsx` | `507` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx` | `725` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts` | `690` | `<= 1000` |

## 3. 实跑命令、退出码与结果

| # | 命令 | 目录 | 退出码 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Data dir: /Users/glow/.zeron`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 2 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target ... nsh test --target macos --offline QuickReviewDial.test.tsx` | `nsh/migration/screenshots/group_nsh54_quickreview_r213f` | `0` | **12 / 12 PASSED**（`56ms`，覆盖 `~/.freya/` schema、legacy aliases/clamping、`auto` placement、1..8 扇叶角度/增删/重排/显隐、快捷键与可用性门控、灵敏度预设、隐藏记忆、与 `vendor/ptilo` 枚举一致、`resolveQuickReviewDialLayout`） |
| 3 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target ... nsh test --target macos --offline QuickReviewDial.test.tsx QuickReviewDialAlignment.test.ts PtiloQuickReviewDeadButtons.test.tsx` | `nsh/workbench` | `1` | `error File exists (os error 17)`（`nsh/workbench/.nsh` 并发/既有文件冲突，未修改 `.nsh/`） |
| 4 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target ... nsh test --target macos --offline QuickReviewParity.test.tsx`（无本地环回权限） | `nsh/migration/screenshots/group_nsh54_quickreview_r213f` | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| 5 | 同上（启用本地环回权限） | `nsh/migration/screenshots/group_nsh54_quickreview_r213f` | `9`（超时终止） | `open("./QuickReviewHarness.tsx"): the host did not connect in 60 s: Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| 6 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target ... cargo test --manifest-path core/venire_state_core/Cargo.toml --offline` | `Venire` | `127` | `/bin/sh: line 2: cargo: command not found` |

## 4. 截图、四联图与宿主机剩余步骤

- **Flutter 基准原图（已确认存在）**：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png`
- **NSH 渲染原图 / 四联图（`MAE` / `Match(<=12)`）**：本轮 `nsh/migration/screenshots/group_nsh54_quickreview_r213f/nsh/` 与 `compare/` 仍为空，**无实测值**。
- **待完整 macOS WindowServer / 工具链会话执行**：
  1. `cd /Users/glow/Base/Code/Freya/Venire && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline`
  2. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline QuickReviewDial.test.tsx QuickReviewDialAlignment.test.ts PtiloQuickReviewDeadButtons.test.tsx`
  3. `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_nsh54_quickreview_r213f && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline QuickReviewParity.test.tsx`
  4. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/nsh/quickreview_desktop_dark.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/compare/desktop_4panel.png "NSH-54 QuickReview Desktop"`
  5. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/nsh/quickreview_mobile_dark.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/compare/mobile_4panel.png "NSH-54 QuickReview Mobile"`
