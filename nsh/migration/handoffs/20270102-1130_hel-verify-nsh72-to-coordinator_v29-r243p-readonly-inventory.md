---
task_id: NSH-72
dispatch_id: V29-R243P-HEL-VERIFY-NSH72
from: hel-verify-nsh72
to: coordinator
tier: Helium
date: 2027-01-02
mode: readonly-static-inventory
status: PARTIAL (READONLY_INVENTORY_DONE; NO_BUILD_NO_SCREENSHOT_DISK_GUARD; NOT_VERIFIED)
touches_shared_files: false
touches_vendor: false
git_commit: false
---

# NSH-72 只读静态盘点：Rossi Reader 领域逻辑下沉 Rust Core 与零拷贝句柄桥接（含放大镜与径向菜单）

> **边界声明**：本轮严格只读盘点，**未修改**任何源码、`vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 或历史交接文件；仅新增本独立交接文件。受磁盘告警与本轮指令约束，**严禁并零执行** Cargo / nsh 构建与截图采样。未触碰 Telegram 对话及远程浏览器 / Quill 会话。

## 1. 环境、版本与任务卡核对

- **任务卡**：`backlog/tasks/nsh-72 - Rossi-Reader-领域逻辑下沉-Rust-Core-与零拷贝句柄桥接-含放大镜与径向菜单.md`
  - `id`: `NSH-72` / `status`: `To Do` / `priority`: `high` / `dependencies`: `[NSH-60, NSH-61]` / `labels`: `[rust-first, rossi, reader, nshm, gpu, p1]`
- **路线决策**：`backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md`（2026-12-29 路线更新：Reader 采用 **Rust `nsh-gpu` 视口 + TSX Rossi 顶栏/底栏**，以 Rosier 性能为硬门禁；2026-12-30 追加原像素 1:1 约束。冲突项以 `NSH-81..NSH-87` 新卡为准）。
- **仓库与子模块 HEAD**：
  - Venire 主仓：`2027-01-02 11:21:41 +0800 a1c477ff docs(handoffs): archive V29-R243O git commit handoff report`
  - `vendor/rossi`：`2027-01-01 21:18:24 +0800 45507647 chore(rossi): pin ort to rc.12 and enable wulfperl legacy-fm`
- **磁盘空间**：`df -h /` → `/dev/disk3s1s1 460Gi 13Gi 5.8Gi 69% /`（仍接近告警线，未执行构建/采样）。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`。
- **NSH CLI 版本**：
  - `build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`（`r240g` 记录 `nsh-m3` 要求 `0.12.0`）。
  - `/Users/glow/.nsh/bin/nsh` 在当前沙盒下 `Operation not permitted`。

## 2. 盘点矩阵：AC #1–#4 现状与源码依据

