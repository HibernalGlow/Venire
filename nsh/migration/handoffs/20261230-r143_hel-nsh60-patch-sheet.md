# V29-R143-HEL-NSH60-PATCH-SHEET — `NSH-60` Wave-2 PoC 执行改动清单（供 `10:57` 后 `Neon` 执行）

- **任务标签**：`V29-R143-HEL-NSH60-PATCH-SHEET`（只读规划汇总，仅产出本 handoff 清单）
- **执行对象与窗口**：`10:57` 后由 `Neon` 直接按最小切片执行
- **唯一依据（已核对）**：
  - `nsh/migration/handoffs/20261230-r138_hel-nsh60-delta.md`（D1–D8 最小 Delta、`lib.rs` 671 行）
  - `nsh/migration/handoffs/20261230-r137_hel-nsh60-poc-chk.md`（R85/R95 共 10 个契约测试用例与 Wave-2 PoC 检查表）
- **硬性约束（严守 `AGENTS.md`）**：
  - `App.tsx` 保持 448 行（<=600），不得膨胀或无关改写
  - 不动 `vendor/`
  - 不碰共享热点：`theme.json`、`venire-ui/src/index.ts`、`ledger/`
  - 不写 `done_queue.jsonl`
  - 构建、测试、提交统一由宿主机 AGY 兜底执行

## 1. 目标文件与最小切片范围

| 优先级 | 目标文件 / 位置 | 对应 Delta / 依据 | 最小切片范围 | 是否 PoC 阻塞 |
| --- | --- | --- | --- | --- |
| **P0** | TS 调用方 / adapter（接入 `NovelFacade` 的接线层，遵循 `./src/ptiloBackend` 的 `decodeReply` 语义） | `r138` D1、D4、D5；`r137` R85 #3/#5、R95 #5 | ① 所有 `NovelFacade` JSON `String` 返回值走 `JSON.parse` + `decodeReply` 语义（空响应/非法 JSON 抛含方法名与前 160 字符片段的错误）；② 对 `error_json` 返回的字符串型 `error` 归一为 `{ code: "NOVEL_ERROR", message: error }`，避免丢失原始错误信息（推荐先做 TS 侧适配，零破坏）；③ 本地 TXT 入口严格走 `open_document(source, true)`，不误用 `parse(source)`；④ 用 `try / finally` 成对调用 `open_document` 与 `close_document(handle)` | **是** |
| **P0** | `nsh/workbench/ext/venire-novel-nshm/src/lib.rs`（`error_json` L52–58、`parse_host_results_strict` L270–292、`parse_style_key` L76–90、`commit_measurements_and_paginate` L441） | `r138` D1、D2、D3；`r137` §2 | **默认保持零破坏少改 Rust**，优先由调用方约束：`results_json` 必传非空测量 JSON、`style_key` 固定传 `compute_style_key` 返回的 16 位零填充 hex 字符串。仅当决定在 Rust 侧硬拦截时：① D1 二选一方案②将 `error_json` 改为 `{"ok":false,"error":{"code":code,"message":msg}}`；② D2 在 L272–274 将空字符串 `Ok(HashMap::new())` 改为 `Err("empty_measure_results_json".to_string())`（仅限允许跳过冷启动空提交时）；③ D3 收紧 `parse_style_key` 仅接受 `0x`/16 位 hex | 视 TS 适配方案而定（若先做 TS 侧归一 + 入参约束，可零改 `lib.rs` 启动 PoC） |
| **P0** | `nsh/workbench/ext/venire-novel-nshm/src/lib.rs`（`parse` L325–342） | `r138` D4；`r137` §2 | **保持不动**：`parse` 签名硬编码 `venire_novel_core::parse_str(&source, false)`，保留向后兼容，不改签名 | 否（只约束调用方绕行） |
| **P1** | `nsh/workbench/ext/venire-novel-nshm/src/lib.rs`（`PROGRESS` L31–44、`set_progress`/`get_progress` L606–623、`set_document_progress` L627–669、`paginate` L586–603） | `r138` D6、D7；`r137` §2 | **PoC 跑通后按需补齐**：① 单书 PoC 直接用 `set_document_progress`；多书并存时新增按 `novel_id` 分桶的 `HashMap<String, ProgressState>` 与只读 `get_document_progress(novel_id)`（确认是否补 `total_utf16` clamp），保留旧方法兼容；② 路线 B 不依赖 `paginate`，若保留则至少将 L602 `.unwrap_or_else(|_| "[]".to_string())` 改为 `error_json("serialize_failed")`，并待统一信封时包装 `{ ok: true, data: ... }` | 否（Deferred） |
| **P2** | `nsh/workbench/ext/venire-novel-nshm/src/lib.rs`（末尾 L671 后） | `r138` D8；`r137` §2 | **后续 Rust 变更时补充**：新增最小 `#[cfg(test)] mod tests`（不引额外重依赖），覆盖：① `open_document(source, true/false)` + `close_document`；② `compute_style_key` 确定性与忽略非排版字段；③ `request_measurements` -> `commit_measurements_and_paginate`（含非法/空 JSON 与 `Anchor` 零漂移）；④ `set_document_progress` 返回 `ok: true` + `crux_event`；⑤ `parse_style_key` hex 解析边界 | 否（Deferred） |

