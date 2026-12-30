---
id: 20261231-0736_hel-nsh83-to-coordinator_r237g-reader-engine-inventory
from: hel-nsh83
to: coordinator
task: NSH-83
type: handoff
status: open
created: 2026-12-31 07:36
---

## 摘要

本轮（`[V29-R237G-HEL-NSH-83]`）在依赖卡 `NSH-82` 仍为 `In Progress` 的前提下，按规范严格执行 **只读盘点与独立交接**，未修改任何源码、任务卡或共享热点文件。已核对 `core/`、`vendor/rossi/rust/reader_engine/`、`vendor/rossi/rust/rosier_backend/`、`vendor/rossi/rust/wulfperl/rosier_sources.json` 与 `nsh/packages/reader-kit/src/rossi/` 的模块边界，并在 `glow-air` 以统一构建目录完成 `rossi-reader-engine` 的依赖树核查与全量测试复验（24/24 通过，`TEST_EXIT=0`）。

## 任务卡与依赖核对

- **完整卡名**：`NSH-83` — `rossi-reader-engine：Rosier 阅读器逻辑移植为框架无关 Rust 核心（分级解码 + 局部高清 + 翻页许可 + 内存预算）`
- **Ordinal / 状态 / 里程碑**：`ordinal: 83000` / `In Progress` / `m-2` / `priority: high`
- **依赖状态**：`NSH-82`（`[先行门禁] Rosier 对标性能基准 Harness 与参考基线（艾西-刻晴.zip，同输入同结果目录，全渲染链路）`，`ordinal: 82000`）仍为 `In Progress`，未完成正式 A/A 噪声与全链路呈现基线。
- **基线仓库状态**：
  - `vendor/rossi`：`venire` 分支 HEAD `fec56ccc`（`2026-12-31 01:24:33 +0800 chore(rossi): update Cargo.lock for feature-gated breeze-core`）
  - `vendor/rossi/vendor/rosier`：HEAD `8ff696f`（`v0.23.0`），`git status --short` 为空（只读参考基线干净）。

## 现有模块与函数边界盘点

### 1. `core/` 下现有 reader 相关 Rust 模块

| 模块路径 | 行数 | 职责与公开 API 边界 |
| :--- | ---: | :--- |
| `core/venire_state_core/src/reader_source.rs` | 280 | 元数据级音源/图片解析与阅读进度状态机（像素不跨 RPC）：`BREEZE_SCHEME`、`is_breeze_scheme`、`is_valid_breeze_picture_url`、`step_breeze_chapter`、`resolve_image`、`resolve_image_with_scheme`、`ReaderProgressEvent`、`ReaderProgress`、`ReaderProgressView` |
| `core/venire_state_core/src/domain/reader_transform.rs` | 367 | 隔离缩放/平移/旋转域核心（与 `rossi_reader_contract.ts` 1:1 camelCase JSON 对齐，保证 `chrome_revision` 不变）：`ROSSI_ZOOM_{MIN,MAX,DEFAULT}`、`clamp_rossi_zoom`、`normalize_rossi_rotation_deg`、`ZoomPanTransform`、`ZoomPanPatch`、`ReaderIsolatedState`、`ReaderTransformEvent`、`update_zoom_pan_isolated`、`reduce_reader_transform` |
| `core/venire_state_core/tests/reader_source.rs` | — | `reader_source` 集成测试 |
| `core/rossi_rust` | 软链 | 指向 `../vendor/rossi/rust`，`rossi-reader-engine` 经此软链被 Venire 引用（注：`rosier_backend/build.rs` 需从规范路径 `vendor/rossi/rust/reader_engine` 构建以定位 `vendor/rossi/vendor/rosier`） |

### 2. `vendor/rossi/rust/reader_engine/`（框架无关独立 Rust crate）

