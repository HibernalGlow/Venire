---
id: 20270101-r242r_hel-nsh64-readonly-inventory
from: worker (r242r-hel)
to: coordinator
task: NSH-64
type: handoff
status: open
created: 2027-01-01 18:00
---

# Handoff: [V29-R242R-HEL-VERIFY-NSH64] NSH-64 只读基准方案盘点（超高清图与大压缩包加载速度）

- **任务唯一标记**: `[V29-R242R-HEL-VERIFY-NSH64]`
- **任务卡**: `backlog/tasks/nsh-64 - 超高清图与大压缩包加载速度基准对比测试-含艾西刻晴zip.md`（`NSH-64`，`status: To Do`，`priority: high`，`dependencies: [NSH-61]`）
- **前置依赖**: `NSH-61`（`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`，`status: To Do`；2026-12-29 路线已更新为「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」，见 `NSH-81`..`NSH-87`）
- **仓库 HEAD**: `074fbcb0`
- **边界遵守**: 严格只读盘点，**零业务源码改动、零共享热点文件改动、零样本改动、零 Cargo/nsh 构建、零截图采样、零 `git commit`**；未触碰 Telegram / 远程浏览器 / Quill；仅追加本独立交接文件。
- **状态**: **READ-ONLY INVENTORY / NOT VERIFIED**（本机 `/` 可用 **`4.9Gi` `< 5Gi`**，按约束严禁重型构建与截图采样；且缺 `NSH-61` 运行态、`nsh 0.12.0` 对齐及 Rossi 双端基线，**不得标为 `VERIFIED`**）

---

## 1. 环境核查实测（零重型运行）

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘空间 | `df -h / /Volumes/BOX` | `0` | `/`（`/dev/disk3s1s1`）：`460Gi` / `13Gi` 已用 / **`4.9Gi` 可用**（`73%`）；`/Volumes/BOX`（`/dev/disk8s2`）：`1.9Ti` / `1.7Ti` 已用 / `151Gi` 可用（`93%`） |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| 仓库 HEAD | `git rev-parse --short HEAD` | `0` | `074fbcb0`（较 R240N `3302c426` 已推进） |
| NSH CLI 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（R240N 记录 `nsh-m3`/`nsh-core` 已要求 `nsh 0.12.0`） |
| uv / Python | `/opt/homebrew/bin/uv --version && python3 --version` | `0` | `uv 0.13.15`（Homebrew `aarch64-apple-darwin`）、`Python 3.13.18` |
| 样本只读指纹 | `stat -f "size=%z mtime_ns=%Fm name=%N" "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"` | `0` | `size=128543040`、`mtime_ns=1797864618.774172000`（与 R227 JSON 完全一致，样本未改动） |
| 关键文件行数 | `wc -l nsh/migration/tools/bench_hd_archive.py nsh/migration/tools/compare_parity.py nsh/workbench/ext/venire-reader/bench/open_book.py nsh/workbench/App.tsx` | `0` | `bench_hd_archive.py`: `636` 行；`compare_parity.py`: `79` 行；`open_book.py`: `32` 行；**`App.tsx`: `711` 行（仍超 `AGENTS.md` `<= 600` 行上限）** |
| 证据与基线目录 | `ls -la nsh/migration/screenshots/rossi_latest/macos/ nsh/migration/benchmarks/r227_hel_nsh64/ nsh/migration/benchmarks/r237g_hel_nsh82/` | `0` | `rossi_latest/macos/` **为空（0 文件）**；`r227_hel_nsh64/` 含 `bench_keqing_r227.json`（5,975 B）；`r237g_hel_nsh82/` 含 3 文件 |

---

## 2. 现有基准脚本盘点

| 脚本路径 | 行数 | 用途与关键参数 | 安全/只读机制 |
| --- | ---: | --- | --- |
| `nsh/migration/tools/bench_hd_archive.py` | 636 | 真实超高清压缩包综合基准。默认 `--archive "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"`，支持 `--iterations`（默认 5）、`--page-count`（默认 10）、`--thumb-count`（默认 10）、`--thumb-max-edge`（默认 320）、`--no-scan-all`、`--json-out` | 运行前后比对 `st_size` 与 `st_mtime_ns`，变化则返回退出码 `2`（`archive_untouched: false`） |
| `nsh/workbench/ext/venire-reader/bench/open_book.py` | 32 | 生成 30,000 页、约 1 GiB 纯 CPU `.cbz` 夹具（`first_visible_page_latency` 用），物理顺序打乱（`slot * 10_007 % 30_000`），配合 `READER_OPEN_FIXTURE=1` 校验页码颜色 | 使用 `zipfile.ZipFile(path, "x", ZIP_STORED)` 仅新建文件，**注意：当前 `/` 仅剩 `4.9Gi`，严禁在本机根分区生成该 1 GiB 夹具** |
| `nsh/migration/tools/compare_parity.py` | 79 | 生成四联图（Flutter、NSH、50% 叠图、4× 差异）并输出 `MAE` 与 `Match(<=12)` | 只读两张输入原图，写出单张对照 PNG |

