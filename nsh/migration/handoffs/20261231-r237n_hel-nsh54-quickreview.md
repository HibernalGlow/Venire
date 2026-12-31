# NSH-54 R237N — Quick Review `open_emoji_reaction` Closure & Verification Handoff

- **Task**: `V29-R237N-HEL-NSH-54`
- **Card**: `backlog/tasks/nsh-54 - 回顾功能-Quick-Review-完整功能复原-含可自定义轮盘操作.md`
- **Predecessors**:
  - `nsh/migration/handoffs/20261231-r234_hel-nsh54-quickreview.md`
  - `nsh/migration/handoffs/20261230-r213f_hel-nsh54-quickreview.md`
- **Date**: `2026-12-31`
- **Status**: `PARTIAL`（补齐 `open_emoji_reaction` 轮盘动作回调透传缺口，12/12 轮盘与配置单测实跑通过；因当前会话 `nsh-macos-host` 受 `com.apple.hiservices-xpcservice` 失效阻塞，未能生成新 NSH 渲染原图与 `compare_parity.py` 四联图，按证据门禁不标 `VERIFIED`）

## 1. Flutter vs NSH 差异核对与本轮增量改动

核对 `vendor/ptilo`（`HEAD 27bc6bf9c`, `2026-12-26 13:16:31 +0800`）与 `nsh/packages/venire-ui/src/components/quick_review/`：

- `ptilo_quick_review_page_actions.dart:309-310` 中 `QuickReviewDialAction.openEmojiReaction` 调用 `_openReactionWheelForActiveWork()`，对当前活动作品弹出评价轮盘。
- `PtiloQuickReviewPageAdapter.tsx` 原先在 `dispatchDialAction` 中将 `case "open_emoji_reaction":` 直接静默丢弃（`break`），且 `PtiloQuickReviewPageAdapterProps` 与 `PtiloScopedQuickReviewProps` 均未暴露回调。

本轮仅修改 **`nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx`**（`git diff --stat`: `1 file changed, 9 insertions(+), 1 deletion(-)`）：

1. 在 `PtiloQuickReviewPageAdapterProps` 新增可选 `readonly onOpenEmojiReaction?: (artwork: PtiloQuickReviewArtworkItem | undefined) => void;`。
2. 在 `dispatchDialAction` 的 `case "open_emoji_reaction":` 按当前 `stackIndex()` 夹取活动作品并触发 `props.onOpenEmojiReaction?.(...)`。
3. 在 `PtiloScopedQuickReviewProps` 新增可选 `readonly onOpenEmojiReaction?: (artwork: PtiloQuickReviewArtworkItem | undefined) => void;` 并透传至内部 `<PtiloQuickReviewPageAdapter />`。

未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`.nsh/` 或并行站点任务目录；未执行 `git commit`。

## 2. 行数与规范核对

| 文件 | 行数 | 规范上限 |
| --- | --- | --- |
| `nsh/workbench/App.tsx` | `555` | `<= 600` |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx` | `543` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter.tsx` | `507` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewStageAdapter.tsx` | `471` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx` | `725` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts` | `690` | `<= 1000` |

## 3. 实跑命令、退出码与结果

| # | 命令 | 目录 | 退出码 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 2 | `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline QuickReviewDial.test.tsx` | `nsh/migration/screenshots/group_nsh54_quickreview_r213f` | `0` | **12 / 12 passed**（修改后复跑 `85ms`） |
| 3 | `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline QuickReviewDial.test.tsx QuickReviewDialAlignment.test.ts PtiloQuickReviewDeadButtons.test.tsx` | `nsh/workbench` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（沙箱 PATH 无 `cargo`） |
| 4 | `ls -la /Users/glow/.cargo/bin/cargo && ... cargo test --manifest-path core/venire_state_core/Cargo.toml --offline` | `Venire` | `1` | `/Users/glow/.cargo/bin/cargo: No such file or directory` |
| 5 | `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline QuickReviewParity.test.tsx`（启用本地环回权限） | `nsh/migration/screenshots/group_nsh54_quickreview_r213f` | `9`（超时终止） | `open("./QuickReviewHarness.tsx"): the host did not connect in 60 s: Connection Invalid error for service com.apple.hiservices-xpcservice.` |

## 4. 基准原图、四联图与剩余步骤

- **Flutter 基准原图（已确认存在）**：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png`（`1,105,445` bytes，`2026-12-27 18:18`）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png`（`725,291` bytes，`2026-12-27 18:18`）
- **NSH 渲染原图 / 四联图（`MAE` / `Match(<=12)`）**：`nsh/migration/screenshots/group_nsh54_quickreview_r213f/nsh/` 与 `compare/` 仍为空，**无实测值**，不宣称 `VERIFIED`。
- **待具备完整 WindowServer 与 Cargo 工具链的宿主机终端执行**：
  1. `cd /Users/glow/Base/Code/Freya/Venire && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline`
  2. `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline QuickReviewDial.test.tsx QuickReviewDialAlignment.test.ts PtiloQuickReviewDeadButtons.test.tsx`
  3. `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_nsh54_quickreview_r213f && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline QuickReviewParity.test.tsx`
  4. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/nsh/quickreview_desktop_dark.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/compare/desktop_4panel.png "NSH-54 QuickReview Desktop"`
  5. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/nsh/quickreview_mobile_dark.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/compare/mobile_4panel.png "NSH-54 QuickReview Mobile"`
