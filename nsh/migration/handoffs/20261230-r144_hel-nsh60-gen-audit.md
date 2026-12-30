# V29-R144-HEL-NSH60-GEN-AUDIT — `NSH-60` 从旧 `*.gen.ts` 迁移至 typed adapter / `nshm` 剩余验收项与回滚边界

- **任务标签**：`V29-R144-HEL-NSH60-GEN-AUDIT`（只读规划，仅产出本 handoff 文档）
- **输入依据（已通过 `view_file` 核对）**：
  - `nsh/migration/handoffs/20261230-r143_hel-nsh60-patch-sheet.md`（全文）
  - `nsh/workbench/src/skwirReaderBridge.ts`（前 120 行）
- **硬性约束（严守 `AGENTS.md`）**：
  - `App.tsx` 保持 448 行（<=600），不得膨胀或无关改写
  - 不动 `vendor/`
  - 不碰共享热点：`theme.json`、`venire-ui/src/index.ts`、`ledger/`
  - 不写 `done_queue.jsonl`
  - 本轮未调用 `run_command` 或 `grep_search`；所有构建、测试、全仓检索与提交均由宿主机 AGY 兜底执行

## 1. Typed Adapter 目标分层基线（参考 `skwirReaderBridge.ts` 前 120 行）

`nsh/workbench/src/skwirReaderBridge.ts` 展示了仓内纯 TS Bridge / Adapter 层的隔离范式，可直接作为 `NSH-60` 剥离旧 `*.gen.ts` 依赖的验收标尺：

- **零 `nsh` / native / DOM 导入**：仅依赖纯契约类型（如 `../../packages/reader-kit/src/rossi/rossi_reader_contract`、`./skwirOpenContract`）与抽象后端类型（`./wulfperlBackend` 的 `WulfperlFileEntry`、`WulfperlRenderedPage`、`WulfperlSourceInfo`），前 120 行未直接引用任何 `*.gen.ts`。
- **平台隔离与双 runner 可测性**：避免二进制/原生绑定泄漏至 Android & Ptilo 构建，使整条调用链同时支持 `bun test` 与 `nsh test` 单测。
- **确定性纯函数与显式状态快照**：以 `SkwirReaderReturnContext`、`SkwirReaderLaunchRequest`、`SkwirEntryClickAction`、`SkwirReturnRestorePlan`、`SkwirReaderSnapshot` 等只读接口封装边界输入输出，并通过 `epoch` 等机制防重入与过期异步结果污染。

**对 `NSH-60` 迁移的直接含义**：`*.gen.ts` / `nshm` 的原始 JSON `String` 编解码、错误信封归一与句柄生命周期必须收口在薄 backend adapter（对齐 `./src/ptiloBackend` 的 `decodeReply` 语义），上层 bridge/UI 仅消费 typed interface，不得直接耦合旧 `*.gen.ts`。

## 2. 剩余验收项（按优先级）

> 说明：本轮受只读与禁用 `grep_search`/`run_command` 约束，**未做全仓 `*.gen.ts` 文件清单与引用计数扫描**；删除任何旧 `*.gen.ts` 前必须由宿主机 AGY 补做静态引用清零核验。

### A. P0 — 迁移与 PoC 阻断项（须先闭环）