---

## 3. 样本路径与核心指标口径

### 3.1 只读样本（已直读 `stat` 确认存在且未修改）

- **主样本**: `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`
  - 大小：`128,543,040` bytes（`122.59 MiB`）
  - `mtime_ns`：`1797864618.774172000`（与 `bench_keqing_r227.json` 完全匹配）
  - 结构（取自 R227 JSON）：`41` 条目 / `40` 张 `.avif`（单目录 `艾西aiwest NO.003 刻晴花嫁 40P 545MB`）；`ZIP_STORED` 35 张、`DEFLATE` 5 张（压缩率 `99.82%–99.99%`）；`9504×6336` 横屏 21 张、`6336×9504` 竖屏 19 张（均 `60.2 MP`，单页裸 RGBA8 `229.71 MiB`，全量 `8.97 GiB`）
  - 首图：`1 (3).avif`（`2,838,585 B`，`9504×6336`，`compress_type: 0`）；最大图：`1 (36).avif`（`4,428,093 B`）
- **安全约束**：绝对只读，严禁修改、删除、移动或复制入 Git 仓库。

### 3.2 指标口径与 R227 最新实测基线（来源：`nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`）

| 指标维度 | 口径 / `bench_hd_archive.py` 对应阶段 | R227 实测值 | 通过参考阈值（Pass） |
| --- | --- | ---: | --- |
| 归档打开 + 自然排序索引 | `inspect_archive()` / `bench_warm_index()` | 冷 `4.729 ms` / 热 p50 `0.931 ms` / 热 p95 `1.348 ms` | 冷 `<= 15 ms`、热 p95 `<= 5 ms` |
| 首图读取（2.84 MB） | `bench_first_image()` `read_*` | 冷 `84.498 ms` / 热 p50 `3.285 ms` / 热 p95 `4.768 ms` | 热 p95 `<= 10 ms` |
| 首图解码（Pillow libavif） | `bench_first_image()` `pil_decode_*` | 冷 `1,493.09 ms` / 热 p50 `354.73 ms` / 热 p95 `654.55 ms` | 热 p50 `<= 350 ms`、p95 `<= 550 ms` |
| `avifdec` 写 PNG 对照 | `bench_first_image()` `avifdec` | `-j 1`: `8,750.03 ms` / `-j all`: `10,543.21 ms` | 禁止 PNG 中转（慢 `24.7–29.7×`） |
| 200% 缩放响应 | 全图 Bilinear vs 视口 ROI（`960×540 → 1920×1080`） | `2,926.96 ms` vs `60.33 ms`（`48.5×`） | 冷裁剪 `<= 80 ms`、缓存命中 `<= 5 ms` |
| 连续 10 页翻页 | `bench_page_turns()`（读/解/端到端） | 读 p50 `30.742` / p95 `149.648 ms`；解 p50 `428.94` / p95 `561.18 ms`；总 p50 `464.81` / p95 `623.43 ms` | 端到端 p50 `<= 400 ms`、p95 `<= 600 ms` |
| 并发预取加速比 | `ThreadPoolExecutor` 2w / 4w vs 串行 | 2w `0.56×`（`7,792.22 ms`）/ 4w `0.74×`（`5,889.46 ms`） | 外层解码并发上限锁 `1–2`，改独立 I/O 线程预读 |
| 缩略图 320px | `bench_thumbnails()`（Bilinear / Lanczos / WebP q80） | `328.03` / `814.46` / `11.93 ms`（均 `9.05 KiB`，裸 RGBA `266.25 KiB`） | Bilinear + WebP q80，编码 p95 `<= 30 ms` |
| 双轨 LRU 内存峰值 | `bench_memory_budget()`（40 页，含 `trimMemory`） | 无上限 `3,675.38 MiB` / 桌面 `830.81 MiB` / 移动 `251.29 MiB`（超预算 `0.0`） | 桌面 `<= 1,024 MiB`、移动 `<= 512 MiB` |
| 压测进程峰值 RSS | `rss_mib()` | `1,719.97 MiB` | 与双轨 LRU 策略对齐且无泄露 |
| 双端视觉四联图 | `compare_parity.py` | 暂无（`rossi_latest/macos/` 为空） | `Match(<=12px) >= 95%` |

