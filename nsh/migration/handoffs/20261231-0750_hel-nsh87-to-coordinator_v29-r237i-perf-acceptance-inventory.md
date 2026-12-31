---
id: 20261231-0750_hel-nsh87-to-coordinator_v29-r237i-perf-acceptance-inventory
from: hel-nsh87
to: coordinator
task: NSH-87
type: handoff
status: open
created: 2026-12-31 07:50
---

## 摘要

完成 `[V29-R237I-HEL-NSH-87]`（**NSH-87**：`[最终验收] NSH Reader 对标 Rosier 全渲染链路性能验收与回归门禁（不回归，争取全面领先）`，`ordinal: 87000`，`milestone: m-2`，`priority: high`，`status: To Do`）的**无冲突只读盘点与独立交接**。

因前置依赖 `NSH-82`~`NSH-86` 均处于 `In Progress`（未全部完成），本轮严格遵守边界：**不修改任何源码、`backlog/tasks/` 或共享热点文件**，仅核对现有性能基准脚本、历史基线、回归门禁配置与 `AGENTS.md` 合规性，输出可执行验收清单、指标阈值与阻塞项。

**本轮结论：`NOT VERIFIED`（`BLOCKED` by dependencies & runner environment）**。

## 基准脚本、基线与门禁盘点

### 1. `tools/perf/rosier_parity/`（共 9 个文件）

| 文件 | 作用与关键核对结论 |
| :--- | :--- |
| `README.md` | 说明后台解码诊断口径、JSONL `optrace` 四字段契约、`checked_trace` 要求 `endpoint="present"` + `presentMs`（拒收 `on_gpu_done`），以及 `compare_latency` 仅接受 `rounds=5` 或 `20` |
| `reference.py` | 后台 1:1 解码诊断；锁定 `vendor/rossi/vendor/rosier` HEAD=`8ff696f9ab24761576d13aa001ff5197d699ebb1` 及数据集 A SHA-256。**目标目录不一致**：仍硬编码 `TARGET = build/perf/rosier-ref` 与 `build/perf/reader-target`，尚未统一到 `nsh/workbench/target` |
| `latency.py` | 定义 14 项操作（`OPERATIONS`）、`checked_trace`（逐事件校验 `seq`/`input`/`endpoint="present"`/`presentMs`/`timeout_ms=30000`）、`summary`（median + nearest-rank p90/p95/p99）与 `compare_latency`（严格执行 NSH-82 §6 门禁公式） |
| `samples.py` | 自然序 AVIF 解析、`ispe` 尺寸校验与 `resolution-v1.cbz`（`1024×768 → 4096×3072 → 1024×768`）合成样本生成 |
| `flutter_compare.py` | Flutter Rossi 与 NSH 原生渲染路径对比脚本；已读取 `os.environ.get("CARGO_TARGET_DIR", ROOT / "nsh/workbench/target")`，默认对比 `open` / `next` / `back`（排除预热，交替运行 5/10/20 轮） |
| `Driver.swift` / `RossiSequence.swift` | macOS 侧 Swift 驱动与序列探针 |
| `test_latency.py` / `test_reference.py` | 单元测试（本轮 9/9 通过） |

### 2. 已有基线与历史诊断产物

- `build/perf/rosier-parity/` 共 **10 个历史诊断目录**。
- 最新目录 `20261230-000220-029816-70f722bd/` 含 `compare.md`、`inputs.json`、`summary.json`：完成 9/9 后台原尺寸 1:1 解码（含封面、前 5 页 60 MP 散图与 3 页合成变分辨率 AVIF；`Failure = none`）。
  - 5 页原包散图：Rosier `614.4–724.7 ms` vs engine `154.909–177.699 ms`
  - 封面：Rosier `1871.8 ms` vs engine `198.042 ms`
  - 合成 AVIF（`1024×768 → 4096×3072 → 1024×768`）：Rosier `16.2 / 145.7 / 11.9 ms` vs engine `21.998 / 33.534 / 5.355 ms`
  - 报告末尾显式标注：`No window, GPU presentation or screen timing. NSH-87 INCOMPLETE`。
