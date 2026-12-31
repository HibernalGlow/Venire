---
id: 20261231-r237l_hel-nsh64-readonly-inventory
from: worker (r237l-hel)
to: coordinator
task: NSH-64
type: handoff
status: open
created: 2026-12-31 07:53
---

# Handoff: [V29-R237L-HEL-NSH-64] NSH-64 无冲突只读盘点与可执行测试清单

- **任务唯一标记**: `[V29-R237L-HEL-NSH-64]`
- **任务卡**: `backlog/tasks/nsh-64 - 超高清图与大压缩包加载速度基准对比测试-含艾西刻晴zip.md`（`NSH-64`，`priority: high`，`status: To Do`）
- **前置依赖**: `NSH-61`（`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`，当前 `status: To Do`，2026-12-29 已更新路线为「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」，见 NSH-81..NSH-87）
- **仓库 HEAD**: `1d303c0e`
- **边界遵守**: 严格只读盘点，**零业务源码修改、零共享热点文件修改、零样本修改、零 `git commit`**；仅追加本独立交接文件。
- **状态**: **PARTIAL / READ-ONLY INVENTORY**（缺 `NSH-61` 端到端运行态、缺 `cargo` 宿主机执行环境、缺 Rossi/NSH 同状态四联图，**不得标为 `VERIFIED`**）

---

## 摘要

完成 `NSH-64` 的只读盘点：核对了现有基准脚本 `nsh/migration/tools/bench_hd_archive.py`（636 行）、既有实测产物 `nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`、`艾西-刻晴.zip` 样本口径与前序交接（R61/R227），以及 `nsh/packages/reader-kit/src/rossi/` 与 `nsh/workbench/` 相关测试资产；输出可直接复跑的测试清单与量化指标阈值。

---

## 1. 环境探测与实跑命令结果

| 检查项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| NSH CLI 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| uv / Python | `/opt/homebrew/bin/uv --version && python3 --version` | `0` | `uv 0.13.15 (Homebrew 2026-12-12 aarch64-apple-darwin)`、`Python 3.13.18`（注：默认 `/bin/sh` PATH 不含 `uv`，需显式用 `/opt/homebrew/bin/uv`） |
| 关键文件行数 | `wc -l nsh/migration/tools/bench_hd_archive.py nsh/workbench/App.tsx nsh/migration/tools/compare_parity.py` | `0` | `bench_hd_archive.py`: **636 行**；`App.tsx`: **555 行**（满足 `<= 600` 行目标）；`compare_parity.py`: **79 行** |
| 仓库 HEAD | `git rev-parse --short HEAD` | `0` | `1d303c0e` |
| NSH 单测（统一构建目标） | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh61ReaderLayout.test.ts RossiChromeContract.test.ts RossiTileCropPlanner.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（当前终端沙箱无法访问 cargo/toolchain） |
| 只读样本 `stat` | `stat -f "size=%z mtime_ns=%Fm" "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"` | `1` | `Operation not permitted`（本轮 `client:run_command` 沙箱未放行 `/Volumes/BOX/1Hub/EH`；历史值见下方 R227 JSON 核对） |
| Rossi 桌面截图基线目录 | `ls -la nsh/migration/screenshots/rossi_latest/macos/` | `0` | 目录为空（0 个文件） |

---

## 2. 现有基准脚本、样本与口径盘点

### 2.1 基准脚本：`nsh/migration/tools/bench_hd_archive.py`（636 行）

- **默认只读样本**: `DEFAULT_ARCHIVE = "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"`
- **支持扩展名**: `.avif`, `.jxl`, `.webp`, `.png`, `.jpg`, `.jpeg`, `.gif`, `.bmp`
- **CLI 参数**:
  - `--archive`（默认 `DEFAULT_ARCHIVE`）：只读 zip 路径
  - `--iterations`（默认 `5`）：热启动重复次数
  - `--page-count`（默认 `10`）：连续翻页测试页数
  - `--thumb-count`（默认 `10`）：缩略图压测页数
  - `--thumb-max-edge`（默认 `320`）：缩略图最长边像素
  - `--no-scan-all`：跳过全量 40 页头探测与内存预算模拟
  - `--json-out`：输出 JSON 路径（需放独立目录或 `/tmp/`）
