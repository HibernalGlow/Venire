# Handoff: 【V28-NEON-NSH64-HD-PERF-EXEC-R53】超高清压缩包基准实测与 Rossi 瓶颈对照报告

- **任务卡**: `backlog/tasks/nsh-64 - 超高清图与大压缩包加载速度基准对比测试-含艾西刻晴zip.md`（依赖 `NSH-61`，当前仍为 `To Do`）
- **轮次**: `V28-NEON-NSH64-HD-PERF-EXEC-R53`
- **日期**: `2026-12-28`
- **来源 / 目标**: `worker (r53)` → `coordinator`
- **状态**: **PARTIAL**（已完成只读样本 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 的 R53 真实归档索引、冷/热首图解码、连续 10 页翻页 p50/p95、全量 40 页压缩/分辨率探测、并发预取与 Rossi `gpu_present` 基线对照；因本机未检测到 `nsh` CLI 且 `NSH-61` 尚无 NSH Reader 端到端运行态与 Flutter Reader 真实基线截图，**未标为 `VERIFIED`**）
- **约束核验**: 未修改 `vendor/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`；样本文件绝对只读（零修改/移动/入库）。

---

## 1. 测试环境与样本指纹

| 项目 | 实测值 |
| --- | --- |
| 设备与系统 | Apple M4（10 核）、16 GiB RAM、`macOS-27.2.1-arm64-arm-64bit-Mach-O` |
| Python / 解码器 | Python `3.13.18`、Pillow `13.0.0`（`pillow_avif: true`）、`/opt/homebrew/bin/avifdec` |
| Zeron CLI | `running (pid 47117)`，`synced` 模式，`IPC: listening on 127.0.0.1:27654` |
| `nsh` CLI | **未安装/未在 `PATH` 及 `~/.local/bin`、`~/.nsh/bin`、`~/.cargo/bin`、`/opt/homebrew/bin` 找到** |
| 只读样本路径 | `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`（外置 NTFS SSD） |
| 样本大小 / mtime | `128,543,040` bytes（`122.59 MiB`）/ `mtime_ns=1797864618774172000` |
| 归档条目 | 总计 `41` 条，图片 `40` 张（全部 `.avif`） |
| 压缩方式分布 | `ZIP_STORED (0)`: 35 张，`DEFLATE (8)`: 5 张（压缩率 `99.8%–100.0%`，零收益） |
| 全量分辨率分布 | **仅 2 种：`9504×6336` 与 `6336×9504`（全部 60.2 MP）** |
| 自然排序首图 | `艾西aiwest NO.003 刻晴花嫁 40P 545MB/1 (3).avif`（`2,838,585` bytes，`STORED`） |
| 最大单图 | `艾西aiwest NO.003 刻晴花嫁 40P 545MB/1 (36).avif`（`4,428,093` bytes） |
| 单帧裸 RGBA8 体积 | **`229.71 MiB`**（完整 14 级 mip 链约 `306.28 MiB`，按需 2 级约 `287.14 MiB`） |
| 样本完整性校验 | `archive_untouched: true`（运行前后 `st_size` 与 `st_mtime_ns` 完全一致） |

---

## 2. 执行命令与退出码

| 检查项 | 命令 | 退出码 | 说明 |
| --- | --- | ---: | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`IPC: listening on 127.0.0.1:27654` |
| R53 基准实测 | `python3 nsh/migration/tools/bench_hd_archive.py --archive "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip" --iterations 5 --page-count 10 --json-out /tmp/nsh64_r53_bench.json` | `0` | 输出 JSON 至 `/tmp/nsh64_r53_bench.json`（不污染仓库），`archive_untouched: true` |
| 全量 40 页扫描 | 内联 Python 只读扫描 40 张 AVIF 压缩率、分辨率与头探测耗时 | `0` | `All 40 pages read+header-probe: 598.7ms`，`Untouched: True` |
| `nsh` 探测 | `which nsh` + 检查常见安装目录 | `0` | 本机无 `nsh` 可执行文件，无法跑 NSH Reader 实时运行态或四联图 |

**四联图与 Parity 说明**：本任务为只读性能基准测试，且仓库无 Flutter Reader 主视图实机基线截图、本机无 `nsh` 二进制，未产生原图/四联图路径及 `MAE` / `Match(<=12)`（不得虚构或标为 `VERIFIED`）。

---

## 3. R53 实测数据汇总

### 3.1 归档索引、首图读取与解码（与 R51 对比）

