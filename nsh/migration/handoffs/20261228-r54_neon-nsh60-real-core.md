---
id: 20261228-r54_neon-nsh60-real-core
from: neon-nsh60-real-core-r54
to: coordinator
task: NSH-60, NSH-46
type: handoff
status: open
created: 2026-12-28 03:20
---

## 摘要

完成 `V28-NEON-NSH60-REAL-CORE-R54`（真·Neon 冲刺）：将 `nsh/workbench/ext/venire-novel-nshm/` 从早期 PoC 占位实现升级为直接链接真实 `core/venire_novel_core`（`default-features = false`，零 `flutter_rust_bridge` 依赖）的生产级 `nshm` Facade，完整落地 `NSH-46` 三阶段宿主字体测量分页回调协议，并在 `nsh/workbench/NovelNshmPoc.test.tsx` 补齐 `UTF-16` 锚点、代理对/Emoji、Pixiv 特殊标记与非法标记、空行/空文档/BOM/CRLF 与恶意测量结果边界测试，全部离线测试与 Rust 双模式单测全绿。

严格遵守 `AGENTS.md` 与并行认领边界：未改动 `vendor/`、`flutter/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 与 `nsh/migration/ledger/`，未执行 `git commit`。

## 任务卡与依赖核对

- **NSH-60**：`最小验证：以 venire_novel_nshm 验证 NSH Native Module 官方桥接规范（淘汰 rpc_catalog.py / *.gen.ts）`（`status: To Do`，`priority: high`，`dependencies: [NSH-43]`）
- **NSH-46**：`小说阅读器 Rust Core 接入 NSH（Rust 分页与解析 + 宿主字体测量，兼容 Flutter）`（`status: To Do`，`priority: medium`，`dependencies: [NSH-43, NSH-44]`）
- **历史交接衔接**：完整吸收 `20261228-r49_nsh46-novel-reader-nsh-protocol.md` 审计结论（严格校验 `results_json` 避免脏 JSON 污染 `LayoutCache`、仅按需返回缺失块 `MeasureRequestWithText`、`compute_style_key` 排除非排版字段、同步输出 Crux `NovelProgressEvent::UpdateProgress` 投影）。

## 源码改动清单

| 文件 | 行数 | 改动说明 |
| --- | --- | --- |
| `core/venire_novel_core/Cargo.toml` | 21 | 新增 `[features] default = ["frb"]` 与 `frb = ["dep:flutter_rust_bridge"]`，`flutter_rust_bridge = "=2.13.0"` 改为 `optional = true`；老版 Flutter 默认特性完全不变 |
| `core/venire_novel_core/src/lib.rs` | 29 | 对 `frb_api` 与 `frb_generated` 增加 `#[cfg(feature = "frb")]` 条件编译，零改动 `frb_api.rs` / `frb_generated.rs` |
| `nsh/workbench/ext/venire-novel-nshm/Cargo.toml` | 12 | 接入 `venire_novel_core = { path = "../../../../core/venire_novel_core", default-features = false }`（零 FRB 依赖） |
| `nsh/workbench/ext/venire-novel-nshm/src/lib.rs` | 727 | 接入真实 `venire_novel_core`；实现 `open_document` / `close_document` / `compute_style_key` / `request_measurements` / `commit_measurements_and_paginate` / `anchor_at` / `anchor_resolve` / `search` / `speech_from` / `jump_to_page` / `set_document_progress`，并保持既有 `parse` / `paginate` / `set_progress` / `get_progress` 向后兼容 |
| `nsh/workbench/NovelNshmPoc.test.tsx` | 357 | 扩展至 5 组端到端测试：NSH-60 PoC、NSH-46 宿主测量分页闭环/增量缓存/坏 JSON 防污染/`style_key`/图片整页/Crux 进度投影、UTF-16 代理对与前缀偏移恢复及 TTS 安全、Pixiv 特殊标记/非法标记/Ruby 搜索/本地 TXT、空文档/BOM/连续空行/CRLF/恶意测量覆盖性 |
| `nsh/workbench/.nsh/types/venire-novel-nshm.d.ts` | 自动生成 | 由 `nsh` 从 Rust 源码自动生成 15 个 `NovelFacadeModule` 方法声明（零手写 `.d.ts` / `*.gen.ts`） |

