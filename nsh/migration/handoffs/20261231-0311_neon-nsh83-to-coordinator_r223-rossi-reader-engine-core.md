---
id: 20261231-0311_neon-nsh83-to-coordinator_r223-rossi-reader-engine-core
from: neon-nsh83
to: coordinator
task: NSH-83
type: handoff
status: open
created: 2026-12-31 03:11
---

## 摘要

本轮（`[V29-R223-NEON-NSH83]`）在核对 `NSH-83` 任务卡（`ordinal: 83000`，依赖 `NSH-82`）、`nsh/migration/ledger/reader-feature-ledger.json` 与 5 份已有 `nsh-83-*` 交接文件后，在 `vendor/rossi/rust/reader_engine/`（经 `core/rossi_rust/reader_engine` 软链接入）补齐了 4 个框架无关核心模块及对应单测，保持零 `gpui` / `nsh-core` / `flutter_rust_bridge` / `libmpv` 依赖，并经 `zeron-cli` 在 `glow-air` 上完成全量 `cargo test`（24/24 通过）。

## 补齐的核心模块与账本映射

- `vendor/rossi/rust/reader_engine/src/tile_plan.rs`（Rosier `pane.rs` / `ui.rs` / `ui_browse.rs` / `resize.rs` / `viewer.rs` 与 `rossi_tile_crop_planner.ts` 计算逻辑）：
  - `PlatformTierBudget::for_tier`（桌面 8K / 移动 4K / GPU 最大纹理边钳位）
  - `full_res_long`、`view_long`、`page_long`、`sharper_need`、`should_request_sharper`（>25% 迟滞）、`should_accept_sharper_arrival`（generation 门控）
  - `is_enlarged_for_nearest`、`wants_detail_crop`、`visible_part`（bilinear/nearest 裁剪与归一化视口）
  - `is_crisp_upscale_eligible`、`select_crisp_algorithm`（`ArtCnn2x` / `Lanczos3`）
  - `TileCropScheduler`（`detail_busy` / `detail_again` 合并与换页 generation 过期丢弃）
  - 三重防渗色公式：`anti_bleed_frame_layout`、`thumbnail_overscan_scale`、`roomy_scale_factor`
- `vendor/rossi/rust/reader_engine/src/trim.rs`（对应 `reader-feature-ledger.json`：`rossi-75` / `rossi-76` / `rossi-78` / `rossi-79`）：
  - `AutoTrimOptions`（参数钳位、`cache_key`、`protect` 外扩留边与裁切上限保护）
  - `detect_surface_trim` / `detect_pixels_trim`（直接复用 `wulfperl::margin_fit::detect_content_bbox`，零 FRB 依赖）
  - `MarginFitCache`（512 条有界 LRU 缓存，支持按页键与按文件版本键）
  - `PageTrimLayout`（按页与参数键记录、查询及失效）
- `vendor/rossi/rust/reader_engine/src/ambient.rs`（对应 `rossi-70` / `rossi-71`）：
  - `sample_edge_palette` / `sample_rgba` / `sample_luma8`（四边 6 色标采样、透明边跳过、尺寸无关固定开销）
  - `AmbientPalette::{flat, lerp_to, dimmed, to_probe_json}` 与 `parse_hex_color`
- `vendor/rossi/rust/reader_engine/src/enhance.rs`（对应 `rossi-96` / `rossi-98` / `rossi-100`）：
  - `evaluate_upscale_gate`（整数 `1.1x` 显示增益门限与 `48 MP` 输出像素上限、`force` 旁路）
  - `super_resolution_targets`（当前页优先的前后交错预取序）
  - `resolve_page_display_source`（原图对比旁路 > 烘焙译页 > 译文叠层 > 超分 > 原图唯一裁决）
- `vendor/rossi/rust/reader_engine/tests/core_modules.rs`：新增 5 组覆盖上述 4 个模块全部分支与边界条件的集成测试。

## 实测与验收证据

- **Zeron 状态检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`（`Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654`）
- **全量 Rust 单测与依赖树检查**（经 `zeron mcp` `run_command` 在 `glow-air` 执行）：
  - 命令：
    ```bash
    cd /Users/glow/Base/Code/Freya/Venire/vendor/rossi/rust/reader_engine && \
    CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    cargo test --no-fail-fast --offline --locked -j2 && \
    CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    cargo tree --offline --locked -p rossi-reader-engine | grep -E 'gpui|nsh-core|flutter_rust_bridge|libmpv' || echo 'ZERO_FORBIDDEN_DEPS'
    ```
  - 退出码：`0`
  - 测试结果：**24 passed, 0 failed, 0 ignored**
    - `src/lib.rs`（unit）：2 passed
    - `tests/archives.rs`：4 passed
    - `tests/core_modules.rs`：5 passed
    - `tests/order.rs`：3 passed
    - `tests/reader.rs`：10 passed
  - 依赖树检查：`ZERO_FORBIDDEN_DEPS`（零 `gpui` / `nsh-core` / `flutter_rust_bridge` / `libmpv`）
- **4-Panel Parity / Motion Keyframe Filmstrip**：`N/A`（本卡为纯无 UI Rust 核心引擎，无 NSH 组件视觉截图与动画帧带）。
- **构建路径说明**：因 `core/rossi_rust` 为指向 `../vendor/rossi/rust` 的软链，`rosier_backend/build.rs` 需从规范路径 `vendor/rossi/rust/reader_engine` 执行以定位 `vendor/rossi/vendor/rosier`。

## 涉及改动文件

- `vendor/rossi/rust/reader_engine/src/lib.rs`（导出 `ambient` / `enhance` / `tile_plan` / `trim`）
- `vendor/rossi/rust/reader_engine/src/tile_plan.rs`（新增）
- `vendor/rossi/rust/reader_engine/src/trim.rs`（新增）
- `vendor/rossi/rust/reader_engine/src/ambient.rs`（新增）
- `vendor/rossi/rust/reader_engine/src/enhance.rs`（新增）
- `vendor/rossi/rust/reader_engine/tests/core_modules.rs`（新增）
- `nsh/migration/handoffs/20261231-0311_neon-nsh83-to-coordinator_r223-rossi-reader-engine-core.md`（本交接文件）

## 剩余项与需要总控处理的事项

- [ ] 由总控合并 `nsh/migration/ledger/reader-feature-ledger.json`（本次新增核心证据覆盖 `rossi-70`/`71`/`75`/`76`/`78`/`79`/`96`/`98`/`100` 的 Rust 引擎层，宿主接线与 UI 验收仍归 NSH-84/85）。
- [ ] NSH-83 仍保留 `In Progress`（未标 `VERIFIED`）：待 NSH-82/87 正式无 UI 微基准对照、NSH-69 共用缩略图池合流、TS 侧薄适配收口及按「先子后主」提交 `vendor/rossi`。
