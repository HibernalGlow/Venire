# V29-R242J-HEL-VERIFY-NSH82 只读静态盘点与验收交接报告

- **唯一标记**：`V29-R242J-HEL-VERIFY-NSH82`
- **任务卡**：`NSH-82`（`backlog/tasks/nsh-82 - 先行门禁-Rosier-对标性能基准-Harness-与参考基线.md`）
  - **完整卡名**：`[先行门禁] Rosier 对标性能基准 Harness 与参考基线（艾西-刻晴.zip，同输入同结果目录，全渲染链路）`
  - **ordinal**：`82000`
  - **milestone**：`m-2`
  - **priority**：`high`
  - **status**：`In Progress`（**未标为 `VERIFIED`**）
  - **dependencies**：`[]`（上游无阻塞依赖；下游消费方为 `NSH-84` 埋点实现与 `NSH-87` 性能验收门禁）
- **来源**：`hel-verify-nsh82` → **目标**：`coordinator`
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **轮次约束**：只读静态盘点；本机磁盘可用约 `4.0Gi`，**未执行任何 Cargo/nsh 构建、未执行新截图采样、未修改代码、未触碰共享热点文件、未写入 `/Volumes/BOX/1Hub`、未触碰 Telegram / 远程浏览器 / Quill 会话**。

---

## 1. 环境与工具链只读核查

| 检查项 | 命令 / 路径 | 实测结果 |
| :--- | :--- | :--- |
| 磁盘空间 | `df -h / /Users/glow/Base/Code/Freya/Venire` | `/` 与 `/System/Volumes/Data` 剩余 **`4.0Gi`**（Data 卷 `427Gi/460Gi`，Capacity `100%`） |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` | 退出码 `0`；`Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| 参考仓库 | `vendor/rossi/vendor/rosier` | HEAD `8ff696f9ab24761576d13aa001ff5197d699ebb1`；`git status --short` **空输出（干净）** |
| `libmpv` | `/opt/homebrew/lib/libmpv.2.dylib` | 存在（软链 `../Cellar/mpv/0.42.0_1/lib/libmpv.2.dylib`） |
| `nsh` 二进制 | `build/nsh/nsh-latest/bin/nsh` | 存在（`87,965,952 B`） |
| 统一 Cargo target | `nsh/workbench/target/` | 存在 `debug/`、`ns124/`、`tmp/`、`.rustc_info.json`；**无 `release/` 子目录** |
| 现有 perf 目录 | `build/perf/` | 存在 `rosier-ref/`、`reader-target/`、`reader-driver`（`85,552 B`）、`rosier-v0.23.0-arm64.dmg`（`47,555,588 B`）、`fixtures/`、`flutter-rossi/` |
| 主数据集 A | `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` | `client:run_command` 下返回 `Operation not permitted`（沙盒访问限制） |
| 官方 `Rosier.app` | `/Applications/Rosier.app` | `client:run_command` 下返回 `Operation not permitted`（沙盒访问限制） |

---

## 2. 现有性能基准脚本与工具盘点

### 2.1 `tools/perf/rosier_parity/`（9 个文件）
- `reference.py`：后台无窗口 1:1 解码诊断脚本（支持 `--engine`、`--full`、`--runtime-shaders`）。
  - **关键口径差异**：当前仍硬编码 `TARGET = PERF / "rosier-ref"`（`build/perf/rosier-ref`）与 `target = PERF / "reader-target"`（`build/perf/reader-target`），尚未对齐到统一 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。
  - 校验固定数据集 A SHA-256（`7e562d812102ed8d61bd645e905eaeda7dfd164b9c90ae90b891f6f50296f64f`）、条目数 `41`（含 `40` 张 `.avif`）、原尺寸输出无下采样。
