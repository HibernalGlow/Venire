---
id: 20261231-0845_worker-to-coordinator_r237j-nsh71-perf-audit
from: worker-r237j
to: coordinator
task: NSH-71
type: handoff
status: open
created: 2026-12-31 08:45
---

# Handoff: [V29-R237J-HEL-NSH-71B] NSH-71 Rosier 架构对标性能验收只读盘点与可执行清单

## 摘要

因依赖 `NSH-64` / `NSH-69` / `NSH-70` 均仍为 `To Do`，且 `2026-12-29` 路线决策已将 Reader 切换为「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」（由 `NSH-81`–`NSH-87` 接管），本轮严格按只读盘点执行，**未修改任何业务源码、任务卡或共享热点文件**，仅追加本独立交接文件。已核对现有基准脚本、指标口径、阈值、依赖树边界与阻塞项；因缺少宿主 `cargo` / 实机运行态截图与双端四联图，**不得标为 `VERIFIED`**。

## 1. 任务卡核对与重号提示

- **目标任务卡**：`backlog/tasks/nsh-71 - Rosier-架构对标性能验收-20-万索引-2-万图库-60FPS-超大图局部高清缩放.md`（`id: NSH-71`、`status: To Do`、`priority: medium`、`dependencies: [NSH-64, NSH-69, NSH-70]`）
- **重号风险（需 coordinator 留意）**：`backlog/tasks/` 下存在同编号双卡：
  - `NSH-71`：`Rosier-架构对标性能验收...`（本轮目标）vs `三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md`
  - `NSH-69`：`Rosier-缩略图调度与内存预算引擎...`（依赖）vs `nsh-m3-升级评估与落地-0.3.3-to-0.4.1...`
  - `NSH-70`：`Rosier-阅读器分级高清解码...`（依赖）vs `采纳-NSH-原生能力替代手搓层...`
- **路线更新（2026-12-29 决策）**：见 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md`。Reader 相关验收（原 TSX / 多层 `<Image>` 主画面）已由新路线接管：
  - `NSH-81`（总控）：`To Do`
  - `NSH-82`（先行门禁 Harness 与参考基线）：`In Progress`
  - `NSH-83`（`rossi-reader-engine` 核心移植）：`In Progress`
  - `NSH-84`（`nsh-gpu` 视口与 `nshm` Reader Facade）：`In Progress`
  - `NSH-85`（Rossi 顶栏/底栏与全功能迁移）：`In Progress`
  - `NSH-86`（Ptilo 全入口接入）：`In Progress`
  - `NSH-87`（最终全渲染链路性能验收与回归门禁）：`To Do`

## 2. 现有基准脚本与资产盘点

| 资产 | 路径 | 当前状态 | 覆盖范围与口径 |
| --- | --- | --- | --- |
| 超高清归档基准（Python 只读） | `nsh/migration/tools/bench_hd_archive.py` | 可用 | 归档打开/自然排序、首图冷热读解、200% 全图 vs ROI 裁剪、连续翻页、2/4 线程并发加速比、缩略图 Bilinear/Lanczos/WebP q80、双轨 LRU 内存模拟 |
| NSH-64 最新实测产物 | `nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json` | 已有（R227） | 真实只读样本 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`（40×60.2 MP AVIF，`122.59 MiB`，`archive_untouched: true`），归档冷/热 `4.729 / 0.931 ms`，首图热解 p50 `354.73 ms`，200% 缩放全图 `2,926.96 ms` vs ROI 分片 `60.33 ms`（48.5×），进程峰值 RSS `1,719.97 MiB` |
| Rosier A/B 基准 Harness | `tools/perf/rosier_parity/`（`reference.py`, `latency.py`, `samples.py`, `Driver.swift`, `RossiSequence.swift`, `flutter_compare.py`） | 单测通过（9/9） | 严格对齐 Rosier `optrace.rs` 4 字段 JSONL（`seq`/`input`/`t`/`ms`），`endpoint="present"`、`presentMs`，排除 warmup，中位数/p90 nearest-rank 与 A/A 噪声判定 |
| NSH-82 检查与 Schema | `nsh/migration/benchmarks/r237g_hel_nsh82/`（`SCHEMA_OPTRACE_VENIRE.md`, `run_nsh82_harness.py`, `latest_check.json`） | 已有（R237G） | 14 项操作契约齐备；记录 `rosier_app` 与 `艾西-刻晴.zip` 在部分沙箱下受 `EPERM` 阻塞 |
| NSH-69 纯 Rust 缩略图调度 PoC | `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/{mod,cache,scheduler}.rs` | 代码就绪 | 含 `ThumbCache<T>`（`BUDGET_BYTES = 96 MiB` / `SMALL_BUDGET_BYTES = 24 MiB`）、`READ_BUDGET_BYTES = 512 MiB`、轻重双池、`set_wanted` 原子重排、`confirm_wanted_before_io` 预取消、resize `stale` 防闪烁；尚未接入 20,000+ NSH `List` 实测 |
| NSH-84 / Reader 扩展 | `nsh/workbench/ext/venire-reader/src/` | 开发中 | 含 `gpu.rs`, `viewport.rs`, `reader_core.rs`, `session.rs`, `trace.rs`, `bindings.rs`, `original_archive.rs`, `math_core.rs`, `controls.rs`, `tests.rs` |
| 四联图对比工具 | `nsh/migration/tools/compare_parity.py` | 可用 | 输出 `Flutter | NSH | 50% 叠图 | 4× 差异` 并计算 MAE / `Match(<=12)` |
| 截图基线目录 | `nsh/migration/screenshots/rossi_latest/macos/` | **为空** | 缺真实同尺寸/同主题/同状态/同时间 Flutter/Rossi 截图 |
| 独立像素核对文档 | `nsh/migration/handoffs/nsh-87-native-pixel-check.md` | 已有 | 离屏 GPU 目标像素检查说明 |

