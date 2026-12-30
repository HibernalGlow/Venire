# Handoff: 【V29-R227-HEL-NSH64】NSH-64 超高清图与大压缩包加载速度基准实跑报告

- **任务唯一标记**: `[V29-R227-HEL-NSH64]`
- **任务卡**: `backlog/tasks/nsh-64 - 超高清图与大压缩包加载速度基准对比测试-含艾西刻晴zip.md`（`NSH-64`，`priority: high`，依赖 `NSH-61` 当前仍为 `To Do`）
- **日期**: `2026-12-31`
- **分支 / HEAD**: `feat/nsh-ui-migration` / `d49b5afc`
- **执行模式**: Helium（不开启超额付费、不切 Neon；不修改业务源码、不修改共享热点文件、不 `git commit`）
- **来源 / 目标**: `worker (r227)` → `coordinator`
- **状态**: **PARTIAL**（已成功在 glow-air 对真实只读样本 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 实跑 `bench_hd_archive.py` 并产出独立 JSON 基准产物，完成与 Rossi 原生 Release 文档基线对照；因 `cargo` 沙箱阻塞导致 `nsh test` 退出码 `1`，且 `NSH-61` 端到端 NSH Reader 运行态与双端四联图尚未就绪，**不得标为 `VERIFIED`**）
- **变更与产物路径（均在独立目录，未改业务源码）**:
  - 独立基准结果：`nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`
  - 本交接文件：`nsh/migration/handoffs/20261231-r227_hel-nsh64-hd-bench.md`
  - 前序参考交接：`20261228-r51_nsh64-hd-benchmark.md`、`20261228-r53_neon-nsh64-hd-perf-exec.md`、`20261228-r61_nsh64-hd-bench.md`、`20261229-r83_hel-nsh64-65-audit.md`

---

## 1. 环境探测与命令退出码

| 检查项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`, `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| Zeron MCP | `custom_local_mcp__zeron:whoami` | 报错 | `ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized)` |
| NSH CLI 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| uv / Python | `/opt/homebrew/bin/uv --version && python3 --version` | `0` | `uv 0.13.15` / `Python 3.13.18` |
| 真实样本只读压测 | `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/bench_hd_archive.py --archive "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip" --iterations 5 --page-count 10 --thumb-count 10 --thumb-max-edge 320 --json-out nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json` | `0` | `archive_untouched: true`，完整落盘独立 JSON |
| NSH 单测（统一目标） | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh test --target macos --offline Nsh61ReaderLayout.test.ts RossiChromeContract.test.ts RossiTileCropPlanner.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（当前终端沙箱拦截 `/Users/glow/.cargo/` 返回 `Operation not permitted`） |
| 样本前后完整性 | `stat -f "size=%z mtime_ns=%Fm" "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"` | `0` | 前后完全一致：`size=128543040 mtime_ns=1797864618.774172000` |

**四联图与 Parity 说明**：本轮未获得 NSH Reader 与 Flutter/Rossi 同尺寸、同主题、同状态、同时间的运行态截图（`nsh/migration/screenshots/rossi_latest/macos/` 为空，且 `nsh test` 受 cargo 沙箱阻塞），故未生成四联图与 `MAE` / `Match(<=12)`，不虚构数值。

---

## 2. 样本指纹与 R227 实测结果

- **只读样本**: `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`（`128,543,040` bytes / `122.59 MiB`，`mtime_ns=1797864618774172000`，`archive_untouched: true`）
- **环境**: `macOS-27.2.1-arm64`（Apple M4），Python `3.13.18`，Pillow `13.0.0`（`pillow_avif: true`）
- **归档结构**: `41` 条目 / `40` 张 `.avif`（单一目录 `艾西aiwest NO.003 刻晴花嫁 40P 545MB`）；`ZIP_STORED (0)` `35` 张、`DEFLATE (8)` `5` 张（压缩率 `99.82%–99.99%`）
- **分辨率分布**: `9504×6336` 横屏 `21` 张、`6336×9504` 竖屏 `19` 张（全部 `60.2 MP`）；单页裸 RGBA8 `229.71 MiB`，全量 40 页 `9,188.44 MiB`（`8.97 GiB`）
- **文件大小分布**: min `241,994 B`、p50 `3,322,786 B`、p95 `4,070,524 B`、max `4,428,093 B`

### 2.1 加载耗时、翻页与缩放（对照 Rossi Release 基线及历史 R61）

