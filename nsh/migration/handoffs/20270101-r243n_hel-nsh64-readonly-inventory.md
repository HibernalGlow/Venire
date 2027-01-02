---
id: 20270101-r243n_hel-nsh64-readonly-inventory
from: worker (r243n-hel)
to: coordinator
task: NSH-64
type: handoff
status: open
created: 2027-01-01 19:10
---

# Handoff: [V29-R243N-HEL-VERIFY-NSH64] NSH-64 只读静态盘点（超高清图与大压缩包加载速度基准对比测试，含艾西-刻晴.zip）

- **任务唯一标记**: `[V29-R243N-HEL-VERIFY-NSH64]`
- **任务卡**: `backlog/tasks/nsh-64 - 超高清图与大压缩包加载速度基准对比测试-含艾西刻晴zip.md`（`NSH-64`，`status: To Do`，`priority: high`，`dependencies: [NSH-61]`）
- **前置依赖**: `NSH-61`（`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`，`status: To Do`；2026-12-29 路线已更新为「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」，见 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md` 与 `NSH-81`..`NSH-87`）
- **仓库 HEAD**: `7dad9003`（较 R242R `074fbcb0` 已推进）
- **边界遵守**: 严格只读静态盘点；**零业务源码改动、零共享热点文件改动、零样本改动、零 Cargo/nsh 构建、零截图采样、零 `git commit`**；未触碰 Telegram / 远程浏览器 / Quill；仅追加本独立交接文件。
- **验收状态**: **READ-ONLY INVENTORY / NOT VERIFIED**（按任务约束本机低磁盘窗口严禁 Cargo/nsh 构建与截图采样，且缺 `nsh 0.12.0` CLI 对齐、`NSH-61` 闭环及 `rossi_latest/macos/` 双端真实截图，**严禁标为 `VERIFIED`**）。

---

## 1. 环境核查实测（零构建、零采样）

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘空间 | `df -h /` | `0` | `/`（`/dev/disk3s1s1`）：`460Gi` / `13Gi` 已用 / **`5.8Gi` 可用**（`69%`）；较任务提示约 `4.9Gi` 略升，仍按低磁盘门禁严禁构建与截图采样 |
| `/Volumes/BOX` 访达边界 | `df -h /Volumes/BOX` / `ls -la "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"` | `1` | `Operation not permitted`（当前会话未将 `/Volumes/BOX` 纳入关联目录）；样本只读指纹沿用已落盘的 `r242r` 与 `bench_keqing_r227.json` 实测值（见 §4） |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654` |
| 仓库 HEAD | `git rev-parse --short HEAD` | `0` | `7dad9003` |
| NSH CLI 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | **`nsh 0.11.1 (9b9260c)`**（与 `venire-reader/Cargo.toml` 锁定的 **`nsh-core = "=0.12.0"`、`nsh-gpu = "=0.12.0"`** 存在版本不匹配） |
| 关键文件行数 | `wc -l ...` | `0` | `nsh/workbench/App.tsx`: **`711` 行**（超 `AGENTS.md` `<= 600` 行目标）；`bench_hd_archive.py`: `636` 行；`open_book.py`: `32` 行；`compare_parity.py`: `79` 行；`archive_frames.rs`: `882` 行；`archive_tiles.rs`: `131` 行；`reader_core.rs`: `807` 行；`pipeline.rs`: `548` 行；`viewport.rs`: `881` 行 |
| 截图基线目录 | `ls -la nsh/migration/screenshots/rossi_latest/macos/` | `0` | **空目录（0 文件）** |

---

## 2. NSH 现状与源码逐项盘点

### 2.1 Rust Reader 扩展（`nsh/workbench/ext/venire-reader/`）

