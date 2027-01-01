---
id: 20270101-1035_hel-to-coordinator_v29-r239a-nsh113-audit
from: group-hel
to: coordinator
task: NSH-113
type: handoff
status: open
created: 2027-01-01 10:35
---

## 摘要

完成对 `NSH-113`（Crux 阅读器会话域：单书偏好、跨书导航、自动裁边与 AI 增强/视频编排状态纳管）的只读复核（标记：`[V29-R239A-HEL-NSH-113]`）。`core/venire_state_core/src/domain/rossi_reader_session.rs` 为真实非占位状态机且已接入 `VenireApp` / `VenireViewModel` / `StateFacade::rossi_query`，但 NSH Reader 侧仅接线了 4 个基础生命周期事件，且存在多处硬编码默认值、并行 TS 状态机旁路和缺失的 `HostOperation` 落盘处理器；**缺真实端到端 UI 落地证据与可执行截图，本轮不得标为 `VERIFIED`**。

## 卡片与依赖核对

- 卡片：`backlog/tasks/nsh-113 - Crux-阅读器会话域-单书偏好-跨书导航-自动裁边与AI增强状态纳管.md`
- `status`: `Done` | `ordinal`: `113000` | `milestone`: `m-2` | `priority`: `medium`
- `dependencies`: `NSH-108`、`NSH-93`
- 关联引用：`NSH-98`（OCR 翻译）、`NSH-99`（超分/上色）、`NSH-100`（视频页）

## 只读盘点结论（非占位 vs. 缺口）

### 1. Core Rust 切片（真实非占位实现）
- `core/venire_state_core/src/domain/rossi_reader_session.rs`
  - `GlobalReadPreference` / `ComicReadPreferenceOverride` + `resolve_with()`：真实覆写回退（但 `ComicReadPreferenceOverride` 缺少 `trim_threshold`、`ocr_display_mode` 覆写字段，与 `domain/reader_preferences.rs` 的 40+ 项稀疏设置模型尚未合并）。
  - `evaluate_super_resolution_condition()`：完整实现 `48_000_000` 像素预算、`1.1x` 增益阈值、动图跳过、禁用跳过与 `force_upscale` 旁路。
  - `resolve_quick_read()`：按「上次阅读章节 → 首个未读章节 → 首个有序章节」决策，并计算 `use_offline`。
  - `RossiReaderSessionState`：`OpenBook` 自增 `session_epoch` 并清空 OCR/增强/原图对比/视频态；`TurnPage` 翻页离开视频页自动置 `paused = true, active = false`；`SetOcrPageStatus` / `SetEnhancementPageStatus` 强校验 `epoch == self.session_epoch`；`view()` 从 `shelf_context_keys` 推导 `prev_book_key` / `next_book_key`。
- `core/venire_state_core/src/app.rs`（L844-863、L985）：已接入 `VenireEvent::RossiReaderSession` 与 `VenireViewModel.rossi_reader_session`。
- `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`（L201-218）：`StateFacade::rossi_query` 已暴露 `eval_sr_condition` 与 `resolve_quick_read`。

### 2. NSH Reader 真实消费点与缺失证据（防返工清单）
1. **单书偏好与全局偏好同步被截断（硬编码默认值）**
   - `nsh/workbench/src/rossiCruxBridge.ts:312-328`：`hydrateRossiReaderGlobalPreference` 仅传递 `readMode` 和 `doublePageMode`；`double_page_offset: false`、`auto_trim_enabled: false`、`trim_threshold: 16`、`sr_enabled: false`、`sr_model: "real_cugan"`、`colorize_enabled: false`、`ocr_enabled: false`、`ocr_display_mode: "overlay"` 全为硬编码默认值。
   - `nsh/workbench/src/rossiCruxBridge.ts:362-371`：`mergeRossiReaderPreferences` 仅回写 `readMode` 和 `doublePageMode`，其余字段全部丢失。
2. **跨书导航 `shelf_context_keys` 未传入**
   - `nsh/workbench/src/PtiloReaderHost.tsx:314-318` 调用 `openRossiReaderSession` 时未传 `shelfContextKeys`，导致真实阅读器内 `prev_book_key` / `next_book_key` 恒为空。