## 实测命令与结果

所有测试均通过 Zeron CLI（`zeron status`：`Engine: running (pid 47117)`，`IPC: listening on 127.0.0.1:27654`）在 `glow-air` 本地真实执行：

1. **NSH 离线测试（自动代码生成 + 编译 + 5 组边界回归）**
   - 命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test --offline NovelNshmPoc.test.tsx`
   - 退出码：`0`
   - 结果：`Built 6 Rust crates (4.8s)` + `Built the headless runner of 6 crates (3.2s)` → **`5 tests: 5 passed, 0 failed (4.9s)`**
     - `NSH-60 PoC: venire-novel-nshm auto-typed async parse, paginate & monotonic progress` (`0ms`)
     - `NSH-46 protocol: host font-measurement pagination, incremental cache, style_key & image/newpage rules` (`2ms`)
     - `Boundary: UTF-16 surrogate pairs, prefix-shifted anchor recovery & TTS safety` (`0ms`)
     - `Boundary: Pixiv special markup, invalid tags, ruby search & local TXT mode` (`1ms`)
     - `Boundary: empty document, consecutive blank lines, CRLF & hostile host measurements` (`1ms`)

2. **Flutter `*_frb` 兼容与无 FRB 纯 Core 双模式单测**
   - 命令：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_novel_core/Cargo.toml && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_novel_core/Cargo.toml --no-default-features`
   - 退出码：`0`
   - 结果：
     - 默认 `frb` 特性（老版 Flutter 兼容）：**`17 passed; 0 failed`**（含 `frb_api::tests::handle_lifecycle_and_two_step_measure_protocol`、`tests::shared_parity_fixture_matches_kotlin_baseline`、`layout_tests::pagination_snapshot`）
     - `--no-default-features`（纯 Core 无 FRB）：**`16 passed; 0 failed`**

3. **`venire-novel-nshm` 独立编译与零 FRB 依赖树核验**
   - 命令：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo check --manifest-path nsh/workbench/ext/venire-novel-nshm/Cargo.toml`
   - 退出码：`0`（0 warning / 0 error）
   - 命令：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo tree --manifest-path nsh/workbench/ext/venire-novel-nshm/Cargo.toml -e normal | grep -i flutter_rust_bridge || echo 'ZERO_FRB_CONFIRMED'`
   - 退出码：`0`，输出：`ZERO_FRB_CONFIRMED`

4. **视觉截图与四联图（`compare_parity.py`）说明**
   - 本轮任务聚焦纯 Rust Core ↔ `nshm` 协议桥接与无头边界测试，不涉及 TSX 阅读器页面 UI 渲染，因此无 Flutter vs NSH 四联图产物；`NSH-46` 仍保持非 `VERIFIED` 状态，待后续小说阅读器 TSX 界面落地后补充桌面/移动端真机截图与四联图验收（`Match(<=12) >= 95%`）。

## 后续建议（交接给 coordinator）

1. `NSH-60` AC #1/#2/#3 已由真实 `core/venire_novel_core` + `venire-novel-nshm` 闭环验证，剩余 AC #4（沉淀 `docs/adr/` 或 `backlog/decisions/` 正式桥接规范）可由 `coordinator` 统一合入。
2. `NSH-46` 后续 UI 任务可在 `nsh/packages/venire-ui/`（复用 `nsh-m3 0.3.3` + `nsh-base`）直接消费 `venire-novel-nshm` 的 `openDocument` → `requestMeasurements` → 宿主真实字体测量 → `commitMeasurementsAndPaginate` → `setDocumentProgress`（对接 `venire-state-nshm`）。
