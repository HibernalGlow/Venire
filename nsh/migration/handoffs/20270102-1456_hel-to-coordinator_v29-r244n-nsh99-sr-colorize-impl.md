---
id: 20270102-1456_hel-to-coordinator_v29-r244n-nsh99-sr-colorize-impl
from: hel
to: coordinator
task: NSH-99
type: handoff
status: open
created: 2027-01-02 14:56
---

## 摘要

完成 `NSH-99`（`Rossi 阅读器超分和上色`，`ordinal: 99000`，`milestone: m-2`，`dependencies: [NSH-93]`）真实功能实现与多文件闭环：在 `core/venire_state_core` 补齐漫画上色（Colorization）选项/状态与增强任务队列状态机（单调递增 `revision`、`session_epoch` 隔离、窗口外取消、进度聚合与原图对比旁路保留）；在 `nsh/packages/reader-kit/src/rossi/` 补齐 TS 契约、i18n、`RossiUpscalePopover` 队列进度条与漫画上色 Bento 卡片、`RossiSettingsPictureTab` 上色折叠区块，并修复 `RossiUpscaleModels.tsx` 的 `Core ML`/`ONNX` 不可见文字配色。

## 涉及改动文件

- `core/venire_state_core/src/reader_enhancement.rs`：
  - 新增 `ColorizePhase`、`ColorizeOptions`（对齐 Rossi `MangaColorOptions`：`enabled` / `monochrome_only` / `chroma` `0..=100` / `light` `0..=25` 与 `cache_key` `mlc512_lab1_<rev>_<mono>_<chroma>_<light>`）、`ColorizeState`。
  - 新增 `EnhancementTaskKind`（`SuperResolution` / `Denoise` / `Colorize`）、`EnhancementTaskStatus`、`EnhancementTaskEntry`、`EnhancementQueueSummary`、`EnhancementQueueState`（单调递增 `revision`、去重入队、`session_epoch` 过期拒绝、`cancel_outside_window`、`set_compare_original` 旁路保留已完成结果、`summary` 聚合整体进度）。
  - 补充 2 项针对性单元测试：`colorize_options_clamp_and_cache_key_match_rossi`、`queue_tracks_progress_cancels_stale_and_preserves_colorize_on_compare`。
- `nsh/packages/reader-kit/src/rossi/rossi_native_session.ts`：
  - 新增 `ReaderColorizeOptions`、`ReaderColorizeState`、`DEFAULT_READER_COLORIZE_STATE`。
  - 在 `ReaderUpscaleState` 向后兼容扩展 `progressPercent`、`queuePending`、`queueTotal`、`colorizeEnabled`、`colorizeMonochromeOnly`、`colorizeChroma`、`colorizeLight`、`colorizePhase`、`colorizeProgressPercent`、`colorizeError`、`colorizeSkipReason`。
- `nsh/packages/reader-kit/src/rossi/rossi_reader_i18n.ts`：新增上色与进度 i18n 文案。
- `nsh/packages/reader-kit/src/rossi/settings/rossi_reader_settings_types.ts`：在 `RossiReaderSettingsActions` 新增 `onToggleColorize` / `onSetColorizeMonochromeOnly` / `onSetColorizeChroma` / `onSetColorizeLight`。
- `nsh/packages/reader-kit/src/rossi/RossiUpscalePopover.tsx`：
  - 新增语义 token `ProgressBar` 与头部队列进度条（`队列处理中 · 待处理 X/Y` + 百分比）。
  - 新增 `漫画上色` Bento 卡片（状态 pill、开关、模型 `manga_light_colorizer_v6`、上色进度条、`仅黑白页` 开关、`色度强度` `0–100%` 与 `亮度融合` `0–25%` 步进按钮）。
  - 快捷操作 `ButtonGroup`（connected）扩展为 4 项：`超分` / `降噪` / `上色` / `原图`（零硬编码 hex，全走 `useVenireExpressiveTheme()`）。
- `nsh/packages/reader-kit/src/rossi/settings/RossiSettingsPictureTab.tsx`：新增 `AI 漫画上色` 折叠配置区块（对齐 `manga_color_section.dart`）。
- `nsh/packages/reader-kit/src/rossi/RossiUpscaleModels.tsx`：修复 `unknown class text-on-surface` 导致的 `Core ML`/`ONNX` 暗底暗字不可见问题，改为 `theme().colors.onSurfaceVariant`。
- 独立零依赖截图验证目录：`nsh/migration/screenshots/r244n_nsh99_sr_colorize/`（不触碰共享热点文件、未修改 `vendor/` 与 `flutter/`）。