- **核心测试阶段与口径**:
  1. `inspect_archive()` + `bench_warm_index()`：归档打开 + 自然排序索引（冷启动单次 / 热启动 `min`/`p50`/`mean`/`p95`/`max`）
  2. `bench_first_image()`：首图字节读取（冷 / 热 p50 / p95）、Pillow libavif 解码（冷 / 热 p50 / p95）、可选 `avifdec`（`-j 1` / `-j all` 含写 PNG 对照）、200% 缩放（全图 Bilinear vs 视口分片 `960×540 → 1920×1080` ROI 裁剪）
  3. `bench_page_turns()`：连续 `N` 页读取、解码、读+解端到端 `p50`/`p95`，以及串行 vs 2 线程 vs 4 线程并行预取墙钟耗时与加速比
  4. `bench_thumbnails()`：最长边 `320px` 下 Bilinear vs Lanczos 缩放耗时、WebP q80 编码耗时及平均体积（裸 RGBA vs WebP）
  5. `scan_archive_distribution()`：全量只读头探测（不解像素），输出目录分布、分辨率与方向分布、文件大小分位、`DEFLATE` 条目压缩率、裸 RGBA8 总量
  6. `bench_memory_budget()`：1:1 模拟 `RossiPageLruCache` 双轨 LRU 与 `trimMemory(warning@p20 | critical@p35)`，对比 `naive_16_raw_no_byte_cap` / `rossi_desktop_1gib_dual_track` / `rossi_mobile_512mib_dual_track`
  7. **样本完整性门禁**: 运行前后校验 `st_size` 与 `st_mtime_ns`，任一变化返回退出码 `2`（`archive_untouched: false`）。

### 2.2 样本指纹与既有产物核对（来源：`nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`）

- **样本路径**: `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`（绝对只读，严禁修改/删除/移动/复制入库）
- **指纹**: `128,543,040` bytes（`122.59 MiB`），`mtime_ns = 1797864618774172000`，`archive_untouched: true`
- **环境**: `macOS-27.2.1-arm64`（Apple M4）、Python `3.13.18`、Pillow `13.0.0`（`pillow_avif: true`）
- **内容结构**: `41` 条目 / `40` 张 `.avif`（单一目录 `艾西aiwest NO.003 刻晴花嫁 40P 545MB`）；`ZIP_STORED (0)` `35` 张、`DEFLATE (8)` `5` 张（压缩率 `99.82%–99.99%`）
- **分辨率**: `9504×6336` 横屏 `21` 张、`6336×9504` 竖屏 `19` 张（均 `60.2 MP`）；单页裸 RGBA8 `229.71 MiB`，全量 40 页 `9,188.44 MiB`（`8.97 GiB`）
- **单页字节分布**: min `241,994 B`、p50 `3,322,786 B`、p95 `4,070,524 B`、max `4,428,093 B`
- **首图**: `艾西aiwest NO.003 刻晴花嫁 40P 545MB/1 (3).avif`（`2,838,585 B`，`compress_type: 0`，`9504×6336`）
- **最大图**: `艾西aiwest NO.003 刻晴花嫁 40P 545MB/1 (36).avif`（`4,428,093 B`）

### 2.3 相关 NSH Reader 代码与测试资产

