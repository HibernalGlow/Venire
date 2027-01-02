# Handoff: V29-R242Q-HEL-FEAT-NSH98 — Rossi 漫画页 OCR 与翻译（源码级轻量闭环）

- **Date**: 2027-01-01 17:55 PST
- **Task Tag**: `[V29-R242Q-HEL-FEAT-NSH98]`
- **From**: `gemini` (`glow-air`)
- **To**: `coordinator`
- **Task**: `NSH-98` (`backlog/tasks/nsh-98 - Rossi-漫画页-OCR-翻译.md`, milestone `m-2`, ordinal `98000`, dependency `NSH-93`)
- **Status**: `PARTIAL`（**NOT VERIFIED** — 受本机磁盘可用 `4.9Gi` `<5Gi` 轻量闭环约束未跑 Cargo/nsh 全量构建与大规模截图采样；且缺失原版 Flutter Rossi OCR 实机基线图与四联图实测 MAE/Match）

## 1. 基线与原版真源核对

1. **磁盘与环境实测**：
   - `df -h /` → `Filesystem /dev/disk3s1s1 | Size 460Gi | Used 13Gi | Avail 4.9Gi | Capacity 73%`
   - `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654`
2. **Rust Core 领域切片核对**（`core/venire_state_core/src/domain/rossi_ocr.rs`，914 行）：
   - 对照原版真源 `vendor/rossi/lib/service/ocr/ocr_settings.dart`，全部核心配置字段均已下沉纯 Rust Core：`source_lang`、`target_lang` (`zh-Hans`)、`glossary`、`engine` (`apple_on_device`/`ml_kit_on_device`/`endpoint`/`hy_mt2_local`/`index_local`)、`ep` (`auto`/`cpu`/`coreml`/`directml`)、`recognizer_profile` (`ctc_light`/`manga_ocr_legacy`)、`preprocess_stage` (`ocr`/`inpaint`/`translate`)、`display_mode` (`overlay`/`baked`)、`auto_translate_page`、`skip_inpaint`、`clean_base_translation_sr` (默认 `true`)、`compact_local_translation`、`vlm_refine_enabled`、`base_url`、`model`。
   - 不存储也不暴露 `api_key`；具备 `OcrStagePlan::from_config`、`OcrTaskScheduler`（动态焦点重排与去重）、`session_epoch` 切书隔离、128 页 LRU 缓存、`FallbackOriginal` 回退、`original_preview` 阻断与单调递增 `revision`。
3. **NSH UI 接线缺口定位与修复**：
   - 审查发现 R240Y 已将 `RossiOcrOverlay` 导出至 `nsh/packages/reader-kit/src/rossi/index.ts`，但 `RossiNativeReader.tsx` 仍在使用旧的内联简陋 `rossi-translation-overlay` 与 `rossi-bilingual-panel`，未接入具备取词联动、离线/模型不可用非阻塞回退提示条、缓存命中徽章与主题 token 的 `RossiOcrOverlay`。

## 2. 本轮源码级变更（未碰共享热点文件）

- **修改** `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`（现 `921` 行，较改前精简约 50 行）：
  - 导入并接入 `RossiOcrOverlay` 替换原内联 `rossi-translation-overlay` 与 `rossi-bilingual-panel`；
  - 新增 `selectedOcrBlockId` 临时视口选区信号，并在 `open()` 与翻页（`receivePage` 的 `changed` 分支）时自动重置；
  - 透传 `cacheHit`（`translate().notice === "cache_hit"`）、`fallbackReason`（`offline` / `model_unavailable` / `error`）、`onSelectBlock`、`onCloseBilingual` 与 `onRetry`。
- **未修改共享热点文件**：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`；未触碰 Telegram 或远程浏览器/Quill 会话。

## 3. 本轮验证命令与实测结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `df -h /` | `0` | 可用 `4.9Gi`（`<5Gi`，按约束跳过 Cargo/nsh 全量构建） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_ocr_controller.test.ts` | `0` | **5 pass, 0 fail, 27 expect() calls**（缓存复用、切书 epoch 取消过期请求、离线/模型不可用回退原图、原图对比阻断恢复、气泡取词联动与翻页重置） |
| `grep -En '#[0-9a-fA-F]{3,8}\b'`（`RossiOcrOverlay.tsx` + `RossiTranslatePopover.tsx`） | `0`（取反） | `NO_HARDCODED_HEX`（零硬编码十六进制色值） |
| `wc -l` | `0` | `RossiNativeReader.tsx` `921`、`RossiOcrOverlay.tsx` `373`、`rossi_ocr_controller.ts` `507`、`rossi_ocr.rs` `914`（均 `<=1000`） |

## 4. 未验证项与阻塞原因（严禁标为 VERIFIED）

1. **Cargo / `nsh test` 全量构建与宿主测试**：本机磁盘可用 `4.9Gi`（`<5Gi`），本轮严格遵守轻量闭环约束，未触发 `cargo test` 或 `nsh test --target macos --offline`（此前 R240Y 记录：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1` 而 `nsh-core` 要求 `0.12.0`；`~/.nsh/bin/nsh` `0.12.0` `--offline` 缺少 `rossi-source-extract` git checkout 缓存）。
2. **真实 Flutter vs NSH 截图与 `compare_parity.py` 四联图**：`nsh/migration/screenshots/flutter_latest/` 下无 Rossi 漫画页 OCR 识别/翻译原版基线图，且 `zeron` IPC 未监听，本轮未产出四联对照图，亦无实测 MAE / `Match(<=12)`。
3. **后续建议**：待磁盘空间释放（建议 `>=15Gi`）并补齐 `rossi-source-extract` 缓存及原版 Flutter Rossi OCR 实机基线图后，复跑 `nsh test --target macos --offline RossiOcrOverlay.test.tsx` 与 `compare_parity.py` 四联图，达 `Match(<=12) >= 95%` 后再推进 `NSH-98` 为 `VERIFIED`。
