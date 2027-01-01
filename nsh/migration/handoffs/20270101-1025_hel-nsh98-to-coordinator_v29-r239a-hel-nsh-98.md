# Handoff: V29-R239A-HEL-NSH-98 — Rossi 漫画页 OCR 与翻译

- **Date**: 2027-01-01 10:25 PST
- **From**: worker (`V29-R239A-HEL-NSH-98`)
- **To**: coordinator
- **Task**: `NSH-98` (`Rossi 漫画页 OCR 与翻译`, milestone `m-2`, ordinal `98000`, dependency `NSH-93`)
- **Status**: `PARTIAL`（**NOT VERIFIED** — 缺 NSH 0.12.0 真实宿主测试、Rust 离线单测及 Flutter vs NSH 四联图实机证据）

## 现有基线核对（只读）

1. `core/venire_state_core/src/domain/rossi_reader_session.rs`：已具备 `session_epoch` 隔离、`ocr_page_status: BTreeMap<u32, PageProcessingStatus>`、`original_compare` 状态机及 `sr_condition_and_epoch_isolation` 单测。
2. `nsh/workbench/ext/venire-reader/src/translate.rs`：已具备 `TranslateState` / `TranslatePhase` / `TranslateDisplayMode` / `TranslatePreprocessStage` / `TranslatedBlock` 及 `original_preview_blocks_and_restores_translation_showing` 单测。
3. `nsh/workbench/ext/venire-reader/src/ocr_pipeline.rs`：已具备 `OcrStagePlan`、`OcrChapterSchedule`（封装 `rossi_ocr_core::OcrPageScheduler`）、`OcrModelPaths` 与 `run_page_pipeline`。
4. `nsh/packages/reader-kit/src/rossi/`：已有 `RossiTranslatePopover.tsx`、`RossiNativeReader.tsx` 内联译文叠层/双语栏、`rossi_native_session.ts`、`rossi_reader_i18n.ts` 与 `settings/RossiSettingsTranslateTab.tsx`。

## 本轮新增文件（未碰共享热点文件）

- `nsh/packages/reader-kit/src/rossi/rossi_ocr_controller.ts`：纯 TS 独立 OCR 会话与缓存控制器，对齐 Rust Core 的 `session_epoch` 隔离、`openBook`/`closeBook` 取消旧请求（`AbortController` + epoch 丢弃过期结果）、同页重开 LRU 缓存复用、离线/模型不可用回退原图（`fallback_original`）、`originalPreview` 暂停与恢复、`selectBlock` 取词联动，并投影 `ReaderTranslateState`。
- `nsh/packages/reader-kit/src/rossi/RossiOcrOverlay.tsx`：独立 Rossi 漫画页 OCR 覆盖层与结果面板组件，复用 `nsh/i18n`（`rossi.ocr.*` 命名空间）与 `useVenireExpressiveTheme()`（零硬编码十六进制色值），包含：
  - `testID="rossi-ocr-overlay"`（归一化 `0..1` 气泡译文覆盖与点击取词高亮）
  - `testID="rossi-ocr-fallback-banner"`（离线/模型不可用/原图对比的非阻塞提示条，支持重试）
  - `testID="rossi-ocr-result-panel"`（双语对照、缓存命中/竖排/轻量覆盖徽章、取词同步）
- `nsh/packages/reader-kit/src/rossi/rossi_ocr_controller.test.ts`：`bun:test` 单元测试（5 项覆盖缓存复用、切书取消旧请求、离线/模型不可用回退、原图对比阻断恢复、气泡取词联动）。
- `nsh/packages/reader-kit/src/rossi/RossiOcrOverlay.test.tsx` 与 `nsh/workbench/RossiOcrOverlay.test.tsx`：`nsh/test` 组件契约测试。

未修改：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`RossiNativeReader.tsx`、`rossi_reader_i18n.ts`、`backlog/tasks/nsh-98*`。

## 验证命令与实测结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_ocr_controller.test.ts` | `0` | **5 pass, 0 fail, 27 expect() calls** |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiOcrOverlay.test.tsx`（cwd: `nsh/workbench`） | `1` | 阻塞：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline -p venire_state_core rossi_reader_session` | `1` | 阻塞：沙盒 `rustup` 默认指向 `~/.gemini/users/user1/.rustup` 并尝试联网同步 `channel-rust-stable.toml.sha256`（DNS 隔离）；`/Users/glow/.rustup/toolchains/` 受沙盒 `Operation not permitted` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib ocr_pipeline` | `1` | 同上 `rustup` 沙盒阻塞 |

## 未完成与阻塞原因（禁止标为 VERIFIED）

1. `nsh test`：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-m3` 要求 `nsh 0.12.0`；`/Users/glow/.nsh/bin/nsh` 在当前沙盒下 `Operation not permitted`。
2. `cargo test`：当前 `client:run_command` 沙盒无法读取 `/Users/glow/.rustup/toolchains/`，无法完成 `venire_state_core` 与 `venire-reader` 离线编译/测试。
3. **截图与四联图对比**：受 `zeron` IPC 未监听及 `nsh 0.11.1` / `nsh-m3 0.12.0` 版本不匹配阻塞，本轮未产出真实 Flutter vs NSH 同尺寸截图及 `compare_parity.py` 四联图（MAE / Match(<=12) 暂缺）。

## 建议后续（shared-file-request）

1. 在宿主非受限环境用 `nsh 0.12.0` 执行 `nsh test --target macos --offline RossiOcrOverlay.test.tsx`，并补跑两条 Rust 单测（`venire_state_core::rossi_reader_session`、`venire-reader::ocr_pipeline` / `translate`）。
2. 由 `coordinator` 决定在 `nsh/packages/reader-kit/src/rossi/index.ts` 导出 `rossi_ocr_controller` 与 `RossiOcrOverlay`，并在 `RossiNativeReader.tsx` 用 `RossiOcrOverlay` 替换内联简易叠层/双语栏。
3. 补齐桌面与移动端真实 Flutter vs NSH 四联图（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`）后，再评估是否推进账本至 `VERIFIED`。