| 模块 / 文件 | 行数 / 大小 | 已实现能力（源码依据） | 与 NSH-64 性能基准关联 |
| --- | ---: | --- | --- |
| `Cargo.toml` | 1,898 B | 锁定 `nsh-core = "=0.12.0"`、`nsh-gpu = "=0.12.0"`、`nsh-platform-macos = "=0.12.0"`；直接复用 `rossi-reader-engine`（含 `super-resolution` feature）、`rossi_ocr_core`、`wulfperl`、`venire_state_core`、`venire_media_core` | **硬阻塞**：宿主 `build/nsh/nsh-latest/bin/nsh` 仍为 `0.11.1` |
| `src/lib.rs` | 40,025 B | 通过 `#[native_module("venire-reader")]` 注册 `Reader`、`preview::ReaderPreview`、`bindings::OperationBinding` 及 GPU 渲染器 `venire-reader/viewport`；`Reader` 暴露 `open`、`prepare_local`、`dispatch`、`subscribe`、`get_view_model`、`execute` 等稳定 `nshm` Facade | **缺口**：尚未暴露基准/遥测只读查询 Facade（如 `cache_stats()` / `last_timings()`），当前压测需依赖外部 `VENIRE_OPTRACE` 环境变量写 JSONL |
| `src/reader_core.rs` | 807 行 | 纯框架无关状态机（注释明确零 `nsh-core`/`nsh-gpu` 依赖）；维护 `ReaderViewModel`（轻量摘要、单调递增 `revision: u64`、幂等提交、会话隔离围栏 `session: u32`、内存压力计数 `memory_pressure_count`），单测禁止 `rgba`/`pixels`/`bytes` 等重字段入 ViewModel | 已满足 Crux 状态与轻快照红线；仅需补充可选性能遥测摘要（或独立只读诊断通道，避免污染主 ViewModel `revision`） |
| `src/archive_frames.rs` | 882 行 | `Backend::Local(Arc<BookHandle>)` / `Backend::Remote(Arc<Files>)`；单后台线程 `"archive-frames"`；`avif_hint()` 仅读前 64 KiB 探测唯一 `ispe` box 尺寸（避免为探测分辨率触发完整 AV1 解码）；`Budget { cache_bytes: 12 << 20, full_bytes: min(default/2, 192 << 20) }`；`tile_allowance()` 仅在 `free >= 3 << 30` 且 `pixels <= 64_000_000` 时允许空闲展开原生 YUV 平面；`display_lease: Option<Arc<()>>` 保护呈现纹理不被提前覆写；`pressure_at_open` 会话级隔离内存压力 | 架构设计高度对齐 Rosier 性能目标，直接决定 `艾西-刻晴.zip`（60.2 MP `.avif`）的首帧与翻页表现；**当前未实机复测** |
| `src/archive_tiles.rs` | 131 行 | 仅对大于 `AHEAD_BYTES`（32 MiB）或边长 `> 8192` 的大图切片为 **`1024×1024` BGRA Tile**，附带归一化 `rect: [f32; 4]`，使仅与当前 clip 相交的瓦片进入 GPUI 图集；支持 `0/90/180/270` 旋转单测 | 直接对应 `NSH-64` 的 200% 缩放 ROI 响应优势；但仍缺真实 60.2 MP 样本下的 GPU 上传耗时实测 |
| `src/trace.rs` | 2,689 B | 读取环境变量 `VENIRE_OPTRACE`，异步线程追加写事件流 JSONL 与 `.stages.jsonl`（含 `engineUs`、`archiveReadUs`、`decodeUs`、`resizeUs`、`uploadUs`、`gpuDoneMs`、`endpoint: "on_gpu_done"`） | 已有完备 GPU 端到端阶段打点；**缺口**：尚未串联为 `NSH-64` 自动化回归脚本输出，且未记录 `cache_hit` / `prefetched` / `rss_mib` |
| `src/bindings.rs` | 23,664 B | 薄 `nshm` 门面 `OperationBinding`，直调 `wulfperl::operation_binding` 与 `venire_state_core::domain::reader_bindings` | 职责清晰，与 NSH-64 性能解耦 |
| `src/pipeline.rs` / `src/viewport.rs` | 548 / 881 行 | GPU 视口渲染管线与增强/预览合成路径（本轮未逐行审计内部 shader，列为后续专项核查项） | 后续基准实测时需一并采集 `uploadUs` 与帧耗时 |
| `bench/open_book.py` | 32 行 | 生成 30,000 页 / ~1 GiB 随机序 `.cbz` 夹具（`ZIP_STORED`）配合 `READER_OPEN_FIXTURE=1` | 低磁盘期间**严禁**在 `/` 生成该 1 GiB 夹具 |