- `samples.py`：定义自然排序、`ispe` 尺寸解析、方向切换标签及合成变分辨率夹具 `resolution-v1.cbz`（`1024×768 → 4096×3072 → 1024×768`）。
- `latency.py`：`checked_trace` / `compare_latency` 契约校验（拒绝 `on_gpu_done`，强制 `endpoint="present"`，要求 5 或 20 轮正式样本、中位数与 nearest-rank 分位）。
- `Driver.swift`、`RossiSequence.swift`、`flutter_compare.py`：macOS 驱动与对标辅助脚本。
- `test_latency.py`、`test_reference.py`：单元测试。
- `README.md`：明确声明当前诊断脚本仅覆盖无窗口解码，不构成统计对齐、像素保真、内存对齐或 GPU 呈现证据。

### 2.2 本轮实测只读单元测试
- **命令**：`python3 -B -m unittest discover -s tools/perf/rosier_parity -v`
- **退出码**：`0`
- **结果**：`Ran 9 tests in 0.005s` → **`OK`**（9/9 全部通过）

### 2.3 `nsh/migration/benchmarks/` 与 `nsh/migration/tools/`
- `nsh/migration/benchmarks/r237g_hel_nsh82/`：
  - `run_nsh82_harness.py`（独立自检 Harness，注入 `CARGO_TARGET_DIR=nsh/workbench/target`）
  - `SCHEMA_OPTRACE_VENIRE.md`（`optrace` ↔ `venire.jsonl` 逐字段对齐规范，对应 AC #4）
  - `latest_check.json`（上轮自检结果：`ac_power: true`、14 项操作与合成 A/A 通过、`dataset_a` / `Rosier.app` 为 `BLOCKED_EPERM`）
- `nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`：Python/PIL/`avifdec` 归档分布与双轨内存预算模拟基线。
- `nsh/migration/tools/`：`compare_parity.py`、`compare_motion.py`、`bench_hd_archive.py`、`recapture_ui.py`、`run_expressive_matrix_compare.py`、`run_sidebar_matrix_compare.py`、`verify_nsh43_core_boundaries.py`、`README_harness_template.md`。

---

## 3. 参考基线数据与截图盘点

### 3.1 历史诊断数据
- `build/perf/rosier-parity/`：共 **10 个**历史运行目录（`20261229-233544-814607-3e6207c7` 至 `20261230-000220-029816-70f722bd`）。
- 最新 `20261230-000220-029816-70f722bd/compare.md`（双端 release 后台 1:1 解码诊断，**无窗口、无 GPU `present`、无读屏计时、无 A/A 噪声**）：
  - 完成度：`9/9 decodes including cover`（`Failure = none`）
  - 原包封面 `9504×6336`：Rosier `1871.8 ms` vs engine `198.042 ms`
  - 原包前 5 页散图（覆盖横转竖、竖转竖、竖转横、横转横）：Rosier `614.4–724.7 ms` vs engine `154.909–177.699 ms`
  - 合成 `1024×768`（首张）：Rosier `16.2 ms` vs engine `21.998 ms`（engine 慢 `5.798 ms`，待复测）
  - 合成 `4096×3072`（`resolution.up`）：Rosier `145.7 ms` vs engine `33.534 ms`
  - 合成 `1024×768`（`resolution.down`）：Rosier `11.9 ms` vs engine `5.355 ms`
  - 文档尾部明确标注：`No window, GPU presentation or screen timing. NSH-87 INCOMPLETE`。
- `nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`：
  - 归档 `128,543,040 B`（`122.59 MiB`），41 项（40 张 `.avif`，35 stored + 5 deflate）。
  - 分布：横图 `9504×6336` 共 21 张，竖图 `6336×9504` 共 19 张；原始 RGBA 合计 `9,188.44 MiB`（`8.97 GiB`），单页平均 `229.71 MiB`。
  - 内存预算模拟：Desktop 1 GiB 双轨峰值 `830.81 MiB`（`max_pages=16, max_raw_pages=3`）；Mobile 512 MiB 双轨峰值 `251.29 MiB`（`max_pages=8, max_raw_pages=1`）。

