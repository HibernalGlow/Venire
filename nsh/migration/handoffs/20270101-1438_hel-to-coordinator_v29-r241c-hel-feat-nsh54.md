# NSH-54 R241C — Quick Review 核验、隔离 Harness 修复与 Paseo 实跑交接

- **Task**: `[V29-R241C-HEL-FEAT-NSH54]`
- **Card**: `backlog/tasks/nsh-54 - 回顾功能-Quick-Review-完整功能复原-含可自定义轮盘操作.md`
- **Predecessors**:
  - `nsh/migration/handoffs/20261231-r237n_hel-nsh54-quickreview.md`
  - `nsh/migration/handoffs/20261231-r234_hel-nsh54-quickreview.md`
- **Date**: `2027-01-01` (local `glow-air`, `12Gi` disk available on `/System/Volumes/Data`, `98%`)
- **Status**: `PARTIAL`（Rust Core 契约单测 **8/8 PASS**、轮盘与配置单测 **12/12 PASS**、隔离 harness 编译与导入零报错；因 macOS `nsh-macos-host` 在 Paseo 终端同样返回 `the window is not on screen` 且 `texts()` 为空，未能生成真实 NSH 渲染原图与 `compare_parity.py` 四联图，按证据门禁**不标 `VERIFIED`**）

## 1. 执行通道与隔离边界

- `df -h / /Users/glow`: 可用 `12Gi`（`420Gi / 460Gi`, `98%`），未触发 `<1Gi` `no space left on device`。
- `zeron status`: `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`，`Mode: synced`。
- `zeron tool call run_command --stdin`: 返回 `HTTP 403: bearer token belongs to a different agent process`（退出码 `1`）。
- 按 `user:paseo-cli` 与验证不可逃避规范，在 Paseo `Venire` 项目下新建独立可见会话 **`NSH-54 QuickReview R241C`** 与终端 **`nsh54-verify`** 完成全部实跑验证。
- 未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、`group_nsh54_quickreview_r213f/` 或原生 Telegram 会话；未执行 `git commit`。

## 2. 本轮新增隔离 Harness 修复（`nsh/migration/screenshots/r241c_hel_nsh54_quickreview/`）

基于 `group_nsh54_quickreview_r213f/` 复制建立本轮独立目录，逐项清零编译与导入报错：

1. `nsh-m3-icons.shim.ts`：补齐 `EXPLORE`、`PERSON`、`ARROW_DOWNWARD`、`ARROW_UPWARD`、`CHECK_CIRCLE`、`MOOD`、`ARROW_FORWARD`、`GRID_VIEW`、`RADIO_BUTTON_UNCHECKED`、`KEYBOARD_ARROW_DOWN`、`KEYBOARD_ARROW_UP`。
2. `nsh-m3.shim.tsx`：补齐 `LoadingIndicator`、`BottomSheet`、`Carousel`、`CarouselItem`。
3. `venire-ptilo-native.mock.ts`：补齐 `PtiloDownloadFacade`。
4. 新增 `venire-reader.mock.ts`、`venire-state-nshm.mock.ts`，并在 `nsh.json` 的 `resolve.alias` 注册映射。
5. `QuickReviewHarness.tsx`：`createMemoryStore` 补齐 `isDark`、`numberValue`、`cardDensityConfig`，并向 `PtiloQuickReviewShellPage` 传入 `isDark={() => appearance() === "dark"}`。
6. `QuickReviewParity.test.tsx`：补充 400ms settle 与 `DESKTOP_TEXTS` / `DESKTOP_ERRORS` / `MOBILE_TEXTS` 诊断日志。

（临时排查文件 `Smoke.tsx` / `Smoke.test.tsx` 已于排查后删除。）

## 3. 实跑命令、退出码与结果