## 2. Wave-2 PoC 最小闭环调用序（路线 B）

`Neon` 接线严格按以下顺序打通最小闭环，并在 `finally` 中回收会话句柄：

1. `open_document(source, local_txt)`（本地 TXT 传 `true`）
2. `compute_style_key(prefs_json, font_stack_fingerprint)`（固定产出 16 位零填充 hex 字符串）
3. `request_measurements(handle, width, style_key)`
4. 宿主执行测量并生成非空 `results_json`
5. `commit_measurements_and_paginate(handle, width, height, style_key, results_json, current_anchor_json)`
6. `set_document_progress(handle, novel_id, anchor_utf16)`
7. `close_document(handle)`（置于 `finally` 保证退出/reopen 必执行）

## 3. 风险点与防护措施

| 编号 | 风险点 | 影响 | 防护措施 |
| --- | --- | --- | --- |
| R1 | `error_json` 返回字符串而非对象（`{"ok":false,"error":"<string>"}`） | 经 `decodeReply`（`error.message` > 顶层 `message` > 方法名回退）解码时丢失原始报错，退化为兜底文案 | P0 优先在 TS adapter 对 string `error` 归一为 `{ code: "NOVEL_ERROR", message: error }`，避免直接改 Rust 破坏现有调用 |
| R2 | 空 `results_json` 静默放行 | `parse_host_results_strict`（L270–292）遇到空/空白字符串返回 `Ok(HashMap::new())`，直接进入 `layout::paginate` 掩盖空测量问题 | PoC 调用方必传非空测量 JSON；若需 Rust 硬拦截，确认不破坏冷启动空提交后再改 L272–274 返回 `Err("empty_measure_results_json")` |
| R3 | `parse_style_key` 隐式进制歧义 | 优先按 16 进制解析再回退十进制，纯数字字符串会被静默按 hex 解析 | 调用方固定透传 `compute_style_key` 返回的 16 位零填充 hex 字符串；不手拼纯数字 `style_key` |
| R4 | 误用 `parse(source)` 处理本地 TXT | `parse`（L325–342）硬编码 `false`，无法进入本地 TXT 分支 | 本地 TXT 验收强制走 `open_document(source, true)` |
| R5 | 会话句柄泄漏 | `SESSIONS` 为全局 `HashMap<u32, NovelSession>`，无上限或批量清理 | PoC 必须用 `try / finally` 配对调用 `close_document(handle)` |
| R6 | `PROGRESS` 全局单例串书与旧接口无 `ok` 字段 | `set_document_progress` 仍覆盖全局 `PROGRESS`；`set_progress`/`get_progress` 无 `ok` 字段，`paginate` 失败静默返回 `"[]"` | 单书 PoC 用 `set_document_progress`；调用方不可假设 `set_progress`/`get_progress`/`paginate` 带 `ok` 字段；多书场景须按 D6 补按 `novel_id` 分桶隔离 |
| R7 | 契约覆盖范围错配 | R85/R95 锁定的是 `ptilo-engine` Batch 1（`PtiloSearchFacade` / `PtiloArtworkFacade` / `PtiloBooruFacade`）与 `ptiloBackend` 的 `decodeReply`，并非 `venire-novel-nshm` | `Neon` 须确保既有 10 个 Batch 1 用例零回归，同时按本清单 §2 单独验证 `NovelFacade` 路线 B 闭环 |

## 4. 宿主机 AGY 验收命令与检查项

由宿主机 AGY 执行（本只读规划轮未执行任何命令）：

1. **Batch 1 契约基线回归（`nsh test`，共 10 个用例全绿）**：
   - `nsh test` 验证 `nsh/workbench/Nsh60CatalogBatch1.test.ts`（R95，5 个用例）
   - `nsh test` 验证 `nsh/workbench/Nsh60EnvelopeContract.test.ts`（R85，5 个用例）
2. **Wave-2 PoC 最小闭环验证**：
   - 核验 `open_document(source, true)` -> `compute_style_key` -> `request_measurements` -> 宿主测量 -> `commit_measurements_and_paginate`（非空测量 JSON + 16 位 hex `style_key`）-> `set_document_progress` -> `close_document`（`finally` 必执行）
   - 核验空响应 / 非法 JSON 抛错含方法名与前 160 字符截断片段
   - 核验错误信封遵守 `error.message` > 顶层 `message` > 方法名回退优先级
3. **如本轮落地了 Rust 改动（D1 方案② / D2 / D3 / D6 / D7 / D8）**：
   - 由宿主机 AGY 执行 `venire-novel-nshm` 对应 Rust 单元测试（覆盖 D8 所列 5 个边界场景）后再提交
4. **提交前边界自检**：
   - 确认 `App.tsx` 行数仍 `<=600`（基线 448 行）
   - 确认 `git diff` 未触及 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