### 2.2 纯 Rust Core（`core/venire_state_core/src/domain/`）

已存在以下与 Reader / 预算相关的纯 Rust 领域切片（零 UI/桥接污染）：
- `rossi_reader_engine/`（`mod.rs` 25,634 B、`math.rs` 18,505 B、`tests.rs` 8,129 B）
- `rossi_reader_session.rs`（25,747 B）
- `reader_wheel.rs`（5,422 B）、`reader_transform.rs`（13,095 B）、`reader_preferences.rs`（8,885 B）、`reader_bindings/`
- `thumb_budget.rs`（21,029 B）

### 2.3 NSH TSX `reader-kit`（`nsh/packages/reader-kit/src/rossi/`，共 56 项）

- UI 壳与控件：`RossiNativeReader.tsx`（46,479 B）、`RossiReaderTopBar.tsx`（31,468 B）、`RossiReaderBottomBar.tsx`（23,683 B）、`RossiReaderOverlayHud.tsx`、`RossiReaderSettingsPopover.tsx`、`RossiPageOverview.tsx`、`RossiPageThumbnail.tsx`、`RossiOcrOverlay.tsx`、`RossiTranslatePopover.tsx`、`RossiUpscalePopover.tsx`、`RossiReaderVideoPage.tsx` 等。
- **发现平行 TS 参考实现（需明确边界）**：
  - `rossi_reader_lru.ts`（10,364 B）：纯 TS 参考模型 `RossiPageLruCache`（默认 `16` 页 / `3` raw / `1 GiB` / warning `4` 页），注释说明其 1:1 映射 `vendor/rossi/rust/gpu_present/src/mac_presenter/cache.rs` 供 Bun/Node 单测与 `bench_hd_archive.py` 预算模拟使用。
  - **边界风险**：严禁在 TSX 运行时以 `RossiPageLruCache` 替代 Rust `archive_frames.rs` / `rossi-reader-engine` 的真实缓存调度，保持 TS 侧仅作纯参考/单测契约，真实缓存与驱逐全量留在 Rust `nshm` 侧。
- `nsh/packages/reader-kit/src/rossi/` 下已有契约/管线测试：`rossi_reader_preload_lru.test.ts`、`rossi_reader_pipeline_integration.test.ts`、`rossi_native_session.test.ts`、`rossi_tile_crop_planner.test.ts`、`rossi_reader_r65_closed_loop.test.ts` 等。

### 2.4 OpenSpec / 规范对照（`backlog/docs/specs/` & `backlog/decisions/`）

- 13 份长期规范已迁移至 `backlog/docs/specs/`（`backend-contracts.md`、`motion-tier-system.md`、`navigation.md`、`shared-data.md`、`venire-design-system-tactile-expressive.md`、`ptilo-reader-auto-save.md` 等），根目录已无 `openspec/`。
- `NSH-61` 2026-12-29 决策更新明确：Reader 已从「纯 TSX + 多层 `<Image>`」切换为 **「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」**，以 Rosier 性能为硬门槛（`backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md` 与 `NSH-81`..`NSH-87`）。`NSH-64` 验收口径应以该最新路线为准。

---

## 3. Rust Core / `nshm` 下沉边界与缺口汇总