| 维度 | 期望 / OpenSpec | 当前源码实态 | 结论 / 缺口 |
| --- | --- | --- | --- |
| **AC #1 纯 Rust 算法核与零 UI/桥接依赖** | `rossi-reader-domain` / `rossi-reader-engine` 承接阅读模式、跨页拆分、裁切与预取，零 `nsh-core`/`gpui`/`frb` 依赖 | `vendor/rossi/rust/reader_engine/Cargo.toml` 仅依赖 `anyhow`、`fast_image_resize`、`wulfperl`、`rosier_backend`、`rayon`、`dav1d`、`mp4parse`（及可选 `ort`/`image`/`half`/`log`）。`src/` 下含 `ambient.rs`, `avif.rs`, `engine.rs`, `enhance.rs`, `layout.rs`, `lib.rs`, `raster.rs`, `scheduler.rs`, `sorting.rs`, `super_resolution.rs`, `tile_plan.rs`, `trim.rs`。`layout.rs` 已实现 `Fit`、`spread()`、`Rect::{visible_in, subrect}`、`ViewState::{viewport, placement}`、`anti_bleed_pad()`、`rotated_size()`、`loupe()`（zoom clamp `1.25..=8.`）、`Column::{new, visible}`。 | **已下沉**，零框架依赖；注意 `core/venire_state_core/src/domain/mod.rs:39` 声明了 `pub mod rossi_reader_engine;`，但磁盘上**不存在** `core/venire_state_core/src/domain/rossi_reader_engine.rs`（见缺口 G1）。 |
| **AC #1 Crux 领域切片** | 业务状态放纯 Rust Crux，单调 `revision`，不可变快照 | 1) `nsh/workbench/ext/venire-reader/src/reader_core.rs` 维护 `ReaderCore { revision: u64, model: ReaderViewModel, wheel: ReaderWheel, ... }`，带 `commit()` 单调/幂等增量、stale-session fencing、`dispatch`/`subscribe`/`execute`/`get_view_model`，并内置 `core_revision_is_monotonic_and_idempotent` 与 `view_model_stays_lightweight_without_pixel_or_ui_transient_keys` 两个单测。<br>2) `core/venire_state_core/src/domain/rossi_reader_session.rs` 已实现 `GlobalReadPreference`、`ComicReadPreferenceOverride`、`evaluate_super_resolution_condition`（含 `force_upscale` 绕过 48 MP 与 1.1× 门控）、`resolve_quick_read`、`VideoPageSessionState`、`RossiReaderSessionState`（含 `session_epoch` 隔离）。<br>3) `core/venire_state_core/src/domain/{reader_preferences,reader_transform,reader_wheel}.rs` 已存在。 | **主体已就绪**；`r240g` 记录的 `native_primitives` 重复声明在当前 `domain/mod.rs` 已不再出现。仍缺 `rossi_reader_engine.rs` 文件缺失排查与 `ReaderCore` 之外的 TS 平行逻辑清理（G1/G2）。 |
| **AC #2 零拷贝句柄桥接（无字节流 JSON）** | `nshm` 仅传资源 ID/句柄，严禁大图像/归档字节流 JSON 序列化 | `nsh/workbench/ext/venire-reader/src/lib.rs` 注册 `Reader`、`preview::ReaderPreview`、`bindings::OperationBinding` 与 `gpu_renderer("venire-reader/viewport", viewport::Viewport::default)`。`Open::parse`（`lib.rs:55-90`）校验 `Local { path }`（仅 `/`、`file:///`）、`Ptilo`、`BreezeComic`（仅 `/`、`https://`、`http://`、`file:///` 或 `venire_state_core::reader_source::is_valid_breeze_picture_url`）。`ReaderViewModel` 不含 `rgba`/`pixels`/`bytes`。 | **句柄边界合规**；缺口：`ReaderFacadeCommand`（`lib.rs:876+` / `reader_core.rs:235-242`）仅有 `Ping | Open | MemoryPressure | Close | ResetForTest`，尚无 `prefetch` / `cache_stats` / `trim_memory` 轻量观测回执（G3）。 |
| **AC #3 局部放大镜（Magnifier / Loupe）** | 原生手势 + 放大镜叠加，几何配置走 Rust，与缩放/翻页互不抢占 | `vendor/rossi/rust/reader_engine/src/layout.rs:107-127` 支持 `zoom.clamp(1.25, 8.)`。<br>`nsh/workbench/ext/venire-reader/src/viewport.rs:32-35, 735-764, 838-841` 已落地 `Input::loupe_zoom`、`set_animated_number("loupeZoom", v.clamp(1.25, 8.))` 及非零回退 `2.`（`r240g` 修复已保留在树上）。<br>`RossiNativeReader.tsx:104, 156, 184-185, 656-657, 704-705` 已暴露 `loupeZoom` prop，并将手势设为 `pan={loupe() ? { x: loupeX, y: loupeY } : ...}` 与 `pinch={loupe() ? undefined : { scale: pinch }}`。 | **基础冲突已修**；缺口：仍无显式 `idle | pan | pinch | loupe | radial` 手势仲裁锁状态机（仅靠 TSX `loupe()` 布尔条件切换）；且 `Nsh72RossiMagnifier.test.ts`（13,818 B）因磁盘/沙盒约束本轮未实跑（G4）。 |
| **AC #4 径向菜单（Radial Menu）与 `FabMenu` 归属** | 普通速拨用 `nsh-m3 FabMenu`；多环扇区 `flutter_ray_menu` 沉淀 `venire-ui` 并走 Rust 几何 | `nsh/workbench/ext/venire-reader/src/bindings.rs` 已薄封装 `wulfperl::operation_binding`（含 `action_catalog`、`default_config`、`accept_wheel_page`、`preset_bindings`、`resolve_nine_grid_cell`、`resolve_input`、`check_conflicts`、`validate_and_migrate_bundle`、`radial_layout`、`radial_hit_test`、`editor_dispatch`、`editor_view_model`、`editor_export_bundle` 及 8 个单测）。<br>`nsh/packages/reader-kit/src/rossi/RossiRadialMenuOverlay.tsx` 已消费 `radialLayout` 渲染 360px 圆周上的扁平 `<Card>` 胶囊按钮。 | **Rust 几何与命中已就绪**；缺口：`nsh/packages/venire-ui/src/components/` 下**无**通用 `RadialMenu` / `FabMenu` 原语；`RossiRadialMenuOverlay.tsx` 尚未接入 `OperationBinding.radialHitTest` 实现拖拽扇区选中，也未补齐多环扇区绘制（G5）。 |
| **TSX 残留逻辑核查** | TSX 仅保留绘制/布局/动画/瞬态输入 | `RossiNativeReader.tsx` **未**引用 `rossi_reader_lru.ts`（该文件仅被旧 `RossiReaderView.tsx:45`、3 个单测和 `index.ts` 引用）；但 `rossi_reader_contract.ts` 仍被 20 个文件引用，且仍导出 `computePrefetchWindow`（8/4/3）、`selectNextPrefetchBatch`、`computeVirtualizedViewport`、`updateZoomPanIsolated`、`resolveVisibleSpreadIndices`、`buildReaderDetailImagePayload` 等领域函数，与 Rust `reader_engine` / `viewport.rs` 存在并行重复。 | **主阅读器已切 Rust Core**；遗留重复导出待收口/标记 deprecated（G2）。 |
| **Flutter 基线与四联图 Parity** | Flutter vs NSH 四联图 `Match(<=12px) >= 95%` | `nsh/migration/screenshots/flutter_latest/rossi/` 为**空目录**（`count: 0`）。`nsh/migration/screenshots/r240g_hel_nsh72_reader/{compare,nsh}/` 均为空目录。 | **缺真实 Flutter Rossi 基线截图**与 NSH 实跑截图（G6）。 |

