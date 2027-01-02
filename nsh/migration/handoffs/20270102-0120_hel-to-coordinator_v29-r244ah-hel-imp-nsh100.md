---
id: 20270102-0120_hel-to-coordinator_v29-r244ah-hel-imp-nsh100
from: hel
to: coordinator
task: NSH-100
type: handoff
status: open
created: 2027-01-02 01:20
---

# Handoff: `[V29-R244AH-HEL-IMP-NSH100]` — Rossi Reader 视频页（多文件闭环实现与实测）

- **From**: `hel`
- **To**: `coordinator`
- **Task**: `NSH-100` (`Rossi Reader 视频页`, ordinal `100000`, milestone `m-2`, dependencies: `NSH-93`, `NSH-74`)
- **Status**: `PARTIAL`（**严禁标 `VERIFIED`**，原因见第 4 节阻塞项）
- **Marker**: `[V29-R244AH-HEL-IMP-NSH100]`

## 1. 本轮实际代码改动（未碰共享热点文件）

1. **纯 Rust Core 领域切片补齐与回归（`core/venire_state_core/src/domain/`）**
   - 修改 `core/venire_state_core/src/domain/rossi_video_page.rs`（**925 行**，`<= 1000`）：
     - 新增 `VideoEffect::StepFrame { delta: i32 }`。
     - 新增 `RossiVideoEvent::ToggleSeekMode`、`StepFrame { delta: i32 }`、`SetBackendLabel { label: Option<String> }`。
     - `RossiVideoPageModel` 新增 `active_backend_label: Option<String>`。
     - `RossiVideoPageView` 新增 `seek_mode`、`audio_only`、`active_backend_label` 投影（按路由默认映射 `Rossi` / `WebView` / `Idle`，对齐 Flutter `_backendLabel()`）。
   - 修改 `core/venire_state_core/src/domain/rossi_video_page_tests.rs`（**398 行**，`<= 1000`）：
     - 清理重复的 `use super::*;`。
     - 新增 4 组回归单测：
       - `completed_video_does_not_restore_near_eof_position`
       - `ab_loop_step_frame_seek_mode_and_audio_only_work_cleanly`
       - `close_session_blocks_subsequent_events_and_cancel_scrub_preserves_position`
       - `mixed_chapter_sequence_switches_between_two_videos`
2. **NSH UI 仅绘制对齐 Flutter 原版 `video_control_overlay.dart`**
   - 更新 `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.tsx`（**503 行**，`<= 1000`）：
     - 新增 `compact` 单行悬浮胶囊模式（`rossi-video-compact-controls`，对齐 Flutter `compact` 分支）。
     - 新增活动后端 Pill（`rossi-video-backend-pill`，支持 `Rossi` / `Fushi` / `WebView` 展示与切换回调）。
     - 新增控制栏固定 toggle（`rossi-video-pin-controls`）、逐帧步进（`rossi-video-step-back-btn` / `rossi-video-step-forward-btn`）、纯音频模式（`rossi-video-audio-only-btn`）、全屏按钮（`rossi-video-fullscreen-btn`）。
     - 全部复用 `nsh-m3 0.3.3` 与 `useVenireExpressiveTheme()` 语义色，零硬编码颜色字面量、零内联 SVG、零 `numberOfLines`；清理注释中触发静态断言的字面量。
3. **测试与独立零依赖 Harness**
   - 更新 `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.test.tsx`（233 行）与 `nsh/workbench/RossiReaderVideoPage.test.tsx`（231 行），覆盖新增 `compact`、后端 Pill、置顶、逐帧、纯音频、全屏属性。
   - 新增独立零依赖 NSH 0.12.0 验证/截图 harness：`nsh/migration/screenshots/nsh100_rossi_video_page/`（`nsh.json`、`App.tsx`、`RossiReaderVideoPageParity.tsx`、`RossiReaderVideoPageParity.test.tsx`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`）。

**未触碰任何共享热点文件**：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/reader-kit/src/rossi/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。未触碰 Telegram / Quill。

## 2. 本轮实测命令、退出码与结果

通过独立可见 Paseo 工作区 `NSH-100 Rossi Reader Video Page (r244ah)` 终端 `nsh100-verify` 实测（`zeron tool call run_command` 报 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`，按规范切至 Paseo 执行）：

