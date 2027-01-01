---
id: 20270101-1052_hel-to-coordinator_v29-r239j-nsh99-sr-colorize-audit
from: hel
to: coordinator
task: NSH-99
type: handoff
status: open
created: 2027-01-01 10:52
---

## 摘要

只读复核 `NSH-99`（`Rossi 阅读器超分和上色`，`ordinal: 99000`，`milestone: m-2`，`dependencies: [NSH-93]`，当前状态 `In Progress`）。结论：**超分（SR）已真实落地 UI/桥接/管线代码（非占位），上色（Colorization）在 Rossi NSH 阅读器侧尚未落地 UI 与推理管线**。因本轮受限于 `nsh 0.11.1` 与 `nsh-core = 0.12.0` 版本不匹配、沙箱内 rustup 目录错误，以及缺失实机 GUI 截图与 4-Panel 对比图，**不得标为 `VERIFIED`，维持 `In Progress`**。

## 核查结果：真实实现 vs 缺失项

### 1. 超分（Super Resolution）—— 已真实落地（非占位）

- **UI 开关与弹窗**：
  - `nsh/packages/reader-kit/src/rossi/RossiUpscalePopover.tsx`（由 `RossiReaderTopBar.tsx:679` 挂载）提供本书超分开关、临时强制超分、全局自动超分、分辨率阈值（`720P`/`1080P`/`1440P`/`不限`）、条件超分、模型选择器（`RossiUpscaleModels.tsx` 区分 macOS Core ML 与 ONNX）、降噪开关及原图对比开关，复用 `nsh-m3`（`Card`/`Switch`/`ButtonGroup`/`IconButton`/`Icon`）。
  - `nsh/packages/reader-kit/src/rossi/settings/RossiSettingsPictureTab.tsx` 提供画质设置页对应开关与状态展示。
- **桥接与会话链路**：
  - `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx:202,344,646,787` 将 UI 事件经 `dispatchEnhancement` 与 `imageEnhancement` 接至原生 `venire-reader`。
  - `nsh/packages/reader-kit/src/rossi/settings/rossi_reader_settings_bridge.ts:241-247` 绑定 `set_upscale`、`set_force_upscale`、`set_denoise`、`set_original_preview`、`set_upscale_auto`、`set_upscale_resolution_threshold`、`set_upscale_conditional`。
  - `nsh/workbench/ext/venire-reader/src/lib.rs:129-198,305-315,411-427,737` 挂载 `sr_prefs`、`sr_images` 与 `coreml::release()`。
- **原生与跨平台推理管线**：
  - `nsh/workbench/ext/venire-reader/src/coreml.rs` + `coreml.swift` 在 macOS 静态链接并调用 Rossi `ModelManager` / `MultiArrayModel.processRGBA`，直接借用 Rust RGBA 缓冲并在分块时检查 `AtomicBool` 取消标记。
  - `nsh/workbench/ext/venire-reader/src/sr_prefs.rs` 按文件锁原子读写 Rossi `prefs.json`，严格隔离 `breeze_coreml` 与 `mimage_onnx` 模型分支；无模型时 `coreml.rs` 明确报 `Core ML model missing`，**不静默回退至 ONNX**。
  - `nsh/workbench/ext/venire-reader/src/sr_images.rs` 将增强结果投影为临时文件句柄（`Arc<tempfile::TempPath>`），须经 `presented`（`Image.onLoad` 确认）才切入 `UpscalePhase::Applied`。

### 2. 上色（Colorization）—— 尚未在 Rossi 阅读器落地

- `nsh/packages/reader-kit/src/` 与 `nsh/workbench/ext/venire-reader/src/` 中 **0 处** 上色 UI 开关、状态或推理管线接线。
- `nsh/packages/venire-ui/src/components/media/venire_media_ai_parity.ts` 仅含元数据与下载存储契约（`MangaColorizerModel`、`MangaColorizerCatalog`、`MangaColorizerStore`），无推理执行路径。
- `core/venire_model_runtime/src/colorization.rs`（`#[cfg(feature = "colorization")]`）仅提供 512px 生成器预处理/后处理模块，未接入 `venire-reader`。
- `nsh/workbench/src/rossiCruxBridge.ts:296,323` 的 `hydrateRossiReaderGlobalPreference` 硬编码 `colorize_enabled: false`（同时硬编码 `sr_enabled: false`、`sr_model: "real_cugan"`）。

