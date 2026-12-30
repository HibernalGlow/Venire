# V29-R145-HEL-NSH60-ROLLBACK — `NSH-60` Typed-Adapter 错误处理与回滚边界清单

- **任务标签**：`V29-R145-HEL-NSH60-ROLLBACK`（只读规划，仅产出本 handoff 文档）
- **输入依据（已通过 `view_file` 核对）**：
  - `nsh/migration/handoffs/20261230-r144_hel-nsh60-gen-audit.md`（全文）
  - `nsh/workbench/src/skwirReaderBridge.ts`（第 121–240 行）
- **硬性约束（严守 `AGENTS.md`）**：
  - `App.tsx` 保持 448 行（<=600）
  - 不动 `vendor/`
  - 不碰共享热点：`theme.json`、`venire-ui/src/index.ts`、`ledger/`
  - 不写 `done_queue.jsonl`
  - 本轮未调用 `run_command` / `grep_search` / `list_dir`；测试、构建、全仓检索与提交均由宿主机 AGY 兜底

## 1. 错误处理与边界归一规范（对齐 `skwirReaderBridge.ts` L121–L240）

从 `skwirReaderBridge.ts` 第 121–240 行提炼可直接复用于 `NSH-60` typed adapter 层的防御模式：

| 边界模式 | `skwirReaderBridge.ts` 参考实现（L121–L240） | `NSH-60` Typed Adapter 错误处理映射 |
| --- | --- | --- |
| **显式辨识联合，拒绝静默错路由** | `resolveSkwirEntryClickAction`（L121–L156）对未知 `kind` 返回 `{ action: "unsupported", path }` 而非抛错或误入默认分支 | 未知/非法回复统一走显式错误信封或 `decodeReply` 抛错；禁止将解析失败静默降级为 `"[]"` 等伪空成功值（对齐 `r144` B2） |
| **越界与空值早退** | `stepBookNavigation`（L161–L177）对 `!nav`、`items.length <= 1`、越界 `nextIndex`、`!nextPath` 均安全返回 `null` | 句柄缺失、空测量 JSON、越界索引在 adapter 入口显式拦截，不得透传至原生/Rust 侧引发未定义状态 |
| **数值/下标边界钳制** | `normalizeReturnPageIndex`（L179–L193）拦截 `undefined` 与 `!Number.isFinite`，执行 `Math.floor` 并将负值/超界钳制至 `[0, pageCount - 1]`（处理非有限 `pageCount`） | `pageIndex` / 进度下标 / 长度字段入出栈前统一做有限数校验与范围钳制，避免 `NaN`/`Infinity`/负值污染状态快照 |
| **字符串空值与空白归一** | `normalizeInitialPageName`（L195–L200）检查 `typeof === "string"` 与 `trim().length > 0`，否则返回 `undefined` | 必填字符串参数（如 `source`、`results_json`、错误 `message`）须校验类型与非空；`error` 字段按 `r144` A3 归一 |
| **集合结构防御过滤** | `normalizeBookNavigation`（L202–L214）校验 `Array.isArray(nav.items)`、过滤非空字符串、空数组返回 `null` 并归一 `currentIndex` | 响应数组/对象字段先做结构校验再消费；禁止假设旧接口一定带 `ok` 字段（`set_progress` / `get_progress` / `paginate`，见 `r144` B2） |
| **入口快照一次性归一** | `createSkwirReturnContext`（L216–L239）在边界处统一调用上述三个 normalizer 返回不可变上下文 | 在薄 backend adapter 收口 `JSON.parse` 与信封归一，上层 bridge/UI 仅消费已归一的 typed interface |

## 2. `NSH-60` 专项错误处理清单（整合 `r144`）