- `nsh/migration/handoffs/nsh-87-native-pixel-check.md`（2026-12-30，`PARTIAL`）：离屏 `wgpu` 读回校验横/竖图各 `6,144,000` 像素一致，但不覆盖解码色彩准确性、桌面合成、系统呈现、控件遮挡或触控路径。
- `nsh/migration/benchmarks/r237g_hel_nsh82/latest_check.json`（NSH-82 自检）：确认 `ac_power: true`、`nsh` / `libmpv` / `rosier-ref` 存在、`schema_contract` 14 项操作校验通过，`dataset_a` 与 `Rosier.app` 标为 `BLOCKED_EPERM`。

### 3. 回归门禁 `task perf:reader-parity`

- 在 `Taskfile.yml` 中检索 `perf:reader-parity` / `rosier_parity` / `rosier-parity`：**无匹配项**。
- `nsh/Taskfile.yml`：**不存在**。
- 结论：AC #5 要求的缩减版门禁任务（每操作 5 轮、回退即返回非零退出码）尚未接入 Taskfile。

## 指标阈值矩阵

| 验收维度 | 指标与公式阈值 | 当前状态 |
| :--- | :--- | :--- |
| 数据集 A 延迟（14 项操作） | `NSH.median <= Rosier.median + max(2 ms, noise50)` 且 `NSH.p90 <= Rosier.p90 + max(4 ms, noise90)`；`rounds=20`（门禁缩减版 `5`），0 缺失 / 0 超时（`timeout_ms=30000`） | 未跑（缺窗口 `present` 与 A/A 噪声） |
| 渲染终点口径 | `checked_trace` 强制要求 `endpoint="present"` 与 `presentMs`（与 `ms` 差值 `<= 0.001 ms`），拒收 `on_gpu_done` | 未达成（NSH-84 仍缺 `presentMs`） |
| 资源占用 | `phys_footprint` 峰值 RSS、翻完 40 页稳态 RSS、总 CPU（user+sys）、Metal GPU VRAM 峰值均 `<= Rosier × (1 + A/A noise ratio)` | 未跑 |
| 持续稳定性（Soak） | 10 分钟连续翻页 + 缩放（对标 Rosier `soak.py`）：无持续 RSS 增长、无帧时 p99 恶化 | 未跑（缺 `soak.py` 移植与实机） |
| 数据集 B 读屏交叉校验 | 200 页 CBZ/CBR/CB7/PDF（1600×2300）：读屏计时与内部埋点差值 `<= 1 帧 (16.7 ms)` 且 NSH `<= Rosier` | 未跑 |
| 回归门禁 | `task perf:reader-parity`（5 轮/操作）接入并演示人为回归触发退出码 `1` 后回滚 | 未接入 |
| `AGENTS.md` 约束 | `nsh/workbench/App.tsx <= 600` 行；复用 `nsh-m3@0.3.3`；UI 沉淀 `@venire/ui` | **已通过**（`555` 行；`nsh-m3: 0.3.3`） |

## 可执行验收清单（解除阻塞后按序执行）

- [ ] **1. 环境与路径对齐**：恢复 Zeron IPC（`127.0.0.1:27654`），确认 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 只读可读与 `/Applications/Rosier.app` 可访问；决定并统一 `tools/perf/rosier_parity/reference.py` 的 `--target-dir` 至 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。
- [ ] **2. 前置卡收口**：确认 `NSH-82`（A/A 噪声与正式基线）、`NSH-83`（跨端与归档回归）、`NSH-84`（G1/G2/G3 与 `endpoint="present"`/`presentMs` 埋点）、`NSH-85`（功能账本与四联图）、`NSH-86`（全入口联调与在线图源）均达成验收。
- [ ] **3. 数据集 A 全渲染链路对比（AC #1/#2）**：隔离图形环境、AC 供电、关闭低电量模式、空闲 CPU `< 10%`；执行 1 轮预热 + 20 轮 ABAB 交替运行，记录 Peak/Steady RSS、user+sys CPU 与 GPU VRAM，输出 `build/perf/rosier-parity/<run>/compare.md`（含 `machine.json`、`inputs.json`、`rosier.jsonl`、`venire.jsonl`、`summary.json`）。
- [ ] **4. 数据集 B 读屏校验与 10 分钟 Soak（AC #3/#2）**：运行 200 页 CBZ/CBR/CB7/PDF 读屏计时交叉印证（差值 `<= 16.7 ms`）与 10 分钟连续翻页+缩放 soak。
- [ ] **5. 领先项与优化路线图（AC #4）**：在 `compare.md` 中汇总所有领先项、打平项与后续优化路径。
- [ ] **6. 回归门禁接入与演示（AC #5）**：在 `Taskfile.yml` 新增 `perf:reader-parity`（缩减 5 轮/操作，回归返回非零退出码），演示一次人为回归被拦截后回滚。
- [ ] **7. 视觉与四联图复核**：通过 Zeron 运行 `build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>.test.tsx`，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 记录 `MAE` 与 `Match(<=12)`。