| 维度 | 现状（已下沉） | 缺口 / 风险 | 严重度 |
| --- | --- | --- | --- |
| 归档索引、解码、Tile 切片、预取队列 | 全量在 `venire-reader`（`archive_frames.rs` / `archive_tiles.rs`）+ `rossi-reader-engine` | `nsh` CLI (`0.11.1`) 与 `venire-reader/Cargo.toml` (`nsh-core/nsh-gpu = 0.12.0`) 版本脱节，阻断离线单测与编译 | **P0 阻塞** |
| 状态机与轻快照 | `reader_core.rs` + `core/venire_state_core/src/domain/rossi_reader_*` | 需核查 `RossiNativeReader.tsx`（46 KB）是否仍残留任何平行缓存/排序/翻页计时状态 | P1 |
| GPU 阶段打点与性能遥测 | `src/trace.rs` 已有 `VENIRE_OPTRACE` JSONL（6 阶段 + `on_gpu_done`） | 未补齐 `cache_hit` / `prefetched` / `rss_mib` 字段；`Reader` `nshm` Facade 缺少只读 `get_perf_snapshot()` 诊断接口（无 I/O 副作用） | P1 |
| 缓存调度单一真源 | Rust `archive_frames.rs` 持有真实 `BookHandle` + `Budget` | `rossi_reader_lru.ts`（TS）与 Rust 侧并存，需在文档/注释与导入门禁中明令禁止 TSX 运行时消费 TS LRU 做真实驱逐 | P2 |
| 壳层代码规范 | `App.tsx` 负责顶层装配 | **`nsh/workbench/App.tsx` 当前 `711` 行**，超出 `AGENTS.md` `<= 600` 行目标 | P1 |
| 真实样本端到端对比 | `bench_hd_archive.py`（636 行）+ `bench_keqing_r227.json`（Python/Pillow 参考） | 缺 **NSH Reader (`venire-reader`) 真实进程**与 **Rossi 原版**对 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 的同口径端到端实测对比 | **P0 缺口** |
| 视觉四联图基线 | `compare_parity.py`（79 行）就绪 | `nsh/migration/screenshots/rossi_latest/macos/` **为空（0 文件）**，无 Rossi vs NSH Reader 同状态截图与 `MAE`/`Match(<=12)` | **P0 缺口** |

---

## 4. 样本与历史实测基线参考（未在本轮复跑）

- **只读主样本**: `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`（本轮因 `/Volumes/BOX` 未关联被沙箱拦截，以下指纹与数字均直接引自已落盘的 `r242r` 与 `nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`）：
  - 大小 `128,543,040 B`（`122.59 MiB`），`mtime_ns = 1797864618.774172000`，`41` 条目 / `40` 张 `.avif`（`9504×6336` 21 张、`6336×9504` 19 张，均 `60.2 MP`；`ZIP_STORED` 35、`DEFLATE` 5）。
  - R227 关键基准值：索引冷 `4.729 ms` / 热 p50 `0.931 ms` / 热 p95 `1.348 ms`；首图读冷 `84.498 ms` / 热 p50 `3.285 ms`；首图 Pillow libavif 解码冷 `1,493.09 ms` / 热 p50 `354.73 ms` / 热 p95 `654.55 ms`；`avifdec` 写 PNG 慢 `24.7–29.7×`（`8,750–10,543 ms`）；200% 缩放全图 Bilinear `2,926.96 ms` vs 视口 ROI `60.33 ms`（`48.5×`）；连续 10 页读+解 p50 `464.81 ms` / p95 `623.43 ms`；双轨 LRU 模拟桌面峰值 `830.81 MiB`、移动 `251.29 MiB`（`over_budget == 0`）。

---

## 5. 可派发任务清单（按解冻顺序与源码依据）

