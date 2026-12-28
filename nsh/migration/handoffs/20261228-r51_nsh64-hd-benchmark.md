# Handoff: NSH-64 超高清压缩包加载速度基准对比报告（R51）

- **任务卡**: `backlog/tasks/nsh-64 - 超高清图与大压缩包加载速度基准对比测试-含艾西刻晴zip.md`
- **依赖**: `NSH-61`（Roselle/Rossi Reader 移植，当前状态 `To Do`）
- **来源 / 目标**: `worker` → `coordinator`
- **轮次**: `V28-NEW-NSH64-HD-BENCHMARK-R51`
- **日期**: `2026-12-28`
- **状态**: **PARTIAL**（已完成可复现基准脚本与只读样本实测；因 `NSH-61` 尚未完成 NSH Reader 真实运行态与 Rossi/Roselle 同机端到端挂载截图，未标为 `VERIFIED`）

## 1. 测试环境与样本指纹（绝对只读）

| 项目 | 实测值 |
| --- | --- |
| 硬件与系统 | Apple M4（10 核）、16 GiB RAM、`macOS-27.2.1-arm64` |
| Python / 解码器 | Python `3.13.18`、Pillow `13.0.0`（`avif: True`）、`/opt/homebrew/bin/avifdec` |
| Zeron CLI | `running (pid 47117)`，`synced` 模式 |
| 只读样本路径 | `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` |
| 样本大小 / mtime | `128,543,040` bytes (`122.59 MiB`) / `mtime_ns=1797864618774172000` |
| 归档条目 | 总计 `41` 条，图片 `40` 张（全部 `.avif`） |
| 压缩方式分布 | `ZIP_STORED (0)`: 35 张，`DEFLATE (8)`: 5 张 |
| 自然排序首图 | `艾西aiwest NO.003 刻晴花嫁 40P 545MB/1 (3).avif`（`2,838,585` bytes，STORED） |
| 最大单图 | `艾西aiwest NO.003 刻晴花嫁 40P 545MB/1 (36).avif`（`4,428,093` bytes） |
| 首图分辨率 / 裸帧体积 | **`9504 × 6336`（60.2 MP）**，单张 RGBA8 约 **`229.71 MiB`** |
| 样本完整性校验 | `archive_untouched: true`（运行前后 `st_size` 与 `st_mtime_ns` 完全一致，零修改/移动/入库） |

## 2. 可复现脚本与执行命令