| # | 执行通道 | 命令 | 目录 | 退出码 | 实测结果 |
| --- | --- | --- | --- | --- | --- |
| 1 | Local | `df -h / /Users/glow && /Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `12Gi` 可用；Zeron `Engine: running (pid 69143)`，`IPC: 127.0.0.1:27654` |
| 2 | Local | `zeron tool call run_command --stdin` | `Venire` | `1` | `Error: HTTP 403: bearer token belongs to a different agent process` |
| 3 | Paseo (`nsh54-verify`) | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test quick_review_zero_rpc_contract_tests` | `Venire` | `0` | **8 passed; 0 failed** (`0.02s`) |
| 4 | Paseo (`nsh54-verify`) | `CARGO_TARGET_DIR=.../nsh/workbench/target .../build/nsh/nsh-latest/bin/nsh test --target macos --offline QuickReviewDial.test.tsx QuickReviewParity.test.tsx` | `r241c_hel_nsh54_quickreview` | `1` | `QuickReviewDial.test.tsx`: **12/12 passed**；`QuickReviewParity.test.tsx`: desktop `expected [] to contain "瀑布流"`，mobile `the window is not on screen` |
| 5 | Paseo (`nsh54-verify`) | `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline QuickReviewParity.test.tsx`（含 400ms wait） | `r241c_hel_nsh54_quickreview` | `1` | `DESKTOP_TEXTS: []`, `DESKTOP_ERRORS: []`, `MOBILE_TEXTS: []`，均报 `the window is not on screen` |
| 6 | Paseo (`nsh54-verify`) | `/Users/glow/.nsh/bin/nsh test --target macos --offline -v Smoke.test.tsx`（最小 `<Text>SMOKE_OK</Text>`） | `r241c_hel_nsh54_quickreview` | `1` | `info platform_macos::dev loading build 1` → `SMOKE_TEXTS: []` → `the window is not on screen` |
| 7 | Paseo (`nsh54-verify`) | `/Users/glow/.nsh/bin/nsh test --target macos --headless --offline QuickReviewParity.test.tsx` | `r241c_hel_nsh54_quickreview` | `1` | `DESKTOP_TEXTS: []`, `MOBILE_TEXTS: []`，均报 `the window is not on screen` |

## 4. 文件行数检查

| 文件 | 行数 | 备注 |
| --- | --- | --- |
| `nsh/workbench/App.tsx` | `711` | **超过 `AGENTS.md` `<= 600` 行上限**（本轮未触碰，由 `coordinator` 统筹） |
| `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx` | `971` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx` | `543` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter.tsx` | `507` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewStageAdapter.tsx` | `471` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx` | `890` | `<= 1000` |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts` | `690` | `<= 1000` |

## 5. 基准原图、四联图与具体阻塞路径

- **Flutter 基准原图（已确认存在）**：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png`（`1,105,445` bytes，`Dec 27 18:18`）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png`（`725,291` bytes，`Dec 27 18:18`）
- **NSH 渲染原图 / 四联图（`MAE` / `Match(<=12)`）**：
  - `nsh/migration/screenshots/r241c_hel_nsh54_quickreview/nsh/`：**空**（因 `nsh-macos-host` 在 Paseo 下均报 `the window is not on screen`）
  - `nsh/migration/screenshots/r241c_hel_nsh54_quickreview/compare/`：**空**（无实测 `MAE` / `Match(<=12)`，不标 `VERIFIED`）
- **具体阻塞与恢复命令**：
  - 阻塞点：`nsh-macos-host` 在 `glow-air` 当前 GUI 会话中（无论是 `build/nsh/nsh-latest/bin/nsh` 还是 `/Users/glow/.nsh/bin/nsh`，无论是否加 `--headless`）加载构建后均返回 `the window is not on screen`（连最小 `<Text>SMOKE_OK</Text>` 亦然）。
  - 待桌面会话恢复可呈现窗口状态后，直接运行（无需再修 shim）：
    1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r241c_hel_nsh54_quickreview && export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target && /Users/glow/.nsh/bin/nsh test --target macos --offline QuickReviewParity.test.tsx`
    2. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png nsh/migration/screenshots/r241c_hel_nsh54_quickreview/nsh/quickreview_desktop_dark.png nsh/migration/screenshots/r241c_hel_nsh54_quickreview/compare/desktop_4panel.png "NSH-54 QuickReview Desktop"`
    3. `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png nsh/migration/screenshots/r241c_hel_nsh54_quickreview/nsh/quickreview_mobile_dark.png nsh/migration/screenshots/r241c_hel_nsh54_quickreview/compare/mobile_4panel.png "NSH-54 QuickReview Mobile"`