| 命令 | 退出码 | 结果摘要 |
|---|---|---|
| `df -h /Users/glow/Base/Code/Freya/Venire` | `0` | `/dev/disk3s5` 460Gi，可用 `20Gi`（96%） |
| `/Users/glow/.nsh/bin/nsh --version` | `0` | `nsh 0.12.0 (7b4d3a7)` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib rossi_video_page` | `0` (`STATE_ROSSI_EXIT=0`) | **7 passed; 0 failed**（含本轮新增 4 组边界与混合章节切换测试） |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib playback` | `0` (`STATE_PLAYBACK_EXIT=0`) | **4 passed; 0 failed** |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_media_core/Cargo.toml` | `0` (`MEDIA_EXIT=0`) | **9 passed; 0 failed** |
| `cd nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline RossiReaderVideoPage.test.tsx` | `1` (`NSH_WB_EXIT=1`) | 链接阶段阻塞于 `ort-sys`：缺少 `libonnxruntime`（`_OrtGetApiBase` undefined，`nsh-app-nsh-m3-4aa20876-describe` 失败） |
| `cd nsh/migration/screenshots/nsh100_rossi_video_page && /Users/glow/.nsh/bin/nsh test --target macos --offline RossiReaderVideoPageParity.test.tsx` | `1` (`NSH_PARITY2_EXIT=1`) | 逻辑用例 **1 passed (2ms)**（`routing, lifecycle, fallback, and scrub isolation pass in NSH 0.12.0`）；截图用例失败：`the window is not on screen` |

## 3. 静态审计结果

- `core/venire_state_core/src/domain/rossi_video_page.rs`: `925` 行 (`<=1000`)
- `core/venire_state_core/src/domain/rossi_video_page_tests.rs`: `398` 行 (`<=1000`)
- `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.tsx`: `503` 行 (`<=1000`)，代码零硬编码色值、零内联 SVG、零 `numberOfLines`

## 4. 阻塞项与未验证项（严禁伪造截图或 `VERIFIED`）

1. **`nsh/workbench` 的 `nsh test` 阻塞于 `ort-sys` 离线链接**：本机 `/opt/homebrew/lib/libonnxruntime*` 不存在，`--offline` 禁止自动下载，导致 `nsh-app-nsh-m3-4aa20876-describe` 链接失败。
2. **截图与四联图（`compare_parity.py`）缺失**：
   - NSH 侧零依赖 harness 已编译通过并跑通逻辑测试，但在执行 `app.screenshot(...)` 时报 `the window is not on screen`（宿主窗口不在可见屏幕上），未生成 PNG。
   - Flutter 侧 `nsh/migration/screenshots/` 尚无 Rossi Reader 视频页原版基线 PNG。
   - 因此本轮**未产出**四联图，**无**实测 `MAE` / `Match(<=12)`，保持 `PARTIAL`。
3. **共享热点接线待 Coordinator 合入**：`nsh/packages/reader-kit/src/rossi/index.ts` 导出 `RossiReaderVideoPage` 与 `RossiReaderView.tsx` 图文/视频混排挂载，以及 `dev.venire/media`（`NativePlaybackSurface`）与 `venire-state-nshm` 薄桥接接线。

## 5. 建议 Coordinator 后续动作

1. 在宿主屏幕亮起/解锁或可用桌面会话中重跑 `nsh/migration/screenshots/nsh100_rossi_video_page/RossiReaderVideoPageParity.test.tsx`，采集 NSH `normal`/`fallback`/`compact` 原图，并与同尺寸 Flutter Reader 视频页实机基线运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图与 `MAE` / `Match(<=12)`。
2. 配置 `ORT_LIB_PATH`（或安装 `onnxruntime`）以恢复 `nsh/workbench` 下的全量 `nsh test`。
3. 安排在 `nsh/packages/reader-kit/src/rossi/index.ts` 导出并挂载到 `RossiReaderView.tsx` / `dev.venire/media`。
