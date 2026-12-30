# V29-R237G-HEL-NSH-82 交接报告（静态盘点 + 独立 Harness 补齐，受 Zeron IPC / 沙盒权限阻塞）

- **唯一标记**：`V29-R237G-HEL-NSH-82`
- **任务卡**：`NSH-82`（`backlog/tasks/nsh-82 - 先行门禁-Rosier-对标性能基准-Harness-与参考基线.md`）
  - `ordinal`: `82000`
  - `milestone`: `m-2`
  - `priority`: `high`
  - `dependencies`: `[]`
  - `status`: `In Progress`（**未标为 VERIFIED**）
- **来源**：`worker` → **目标**：`coordinator`
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **边界遵守**：未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 等共享热点；未修改 `vendor/rossi/vendor/rosier`；未写入 `/Volumes/BOX/1Hub`；未修改系统设置；未重启应用或打开新标签。

## 1. 静态盘点结果

1. **参考仓库与已有基准脚本**：
   - `vendor/rossi/vendor/rosier` HEAD 为 `8ff696f9ab24761576d13aa001ff5197d699ebb1`，`git -C vendor/rossi/vendor/rosier status --short` 为空（干净）。
   - `tools/perf/rosier_parity/` 已有 9 个文件：`Driver.swift`、`README.md`、`RossiSequence.swift`、`flutter_compare.py`、`latency.py`、`reference.py`、`samples.py`、`test_latency.py`、`test_reference.py`。
   - **发现的 target 目录差异**：`tools/perf/rosier_parity/reference.py` 仍使用 `build/perf/rosier-ref` 与 `build/perf/reader-target`（已存在 `build/perf/rosier-ref/release/rosier`），尚未统一到 `nsh/workbench/target`；`nsh/workbench/target/release` 当前不存在。本轮未擅自改动现有 `reference.py` 以免影响并行调用。
2. **已有参考诊断基线**：
   - `build/perf/rosier-parity/` 已有 10 次历史诊断目录。
   - 最新 `20261230-000220-029816-70f722bd/compare.md` 完成 9/9 原尺寸 1:1 后台解码（含封面与 3 张合成变分辨率 AVIF，原包 5 页散图 Rosier `614.4–724.7 ms` vs engine `154.909–177.699 ms`），但无窗口、无 GPU `present`、无 A/A 噪声与读屏计时证据。
3. **本轮新增独立 Harness 目录（不覆盖并行工作）**：
   - `nsh/migration/benchmarks/r237g_hel_nsh82/run_nsh82_harness.py`（强制注入 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`，校验参考仓库干净度、单测、`optrace` ↔ `venire.jsonl` 契约、机器电源状态，沙盒权限错误安全降级）
   - `nsh/migration/benchmarks/r237g_hel_nsh82/SCHEMA_OPTRACE_VENIRE.md`（供 NSH-84 埋点复用的逐字段契约文档，对应 AC #4）
   - `nsh/migration/benchmarks/r237g_hel_nsh82/latest_check.json`（本次实测输出）

## 2. 本轮实测命令与退出码

| 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :--- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654` |
| `custom_local_mcp__zeron:run_command` | 失败 (`client.mcp_failed`) | `no Zeron engine reachable at ws://127.0.0.1:27654 (transport: ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized))` |
| `git -C vendor/rossi/vendor/rosier status --short` | `0` | 空输出（干净） |
| `python3 -B -m unittest discover -s tools/perf/rosier_parity -v` | `0` | `Ran 9 tests in 0.011s` → `OK` |
| `python3 -B nsh/migration/benchmarks/r237g_hel_nsh82/run_nsh82_harness.py` | `0` | `latest_check.json` 生成；`ac_power: true`；`schema_contract` 14 项操作与合成 A/A 通过；`nsh` / `libmpv.2.dylib` / `rosier-ref/release/rosier` 均存在；`dataset_a` 与 `Rosier.app` 标为 `BLOCKED_EPERM` |

## 3. 当前阻塞（精确原因）

1. **Zeron IPC 不可用**：`zeron status` 报告 `IPC: not listening on 127.0.0.1:27654`，且 `custom_local_mcp__zeron:run_command` 返回 `401 Unauthorized`。按要求不主动重启 Zeron 应用。
2. **沙盒对外部路径返回 `Operation not permitted`**：
   - `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`（主数据集 A）在 `client:run_command` 下返回 `[Errno 1] Operation not permitted`；
   - `/Applications/Rosier.app` 不在当前已关联目录中，返回 `PermissionError`。
3. **无实测四联图 / 读屏计时 / A/A 噪声**：本卡为性能基准先行门禁，未执行 GUI 呈现计时、`nsh test --target macos` 截图与 `compare_parity.py` 四联图，因此 **不得宣称 `VERIFIED`**。

## 4. 解除阻塞后的精确剩余步骤

1. 恢复 Zeron IPC 监听（或由用户在非沙盒宿主终端执行），并确保可读 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`（只读）与 `/Applications/Rosier.app`。
2. 统一构建目标：决定是否将 `tools/perf/rosier_parity/reference.py` 的 `--target-dir` 切换至 `nsh/workbench/target`（当前已构建产物在 `build/perf/rosier-ref/release/rosier`）。
3. 在隔离图形环境完成 AC #1/#2/#3/#5：
   - G4：参考版逐页打开数据集 A 全部 40 页，并与官方 `Rosier.app` 黑盒计时交叉印证；
   - 生成数据集 B（200 页彩色页码条 CBZ/CBR/CB7/PDF），验证读屏计时与内部埋点差值 `<= 16.7 ms`；
   - 执行 Rosier A/A 噪声运行与 ABAB 交替 20 轮全操作矩阵，写入 `build/perf/rosier-parity/<run>/`（含 `machine.json`、`inputs.json`、`rosier.jsonl`、`venire.jsonl`、`summary.json`、`compare.md`），并在 `nsh-82` 任务卡追加数字摘要（不含媒体文件名）。
4. 若需要组件视觉四联图，经 Zeron 运行 `build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>.test.tsx` 与 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` 回报 MAE 与 Match(<=12)。

**本轮结论：`NOT VERIFIED`（已完成静态盘点、Schema 文档与独立自检 Harness 实测；受 Zeron IPC 与沙盒外部路径权限阻塞，缺全链路实测与基线证据）。**