## 3. 可执行验收清单与阈值口径

> 以下阈值综合 `NSH-71`、`NSH-69`、`NSH-70` 与 `NSH-82 §6`（不回归硬门槛）汇总，供依赖闭环后逐项执行：

| # | 验收场景 | 核心指标 | 验收阈值 / 判定口径 | 推荐执行入口 |
| --- | --- | --- | --- | --- |
| 1 | 200,000 条目大目录索引 | 冷/热索引耗时（ms）、内存峰值 | 对标 Rosier `0.23 s` 级思路；记录硬件、commit、样本量、嵌套子目录与压缩包占比 | 待补专用 200k 索引基准脚本（当前缺失） |
| 2 | 20,000+ 缩略图虚拟化滚动 | 桌面滚动 FPS、PageDown 离屏取消延迟、缓存内存峰值、切尺寸白屏 | 桌面目标 `60 FPS`；`ThumbCache` 默认 `<= 96 MiB` / 省内存 `<= 24 MiB`；`READ_BUDGET <= 512 MiB`；`visible`/`ahead` 保活且切换 tile 尺寸零白屏闪烁 | 接入 `NSH-69` 到 NSH `List` 后实测 |
| 3 | 8K+ / 60 MP 超大图缩放与翻页 | 100%→200%→400% ROI 局部高清出图 p50/p95、翻页 p50/p95、峰值内存 | `NSH.median <= Rosier.median + max(2 ms, noise50)`；`NSH.p90 <= Rosier.p90 + max(4 ms, noise90)`；RSS 峰值与 CPU 总时间 `<= Rosier × (1 + A/A 噪声比例)`；默认 1:1 原像素显示、零裁边/低清占位 | `tools/perf/rosier_parity/`（NSH-82/87） |
| 4 | 10 分钟持久运行（Soak） | RSS 斜率、帧时间 p99、GPU 显存峰值 | RSS 无持续增长，帧时间 p99 无劣化 | 参照 Rosier `soak.py`（NSH-87） |
| 5 | 上游与依赖边界不变量 | `git -C vendor/rossi/vendor/rosier status --short`、`cargo tree -p rosier_backend` | 上游工作区为空；零 `gpui` / `libmpv` / `flutter` / `frb` 依赖渗入 `rosier_backend` | 见 §4 已验证部分与宿主待跑项 |
| 6 | 双端视觉 Parity | 四联图（Flutter / NSH / 50% 叠图 / 4× 差异） | `Match(<=12px) >= 95%`，记录真实 MAE 与差异说明 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <fl> <ns> <out> <title>` |

## 4. 本轮实测命令、退出码与证据

- 分支 / HEAD：`feat/nsh-ui-migration` / `7cd14953`
- NSH 工具链：`nsh 0.11.1 (9b9260c)`（退出码 `0`）
- `AGENTS.md` 合规核对：`nsh/workbench/App.tsx` 共 **`555` 行**（符合 `<= 600` 目标与 `<= 1000` 硬上限）
- 只读上游核对：`git -C vendor/rossi/vendor/rosier status --short` → 退出码 `0`，输出为空（`HEAD = 8ff696f`，`2026-12-27 09:36:37 +0900`，`v0.23.0`）
- `rosier_backend` 静态依赖核对：`grep -nE "gpui|libmpv|flutter|frb" vendor/rossi/rust/rosier_backend/Cargo.toml` → 仅命中 description 文本（声明 zero GPUI, zero libmpv），无相关依赖项

| 检查项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `rosier_parity` 单测 | `python3 -B -m unittest discover -s tools/perf/rosier_parity` | `0` | `Ran 9 tests in 0.020s — OK` |
| NSH 契约测试探测 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh61ReaderLayout.test.ts RossiChromeContract.test.ts RossiTileCropPlanner.test.ts`（cwd: `nsh/workbench`） | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| `cargo tree -p rosier_backend` | 当前终端 `PATH` 与 `/Users/glow/.cargo/bin/cargo` 均未暴露 `cargo` | — | 未能实跑完整依赖树展开，待宿主终端补跑 |
| 四联图与 Parity | `compare_parity.py` | — | **未生成**（`nsh/migration/screenshots/rossi_latest/macos/` 为空，且 `nsh test` 受 cargo 阻塞）；无 MAE / `Match(<=12)` 数值 |