### 3.2 参考基线截图
- `nsh/migration/screenshots/rossi_latest/macos/`：**空目录（0 个文件）**，尚无 Rossi macOS 实机基线截图。
- `nsh/migration/screenshots/rossi_reader_settings_parity/`：仅含 Harness/shim 源码（`SettingsParity*.tsx`、`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`nsh.json`），目录根部无基准 PNG。
- `nsh/migration/screenshots/flutter_latest/`：含 Ptilo 实机基线（`ptilo/{desktop,mobile}/`）、`rossi/` 子目录及根目录历史组件基线 PNG。

---

## 4. 桌面与移动端尺寸及测量口径汇总

| 维度 | 规范口径 | 来源 |
| :--- | :--- | :--- |
| Reader 性能基准窗口 | `1280×800` 逻辑点，同显示器、同缩放倍率，默认单页 **1:1 原像素**（`resize_us = 0`，视口宽度不限制解码长边；适配窗口单独测量） | `NSH-82` 任务卡 |
| 数据集 A（主） | `9504×6336`（21 张）与 `6336×9504`（19 张），~60.2 MP，单页约 `229.71 MiB` RGBA | `NSH-82` + `r227` JSON |
| 数据集 B（黑盒读屏） | 200 页 CBZ / CBR / CB7 / PDF，`1600×2300`，带彩色页码条 | `NSH-82` 任务卡 |
| 变分辨率诊断夹具 | `1024×768 → 4096×3072 → 1024×768` | `tools/perf/rosier_parity/samples.py` |
| 双轨内存预算模拟 | Desktop `1024 MiB`（`max_pages=16, max_raw_pages=3`）；Mobile `512 MiB`（`max_pages=8, max_raw_pages=1`） | `bench_keqing_r227.json` |
| 通用 UI 视觉对标基线 | Ptilo Desktop `1920×1209`，Mobile `585×1209`（2× Retina，`Match(<=12px) >= 95%`） | `SKILL.md` |
| 统计与判定门槛 | 14 项操作，1 轮预热（排除）+ 20 轮测量（ABAB 交替）；`NSH.median ≤ Rosier.median + max(2ms, noise50)`、`NSH.p90 ≤ Rosier.p90 + max(4ms, noise90)`；RSS/CPU `≤ Rosier × (1 + A/A 噪声比例)`；缺失/超时判失败 | `NSH-82` + `SCHEMA_OPTRACE_VENIRE.md` |

---

## 5. 缺失项与阻塞清单（严禁伪造 VERIFIED）

1. **磁盘与运行环境阻塞**：本机可用空间 `4.0Gi`（Data 卷 `100%`），本轮严禁 Cargo/nsh 构建与新截图采样；Zeron IPC 未监听 `127.0.0.1:27654`；`client:run_command` 访问 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 与 `/Applications/Rosier.app` 返回 `Operation not permitted`。
2. **统一构建目标未对齐**：`tools/perf/rosier_parity/reference.py` 仍指向 `build/perf/rosier-ref` 与 `build/perf/reader-target`，且 `nsh/workbench/target/release/` 尚不存在。
3. **AC #1 未闭环**：缺少单命令全链路编排器（集成 macOS `ready.py` 电源/低电量/空闲 CPU 检查、`books.py` 生成数据集 B、ABAB 交替 20 轮、回归时退出码 `1`）。
4. **AC #2 缺最新复核**：历史有 `40/40` 页码核对记录（`20261229-234233` 与 `20261229-234710`），但本轮受沙盒权限与磁盘约束未复跑。
5. **AC #3 未产出**：缺少正式 **Rosier A/A 噪声基线**（`noise50` / `noise90`）、带窗口 `present` 延迟数据及 RSS 峰值/稳态与 CPU 总时间采样。
6. **AC #5 未产出**：缺少数据集 B（200 页 `1600×2300`）读屏计时与内部埋点误差 `≤ 16.7 ms`（1 帧）的实测校验。
7. **视觉基线缺失**：`nsh/migration/screenshots/rossi_latest/macos/` 为空，缺少 Rossi Reader 实机截图及本轮 `compare_parity.py` 四联图（`MAE` / `Match(<=12)`）。
8. **跨任务依赖**：端到端 `venire.jsonl` + `stages.jsonl`（`endpoint="present"`）依赖 `NSH-84` 在渲染器中完成同名埋点。

---

## 6. 可执行分步验收清单与依赖

1. **前置清理与权限准备（阻塞解除）**：
   - 释放磁盘空间（满足 Cargo release 构建与截图产物写入，避免 `no space left on device`）；
   - 恢复 Zeron IPC（或使用独立 Paseo 终端执行非沙盒验证），确保只读访问 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 与 `/Applications/Rosier.app`；
   - **依赖**：无。
2. **统一 target 目录与单命令 Harness 补齐（AC #1）**：
   - 确认是否将 `tools/perf/rosier_parity/reference.py` 的 target 参数切换至 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`；
   - 补齐 macOS 版 `ready.py` 检查、数据集 B 生成及 ABAB 20 轮调度脚本（异常/回归返回退出码 `1`）。
   - **依赖**：步骤 1。