- `nsh/packages/reader-kit/src/rossi/`（26 项）：含 `RossiNativeReader.tsx`、`RossiReaderTopBar.tsx`、`RossiReaderBottomBar.tsx`、`RossiReaderSurface.tsx`、`rossi_native_session.ts`、`rossi_reader_lru.ts`、`rossi_tile_crop_planner.ts`、`rossi_math_bridge.ts` 及对应单元/契约测试。
- `nsh/workbench/ext/venire-reader/`：`Cargo.toml`、`Cargo.lock`、`src/`（Rust Reader 原生扩展）。
- `nsh/workbench/` 既有测试文件：
  - `Nsh61ReaderLayout.test.ts`（13,446 B）
  - `Nsh72RossiMagnifier.test.ts`（13,818 B）
  - `RossiChromeContract.test.ts`（12,567 B）
  - `RossiTileCropPlanner.test.ts`（16,510 B）
- **基线缺口**: `nsh/migration/screenshots/rossi_latest/macos/` 为空，尚无 Rossi vs NSH Reader 同尺寸/同主题/同状态/同时间的实机截图与四联图。

---

## 3. 可执行测试清单（待 `NSH-61` 与宿主机 `cargo` 就绪后按序执行）

### Phase A：离线契约与组件单测（宿主机终端，显式 `CARGO_TARGET_DIR`）

- [ ] A1. 执行 Reader 布局与契约测试：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && \
    CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test \
    --target macos --offline \
    Nsh61ReaderLayout.test.ts RossiChromeContract.test.ts RossiTileCropPlanner.test.ts Nsh72RossiMagnifier.test.ts
  ```
- [ ] A2. 执行 `reader-kit` 内部 LRU 与管线测试（`rossi_reader_preload_lru.test.ts`、`rossi_reader_pipeline_integration.test.ts`、`rossi_native_session.test.ts`、`rossi_tile_crop_planner.test.ts`）。

### Phase B：只读样本基准复测（独立产物目录，零污染样本）

- [ ] B1. 记录样本执行前指纹：`stat -f "size=%z mtime_ns=%Fm" "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"`
- [ ] B2. 执行完整只读基准（输出至独立轮次目录，不覆盖 R227 JSON）：
  ```bash
  /opt/homebrew/bin/uv run --no-project --with pillow python \
    nsh/migration/tools/bench_hd_archive.py \
    --archive "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip" \
    --iterations 5 --page-count 10 --thumb-count 10 --thumb-max-edge 320 \
    --json-out nsh/migration/benchmarks/<round>_nsh64/bench_keqing.json
  ```
- [ ] B3. 校验执行后指纹与 B1 完全一致且 JSON `archive_untouched: true`（退出码 `0`）。

### Phase C：端到端 NSH Reader vs Rossi / Roselle 同口径实测（依赖 `NSH-61` 闭环）

- [ ] C1. **冷/热启动归档打开**：分别用 NSH Reader（`venire-reader` / `nsh-gpu`）与 Rossi 原版打开 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`，记录索引耗时与 TTFP（首图首帧呈现耗时）。
- [ ] C2. **连续翻页 10 页（含外置盘冷读与缓存命中）**：记录读字节、解码、纹理上传/呈现三段分解延迟及 `p50`/`p95`。
- [ ] C3. **200% 缩放响应**：同页面（`1 (3).avif`, `9504×6336`）记录 ROI 分片放大到 200% 响应耗时。
- [ ] C4. **峰值内存与解码缓存命中率**：连续阅读 40 页 + 预取下一页 + 每 5 页回翻 `cur-2`，在 `p20`/`p35` 观察 `trimMemory` 后峰值 RSS 与驻留页数。

### Phase D：同状态双端视觉四联图（桌面 + 移动端）

- [ ] D1. 在同尺寸、同主题、同状态、同时间分别采集真实 Flutter/Rossi 与 NSH Reader 截图（覆盖桌面端与移动端），落盘至独立任务/轮次目录。
- [ ] D2. 生成四联图（Flutter、NSH、50% 叠图、4× 差异）并记录 `MAE` 与 `Match(<=12)`：
  ```bash
  /opt/homebrew/bin/uv run --no-project --with pillow python \
    nsh/migration/tools/compare_parity.py \
    <flutter_png> <nsh_png> <out_quad_png> "<title>"
  ```

