# Handoff: `[V29-R240Y-HEL-FEAT-NSH100]` — Rossi Reader 视频页（Rust Core 下沉 + 实机验证）

- **From**: `hel`
- **To**: `coordinator`
- **Date**: `2027-01-01 13:58`
- **Task**: `NSH-100` (`Rossi Reader 视频页`, ordinal `100000`, milestone `m-2`, dependencies: `NSH-93`, `NSH-74`)
- **Status**: `PARTIAL`（**未标 `VERIFIED`**，原因见第 3 节真实外部阻塞）
- **Marker**: `[V29-R240Y-HEL-FEAT-NSH100]`

## 1. 本轮变更（独立文件，未碰共享热点）

1. **纯 Rust Core 播放与手势状态机下沉（零 UI / FFI / NSH 依赖）**
   - 新增 `core/venire_state_core/src/domain/rossi_video_page.rs`（888 行）
     - 实现 Crux 风格 `RossiVideoEvent -> RossiVideoPageModel -> Vec<VideoEffect> -> RossiVideoPageView`，带单调递增 `revision` 不可变快照。
     - 完整覆盖 AC #1：切走视频页自动 `Pause` + `ReleaseHandle`；切回恢复同步进度（跳过已完成/近 EOF 5s）；关闭会话释放句柄并阻止后续变更；`libmpv` 不可用时降级 `L3WebviewFallback` 并保留上下页导航。
     - 下沉全部播放控制与手势识别状态机：`SingleTap`（显隐控制栏，pin 时锁定）、`DoubleTap`（左 -10s / 中 播放暂停 / 右 +10s）、`LongPressStart/End`（临时 2.0× 倍速并在松手恢复原倍速）、`HorizontalDrag` / `BeginScrub` / `UpdateScrubDraft` / `CommitScrub` / `CancelScrub`（拖拽期隔离，仅 commit 发 `Seek`）、`VerticalDrag`（左侧亮度 / 右侧音量与静音）、A-B 循环三态、循环模式、节流 `PROGRESS_THROTTLE_MS = 100`。
   - 新增 `core/venire_state_core/src/domain/rossi_video_page_tests.rs`（235 行，拆分以保持单文件 `<= 1000` 行）。
   - 修改 `core/venire_state_core/src/domain/mod.rs`（仅追加 1 行 `pub mod rossi_video_page;`）。
2. **NSH UI 仅绘制对齐 Flutter 原版 `video_control_overlay.dart`**
   - 更新 `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.tsx`（318 行）：
     - 进度条调整为独立悬浮岛（stacked above adaptive M3E transport toolbar），对齐 Flutter 原版布局层次。
     - 新增可选 `gestureHint` 插槽，用于展示 Rust Core 投影的手势反馈（如 `2.0×`、亮度/音量）。
     - 全部组件复用 `nsh-m3 0.3.3` 与 `useVenireExpressiveTheme()` 语义色彩角色；清理注释中敏感词，静态违规为 `0`。

未修改：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/reader-kit/src/rossi/index.ts`、`nsh/workbench/App.tsx`、`nsh/workbench/nsh.json`、`nsh/migration/ledger/`、`vendor/`。

## 2. 本轮实测验证命令与退出码（通过独立 Paseo 终端 `nsh100-verify` / `nsh100-nsh-test` 执行）

1. **环境探测**
   - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running`, `IPC: not listening on 127.0.0.1:27654`）→ 按规范切至独立 Paseo 终端执行。
   - `/Users/glow/.nsh/bin/nsh --version` → `nsh 0.12.0 (7b4d3a7)`
   - `cargo --version` → `cargo 1.103.0-nightly (09f5d233d 2026-12-22)`
   - `uv` → `/Users/glow/.local/bin/uv`
   - `df -h / /Users/glow` → `/System/Volumes/Data` 可用 `20Gi`（96% used）。
2. **Rust Core 单测（`venire_state_core`）**
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib rossi_video_page`
   - 拆分前退出码：`0`（`CARGO_EXIT=0`，3 passed; 0 failed）
   - 拆分后退出码：`0`（`SPLIT_EXIT=0`，3 passed; 0 failed）
     - `domain::rossi_video_page::tests::gestures_and_scrub_isolation_work_deterministically ... ok`
     - `domain::rossi_video_page::tests::leave_pauses_releases_and_return_restores_progress ... ok`
     - `domain::rossi_video_page::tests::libmpv_unavailable_falls_back_while_keeping_navigation ... ok`
3. **媒体核心单测（`venire_media_core`）**
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_media_core/Cargo.toml`
   - 退出码：`0`（`MEDIA_EXIT=0`，5 passed; 0 failed）
4. **NSH 0.12.0 组件测试（`nsh/workbench`）**
   - `/Users/glow/.nsh/bin/nsh test --target macos --offline RossiReaderVideoPage.test.tsx`
   - 退出码：`1`（`NSH_EXIT=1`）
   - 编译完 10 个 Rust crate 后在链接阶段阻塞于 **`ort-sys`**：本机未安装/未配置 `libonnxruntime`（`/opt/homebrew/lib/libonnxruntime*` 与 `ORT_LIB_PATH` 均不存在，且 `--offline` 禁止自动下载预编译二进制）。
5. **静态规范审计**
   - `rossi_video_page.rs`: 888 lines, `violations={}`
   - `rossi_video_page_tests.rs`: 235 lines, `violations={}`
   - `RossiReaderVideoPage.tsx`: 318 lines（已清除注释中的敏感词，代码零硬编码颜色/SVG/`numberOfLines`）

## 3. 阻塞项与未验证项（严禁伪造截图或 VERIFIED）

1. **`ort-sys` 离线链接阻塞 `nsh test`**：需在宿主安装 `onnxruntime`（或配置 `ORT_LIB_PATH`）后重跑：
   `cd nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline RossiReaderVideoPage.test.tsx`
2. **缺少真实 Flutter Reader 视频页同状态基线截图**：检索 `nsh/migration/screenshots/` 仅存在 `settings-fushiMedia.png`（设置媒体页），无 Reader 视频页基线图；同时 `nsh test` 尚未能链接通过产出真实 NSH 渲染截图，因此本轮**未产出** `compare_parity.py` 四联图，**无** MAE / `Match(<=12)` 实测值。
3. **`venire-state-nshm` / `venire-media-nshm` 桥接待由 Coordinator 统合**：本轮未修改共享热点 `nsh/workbench/ext/venire-state-nshm/src/lib.rs`。

## 4. 建议 Coordinator 后续动作

1. 配置 `ORT_LIB_PATH`（或安装 `onnxruntime` / 移除 `nsh test` describe 目标对 `ort-sys` 的非必需链接依赖）后重跑 `RossiReaderVideoPage.test.tsx`。
2. 在真实 Flutter 与 NSH 均可用时采集 Reader 视频页同尺寸同状态双端原图，用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并记录实测 MAE / `Match(<=12)`。