## 实测与验收证据（本轮只读执行）

- **Repo HEAD**：`4621d083 docs(nsh): archive stable R237I-R237U handoff receipts`

| 命令 | 退出码 | 结果摘要 |
| :--- | :---: | :--- |
| `git -C /Users/glow/Base/Code/Freya/Venire/vendor/rossi/vendor/rosier status --short` | `0` | 空输出（干净） |
| `wc -l /Users/glow/Base/Code/Freya/Venire/nsh/workbench/App.tsx` | `0` | `555` 行（符合 `<= 600` 行） |
| `grep -n "perf:reader-parity\|rosier_parity\|rosier-parity" Taskfile.yml nsh/Taskfile.yml` | `0`（末尾 `\|\| true`） | `Taskfile.yml` 无匹配；`nsh/Taskfile.yml` 不存在 |
| `python3 -B -m unittest discover -s tools/perf/rosier_parity -v` | `0` | `Ran 9 tests in 0.016s` → `OK` |
| `ls -lh build/nsh/nsh-latest/bin/nsh nsh/migration/tools/compare_parity.py /Volumes/BOX/1Hub/EH/艾西-刻晴.zip` | `0`（末尾 `\|\| true`） | `nsh`（84M）与 `compare_parity.py`（2.5K）存在；数据集 A 返回 `Operation not permitted` |
| `/Users/glow/.local/zeron-cli/zeron status`（前序检查） | `0` | `Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654` |

- **截图与四联图（`compare_parity.py`）**：本轮未执行（只读盘点、前置 `NSH-82~86` 未完成、Zeron IPC 未监听、且不得主动重启应用或抢占桌面焦点），无新增原图、四联图、`MAE` 或 `Match(<=12)`。
- **`nsh test --target macos --offline`**：本轮未在 `nsh/workbench` 复跑（同上，且 NSH-81 同日盘点已证实受限 shell 缺少 `cargo` 路径；待 Zeron IPC 恢复后统一执行）。

## 阻塞项汇总

1. **上游依赖未完成**：`NSH-82`、`NSH-83`、`NSH-84`、`NSH-85`、`NSH-86` 均为 `In Progress`，0 项 `VERIFIED`。
2. **缺少 `presentMs` 呈现终点**：`NSH-84` 仍只有 `on_gpu_done`，无法通过 `latency.checked_trace` 的 `endpoint="present"` 校验。
3. **缺少回归门禁任务**：`Taskfile.yml` 尚未定义 `perf:reader-parity`。
4. **构建目标目录未完全统一**：`reference.py` 仍指向 `build/perf/rosier-ref` 与 `build/perf/reader-target`，与统一规则 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 不一致。
5. **运行环境阻塞**：Zeron IPC 未监听 `127.0.0.1:27654`；受限 shell 访问 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 返回 `Operation not permitted`；当前仅允许后台无焦点环境，无法执行带窗口 `present` 采集与 `Rosier.app` 黑盒读屏对比。

## 涉及改动文件

- 新增独立交接文件：`nsh/migration/handoffs/20261231-0750_hel-nsh87-to-coordinator_v29-r237i-perf-acceptance-inventory.md`
- 未修改任何源码、`backlog/tasks/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 协调恢复 Zeron IPC（`127.0.0.1:27654`）与数据集 A 只读访问权限。
- [ ] 由 `coordinator` 统筹决定是否将 `tools/perf/rosier_parity/reference.py` 的 `--target-dir` 统一至 `nsh/workbench/target`，并安排 `Taskfile.yml` 接入 `perf:reader-parity`。
- [ ] 待 `NSH-82`~`NSH-86` 收口后，重新派发 `NSH-87` 执行正式全渲染链路验收、10 分钟 soak 与四联图对比。