| 优先级 | 建议任务 | 归属 / 依赖 | 精确源码与验收依据 |
| --- | --- | --- | --- |
| **P0-1** | **恢复磁盘余量并对齐 `nsh` CLI 至 `0.12.0`** | 协调者 / 环境 | 当前 `/` 可用 `5.8Gi`，`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh/workbench/ext/venire-reader/Cargo.toml` 已锁定 `nsh-core = "=0.12.0"`、`nsh-gpu = "=0.12.0"`；解冻阈值建议 `/` `>= 10Gi` |
| **P0-2** | **补齐 `NSH-61`（`NSH-81`..`NSH-87`）端到端闭环** | Reader 组 | `backlog/tasks/nsh-61*.md` 当前仍 `To Do`；完成后作为 `NSH-64` 硬前置解除 |
| **P0-3** | **采集 Rossi 原版桌面端基线截图** | 截图 / 基线组 | `nsh/migration/screenshots/rossi_latest/macos/` 当前为空；须在同尺寸/同主题/同状态补齐基线，再用 `nsh/migration/tools/compare_parity.py` 产出四联图与 `MAE`/`Match(<=12)`（门禁 `>= 95%`） |
| **P1-1** | **扩展 `trace.rs` 遥测并暴露只读性能快照（可选）** | Rust Reader 组 | 在 `nsh/workbench/ext/venire-reader/src/trace.rs` 增补 `cacheHit`、`prefetched`、`rssMib` 字段，并在 `src/lib.rs` 评估是否暴露只读 `get_perf_snapshot()` 供自动化基准脚本读取 |
| **P1-2** | **静态审计 `RossiNativeReader.tsx` 与 `rossi_reader_lru.ts` 边界** | Reader TSX 组 | 核查 `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`（46 KB）确保零业务缓存/驱逐平行状态，明确 `rossi_reader_lru.ts` 仅作纯参考单测 |
| **P1-3** | **拆分 `nsh/workbench/App.tsx` 至 `<= 600` 行** | 壳层组 / 协调者 | 当前 `711` 行（实测 `wc -l`），违反 `AGENTS.md` `<= 600` 行目标（与 `NSH-64` 无冲突，建议并行推进） |
| **P0-4** | **解冻后执行全量只读基准复测 + `VENIRE_OPTRACE` 对比** | 基准验证组（依赖 P0-1/P0-2） | 执行 `uv run --no-project --with pillow python nsh/migration/tools/bench_hd_archive.py --archive "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip" --json-out nsh/migration/benchmarks/<round>_nsh64/bench_keqing.json`，并实测 `venire-reader` 在 `VENIRE_OPTRACE` 下的 TTFP、翻页 p50/p95、200% ROI 缩放与 RSS；`open_book.py` 的 1 GiB 夹具须输出到 `/Volumes/BOX/` 临时路径 |

---

## 6. 变更文件与未验证项

- **新增独立交接文件**: `nsh/migration/handoffs/20270101-r243n_hel-nsh64-readonly-inventory.md`
- **零修改项**: 零源码、零配置、零共享热点文件、零样本改动、零构建产物、零截图生成。
- **未验证项与阻塞路径（严禁标为 `VERIFIED`）**:
  - 低磁盘窗口（`/` 可用 `5.8Gi`，提示约 `4.9Gi < 5Gi`）按约束严格未执行任何 `cargo` / `nsh test` / `bench_hd_archive.py` 实跑 / 截图采样。
  - `build/nsh/nsh-latest/bin/nsh` (`0.11.1`) 与 `venire-reader/Cargo.toml` (`nsh-core/nsh-gpu = 0.12.0`) 版本不匹配。
  - 当前会话未关联 `/Volumes/BOX`，未直读 `艾西-刻晴.zip` 本轮 `stat`。
  - `nsh/migration/screenshots/rossi_latest/macos/` 为空，无双端截图与 `MAE`/`Match(<=12)`。
  - `NSH-61` 仍为 `To Do`，NSH Reader 端到端真实样本压测未闭环。