| 编号 | 验收项 | 验收标准（依据 `r143` & `skwirReaderBridge.ts`） | 执行方 |
| --- | --- | --- | --- |
| **A1** | **全仓 `*.gen.ts` 引用清零扫描** | 确认除薄 backend adapter 兼容桥外，无上层 bridge/UI/测试直接导入旧 `*.gen.ts`（特别是 `NovelFacade` 相关路径） | 宿主机 AGY |
| **A2** | **Batch 1 契约基线回归全绿** | `nsh test` 通过 `nsh/workbench/Nsh60CatalogBatch1.test.ts`（R95，5 用例）与 `nsh/workbench/Nsh60EnvelopeContract.test.ts`（R85，5 用例），共 10 用例零回归 | 宿主机 AGY |
| **A3** | **`NovelFacade` TS Adapter 编解码收口** | 所有 JSON `String` 返回值走 `JSON.parse` + `decodeReply` 语义：空响应/非法 JSON 抛错含**方法名**与**前 160 字符截断片段**；字符串型 `error` 归一为 `{ code: "NOVEL_ERROR", message: error }`；错误优先级遵守 `error.message` > 顶层 `message` > 方法名回退（`r143` R1） | `Neon` / 宿主机 AGY |
| **A4** | **Wave-2 PoC 路线 B 最小闭环** | 严格走通：`open_document(source, true)`（本地 TXT 禁误用 `parse(source)`，R4）→ `compute_style_key`（16 位零填充 hex，禁手拼纯数字，R3）→ `request_measurements` → 宿主非空测量 JSON（R2）→ `commit_measurements_and_paginate` → `set_document_progress` → `close_document(handle)`（`try / finally` 必执行，防句柄泄漏，R5） | `Neon` / 宿主机 AGY |
| **A5** | **提交前硬边界自检** | `App.tsx` 行数仍 `<=600`（基线 448 行）；`git diff` 未触及 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` | 宿主机 AGY |

### B. P1 — 多书与旧接口一致性（Deferred，PoC 后补齐）

| 编号 | 验收项 | 验收标准 | 依据 |
| --- | --- | --- | --- |
| **B1** | 多书进度分桶隔离 | 单书 PoC 用 `set_document_progress`；多书并存时按 `novel_id` 分桶维护 `HashMap<String, ProgressState>` 并补只读 `get_document_progress(novel_id)`（确认是否需要 `total_utf16` clamp），防全局单例 `PROGRESS` 串书 | `r143` D6 / R6 |
| **B2** | 旧 `paginate` 错误信封对齐 | 若保留 `paginate`，至少将失败静默返回 `"[]"`（`lib.rs` L602）改为 `error_json("serialize_failed")`，并在统一信封时包装 `{ ok: true, data: ... }`；调用方在改造前不得假设 `set_progress` / `get_progress` / `paginate` 带 `ok` 字段 | `r143` D7 / R6 |
| **B3** | Rust 侧硬拦截决策确认 | 确认是否维持 TS 侧零破坏适配；若改为 Rust 侧硬拦截，需单独验收 `error_json` 对象化（D1 方案②）、空 `results_json` 报错 `empty_measure_results_json`（D2）、`parse_style_key` 仅接受 `0x`/16 位 hex（D3） | `r143` §1 / R1–R3 |

### C. P2 — 补测与清理（Deferred）

| 编号 | 验收项 | 验收标准 | 依据 |
| --- | --- | --- | --- |
| **C1** | `venire-novel-nshm` 最小 Rust 单测 | 在 `lib.rs` 末尾新增最小 `#[cfg(test)] mod tests`（不引重依赖），覆盖：① `open_document(source, true/false)` + `close_document`；② `compute_style_key` 确定性与忽略非排版字段；③ `request_measurements` → `commit_measurements_and_paginate`（含非法/空 JSON 与 `Anchor` 零漂移）；④ `set_document_progress` 返回 `ok: true` + `crux_event`；⑤ `parse_style_key` hex 解析边界 | `r143` D8 / §4.3 |
| **C2** | `*.gen.ts` 正式退场条件 | 仅当 A1–A5 全绿、且 B1–B3 无回退依赖时，再在独立提交中移除不再被引用的旧 `*.gen.ts` | 本审计约定 |

## 3. 回滚边界与保底策略

| 边界维度 | 保留 / 不动范围 | 回滚方式与触发条件 |
| --- | --- | --- |
| **Rust 兼容面（默认零破坏）** | 保持 `venire-novel-nshm/src/lib.rs` 的 `parse`（硬编码 `false`）签名不动；默认不改 `error_json`、`parse_host_results_strict`、`parse_style_key` 行为 | 若 PoC 仅做 TS 侧 adapter 归一与入参约束，回滚只需撤销 TS adapter 接线，Rust 层零回退成本 |
| **旧 `*.gen.ts` 保留期** | 在 A1（全仓引用清零）+ A2–A4（Batch 1 10 用例 + Wave-2 路线 B 闭环）全部通过前，**不物理删除旧 `*.gen.ts`** | 若 typed adapter 出现信封解码丢错（R1）、空测量放行（R2）或句柄泄漏（R5），可即时切回旧调用路径，避免双线阻塞 |
| **Rust 硬拦截变更隔离** | 若后续启用 D1 方案② / D2 / D3 / D6 / D7，必须独立于 TS 接线切片单独提交 | 一旦破坏冷启动空提交（D2）或旧进度调用方（D6/D7），可按单提交粒度回滚 Rust 变更而不影响已通过的 TS adapter |
| **共享热点与外部依赖** | 严禁触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；`App.tsx` 维持 `448 <= 600` 行 | 确保 `NSH-60` 迁移回滚影响面严格收敛于 `nsh/workbench/src/` adapter 与 `nsh/workbench/ext/venire-novel-nshm/src/lib.rs` |
| **契约范围边界** | 不混改 `ptilo-engine` Batch 1（`PtiloSearchFacade` / `PtiloArtworkFacade` / `PtiloBooruFacade`）的既有 10 个测试语义（`r143` R7） | 若 `NovelFacade` 改动导致 Batch 1 回归，立即回滚本轮 `NSH-60` adapter 变更，保持 Batch 1 基线全绿 |
