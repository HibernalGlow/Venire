---
id: 20270101-1348_hel-to-coordinator_v29-r240v-hel-feat-crux-113
from: group-hel
to: coordinator
task: NSH-113
type: handoff
status: open
created: 2027-01-01 13:48
---

# Handoff: [V29-R240V-HEL-FEAT-CRUX-113]

- **From**: `group-hel`
- **To**: `coordinator`
- **Task**: `NSH-113`（Crux 阅读器会话域：单书偏好、跨书导航、自动裁边与 AI 增强/视频编排状态纳管）
- **Status**: `PARTIAL_VERIFIED`（Rust Core + NSHM Facade + TS Bridge 单测全绿；双端截图四联图因沙箱 `com.apple.hiservices-xpcservice` XPC 拒绝连接与 `~/.nsh/bin/nsh` 缺 runtime 阻塞，**不得标为 `VERIFIED`**）
- **Disk Check (`df -h`)**: `/System/Volumes/Data` 可用 `25Gi`（容量 `95%`），未触发 `no space left on device`。

## Changed Files（未触碰共享热点文件）

1. `core/venire_state_core/src/domain/rossi_reader_session.rs`
   - 在 `ComicReadPreferenceOverride` 补齐缺失字段 `trim_threshold: Option<u8>` 与 `ocr_display_mode: Option<String>`，并在 `GlobalReadPreference::resolve_with()` 中落实覆写与全局回退。
   - 新增单测 `full_override_quick_read_video_and_enhancement_epoch`，覆盖：全量 10 项单书偏好覆写与 `None` 回退、`evaluate_super_resolution_condition`（`SkipDisabled` / `SkipGainTooSmall` / `SkipAnimated` / `Run` / `SkipExceedsOutputBudget`）、`resolve_quick_read`、`prev_book_key` / `next_book_key` 推导、`SetEnhancementPageStatus` epoch 隔离、`ToggleOriginalCompare` 与 `TurnPage` 翻页停播视频。
2. `nsh/workbench/src/rossiCruxBridge.ts`
   - 新增 `buildGlobalReadPreference()` 消除 `hydrateRossiReaderGlobalPreference()` 的硬编码默认值（映射 `doublePageLeadingBlank` / `autoTrimPageMargins` / `trimThreshold` / `upscaleAutoEnabled` / `srModel` / `colorizeEnabled` / `translateAutoPage` / `ocrDisplayMode`）。
   - 修复 `mergeRossiReaderPreferences()`，将 `doublePageLeadingBlank`、`autoTrimPageMargins`、`upscaleAutoEnabled`、`translateAutoPage` 一并回写至生效偏好。
   - 补齐并导出此前零接线的 5 个 Crux 事件与 2 个无状态查询辅助函数：`toBookPreferenceOverride`、`setRossiBookPreferenceOverride`、`setRossiOcrPageStatus`、`setRossiEnhancementPageStatus`、`toggleRossiOriginalCompare`、`updateRossiVideoState`、`evalRossiSuperResolutionCondition`、`resolveRossiQuickRead`。
3. `nsh/workbench/src/PtiloReaderHost.tsx`
   - `PtiloReaderHostProps` 新增可选 `shelfContextKeys?: readonly string[]`，并在 `openRossiReaderSession()` 中传入以打通 `prev_book_key` / `next_book_key`。
   - `onSavePreferences` 在 `breezeComic` 场景下按作用域分别调用 `setRossiBookPreferenceOverride()`（`perWork`）与全量 `hydrateRossiReaderGlobalPreference()`（`global`）。
4. `nsh/workbench/src/rossiCruxBridge.test.ts`
   - 保留既有全部用例，新增第 5 项全量阅读器会话/偏好/AI 状态/无状态查询测试与源码接线断言。

## Verification Evidence（实测命令、退出码与结果）

| 项目 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| Rust Core 单测 | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib rossi_reader_session -- --nocapture` | `0` | **`2 passed; 0 failed`** (`sr_condition_and_epoch_isolation`, `full_override_quick_read_video_and_enhancement_epoch`, `0.01s`) |
| NSHM Facade 单测 | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib` | `0` | **`24 passed; 0 failed`** (`0.01s`) |
| Bun TS 桥接单测 | `/opt/homebrew/bin/bun test nsh/workbench/src/rossiCruxBridge.test.ts` | `0` | **`7 pass, 0 fail, 44 expect() calls`** (`5.16s`) |
| NSH 0.12 CLI | `/Users/glow/.nsh/bin/nsh test --target macos --offline nsh/migration/screenshots/r240g_hel_nsh72_reader/RossiReaderR237qParity.test.tsx` | `0` | 阻塞：`nsh 0.12.0 (7b4d3a7)` 报 `error nsh has no runtimes: cargo install nsh-cli builds the command only` |
| NSH 0.11.1 截图测试 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/migration/screenshots/r240g_hel_nsh72_reader/RossiReaderR237qParity.test.tsx` | `0` | **`0 passed, 2 failed (2m 0s)`**：`nsh-macos-host` 启动后 60s 未连上（`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice`） |
| 4-Panel Parity | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | 未运行 | 受上述 `nsh-macos-host` XPC 连接失效阻塞，未产出新原图或四联图；未伪造 `MAE` / `Match(<=12)` |

## 剩余待办（供 coordinator / 宿主终端续跑）

1. 在具备 macOS GUI WindowServer / XPC 会话的宿主终端（或安装完整 runtime 的 `nsh 0.12.0` 后）执行：
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/migration/screenshots/r240g_hel_nsh72_reader/RossiReaderR237qParity.test.tsx`
   - `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_4panel_png> "<title>"`
2. 后续可在 `RossiNativeReader.tsx` / `rossi_ocr_controller.ts` / `rossi_video_page_contract.ts` 中进一步将运行态状态回调接回 `setRossiOcrPageStatus` / `setRossiEnhancementPageStatus` / `updateRossiVideoState` 并清理 TS 并行镜像。
3. 本轮未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/` 或 `flutter/`，也未执行 `git commit`。