3. **G4 门禁复核（AC #2）**：
   - 参考版逐页打开数据集 A 全部 40 页，与官方 `Rosier.app` 黑盒计时交叉印证，并确认 `git -C vendor/rossi/vendor/rosier status --short` 为空与 `/Volumes/BOX/1Hub` 无写入（AC #6）。
   - **依赖**：步骤 1、2。
4. **Rosier A/A 噪声基线与数据集 B 读屏校验（AC #3 / AC #5）**：
   - 在隔离图形桌面执行 Rosier ↔ Rosier A/A 测出 `noise50` / `noise90`；
   - 用 `1600×2300` 200 页数据集 B 对比 ScreenCaptureKit 读屏计时与 `optrace` 内部埋点，确认差值 `≤ 16.7 ms`；
   - 写入 `build/perf/rosier-parity/<YYYYMMDD-HHMM>-<commit>/`（只记录数字，不记录媒体文件名）。
   - **依赖**：步骤 3、隔离图形显示环境及用户授权辅助功能/录屏权限。
5. **NSH Reader 联调与四联图补充（AC #4 消费 / NSH-87 前置）**：
   - 待 `NSH-84` 按 `SCHEMA_OPTRACE_VENIRE.md` 输出 `venire.jsonl` 与 `stages.jsonl`（`endpoint="present"`）后，执行 14 项操作 ABAB 20 轮对比；
   - 补齐 `nsh/migration/screenshots/rossi_latest/macos/` 实机基准，按需要运行 `build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>.test.tsx` 与 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>` 记录 `MAE` 与 `Match(<=12)`。
   - **依赖**：`NSH-84` 埋点就绪、步骤 4。

---

## 7. 结论与文件清单

- **验收状态**：`NOT VERIFIED`（只读静态盘点与单元测试通过 `9/9`；受磁盘 `4.0Gi` 告警、Zeron IPC 未监听、外部路径 `Operation not permitted` 及 `NSH-84` 埋点未合入影响，无新构建、无新截图、无 A/A 噪声与全链路呈现证据）。
- **变更代码文件**：无（严格只读）。
- **新增交接文件**：`nsh/migration/handoffs/20270101-1743_hel-verify-nsh82-to-coordinator_v29-r242j-hel-verify-nsh82.md`
- **新增截图 / 四联图**：无（磁盘约 `4.0Gi`，本轮明确禁止新截图采样）。

唯一任务标记：`V29-R242J-HEL-VERIFY-NSH82`
