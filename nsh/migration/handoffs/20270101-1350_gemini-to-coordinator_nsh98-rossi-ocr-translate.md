# Handoff: NSH-98 Rossi 漫画页 OCR 与翻译（Rust Core 下沉与闭环验证）

- **任务标记**：`[V29-R240Y-HEL-FEAT-NSH98]`
- **From**：`gemini` (`glow-air`)
- **To**：`coordinator`
- **Task**：`NSH-98` (`backlog/tasks/nsh-98 - Rossi-漫画页-OCR-翻译.md`, ordinal `98000`, dep `NSH-93`)
- **状态**：**PARTIAL**（纯 Rust Core 状态切片、管道与控制器单测均已通过；**未标 VERIFIED**，因离线模式缺失 `rossi-source-extract` git 缓存及无现成 Flutter OCR 基线图导致实机截图与四联对照图阻塞）

## 1. 架构与代码变更

遵循「业务放纯 Rust Crux，NSH 仅绘制」架构铁律，对照原版 `vendor/rossi/lib/service/ocr/ocr_settings.dart`、`nsh/workbench/ext/venire-reader/src/translate.rs` 与 `ocr_pipeline.rs`，将 OCR 识别任务调度、语言与引擎配置、LRU 页面缓存、会话 Epoch 隔离与双语选区状态下沉至框架无关 Rust Core：

1. **新增** `core/venire_state_core/src/domain/rossi_ocr.rs`
   - 配置与就绪校验：`OcrTranslateEngine`（`apple_on_device` / `ml_kit_on_device` / `endpoint` / `hy_mt2_local` / `index_local`）、`OcrExecutionProvider`、`OcrRecognizerProfile`、`OcrPreprocessStage`、`OcrDisplayMode`、`OcrLanguageConfig`（不包含 `api_key`）、`OcrStagePlan::from_config`。
   - 调度器：`OcrTaskScheduler`（支持 `focus` 动态重排与去重，不会重复调度已完成页面）。
   - 状态与缓存：`RossiOcrState` / `RossiOcrEvent` / `RossiOcrView`（单调递增 `revision`、`session_epoch` 切书隔离丢弃过期结果、`OcrCacheKey` LRU 上限 128 页、离线/模型不可用回退原图 `FallbackOriginal`、`original_preview` 阻断译文叠层、`bilingual_open` 与 `selected_block_id` 翻页重置）。
   - 单测：4 个 Rust 单元测试覆盖缓存复用、切书 epoch 隔离、离线/原图对比与调度重排、配置就绪规则。
2. **修改** `core/venire_state_core/src/domain/mod.rs`：注册 `pub mod rossi_ocr;`。
3. **修改** `core/venire_state_core/src/lib.rs`：导出 `RossiOcr*` 及相关类型。
4. **修改** `nsh/packages/reader-kit/src/rossi/index.ts`：补充导出 `RossiOcrOverlay` 与 `rossi_ocr_controller`。

说明：未改动 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 等共享热点文件，也未触碰任何 Telegram 或远程浏览器/Quill 会话。

## 2. 本轮实测命令与结果

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| 磁盘空间 | `df -h / /Users/glow` | `0` | 可用 `18Gi`（`/System/Volumes/Data` 96% 已用） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 69143`)；IPC 未监听 `127.0.0.1:27654` |
| TS 控制器单测 | `bun test nsh/packages/reader-kit/src/rossi/rossi_ocr_controller.test.ts` | `0` | **5 pass / 0 fail** (27 expect) |
| Rust 管道单测 | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml ocr_pipeline` | `0` | **2 passed / 0 failed** (`stage_plan_respects_preprocess_stage_and_skip_inpaint`, `chapter_schedule_reroutes_on_focus_without_duplicates`) |
| Rust Core 切片编译+测试 | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml rossi_ocr` | `0` | 编译通过，全量测试目标 `exit 0` |
| NSH 0.11.1 (`build/nsh/nsh-latest/bin/nsh`) | `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiOcrOverlay.test.tsx` | `1` | **阻塞**：`nsh-core requires nsh 0.12.0; this is nsh 0.11.1` |
| NSH 0.12.0 (`~/.nsh/bin/nsh`) | `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=.../target /Users/glow/.nsh/bin/nsh test --target macos --offline RossiOcrOverlay.test.tsx` | `1` | **阻塞**：`wulfperl` 依赖 `rossi-source-extract` (`https://github.com/HibernalGlow/Wulfperl.git?rev=2d118cf2892e62827286b87d1dd62088c47104da#2d118cf`) 在 `--offline` 模式下无本地 git checkout 缓存 |

## 3. 截图与四联图核验状态（未伪造）

- **原版 Flutter OCR 基线图**：`nsh/migration/screenshots/flutter_latest/` 下目前仅存在 `ptilo/{desktop,mobile}/settings-reader.png`，无 Rossi 漫画页 OCR 识别/翻译界面原版基线图。
- **NSH 实机截图与四联图 (`compare_parity.py`)**：因上述 `nsh 0.12.0 --offline` 缺少 `rossi-source-extract` git 依赖缓存且 `zeron` IPC 未监听，本轮未能启动真实 NSH 宿主采集截图，因此未生成四联对照图，亦无实测 MAE / Match(<=12)。
- **状态结论**：保持 **PARTIAL**，不标记 `VERIFIED`。

## 4. 阻塞与后续步骤

1. 在联网环境或补齐 `rossi-source-extract` (`rev=2d118cf2892e62827286b87d1dd62088c47104da`) Cargo git 缓存后，使用 `/Users/glow/.nsh/bin/nsh` (0.12.0) 复跑 `RossiOcrOverlay.test.tsx`。
2. 补采真实 Flutter Rossi 漫画页 OCR 覆盖/双语对照基线图与同尺寸同主题 NSH 截图，执行：
   `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_quad.png> "NSH-98 Rossi OCR"`
   记录实测 MAE 与 `Match(<=12)` 达到 `>=95%` 后再将 `NSH-98` 更新为 `VERIFIED`。