| 编号 | 风险点 | 强制错误处理规则 | 验收归属 |
| --- | --- | --- | --- |
| **E1** | **JSON 解码与错误信封丢失** | 所有 JSON `String` 返回值走 `decodeReply` 语义：空响应/非法 JSON 抛错必须包含**方法名**与**前 160 字符截断片段**；字符串型 `error` 归一为 `{ code: "NOVEL_ERROR", message: error }`；错误消息优先级 `error.message` > 顶层 `message` > 方法名回退 | `r144` A3 / R1 |
| **E2** | **本地 TXT 误走 `parse(source)`** | Wave-2 PoC 路线 B 强制走 `open_document(source, true)`，禁止误用硬编码 `false` 的 `parse(source)` | `r144` A4 / R4 |
| **E3** | **`style_key` 格式漂移** | 入参统一来自 `compute_style_key`（16 位零填充 hex），禁止上层手拼纯数字字符串 | `r144` A4 / R3 |
| **E4** | **空测量结果放行** | `request_measurements` 后必须提供宿主非空测量 JSON 再调用 `commit_measurements_and_paginate` | `r144` A4 / R2 |
| **E5** | **文档句柄泄漏** | `close_document(handle)` 必须置于 `try / finally` 中，确保任何异常路径均释放句柄 | `r144` A4 / R5 |
| **E6** | **多书进度串扰（Deferred）** | 多书并存前须将全局单例 `PROGRESS` 拆分为按 `novel_id` 分桶的 `HashMap<String, ProgressState>` 并补只读 `get_document_progress(novel_id)`（确认 `total_utf16` clamp） | `r144` B1 / D6 |
| **E7** | **旧 `paginate` 静默 `"[]"`（Deferred）** | 若保留 `paginate`，须将失败静默返回 `"[]"`（`lib.rs` L602）改为 `error_json("serialize_failed")` 并统一 `{ ok: true, data: ... }` 信封；改造前调用方不得假设旧接口带 `ok` | `r144` B2 / D7 |

## 3. 回滚边界清单

| 边界项 | 冻结 / 保留范围（回滚锚点） | 触发条件 | 回滚动作 |
| --- | --- | --- | --- |
| **Rust 兼容面（默认零破坏）** | 保持 `venire-novel-nshm/src/lib.rs` 中 `parse`（硬编码 `false`）签名不变；默认不动 `error_json`、`parse_host_results_strict`、`parse_style_key` | TS adapter 接线或 PoC 异常 | 仅撤销 TS 侧 adapter 接线，Rust 层零回退成本 |
| **旧 `*.gen.ts` 退场门禁** | 在 **A1**（全仓引用清零扫描）+ **A2**（Batch 1 10 用例全绿）+ **A3**（adapter 编解码收口）+ **A4**（Wave-2 路线 B 闭环）全部通过前，**不物理删除旧 `*.gen.ts`** | 出现信封解码丢错（E1）、空测量放行（E4）或句柄泄漏（E5） | 即时切回旧 `*.gen.ts` 调用路径，避免双线阻塞 |
| **Rust 硬拦截切片隔离** | 若后续启用 D1 方案② / D2 / D3 / D6 / D7，必须独立于 TS 接线切片单独提交 | 破坏冷启动空提交（D2）或旧进度调用方（D6/D7） | 按单提交粒度回滚 Rust 硬拦截变更，保留已通过的 TS adapter |
| **Batch 1 契约隔离** | 不混改 `ptilo-engine` Batch 1（`PtiloSearchFacade` / `PtiloArtworkFacade` / `PtiloBooruFacade`）既有 10 用例语义（`Nsh60CatalogBatch1.test.ts` + `Nsh60EnvelopeContract.test.ts`） | `NovelFacade` 变更导致 Batch 1 任一用例回归 | 立即回滚本轮 `NSH-60` adapter 变更，恢复 Batch 1 全绿 |
| **仓库共享热点边界** | 严禁修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；`App.tsx` 维持 `448 <= 600` 行 | 提交前 `git diff` 越界 | 丢弃越界修改，确保影响面严格收敛于 `nsh/workbench/src/` adapter 与 `nsh/workbench/ext/venire-novel-nshm/src/lib.rs` |

## 4. 宿主机 AGY 兜底核验清单

1. **A1**：全仓扫描 `*.gen.ts` 引用，确认除薄 backend adapter 兼容桥外无上层直接导入。
2. **A2**：执行 `nsh test` 验证 `Nsh60CatalogBatch1.test.ts`（5 用例）与 `Nsh60EnvelopeContract.test.ts`（5 用例）零回归。
3. **A5**：检查 `App.tsx` 行数（基线 448 <= 600）与 `git diff` 未触及 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
4. **C1/C2（Deferred）**：PoC 闭环后补 `venire-novel-nshm` 最小 `#[cfg(test)] mod tests` 5 项单测；仅当 A1–A5 全绿且 B1–B3 无回退依赖时，独立提交删除旧 `*.gen.ts`。