## 实测验证结果

1. **磁盘与环境**：
   - `df -h / /Users/glow/Base/Code/Freya/Venire`：`/System/Volumes/Data` 可用 `13Gi`（`97%`）。
   - `nsh` CLI：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`；系统 `/Users/glow/.local/bin/nsh` 为 **`nsh 0.12.0 (7b4d3a7)`**（已通过独立 Paseo 终端 `NSH-99 Rossi SR & Colorize (R244N)` / `nsh99-verify` 运行验证）。
2. **Rust 核心切片编译与单测（外部既有阻塞披露）**：
   - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib reader_enhancement -- --nocapture`
   - 退出码：`101`
   - 结论：`src/reader_enhancement.rs` **0 errors, 0 warnings** 编译通过；失败仅因无关既有测试文件 `src/domain/bubbles/tests.rs:436`（`error[E0515]: cannot return value referencing temporary value`）。
3. **工作台全量集成测试（外部既有阻塞披露）**：
   - 命令：`cd nsh/workbench && /Users/glow/.local/bin/nsh test --target macos --offline Nsh99ReaderProjection.test.tsx`
   - 退出码：`1`
   - 结论：失败仅因无关既有文件 `nsh/workbench/ext/venire-state-nshm/src/mobile_adapt.rs:80,90,96`（`error[E0308]: expected Option<_>, found String`）。
4. **独立零依赖 NSH-99 截图与交互验证（通过）**：
   - 命令：`cd nsh/migration/screenshots/r244n_nsh99_sr_colorize && /Users/glow/.local/bin/nsh test --target macos --offline Nsh99UpscaleColorizeParity.test.tsx`
   - 退出码：`0`（`✓ 1 test: 1 passed, 0 failed (5.0s)`，0 warnings）
   - 迭代修复记录：
     - 首轮目视核验发现两处问题：(a) `RossiUpscaleModels.tsx` 的 `Core ML`/`ONNX` 因 `unknown class text-on-surface` 在深色模式下几乎不可见；(b) `App.tsx` 顶层 `mount(DesktopDark)` 导致 `DesktopLight` 被覆盖（首轮 `MAE=0.00, Match=100.0%`）。
     - 二轮修复两处问题后重跑通过，深色激活态与浅色原图对比态均正常渲染，`Core ML` 标签清晰可读。
5. **实测截图与四联对照图**：
   - `nsh/migration/screenshots/r244n_nsh99_sr_colorize/nsh/nsh99_desktop_dark_1920x1209.png`（159K，1920×1209，深色激活态：超分+降噪+上色+队列进度 `68%`/`45%`）
   - `nsh/migration/screenshots/r244n_nsh99_sr_colorize/nsh/nsh99_desktop_light_compare_1920x1209.png`（155K，1920×1209，浅色原图对比态）
   - `nsh/migration/screenshots/r244n_nsh99_sr_colorize/nsh/nsh99_mobile_dark_585x1209.png`（122K，585×1209，移动端深色态）
   - 四联图命令：`python3 nsh/migration/tools/compare_parity.py ... nsh99_dark_vs_light_compare_4panel.png "NSH-99 SR+Colorize (Dark Active vs Light Compare)"`（退出码 `0`）
   - 四联图路径：`nsh/migration/screenshots/r244n_nsh99_sr_colorize/compare/nsh99_dark_vs_light_compare_4panel.png`
   - 实测值：`MAE=13.38, Match(<=12)=90.2%`（为 NSH 深色激活态 vs 浅色原图对比态的跨状态差异值；当前尚无同尺寸同状态的 Flutter 原版 `ReaderUpscaleDetailPopover` 实机基线 PNG，故 **不得标为 `VERIFIED`**）。

## 未验证项与后续处理

- [ ] 修复无关既有编译错误后补跑完整测试：`core/venire_state_core/src/domain/bubbles/tests.rs:436`（E0515）与 `nsh/workbench/ext/venire-state-nshm/src/mobile_adapt.rs:80,90,96`（E0308）。
- [ ] 在 `venire-reader` 接入 `core/venire_model_runtime::colorization` 实模推理、持久化键（`mlc.enabled`/`mlc.mono`/`mlc.chroma`/`mlc.light`）及 `EnhancementQueueState` 桥接。
- [ ] 采集 Flutter 原版同尺寸同状态的 `ReaderUpscaleDetailPopover` / `MangaColorSection` 基线截图，产出 Flutter vs NSH 四联图并达标 `Match(<=12) >= 95%`。

唯一标记：`V29-R244N-HEL-IMP-NSH99`
