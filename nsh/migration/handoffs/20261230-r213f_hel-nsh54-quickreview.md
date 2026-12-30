# NSH-54 R213F — Quick Review & Control Dial Verification Handoff

- **Task**: `backlog/tasks/nsh-54 - 回顾功能-Quick-Review-完整功能复原-含可自定义轮盘操作.md`
- **Round**: `V29-R213F-HEL-NSH54-QUICKREVIEW`
- **Date**: `2026-12-30`
- **Status**: `PARTIAL`（12/12 轮盘与配置单测实跑通过；因当前会话 `nsh-macos-host` 受限于 `com.apple.hiservices-xpcservice` 且 Zeron IPC/MCP 不可用，未能生成新 NSH 截图与 `compare_parity.py` 四联图，按证据门禁不标 `VERIFIED`）

## 1. 源码与边界核查（只读未越界）

- 已核对 `AGENTS.md`、`.agents/skills/venire-dev/SKILL.md`、`.agents/skills/flutter-to-nsh-migration/SKILL.md` 与前序回执 `nsh/migration/handoffs/20261228-r51_nsh54-review-dial.md`。
- 行数检查（均符合 `App.tsx <= 600`、自有文件 `<= 1000`）：
  - `nsh/workbench/App.tsx`: `496` 行
  - `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx`: `482` 行
  - `nsh/workbench/QuickReviewDial.test.tsx`: `430` 行
  - `nsh/packages/venire-ui/src/components/quick_review/*`: `131`–`725` 行（最大 `ptilo_quick_review_control_dial.tsx` `725` 行）
- 占位符扫描：`grep` 检出 `TODO`/`FIXME`/`placeholder`/`stub`/`empty shell`/`mock` **0 处**。
- 颜色 Token 核查：`nsh/workbench/.nsh/types/nsh-m3.d.ts` 确认 `containerColor?: ColorRole | null` 与 `contentColor?: ColorRole | null` 接收 M3 `ColorRole` 枚举名；`ptilo_quick_review_control_dial.tsx`、`ptilo_quick_review_page.tsx` 等组件均按 `ColorRole` 或 `scheme().*` 传值。
- 真实图片渲染：`ptilo_quick_review_page.tsx` 使用 `<Image src={art.previewUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} />`，`PtiloQuickReviewShellPage.tsx` 通过 `resolveArtworkCover()` 解析封面 URL。
- 未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`；未执行 `git add` / `git commit`。

## 2. 独立 Harness 与新增文件

- 独立零依赖截图 harness：`nsh/migration/screenshots/group_nsh54_quickreview_r213f/`（复用 `group_recommend_shell_real` shim 模板，不改并行工作目录）：
  - `nsh.json`, `App.tsx`, `QuickReviewHarness.tsx`, `QuickReviewMobile.tsx`, `QuickReviewViews.tsx`, `QuickReviewParity.test.tsx`, `QuickReviewDial.test.tsx`, `nsh-m3.shim.tsx`（补齐 `Dialog`、`TextField`、`Button` props）、`nsh-m3-icons.shim.ts`, `venire-ptilo-native.mock.ts`, `assets/`
- Flutter 基准 PNG 已确认存在：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png`（`1920x1209`，`1,105,445` bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png`（`585x1209`，`725,291` bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/{settings-quickReview,settings-stackReview}.png`

## 3. 实跑命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）
2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → exit `0`（`nsh 0.11.1 (9b9260c)`）
3. `nsh check --offline`（in `nsh/workbench`）→ `error File exists (os error 17)`（并发 `.nsh/rust-describe` 锁/已存在文件冲突，未修改 `.nsh/`）
4. `zeron tool call run_command --stdin` → exit `1`（`Error: could not read ZERON_RUN_FILE ... No such file or directory (os error 2)`）
5. `custom_local_mcp__zeron:run_command` → `CLIENT_TIMEOUT`
6. `nsh test --offline --target macos QuickReviewDial.test.tsx QuickReviewParity.test.tsx`（in `nsh/migration/screenshots/group_nsh54_quickreview_r213f`，`HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1`）：
   - **`QuickReviewDial.test.tsx`：12 / 12 PASSED**（`parseQuickReviewControlConfig`, legacy aliases & clamping, `auto` placement, `computeQuickReviewDialInwardAngles`, dynamic radial slots 1..8 add/remove/reorder/bind/hide-show, keyboard shortcut & availability gating, canonical storage keys & presentation fallback, sensitivity presets & tuning, hidden slot memory, `~/.freya/` exact key schema, `vendor/ptilo` enum parity, `resolveQuickReviewDialLayout`）
   - **`QuickReviewParity.test.tsx`：BLOCKED / FAILED**（`open("./QuickReviewHarness.tsx"): the host did not connect in 60 s: Connection Invalid error for service com.apple.hiservices-xpcservice.`），已手动终止进程（exit `9`）避免挂起。

## 4. 剩余风险与宿主机后续步骤

- 当前未生成 NSH 渲染原图与 `compare_parity.py` 四联图（`MAE` / `Match(<=12)` 暂无实测值）。
- 在具备完整 macOS WindowServer / `hiservices-xpcservice` 会话的终端执行：
  1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_nsh54_quickreview_r213f && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos QuickReviewParity.test.tsx`
  2. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/nsh/quickreview_desktop_dark.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/compare/desktop_4panel.png "NSH-54 QuickReview Desktop"`
  3. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/nsh/quickreview_mobile_dark.png nsh/migration/screenshots/group_nsh54_quickreview_r213f/compare/mobile_4panel.png "NSH-54 QuickReview Mobile"`
