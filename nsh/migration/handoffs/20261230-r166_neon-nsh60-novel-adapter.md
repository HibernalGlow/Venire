# V29-R166-NEON-NSH60-NOVEL-ADAPTER — `NSH-60` Wave-2 PoC 生产级 TS 适配器回执

- **任务标签**：`V29-R166-NEON-NSH60-NOVEL-ADAPTER`
- **参考依据**：`nsh/migration/handoffs/20261230-r143_hel-nsh60-patch-sheet.md`、`nsh/workbench/src/ptiloBackend.ts`（`decodeReply` 语义）、`nsh/workbench/ext/venire-novel-nshm/src/lib.rs`（路线 B 契约）
- **新增文件**：`nsh/workbench/src/novelFacadeAdapter.ts`（纯 TS，零外部导入、零 `node:*`、零手写 `.d.ts`）

## 核心落地项

1. **`decodeNovelReply<T>(method, raw)` & `normalizeNovelError(error)`**：
   - 空响应 / 空白串 / 非法 JSON 抛出含 `method` 与前 160 字符截断片段的错误（对齐 `ptiloBackend.decodeReply`）。
   - 将 Rust `error_json` 返回的字符串型 `error` 归一为 `{ code: "NOVEL_ERROR", message }`，抛出 `NovelFacadeError`，严格保留 `error.message > 顶层 message > venire-novel-nshm error on <method>` 优先级。
   - `ok === true && "data" in rec` 自动解包 `data`（含 falsy 值），其余返回解析对象。
2. **`assertStyleKeyHex(styleKey, context?)`**：强制校验 16 位零填充十六进制字符串（拒绝 `0x` 前缀、短串、空白与十进制歧义）并归一为小写。
3. **`assertNonEmptyResultsJson(resultsJson, context?)`**：拒绝空串、空白、非法 JSON、空数组 `[]` 与空对象 `{}`，拦截 `parse_host_results_strict` 空测量静默放行（R2）。
4. **`runNovelPoCSession(facade, options)` & `createNovelFacadeAdapter(facade)`**：
   - 依赖注入 `NovelFacadeLike`（另附 `wrapCamelCaseNovelFacade` 兼容 NSH camelCase 绑定），便于单测 mock。
   - 本地 TXT 默认且强制调用 `open_document(source, true)`（不走 `parse`）。
   - 串联 `open_document` -> `compute_style_key` -> `request_measurements` -> 宿主测量 -> `commit_measurements_and_paginate` -> `set_document_progress`，`try/finally` 保证 `handle` 必调 `close_document(handle)` 且异常时不覆盖主错误。

## 边界自检与宿主机 AGY 兜底项

- **边界遵守**：未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 代码及 `done_queue.jsonl`；零 Rust 变更（零破坏启动 Wave-2 PoC）。
- **零编译声明**：本轮严格按铁律未执行任何编译/测试/提交命令，由宿主机 AGY 运行 `nsh test` 回归既有 Batch 1（10 用例）并验收 `novelFacadeAdapter.ts` 单测与提交。