---

## 4. 证据目录与既有交接盘点

- **基准产物目录**:
  - `nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`（5,975 B，最新真实样本 JSON 实测基线）
  - `nsh/migration/benchmarks/r237g_hel_nsh82/`（含 `SCHEMA_OPTRACE_VENIRE.md`、`latest_check.json`、`run_nsh82_harness.py`，为 NSH-82 optrace 配套）
- **截图基线目录**:
  - `nsh/migration/screenshots/rossi_latest/macos/`（**为空，0 个文件**）
- **相关历史交接**（按时间序）:
  - `20261228-r51_nsh64-hd-benchmark.md`
  - `20261228-r53_neon-nsh64-hd-perf-exec.md`
  - `20261228-r61_nsh64-hd-bench.md`
  - `20261229-r83_hel-nsh64-65-audit.md`
  - `20261231-r227_hel-nsh64-hd-bench.md`
  - `20261231-r237l_hel-nsh64-readonly-inventory.md`
  - `20270101-r240n_hel-nsh64-hd-bench.md`

---

## 5. 可执行但不触发重型运行的验收方案（当前低磁盘窗口适用）

1. **轻量元数据与指纹核验（当前即可跑，零额外写入）**：
   - `df -h / /Volumes/BOX` 确认 `/` 可用空间是否已恢复 `>= 10Gi`。
   - `stat -f "size=%z mtime_ns=%Fm name=%N" "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"` 确认样本指纹未变。
   - `git rev-parse --short HEAD` 与 `wc -l nsh/workbench/App.tsx` 跟踪行数回退（当前 `711` 行 > `600` 行）。
2. **仅语法/帮助校验（不解码、不写缓存、不触发构建）**：
   - `python3 -m py_compile nsh/migration/tools/bench_hd_archive.py nsh/workbench/ext/venire-reader/bench/open_book.py`（注：可加 `PYTHONDONTWRITEBYTECODE=1` 或 `python3 ... --help` 以保持工作树零产物）。
   - `python3 nsh/migration/tools/bench_hd_archive.py --help` 校验参数契约。
3. **重型验收门禁（待前置条件同时满足后解冻执行）**：
   - **解冻条件**：(a) `/` 可用空间恢复 `>= 10Gi`（建议目标 `>= 20Gi`）；(b) `build/nsh/nsh-latest/bin/nsh` 升级对齐至 `0.12.0`（解决 R240N 记录的 `nsh-core requires nsh 0.12.0` 阻塞）；(c) `NSH-61`（及 `NSH-81`..`NSH-87` 中对应 `nsh-gpu` 视口）闭环；(d) `nsh/migration/screenshots/rossi_latest/macos/` 补齐真实 Rossi 原版截图基线。
   - **解冻后命令**：
     1. 离线契约单测：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh61ReaderLayout.test.ts RossiChromeContract.test.ts RossiTileCropPlanner.test.ts Nsh72RossiMagnifier.test.ts`
     2. 样本只读复测：`/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/bench_hd_archive.py --archive "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip" --iterations 5 --page-count 10 --thumb-count 10 --thumb-max-edge 320 --json-out nsh/migration/benchmarks/<round>_nsh64/bench_keqing.json`
     3. 30k 页打开夹具（**必须输出到 `/Volumes/BOX/` 临时路径，勿放 `/` 根分区**）：`python3 nsh/workbench/ext/venire-reader/bench/open_book.py /Volumes/BOX/<tmp>/open_30k.cbz`
     4. 双端四联图：`/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_quad_png> "<title>"`

---

## 6. 变更文件与未验证项

- **新增独立交接文件**: `nsh/migration/handoffs/20270101-r242r_hel-nsh64-readonly-inventory.md`
- **零修改项**: 零源码、零配置、零共享热点文件、零样本改动、零构建产物、零截图生成。
- **阻塞与未验证项（严禁标为 `VERIFIED`）**:
  - `/` 可用 `4.9Gi < 5Gi`：本轮严格未执行 `cargo` / `nsh test` / `bench_hd_archive.py` 实跑 / 截图采样。
  - `nsh` 版本 `0.11.1 (9b9260c)` 与 R240N 发现的 `nsh-core`（要求 `0.12.0`）不匹配。
  - `nsh/workbench/App.tsx` 当前 `711` 行，超出 `AGENTS.md` `<= 600` 行上限。
  - `nsh/migration/screenshots/rossi_latest/macos/` 为空，无双端截图与 `MAE` / `Match(<=12)`。
  - `NSH-61` 仍为 `To Do`，NSH Reader 端到端真实样本压测未闭环。