3. **5 个 Crux 事件与 2 个无状态查询在 NSH UI 侧零消费**
   - `nsh/workbench/src/` 与 `nsh/packages/reader-kit/src/` 中未检索到以下真实调用：`set_book_preference_override`、`set_ocr_page_status`、`set_enhancement_page_status`、`toggle_original_compare`、`update_video_state`，以及 `eval_sr_condition`、`resolve_quick_read`。
4. **并行 TS 状态机回退路径（未收口至 Crux）**
   - `nsh/packages/reader-kit/src/rossi/rossi_ocr_controller.ts`（L5 仅在注释中提及 Crux `session_epoch`）自行维护独立的 `sessionEpoch` / `pageStatus` / 缓存。
   - `nsh/packages/reader-kit/src/rossi/rossi_video_page_contract.ts` 自行维护独立的视频页会话与翻页释放状态机。
5. **`PersistRossiBookPreference` 无真实宿主落盘实现**
   - 仅在 `core/venire_state_core/src/effect.rs:119` 定义并于 `core/venire_state_core/src/app.rs:847` 发出；`core/` 与 `nsh/workbench/ext/` 中无真实处理器。`nsh/workbench/ext/venire-state-nshm/src/lib.rs:106` 的 `dispatch_and_resolve` 对 buffered effect 直接以 `HostAck::Ok` 确认。
   - `PtiloReaderHost.tsx:419-435` 实际仍直接调用 `saveRossiReaderPreferences` / `Storage.setItem` 落盘，绕过 Crux。

## 实测与验收证据

- Zeron 状态：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）。
- Rust 单测：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib rossi_reader_session -- --nocapture`
  - 结果：退出码 `1`；初始报 DNS 无法解析 `static.rust-lang.org`；显式设置 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo` 后报 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`，且 `ls /Users/glow/.rustup/toolchains/` 为 `Operation not permitted`（沙箱权限限制，未改动环境）。
- NSH 测试：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/src/rossiCruxBridge.test.ts` → 退出码 `0`，stderr/stdout 报告 `0 passed, 1 failed (149ms)`：`nsh has no module 'node:fs'`（该文件为 Bun 测试，非 `.test.tsx`）。
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/reader-kit/src/rossi/RossiOcrOverlay.test.tsx` → 退出码 `0`，stdout 报告 `no app around it (an App.tsx or nsh.json)`。
  - `/opt/homebrew/bin/bun test nsh/workbench/src/rossiCruxBridge.test.ts` → 在等待窗口内未完成（仅输出 `bun test v1.4.5`）。
- 4-Panel Parity：N/A（本卡为 Crux 纯状态域复核，无独立 Flutter/NSH UI showcase 与真实双端同状态原图，未伪造 `MAE` / `Match(<=12)`，因此**不得标记 `VERIFIED`**）。
- Motion Keyframe Filmstrip：N/A。

## 涉及改动文件

- 新增交接文件：`nsh/migration/handoffs/20270101-1035_hel-to-coordinator_v29-r239a-nsh113-audit.md`
- 未修改任何源码或共享热点文件（`theme.json`、`index.ts`、`ledger/`、`App.tsx`、`backlog/` 均保持原样）。

## 需要对方处理的事项 / 后续补齐清单

- [ ] 补全 `rossiCruxBridge.ts` 中 `hydrateRossiReaderGlobalPreference` 与 `mergeRossiReaderPreferences` 的全量字段映射（裁边/双页偏移/超分/上色/OCR），并接入 `set_book_preference_override` 与 `PersistRossiBookPreference` 真实宿主落盘。
- [ ] 在 `PtiloReaderHost.tsx` 打开书籍时传入 `shelfContextKeys`，打通 `prev_book_key` / `next_book_key` 跨书连读导航。
- [ ] 将 `rossi_ocr_controller.ts`（`NSH-98`）、超分条件/原图对比（`NSH-99`）、`rossi_video_page_contract.ts`（`NSH-100`）的事件回传至 `rossi_reader_session` 并在 UI 消费 `eval_sr_condition` / `resolve_quick_read`。
- [ ] 在非沙箱宿主终端补跑 `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib rossi_reader_session` 与 `bun test nsh/workbench/src/rossiCruxBridge.test.ts`，并补齐独立 Reader 会话态 `.test.tsx` 与双端四联图（`compare_parity.py`）后再评估 `VERIFIED`。
- [ ] 建议 coordinator 暂不将 `NSH-113` 记为 `VERIFIED`（当前证据对应 `PARTIAL / NEEDS_WIRING`）。