- 基准脚本：`nsh/migration/tools/bench_hd_archive.py`
  - 支持参数：`--archive <path>`（默认 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`）、`--iterations <N>`、`--page-count <K>`、`--json-out <path>`。
  - 只读打开 ZIP（`'r'`），临时目录使用 `tempfile.TemporaryDirectory()` 并即时清理，零文件写入仓库或源目录。
- 实测命令（退出码 `0`）：
  ```bash
  python3 nsh/migration/tools/bench_hd_archive.py --archive "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip" --iterations 5 --page-count 10
  ```
- 补充 `avifdec` PNG 输出验证（因初次脚本使用 `.ppm` 返回 `exit_code=1`，已于脚本第 176 行修正为 `first.png`，单独实测退出码 `0`）：
  - `avifdec -j 1 --no-strict`: `7,048.77 ms`（含 60 MP PNG 重编码写盘）
  - `avifdec -j 4 --no-strict`: `4,176.01 ms`
  - `avifdec -j all --no-strict`: `5,844.54 ms`

## 3. 核心实测指标

### 3.1 归档索引与首图读取/解码

| 指标 | 冷启动 / 首次 | 热启动 p50 | 热启动 p95 / 范围 |
| --- | ---: | ---: | ---: |
| 归档打开 + 自然排序索引 | `8.933 ms` | `0.542 ms` | p95 `0.593 ms`（`0.500–0.605 ms`） |
| 首图字节读取（2.84 MB, NTFS 外置 SSD） | `47.818 ms` | `0.268 ms` | p95 `0.497 ms` |
| 首图解码（Pillow 13.0.0 libavif） | `496.49 ms` | `268.70 ms` | p95 `280.85 ms` |
| 200% 缩放 — 全图 Bilinear（19008×12672） | `2,000.16 ms` | — | — |
| 200% 缩放 — 视口分片裁剪（960×540→1920×1080） | `32.79 ms` | — | **相对全图提速 61.0×** |

### 3.2 连续 10 页翻页与并发预取模拟

| 指标 | p50 | p95 | 墙钟总耗时 / 加速比 |
| --- | ---: | ---: | ---: |
| 单页归档读取（含 NTFS 抖动） | `15.805 ms` | `99.72 ms` | — |
| 单页解码（Pillow libavif） | `299.92 ms` | `356.48 ms` | 串行总计 `2,880.24 ms` |
| 单页读+解端到端 | `343.43 ms` | `414.29 ms` | — |
| 2 线程并行预取解码 | — | — | `2,301.50 ms`（**1.25×**） |
| 4 线程并行预取解码 | — | — | `3,152.17 ms`（**0.91×，内存带宽与解码器内部线程争用导致变慢**） |

- **峰值 RSS 内存**: **`2,552.61 MiB`**（主要来自 60.2 MP 单帧 `229.71 MiB` 缓冲 + 4 线程并发解码内部 YUV 平面与分配器碎片）。

## 4. 瓶颈定位与 NSH Reader（`nshm` + TSX）可执行优化项

1. **最大瓶颈在 60 MP AVIF 解码与裸帧内存，不在 ZIP 索引**：索引热耗时 `< 0.6 ms`、STORED 条目读取 `< 0.5 ms`（热），但单张解码约 `269–300 ms` 且单帧占 `229.71 MiB`。
2. **禁止经 PNG 重编码落盘/跨桥传输**：`avifdec` 写 60 MP PNG 耗时高达 `4.18–7.05 s`，比内存解码慢 **15–26×**；Rust `nshm` 必须直接传递内存纹理句柄或按视口降采样后的 RGBA 缓冲区，绝不走 base64/PNG 临时文件。
3. **200% 缩放必须走视口分片/ROI 裁剪**：实测全图放大 `2,000.16 ms` vs 视口分片 `32.79 ms`（**61×** 差距），`nshm` 应在 Rust 侧维护金字塔缩略图 + 当前视口瓦片缓存。
4. **预取并发度严格限制在 1–2 个解码任务**：在 16 GiB 内存 Apple M4 上，2 线程预取提速 `1.25×`，4 线程反而退化至 `0.91×` 并推高 RSS 至 `2.55 GiB`；推荐 Rust `nshm` 预取队列默认 `max_concurrent_decodes = 2`，LRU 上限按字节数（如 `<= 1.0 GiB`）而非按页数计算。
5. **NTFS 外置 SSD 读取毛刺平滑**：10 页读取 p95 达 `99.72 ms`（p50 `15.81 ms`），建议后台 I/O 线程提前读取邻页原始压缩字节（仅 `2–4 MiB`/页，内存成本极低）再喂给解码池。

## 5. 阻塞说明与剩余步骤（为何未标 `VERIFIED`）

- 依赖任务 `NSH-61` 仍为 `To Do`，NSH Reader 与 Rossi/Roselle 的同机可交互端到端运行时尚未装配完成，因此本轮仅完成 **归档 I/O + 解码 + 缩放 + 并发预取基准脚本与实测报告**，未采集 Flutter/NSH 四联图对比。
- 后续待 `NSH-61` 就绪后：在同一台 Apple M4 上复跑 NSH Reader（`nshm` 后端）与 Rossi 原版打开 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 的真实 TTFP、翻页 p50/p95 与 RSS，补充对照表后再更新 `nsh-64` 验收状态。