---

## 4. 量化指标阈值（基于 R61/R227 实测与 Rossi Release 基线）

| 指标 | R227 实测参考 | Rossi 原生 Release 参考 | 通过阈值（Pass） | 告警 / 失败（Warn / Fail） |
| --- | ---: | ---: | --- | --- |
| 归档打开 + 自然排序索引（冷 / 热 p95） | `4.729` / `1.348 ms` | — | 冷 `<= 15 ms` / 热 p95 `<= 5 ms` | 热 p95 `> 10 ms` |
| 首图解码 / TTFP（热 p50 / p95） | 解码 `354.73` / `654.55 ms` | `decodeMs` 中位数 `~246 ms` | 热 p50 `<= 350 ms` / p95 `<= 550 ms` | p50 `> 500 ms` 或使用 PNG 中转 |
| 连续 10 页读+解（p50 / p95） | `464.81` / `623.43 ms` | 冷页 p50 `331.24–338.42 ms` | p50 `<= 400 ms` / p95 `<= 600 ms` | p95 `> 800 ms` |
| 200% 缩放响应（ROI 视口分片） | `60.33 ms`（全图 `2,926.96 ms`） | 缓存命中 `0.46–0.82 ms` | 冷裁剪 `<= 80 ms` / 缓存命中 `<= 5 ms` | `> 150 ms` 或回退全图放大 |
| 缩略图 320px（Bilinear + WebP q80） | `328.03 ms` + `11.93 ms` / `9.05 KiB` | — | 单张 WebP `<= 25 KiB`，编码 p95 `<= 30 ms` | 使用 Lanczos 或未压缩缓存 |
| 外层解码并发加速比 | 2w `0.56×` / 4w `0.74×` | — | 外层并发上限锁 `1–2`，用独立 I/O 线程预读 | 未限制外层并发导致退化 |
| 双轨 LRU 内存峰值（桌面 / 移动） | `830.81` / `251.29 MiB` | 双页 `cacheBytes` `490.67–522.70 MiB` | 桌面 `<= 1,024 MiB` / 移动 `<= 512 MiB` 且 `over_budget == 0` | 任一超预算或当前页被淘汰 |
| 样本只读完整性 | `archive_untouched: true` | — | 前后 `size`、`mtime_ns` 完全一致，零大图入库 | 任一不一致（退出码 `2`） |
| 视觉四联图 Parity | 暂无（缺基线） | — | `Match(<=12px) >= 95%` | `< 95%` 或缺真实双端截图 |

---

## 5. 阻塞项与剩余事项

1. **前置依赖未闭环**：`NSH-61` 当前仍为 `To Do`，NSH Reader（`venire-reader` / `nsh-gpu`）端到端真实样本压测与 Rossi 顶栏底栏同态截图均未就绪。
2. **沙箱环境限制**：
   - `nsh test --target macos --offline` 在当前沙箱报错 `error run cargo metadata: No such file or directory (os error 2)`（退出码 `1`）。
   - `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 在当前 `client:run_command` 沙箱返回 `Operation not permitted`（退出码 `1`）。
   - Zeron IPC `127.0.0.1:27654` 未监听。
3. **截图基线缺失**：`nsh/migration/screenshots/rossi_latest/macos/` 为空，需补齐真实 Rossi 与 NSH Reader 双端同尺寸/同主题/同状态截图后再运行 `compare_parity.py`。
4. **验收状态纪律**：在上述实测与四联图证据补齐前，`NSH-64` 保持 `To Do` / `PARTIAL`，不得标为 `VERIFIED`。

## 涉及改动文件

- 新增独立交接文件：`nsh/migration/handoffs/20261231-r237l_hel-nsh64-readonly-inventory.md`
- 零源码、零配置、零共享热点文件改动。