| 指标 | R53 冷启动 / 首次 | R53 热启动 p50 | R53 热启动 p95 / 范围 | R51 参考值 |
| --- | ---: | ---: | ---: | --- |
| 归档打开 + 自然排序索引 | **`1.606 ms`** | **`0.488 ms`** | p95 `0.737 ms`（`0.433–0.796 ms`） | 冷 `8.933 ms` / 热 p50 `0.542 ms` |
| 首图字节读取（2.84 MB） | **`54.806 ms`** | **`0.281 ms`** | p95 `0.499 ms` | 冷 `47.818 ms` / 热 p50 `0.268 ms` |
| 首图解码（Pillow 13.0.0 libavif） | **`481.47 ms`** | **`267.67 ms`** | p95 `288.53 ms` | 冷 `496.49 ms` / 热 p50 `268.70 ms` |
| `avifdec -j 1 --no-strict`（含写 PNG） | `7,056.50 ms` | — | — | `7,048.77 ms` |
| `avifdec -j all --no-strict`（含写 PNG） | `6,346.11 ms` | — | — | `5,844.54 ms` |
| 200% 缩放 — 全图 Bilinear（19008×12672） | `1,706.99 ms` | — | — | `2,000.16 ms` |
| 200% 缩放 — 视口分片裁剪（960×540→1920×1080） | **`36.06 ms`** | — | **相对全图提速 47.3×** | `32.79 ms`（61.0×） |

### 3.2 连续 10 页翻页与并发预取（含 `ZIP_STORED` 与 `DEFLATE` 混合样本）

本轮自然排序前 10 页包含 `7` 张 `ZIP_STORED (0)` 与 `3` 张 `DEFLATE (8)`（`1 (12).avif`、`1 (13).avif`、`1 (16).avif`）：

| 指标 | R53 p50 | R53 p95 | 墙钟总耗时 / 加速比 | R51 参考 |
| --- | ---: | ---: | ---: | --- |
| 单页归档读取（含 NTFS 抖动） | **`28.532 ms`** | **`105.459 ms`** | — | p50 `15.805 ms` / p95 `99.72 ms` |
| 单页解码（Pillow libavif） | **`278.94 ms`** | **`313.68 ms`** | 串行 `2,802.88 ms` | p50 `299.92 ms` / p95 `356.48 ms` |
| 单页读+解端到端 | **`309.92 ms`** | **`397.49 ms`** | — | p50 `343.43 ms` / p95 `414.29 ms` |
| 2 线程并行预取解码 | — | — | `2,942.13 ms`（**`0.95×`**） | `2,301.50 ms`（`1.25×`） |
| 4 线程并行预取解码 | — | — | `2,763.94 ms`（**`1.01×`**） | `3,152.17 ms`（`0.91×`） |

- **峰值 RSS 内存**: **`2,691.09 MiB`**（约 `2.63 GiB`，高于 R51 的 `2,552.61 MiB`）。
- **重要波动发现**：在 R53 中，2 线程与 4 线程并发解码几乎零加速（`0.95×` / `1.01×`），核心原因是 **libavif 内部已经多线程化**，叠加 60.2 MP 单帧 `229.71 MiB` 的内存带宽争用与分配器抖动，导致外层再开多线程反而吞吐原地踏步且推高 RSS 至 `2.69 GiB`。

### 3.3 全量 40 页头部探测与 `DEFLATE` 条目明细

- 全部 40 页顺序读取 + AVIF 头尺寸探测总耗时 **`598.7 ms`**（均值 `15.0 ms`/页）。
- 5 个 `DEFLATE (8)` 条目（压缩率全部 `>= 99.8%`，纯属无收益重压缩）：
  - `1 (12).avif`: `3.49 MB`（压缩后 `3.48 MB`, `99.8%`），`6336×9504`，read `2.40 ms`
  - `1 (13).avif`: `3.12 MB`（压缩后 `3.12 MB`, `99.9%`），`9504×6336`，read `3.08 ms`
  - `1 (16).avif`: `2.80 MB`（压缩后 `2.80 MB`, `100.0%`），`9504×6336`，read `1.73 ms`
  - `1 (23).avif`: `3.05 MB`（压缩后 `3.05 MB`, `100.0%`），`9504×6336`，read `64.01 ms`（NTFS 冷读毛刺）
  - `1 (25).avif`: `3.03 MB`（压缩后 `3.03 MB`, `100.0%`），`6336×9504`，read `109.09 ms`（NTFS 冷读毛刺）

---

## 4. 对照原版 / Rossi（`vendor/rossi/docs/macos_gpu_present_performance.md`）瓶颈定位

同为 Apple M4（16 GiB RAM）+ `9504×6336`（60.2 MP）输入，将 R53 Python 基准与 Rossi 原生 Release `gpu_present` 实测数据对照：