## 5. 阻塞项与下一步建议

- [ ] **阻塞 1（依赖未完成）**：`NSH-64`、`NSH-69`、`NSH-70` 仍为 `To Do`；`NSH-81` 与 `NSH-87` 仍为 `To Do`。
- [ ] **阻塞 2（终端缺 `cargo` / Zeron IPC 未监听）**：本轮 `nsh test` 退出码 `1`（缺 `cargo`），`/Users/glow/.local/zeron-cli/zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`。请在暴露 `cargo` 的宿主终端补跑：
  ```bash
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    cargo tree -p rosier_backend --manifest-path vendor/rossi/rust/rosier_backend/Cargo.toml
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test \
    --target macos --offline \
    Nsh61ReaderLayout.test.ts RossiChromeContract.test.ts RossiTileCropPlanner.test.ts
  ```
- [ ] **阻塞 3（缺 200k 索引与 20k 图库实测脚本）**：现有脚本主要覆盖单包超高清图与 Reader 链路，尚缺 200,000 条目目录冷/热索引及 20,000+ 缩略图虚拟化滚动 60 FPS / 取消延迟的可复现脚本。
- [ ] **阻塞 4（缺双端运行态截图）**：`nsh/migration/screenshots/rossi_latest/macos/` 为空，需待 Reader/Gallery 可运行后在隔离后台采集 Flutter/Rossi 与 NSH 同尺寸同主题同状态截图再跑 `compare_parity.py`。
- [ ] **状态判定**：保持 **`BLOCKED / NOT VERIFIED`**，未修改任何源代码与 `backlog/tasks/` 任务卡状态。

## 涉及改动文件

- 新增独立交接文件：`nsh/migration/handoffs/20261231-0845_worker-to-coordinator_r237j-nsh71-perf-audit.md`
- 业务源码改动：无
- 共享热点文件改动：无

## 唯一标记

`[V29-R237J-HEL-NSH-71B]`