## 3. 核心缺口清单与可派发任务

| 编号 | 优先级 | 缺口描述 | 源码依据 | 建议派发任务 |
| --- | --- | --- | --- | --- |
| **G1** | P0 | `core/venire_state_core/src/domain/mod.rs:39` 声明 `pub mod rossi_reader_engine;`，但 `rossi_reader_engine.rs` 文件不存在，会导致 `venire_state_core` 编译风险（须核实是否被遗漏提交或重构残留）。 | `core/venire_state_core/src/domain/mod.rs:39` | 派发 `venire_state_core` owner 核查并补回/清理 `rossi_reader_engine` 模块声明，并在磁盘释放后跑 `cargo test --offline`。 |
| **G2** | P1 | TS 侧 `rossi_reader_contract.ts`（并行算法导出）与 `rossi_reader_lru.ts`（旧 `RossiReaderView.tsx` 仍引用）与 Rust `reader_engine` / `viewport.rs` LRU 预算（压力态 `0` / Android `96 MiB` / 桌面 `384 MiB`）存在双轨。 | `rossi_reader_contract.ts:266-460`、`rossi_reader_lru.ts:12-85`、`RossiReaderView.tsx:45`、`viewport.rs:774-782` | 明确 `RossiReaderView.tsx` 为纯降级/测试路径并冻结新增逻辑；将 `rossi_reader_contract.ts` 内的窗口/虚拟化/zoom-pan 算法标为 legacy-only 或迁出。 |
| **G3** | P1 | `ReaderFacadeCommand` 缺少 `prefetch` / `cache_stats` / `trim_memory` 轻量命令与回执（仅元数据/计数，零字节流）。 | `nsh/workbench/ext/venire-reader/src/reader_core.rs:235-242`、`lib.rs:876+` | 在 `reader_core.rs` + `lib.rs` 增量补充上述 3 个轻量诊断/控制命令与单测。 |
| **G4** | P1 | 放大镜缺少显式手势仲裁锁（`idle | pan | pinch | loupe | radial`），当前仅靠 TSX `loupe()` 布尔条件禁用 `pinch`；`Nsh72RossiMagnifier.test.ts` 未在当前树复跑。 | `RossiNativeReader.tsx:704-705`、`viewport.rs:735-764, 838-841`、`nsh/workbench/Nsh72RossiMagnifier.test.ts` | 抽离轻量手势锁（可放 `reader_core` 或独立纯 TS/Rust 仲裁器），磁盘恢复后实跑 `Nsh72RossiMagnifier.test.ts` 与 `venire-reader` 单测。 |
| **G5** | P1 | `nsh/packages/venire-ui/src/components/` 缺少通用 `RadialMenu` / `FabMenu` 原语；`RossiRadialMenuOverlay.tsx` 未接入 `OperationBinding.radialHitTest` 实现拖拽扇区命中，且 UI 仍为 360px 圆周上的扁平 `<Card>` 胶囊。 | `RossiRadialMenuOverlay.tsx:1-101`、`bindings.rs:237-248`、`nsh/packages/venire-ui/src/components/` | 明确通用 `FabMenu` 复用 `nsh-m3 0.3.3`；多环扇区 `RadialMenu` 沉淀至 `@venire/ui` 并接入 `radialHitTest` 拖拽选中与单测（需 coordinator 协调 `index.ts`）。 |
| **G6** | P1 | 缺少真实 Flutter Rossi Reader 基线图（`flutter_latest/rossi/` 为空），且 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`（`nsh-m3` 需要 `0.12.0`）。 | `nsh/migration/screenshots/flutter_latest/rossi/`、`build/nsh/nsh-latest/bin/nsh` | 由 coordinator 统一更新 `nsh-latest` 文档/软链至 `0.12.0`；磁盘释放（`>= 10Gi`）后补采真实 Flutter Rossi Reader 桌面/移动基线图与 NSH 截图，产出四联图并记录 MAE/Match。 |

## 4. 本轮未验证项（如实登记）

- **未执行** `cargo test`（`reader_engine`、`venire-reader`、`venire_state_core`）：受本轮指令「本机磁盘约 4.8Gi（<5Gi），严禁 Cargo/nsh 构建或截图采样」约束。
- **未执行** `nsh test`（`Nsh72RossiMagnifier.test.ts`、`RossiReaderR237qParity.test.tsx`）：同上磁盘约束，且 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`、`/Users/glow/.nsh/bin/nsh` 在沙盒内不可访问。
- **未执行** 真实截图采样与 `compare_parity.py` 四联图：同上磁盘约束，且 `flutter_latest/rossi/` 为空目录。
- **因此本卡状态保持 `PARTIAL / NOT_VERIFIED`**，不得标记为 `VERIFIED`。

## 5. 后续可执行验证命令（待磁盘清理至安全水位后）

```bash
export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target

cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/vendor/rossi/rust/reader_engine/Cargo.toml --offline --lib
cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-reader/Cargo.toml --offline --lib

(cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh72RossiMagnifier.test.ts)
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  <flutter_rossi_png> <nsh_rossi_png> <out_4panel_png> "NSH-72 Rossi Reader"
```
