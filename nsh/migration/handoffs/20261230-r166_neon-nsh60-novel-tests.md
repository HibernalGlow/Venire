# V29-R166-NEON-NSH60-NOVEL-TESTS — `NSH-60` D8 Rust 单元测试落地回执

- **任务标签**：`V29-R166-NEON-NSH60-NOVEL-TESTS`
- **落地文件**：`nsh/workbench/ext/venire-novel-nshm/src/tests_nsh60.rs`（新建，未修改 `src/lib.rs`）
- **依据核对**：已完整读取 `nsh/workbench/ext/venire-novel-nshm/src/lib.rs`、`Cargo.toml`、`nsh/migration/handoffs/20261230-r143_hel-nsh60-patch-sheet.md`（D8）及 `core/venire_novel_core/src/{prefs,anchor,layout,parse}.rs`

## 1. D8 五大边界场景覆盖清单

1. **`open_document(true/false) + close_document`**（`open_document_local_txt_and_pixiv_modes_with_close_lifecycle`）：
   - 验证 `local_txt=true` 识别中文章节头且保留 `[newpage]` 为正文（`page_break_count == 0`），`local_txt=false` 识别 `[chapter:...]`、`[newpage]`、`[pixivimage:...]`。
   - 验证 `close_document` 首次 `closed: true`、二次 `closed: false`、未知句柄安全幂等，以及关闭后下游返回 `invalid_document_handle`。
2. **`compute_style_key` 确定性与忽略非排版字段**（`compute_style_key_is_deterministic_and_ignores_non_layout_fields`）：
   - 验证同参多次调用产出相同 16 位 hex；修改 `theme`/`foreground`/`background`/`brightness`/`speechRate`/`speechPitch`/`speechLocale`/`fullscreen`/`mode`/margin 后 `style_key` 不变；修改 `fontSize` 或 `font_stack_fingerprint` 后 `style_key` 变更；非法 JSON 回退默认归一化键。
3. **`request_measurements -> commit_measurements_and_paginate`**（`parse_host_results_strict_handles_empty_array_map_and_invalid_json`、`request_measurements_commit_paginate_and_anchor_zero_drift`）：
   - 验证 `parse_host_results_strict` 空白串、数组格式、对象 Map 格式与非法 JSON 报错。
   - 验证冷启动仅请求可测量块、非法测量/锚点 JSON 拒绝且零缓存污染、合法测量提交后分页首尾连续且 `Anchor` 零漂移（`resolved_offset_utf16` 与 `resolved_page_index` 精确命中）、二次请求缓存命中（`requests` 为空）、改变视口高度重排 `cache_requests_delta == 0` 且零漂移，以及当前空 `results_json` 放行行为。
4. **`set_document_progress` 返回 `ok: true` + `crux_event`**（`set_document_progress_emits_ok_and_crux_event_with_monotonic_revision`）：
   - 验证 `ok: true`、`revision` 单调递增、`anchor` 与 `crux_event`（`domain: "novel_progress"`、`type: "update_progress"`、`novel_id`/`chapter_index`/`char_offset`/`total_chars`/`progress`）、越界 offset 夹紧至 `total_utf16`（`progress == 1.0`）及已关闭句柄报错。
5. **`parse_style_key` hex 边界**（`parse_style_key_hex_boundaries`）：
   - 覆盖 16 位零填充大小写 hex、`format_u64_hex` 往返、`0x`/`0X` 前缀与空白裁剪、纯数字 hex 优先现状、空/空白串、仅前缀、非法字符、负号、下划线及 `u64` 溢出边界。

## 2. 依赖与边界约束自检

- **零新增依赖**：利用 Rust 2024 `std::task::Waker::noop` + `std::pin::pin!` 内置 `block_on` 驱动 `NovelFacade` 同步就绪的 `async fn`，未改动 `Cargo.toml`。
- **边界严守**：未改 `src/lib.rs`、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`；未执行任何编译/命令。

## 3. 宿主机 AGY 接入与验证指引

- 在 `nsh/workbench/ext/venire-novel-nshm/src/lib.rs` 末尾挂载 `#[cfg(test)] mod tests_nsh60;` 后，由 AGY 执行 `cargo test --manifest-path nsh/workbench/ext/venire-novel-nshm/Cargo.toml` 验收 6 个单测函数全绿。