| 指标 | R227 实测 | R61 参考 | Rossi 原生 Release 基线 | 结论 |
| --- | ---: | ---: | ---: | --- |
| 归档打开 + 自然排序索引（冷 / 热 p50 / 热 p95） | `4.729` / `0.931` / `1.348 ms` | `2.179` / `0.569` / `0.621 ms` | — | 非瓶颈（`< 1.5 ms`） |
| 首图读取 2.84 MB（冷 / 热 p50 / 热 p95） | `84.498` / `3.285` / `4.768 ms` | `50.670` / `0.265` / `0.488 ms` | — | 仅外置 NTFS 冷读毛刺明显 |
| 首图解码 Pillow libavif（冷 / 热 p50 / 热 p95） | `1,493.09` / `354.73` / `654.55 ms` | `608.75` / `334.63` / `439.06 ms` | `decodeMs` 中位数 **`~246 ms`** | **最大瓶颈**（占端到端翻页主体） |
| `avifdec` 写 PNG（`-j 1` / `-j all`） | `8,750.03` / `10,543.21 ms` | `6,807.00` / `5,914.58 ms` | — | 慢 **24.7–29.7×**，严禁 PNG 中转 |
| 200% 缩放（全图 Bilinear vs 视口分片） | `2,926.96` vs **`60.33 ms`**（**48.5×**） | `1,473.71` vs `23.59 ms`（62.5×） | 视口缓存命中 **`0.46–0.82 ms`** | 必须走 ROI 分片/按需 mip |
| 连续 10 页读取（p50 / p95） | `30.742` / `149.648 ms` | `28.463` / `161.012 ms` | — | 需独立 I/O 线程预读掩盖抖动 |
| 连续 10 页解码（p50 / p95） | `428.94` / `561.18 ms`（串行 `4,355.40 ms`） | `282.85` / `318.58 ms` | `renderMs` 中位数 `~86 ms` | 解码耗时占主体 |
| 连续 10 页读+解端到端（p50 / p95） | `464.81` / `623.43 ms` | `331.08` / `434.46 ms` | 冷页 p50 `331.24–338.42 ms` | 本轮系统负载高于 R61 |
| 并发预取（2 线程 / 4 线程加速比） | `7,792.22 ms`（**`0.56×`**）/ `5,889.46 ms`（**`0.74×`**） | `1.23×` / `0.66×` | — | **外层并发严禁超过 1–2** |
| 全量 40 页头探测 | `1,196.28 ms`（0 失败，read p95 `225.444 ms`） | `887.75 ms` | — | 打开后异步补齐 `page_sizes[]` |
| 缩略图 320px（Bilinear / Lanczos / WebP q80） | `328.03` / `814.46` / `11.93 ms`（均 `9.05 KiB`） | `84.82` / `253.81` / `5.70 ms` | — | Bilinear 快 **2.48×**，WebP 省 **29.4×** |
| 压测进程峰值 RSS | **`1,719.97 MiB`** | `2,587.42 MiB` | 双页 `cacheBytes`: `490.67–522.70 MiB` | 显著低于 R61 进程峰值 |

### 2.2 双轨 LRU 内存预算模拟（40 页，单页 `229.71 MiB`）

| 策略场景 | 配置上限 | 峰值内存 | 超预算 | 结束驻留 | 命中率 | 降级 / 淘汰 | 当前页保护 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | :---: |
| `naive_16_raw_no_byte_cap` | `16` 页无字节上限 | `3,675.38 MiB` | `0.00 MiB` | `3,675.38 MiB`（16 页） | `53.49%` | `0 / 24` | 是 |
| `rossi_desktop_1gib_dual_track` | `16` 页 / `raw<=3` / `1 GiB` | **`830.81 MiB`**（**-77.4%**） | `0.00 MiB` | `733.41 MiB`（5 页） | `52.33%` | `44 / 36` | 是 |
| `rossi_mobile_512mib_dual_track` | `8` 页 / `raw<=1` / `512 MiB` | **`251.29 MiB`**（**-93.2%**） | `0.00 MiB` | `243.20 MiB`（5 页） | `52.33%` | `85 / 36` | 是 |

---

## 3. 阻塞项与下一步建议

1. **沙箱阻塞 `cargo`**：`nsh test --target macos --offline` 因当前终端无法访问 `/Users/glow/.cargo/` 返回 `error run cargo metadata: No such file or directory (os error 2)`（退出码 `1`）。需在已暴露 `cargo` 的宿主终端复跑：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test \
     --target macos --offline \
     Nsh61ReaderLayout.test.ts RossiChromeContract.test.ts RossiTileCropPlanner.test.ts
   ```
2. **依赖未闭环**：`NSH-61` 仍为 `To Do`，NSH Reader (`venire-reader` / `nsh_gpu`) 尚缺对真实大归档的端到端 TTFP、翻页 p50/p95 与进程峰值 RSS 实测，以及 Flutter/Rossi vs NSH 同状态截图四联图（`nsh/migration/screenshots/rossi_latest/macos/` 当前为空）。
3. **优化优先级维持不变**：
   - 外层解码并发严格锁在 `1`（本轮 2 线程 `0.56×`、4 线程 `0.74×` 均为负加速），改用独立轻量 I/O 线程预读压缩字节掩盖外置 NTFS p95 `149.6–225.4 ms` 抖动。
   - 保持全链零 PNG 重编码与 Rust 侧纹理直呈，强制启用视口分片裁剪（本轮 `48.5×` 提速）与按字节硬顶双轨 LRU。
   - 缩略图统一使用 Bilinear 降采样 + WebP q80 缓存。