| 文件 | 行数 | Rosier / 账本来源与公开边界 |
| :--- | ---: | :--- |
| `src/lib.rs` | 69 | 根导出：`PagePixels`（复用 `wulfperl::decode::PagePixels`）、`BookHandle`、`Budget`、`CacheStats`、`WHOLE_MAX`、`cut`、`Timings`、`Detail`、`FrameSet`、`ViewState`（默认 `Fit::Original` + `zoom: 1.0`），并导出子模块 `ambient` / `enhance` / `layout` / `scheduler` / `sorting` / `tile_plan` / `trim` |
| `src/engine.rs` | 538 | `BookHandle`、`Budget`、`CacheStats`：走 `RosierMediaBackend::{list_pages,read_page_bytes}`，支持归档与有序文件列表；默认 1:1 原像素留存活动页完整 RGBA，按页释放全尺寸缓冲 |
| `src/avif.rs` | 174 | 私有模块：`dav1d` + `mp4parse` 解码，8 位静图先缩 YUV 再转 RGBA；特殊格式回退 `wulfperl` |
| `src/raster.rs` | 163 | `WHOLE_MAX = 8192`、`MOST = 64_000_000`、`ALL = [0.,0.,1.,1.]`、`cut`（`fast_image_resize` 裁剪与缩放，256 行分段取消） |
| `src/layout.rs` | 185 | 复用 `rosier_backend::book::Layout`；公开 `Fit`、`spread`、`Rect`、`anti_bleed_pad`、`rotated_size`、`loupe`、`Column` |
| `src/scheduler.rs` | 216 | 复用 `wulfperl::page_load_scheduler::FsPageLoadScheduler` 与 `interleaved_prefetch_positions`；公开 `READ_BUDGET`（512 MiB）与 `prefetch`；内部 `Queue` 合并请求、`epoch` 淘汰、方向性预取与取消 |
| `src/sorting.rs` | 100 | `SortMode`、`PageOrder`（自然排序与手动移动保持源索引） |
| `src/tile_plan.rs` | 674 | 对应 `pane.rs` / `ui.rs` / `ui_browse.rs` / `resize.rs` / `viewer.rs` 与 `rossi_tile_crop_planner.ts`：`PlatformTier`、`PlatformTierBudget`、`full_res_long`、`view_long`、`page_long`、`sharper_need`、`should_request_sharper`、`should_accept_sharper_arrival`、`fit_rect`、`base_rect`、`drawn_long_px`、`is_enlarged_for_nearest`、`wants_detail_crop`、`visible_part`、`is_crisp_upscale_eligible`、`select_crisp_algorithm`、`TileCropScheduler`、`anti_bleed_frame_layout`、`thumbnail_overscan_scale`、`roomy_scale_factor` |
| `src/trim.rs` | 327 | 对应 `rossi-75`/`76`/`78`/`79`：`MARGIN_FIT_CACHE_MAX_ENTRIES = 512`、`TrimRect`、`AutoTrimOptions`、`detect_raw_trim`、`detect_surface_trim`、`detect_pixels_trim`、`MarginFitCache`、`PageTrimLayout` |
| `src/ambient.rs` | 327 | 对应 `rossi-70`/`71`：`AMBIENT_STOPS = 6`、`AMBIENT_DEPTH = 1`、`AmbientPalette`、`parse_hex_color`、`sample_edge_palette`、`sample_luma8`、`sample_rgba` |
| `src/enhance.rs` | 182 | 对应 `rossi-96`/`98`/`100`：`MIN_UPSCALE_RATIO = 1.1`、`MAX_UPSCALE_OUTPUT_PIXELS = 48_000_000`、`SWIN_UNET_TILE_SIZE = 384`、`SWIN_UNET_CONTEXT_OVERLAP = 64`、`UpscaleGateDecision`、`UpscaleGateResult`、`evaluate_upscale_gate`、`super_resolution_targets`、`PageDisplaySource`、`TranslatedPageDisplayChoice`、`PageDisplayFacts`、`resolve_page_display_source` |
| `tests/` | 890 | `archives.rs`（102 行，4 测试）、`core_modules.rs`（437 行，5 测试）、`order.rs`（111 行，3 测试）、`reader.rs`（240 行，10 测试） |

### 3. `rosier_sources.json` 与 `rosier_backend/src/stubs.rs` 核对

- **`vendor/rossi/rust/wulfperl/rosier_sources.json`**：已将 `src/viewer.rs`、`src/viewer/{around,column,crisp,loupe,pages,sync}.rs`、`src/mpv.rs`、`src/heif.rs`、`src/jxl.rs` 列入 `excluded_layers`；已主动抽取 `xml`、`by_path`、`query`、`queue`、`comic_info`、`exts`、`pixels`、`decoder`、`solid`、`solid_sevenz`、`solid_window`、`rarset`、`archive`、`media`、`book`。
- **`vendor/rossi/rust/rosier_backend/src/stubs.rs`**：`mpv`（`VIDEO_SUPPORTED = false`）、`jxl` / `heif`（探测返回 `None`，实际解码走 `wulfperl` 的 `dav1d` + `jxl-rs-mt`）、`dirs`、`layered`、`formats`、`motion`、`prefs`、`orient`（固定返回 `1`）、`resize`（临时 `image::imageops::resize` Triangle，供 `book::join_pages` 使用）。

### 4. TS 侧与 NSH 宿主侧现状（待后续批次收口）

- `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`（489 行）与 `rossi_tile_crop_planner.ts`（749 行）：计算逻辑已在 `core/venire_state_core/src/domain/reader_transform.rs` 和 `reader_engine/src/tile_plan.rs` 具备 Rust 实现，待 NSH-84/85 桥接完成后收口为薄适配与类型声明。
- `nsh/workbench/ext/venire-reader/src/`：`bindings.rs`、`controls.rs`、`gpu.rs`、`lib.rs`、`math_core.rs`、`original_archive.rs`、`reader_core.rs`、`session.rs`、`tests.rs`、`trace.rs`、`viewport.rs`。