| 阶段 / 指标 | Rossi 原生 Release 参考 | R53 只读样本实测 | 耗时占比与结论 |
| --- | ---: | ---: | --- |
| 归档索引打开（热） | — | `0.488 ms` | **非瓶颈**（`< 0.2%`） |
| 压缩字节读取（热 / 10 页 p95） | — | `0.281 ms` / `105.459 ms` | 仅外置 NTFS SSD **冷读长尾抖动**明显 |
| 60.2 MP 单帧解码 | `decodeMs` 中位数 **`~246 ms`** | 热 p50 **`267.67 ms`**（翻页 p50 **`278.94 ms`**） | **绝对最大瓶颈**（占端到端翻页约 **85–90%**） |
| GPU 上传 + mip + 缩放 + 回读 | `renderMs` 中位数 **`~86 ms`**（冷页 p50 `331.24 ms`） | 全图 200% Bilinear `1,706.99 ms` vs 视口分片 **`36.06 ms`** | 第二瓶颈：必须走视口裁剪与源纹理复用 |
| 视口缓存命中呈现 | **`0.46–0.82 ms`**（p95 `0.77–1.06 ms`） | — | 缓存命中比冷解快 **`> 300×`** |
| 连续 resize 复用源像素 | p50 从 `360.28 ms` 降至 **`201.60 ms`**（省 `229.71 MiB` 上传） | — | 必须保留 `Weak<PagePixels>` 复用 |
| 经 PNG 重编码跨桥/写盘 | — | `avifdec` **`6,346–7,056 ms`** | 慢 **23–26×**，**绝对禁止** |

---

## 5. 可执行优化建议（面向 `NSH-61` / `rossi_reader_nshm`）

1. **P0 — 严禁外层多线程并发解码 60 MP AVIF，改为「单/双槽串行或限并发解码 + 独立轻量 I/O 预读」**：
   - R53 实测 2 线程（`0.95×`）与 4 线程（`1.01×`）并发解码几乎零提速，却把峰值 RSS 推到 **`2.69 GiB`**；建议 Rust `nshm` 默认 `max_concurrent_decodes = 1`（或最多 `2` 且受 `PixelBudget` 严格门控），并把解码器内部线程限制与外部队列对齐。
   - 同时由独立后台 I/O 线程预读邻页压缩字节（单页仅 `2.8–4.4 MB`，10 页合计仅 `~33 MB`），**彻底掩盖外置 NTFS SSD p95 `105.46 ms` 的冷读毛刺**。
2. **P0 — 全链零 PNG 重编码、零像素字节过 JS/TSX 桥**：
   - `avifdec` 写 60 MP PNG 耗时 `6.35–7.06 s`，比内存解码慢 **23–26×**。`rossi_reader_nshm` 必须将解码后的纹理保留在 Rust `nsh_gpu`（`wgpu`）侧，TSX 仅订阅轻量 `ReaderViewModel`（页码、宽高、调色板 Hex）。
3. **P0 — 强制启用视口分片/ROI 裁剪与按需 mip 分配**：
   - 200% 缩放全图 Bilinear 耗时 `1,706.99 ms`，视口分片仅 `36.06 ms`（**47.3× 差距**）。直接复用 `vendor/rossi/rust/gpu_present/src/tile_geometry.rs` 的半开区间无重叠裁剪，以及按采样级分配 mip 与 `Weak<PagePixels>` 源纹理复用（避免每次 resize 重复上传 `229.71 MiB`）。
4. **P1 — 启动时异步扫描元数据（~600 ms / 40 页）实现零抖动虚拟布局**：
   - 实测全量 40 页读取 + AVIF 尺寸头探测仅 `598.7 ms`，可在打开归档后台一次性补齐 `page_sizes[]`，避免条漫/缩略图条因未知纵横比产生重排跳动。
5. **P1 — 内存预算按字节硬顶而非按页数**：
   - 本样本每张解码后均占 **`229.71 MiB`**，若沿用“16 页缓存”但不限字节将达 **`3.68 GiB`**。必须严格对齐 Rossi `PageCache` 的 `raw_pages <= 3` 与 `bytes <= 1 GiB`（desktop）及 `pinned` 保护当前页；并接入系统 `TrimMemory(critical)`。
6. **P2 — 归档侧写入建议（仅作上游提示，绝不改动只读样本）**：
   - 本样本中 5 张 `DEFLATE` 条目压缩率为 `99.8%–100.0%`，未来打包 CBZ/ZIP 时对 `.avif`/`.jxl`/`.webp` 应统一使用 `ZIP_STORED (0)`，避免无收益解压开销。

---

## 6. 阻塞项与后续步骤

1. **依赖阻塞**：`NSH-61`（依赖 `NSH-60`）尚未落地 `rossi_reader_nshm` 与 Rossi 风格顶栏/底栏 NSH Reader。
2. **工具链阻塞**：当前环境未安装 `nsh` CLI，无法对 `nsh/spikes/reader-gpu` 执行 `nsh check --offline` 或启动 NSH Reader 采集端到端真实 TTFP 与翻页延迟。
3. **下一步**：待 `NSH-60`/`NSH-61` 就绪且 `nsh` CLI 恢复后，在同一台 Apple M4 上复跑 NSH Reader（`nshm` + `nsh_gpu`）vs Rossi 原版打开 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 的真实 TTFP、翻页 p50/p95、内存峰值及四联图对照，再更新 `nsh-64` 验收状态。