### 3. GPU 红线与按需解码约束核对

- **48 MP 硬上限**：`enhance.rs` 的 `evaluate_upscale_gate` 与 `evaluate_upscale_policy_gate` 在开启 `force` 时仍强制拦截 `> MAX_UPSCALE_OUTPUT_PIXELS`（48 MP）；`native_canvas_fits` 将 Core ML 分块补边画布一并计入 48 MP。
- **显存/纹理预算**：`sr_gpu.rs` 动态上限为低压/内存压力 `64 MiB`、Android `96 MiB`、桌面 `384 MiB`，且累加可见原图字节防止超预算；`pipeline.rs` 最多缓存 6 页，解码后像素预算 `192 MiB`（低内存 `64 MiB`），GPUI 投影使用流式分块 PNG 编码。
- **按需解码与取消**：`pipeline.rs` 在 1:1 比例且未开降噪/强制时将预取距离设为 `(0, 0)`，避免无收益解压/下载；切页、换模型、关闭通过 `AtomicBool` 取消标记隔离过期结果；原图对比通过 `resolve_page_display_source` 的 `bypass` 分支切换显示，保留已算增强结果。
- **AGENTS.md 合规风险**：`nsh/workbench/App.tsx` 当前 **`693` 行**（超出 `<= 600` 行约束，本轮只读未修改）。

## 实测与验收证据

- **仓库基线**：`vendor/rossi` 处于 `venire` 分支 HEAD `45507647`（`2027-01-01 21:18:24 +0800 chore(rossi): pin ort to rc.12 and enable wulfperl legacy-fm`）。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）。
- **NSH 定向测试（阻塞）**：
  - 命令：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh99ReaderProjection.test.tsx`（在 `nsh/workbench`）
  - 退出码：`1`
  - 报错：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`（实测 `build/nsh/nsh-latest/bin/nsh --version` 为 `nsh 0.11.1 (9b9260c)`）。
- **Cargo 定向单元测试（环境阻塞）**：
  - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib 'enhance::tests|sr_prefs|coreml::tests::missing_coreml|cache_tests' -- --nocapture`
  - 现象：沙箱重定向 `HOME` 导致 rustup 尝试同步远端并报 DNS 失败；显式设置 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo` 后报 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`。
- **4-Panel Parity / 原图 / MAE / Match(<=12)**：`N/A`（本轮无可执行 NSH 0.12 GUI 宿主与 Flutter 同态基线截图，未产出四联图）。
- **Motion Keyframe Filmstrip**：`N/A`。
- **台账核对**：`nsh/migration/ledger/reader-feature-ledger.json` 中 `rossi-5`、`rossi-98`、`rossi-99`、`rossi-100`、`rossi-101` 均仍为 `NOT_STARTED`。

## 涉及改动文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270101-1052_hel-to-coordinator_v29-r239j-nsh99-sr-colorize-audit.md`
- 未改动任何源码、配置、锁文件、`backlog/` 任务卡或共享热点文件。

## 需要对方处理的事项 / 剩余步骤

- [ ] 升级或切换至匹配 `nsh-core = 0.12.0` 的 `nsh` CLI，在非沙箱或正确配置 rustup 的终端中复跑 `Nsh99ReaderProjection.test.tsx` 与 `venire-reader` 定向单元测试（`enhance::tests`、`sr_prefs`、`coreml::tests`、`cache_tests`）及实模回归。
- [ ] 明确上色（Colorization）是否拆分独立任务卡，或在 `NSH-99` 内接入 `core/venire_model_runtime::colorization` 与 UI 开关；并补齐 `rossiCruxBridge.ts` 中 `hydrateRossiReaderGlobalPreference` 的 `sr_enabled` / `sr_model` / `colorize_enabled` 真实映射。
- [ ] 在真实 GUI 宿主完成明暗主题、超分开关/原图对比/回退原图截图，用 `compare_parity.py` 产出四联图并记录 `MAE` / `Match(<=12)` 后再评估是否升级台账状态。
- [ ] 拆分 `nsh/workbench/App.tsx`（当前 693 行）以符合 `AGENTS.md` `<= 600` 行要求（需由 `coordinator` 或对应认领方处理）。

唯一标记：`V29-R239J-HEL-VERIFY-NSH-99`