## 迁移批次与验收步骤（待 NSH-82 就绪后执行）

1. **批次 B1 — 基线解阻（前置 `NSH-82`）**：完成数据集 A（`艾西-刻晴.zip`）与数据集 B（200 页 CBZ/CBR/CB7/PDF）在隔离图形环境下的 A/A 噪声及正式全链路呈现基线，产出 `build/perf/rosier-parity/<ts>-<commit>/`。
2. **批次 B2 — `rossi-reader-engine` 无 UI 微基准与缺口收口（`NSH-83`）**：
   - 在 Release profile（对齐 Rosier `opt-level`/`LTO`/`codegen-units`/`panic` + `mimalloc`）下跑通数据集 A 单页首帧解码、全尺寸解码、局部裁剪与峰值内存对照。
   - 收口 `thumbpool.rs`/`thumbcache.rs` 与 `NSH-69` 共用缩略图池合流；核查 `READ_BUDGET` 对未知条目估算与瞬时内存上界。
   - 补齐 `vendor/rossi/rust/rosier_backend/src/stubs.rs` 中 `orient`（JPEG/WebP EXIF 方向）与 `resize`（与 `fast_image_resize` 统一）的评估记录。
   - 完成 VideoToolbox AV1 硬解实验结论（当前会话探针已记录 `-12910` 限制，待补充完整实测结论）及 Android MediaCodec AV1 评估状态。
3. **批次 B3 — TS 薄适配与桥接回归（`NSH-84` / `NSH-85`）**：将 `rossi_reader_contract.ts` 与 `rossi_tile_crop_planner.ts` 计算路径完全委托至 Rust 核心，TS 仅保留类型与薄适配，跑通宿主 `nsh test --target macos --offline <Test>.test.tsx` 与桥接契约测试。
4. **批次 B4 — 账本与提交门禁**：按「先子后主」在 `vendor/rossi`（`venire` 分支）提交变更，更新 Venire gitlink 与 `nsh/migration/ledger/reader-feature-ledger.json`；全部 AC 附实测数据后方可从 `In Progress` 改为 `VERIFIED`。

## 实测与验收证据

- **Zeron 状态检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）
- **依赖树检查（零禁用依赖）**：
  - 工具链：`cargo 1.101.0 (6b5fa4792 2026-12-16)`（`/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin/cargo`），`pkg-config 3.0.11`，`dav1d 1.5.5`
  - 命令：`CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo tree --offline --locked -p rossi-reader-engine | grep -E 'gpui|nsh-core|flutter_rust_bridge|libmpv'`
  - 结果：`ZERO_FORBIDDEN_DEPS`（零 `gpui` / `nsh-core` / `flutter_rust_bridge` / `libmpv`）
- **全量 Rust 测试复验**（工作目录：`vendor/rossi/rust/reader_engine`）：
  - 命令：`CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --no-fail-fast --offline --locked -j2`
  - 退出码：`0`（`TEST_EXIT=0`，`Finished test profile [unoptimized] target(s) in 5m 44s`）
  - 通过明细（共 **24 passed, 0 failed, 0 ignored**）：
    - `unittests src/lib.rs`：2 passed（`scheduler::tests::pan_keeps_one_read_but_reversal_cancels_before_dispatch`、`scheduler::tests::detail_busy_keeps_one_pending_and_discards_stale_completion`）
    - `tests/archives.rs`：4 passed
    - `tests/core_modules.rs`：5 passed
    - `tests/order.rs`：3 passed
    - `tests/reader.rs`：10 passed
    - `Doc-tests rossi_reader_engine`：0 passed
- **4-Panel Parity / Motion Keyframe Filmstrip**：`N/A`（纯无 UI Rust 核心引擎与只读盘点任务，未产出或修改 UI 组件；不宣称 `VERIFIED`）。
- **源码改动**：无（未修改 `core/`、`vendor/`、`nsh/packages/`、`backlog/` 或任何共享热点文件）。

## 涉及改动文件

- `nsh/migration/handoffs/20261231-0736_hel-nsh83-to-coordinator_r237g-reader-engine-inventory.md`（仅新增本独立交接文件）

## 需要对方处理的事项 / 剩余门禁

- [ ] 待 `NSH-82` 完成正式 Rosier A/A 噪声与全链路呈现基线后，再推进 `NSH-83` Release 微基准对照与 `VERIFIED` 验收。
- [ ] 待协调 `NSH-69` 共用缩略图池合流、`rosier_backend/src/stubs.rs`（`orient`/`resize`）评估及 TS 侧薄适配收口。
- [ ] 按「先子后主」提交 `vendor/rossi`（当前本轮无源码修改）。
