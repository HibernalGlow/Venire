# NSH-82 `optrace` ↔ `venire.jsonl` Schema 对齐规范（供 NSH-84 埋点复用）

本文件定义 Rosier `src/optrace.rs` 与 NSH Reader `venire.jsonl` 的逐字段契约，对应 NSH-82 Acceptance Criteria #4。

## 1. 共同主事件行（`rosier.jsonl` / `venire.jsonl`）

每行一个 JSON 对象，**严格包含且仅包含以下 4 个字段**（与 `tools/perf/rosier_parity/reference.py:parse_event` 一致）：

| 字段 | 类型 | 约束 | 含义 |
| :--- | :--- | :--- | :--- |
| `seq` | `int` | 从 `0` 连续递增 | 输入事件序号 |
| `input` | `string` | 首条必须为 `"startup"`，后续与操作标签精确匹配（如 `"key:right"`） | 触发该事件的输入标签 |
| `t` | `number` | 有限非负且单调不减（`t >= last_t`） | 相对 trace 启动时刻的秒数 |
| `ms` | `number` | 有限且 `0 < ms < timeout_ms`（默认 `30000`） | 从输入事件到完成呈现的毫秒数 |

## 2. NSH 阶段证据行（`stages.jsonl`，传入 `latency.checked_trace(..., stages=...)`）

为定位渲染链路回归，NSH Reader 每条输入额外输出一行阶段事件：

| 字段 | 类型 | 约束 | 含义 |
| :--- | :--- | :--- | :--- |
| `seq` | `int` | 与主事件行一致 | 输入事件序号 |
| `input` | `string` | 与主事件行一致 | 输入标签 |
| `endpoint` | `string` | **必须为 `"present"`**（拒绝 `"on_gpu_done"`） | 计时终点语义 |
| `presentMs` | `number` | 有限正数，且 `abs(presentMs - row.ms) <= 0.001` | 端到端呈现耗时（wgpu `present` 后） |
| `readUs` | `int` (可选) | `>= 0` | 归档读取耗时（微秒） |
| `decodeUs` | `int` (可选) | `>= 0` | 解码耗时（微秒） |
| `resizeUs` | `int` (可选) | `>= 0`（原像素 1:1 路径为 `0`） | 缩放耗时（微秒） |
| `uploadUs` | `int` (可选) | `>= 0` | GPU 纹理上传耗时（微秒） |

## 3. 验收与判定门槛

- **操作矩阵（14 项）**：`startup.cold.open`、`book.next`、`book.previous`、`book.burst`（完整 30 次输入）、`book.last`、`book.first`、`book.spread-next`、`book.spread-previous`、`book.vertical-down`、`book.vertical-up`、`zoom.in`、`zoom.out`、`actual-size`、`pan.detail`。
- **样本量**：每个操作至少 1 轮预热（排除）+ 20 轮正式测量（或诊断 5 轮），Rosier 与 NSH 按轮交替 ABAB。
- **不回归判定**：
  - `NSH.median <= Rosier.median + max(2 ms, noise50)`
  - `NSH.p90 <= Rosier.p90 + max(4 ms, noise90)`
  - RSS 峰值与 CPU 总时间：`NSH <= Rosier * (1 + A/A 噪声比例)`
- **缺项/超时**：缺失操作、超时（`>= 30000 ms`）、非 `"present"` 终点一律判失败。
- **构建目录统一**：所有 Cargo 构建命令显式使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。
