---
id: 20261228-r64_nsh46-novel-nshm
from: r64-nsh46-novel-nshm
to: coordinator
task: NSH-46
type: handoff
status: open
created: 2026-12-28 06:15
---

## 摘要

完成 `V28-R64-NSH46-NOVEL-READER-NSHM` 的边界单测扩展与静态零 FRB/Specta 依赖核查，并如实记录本机沙箱对 `nsh` / `cargo` 的运行阻塞（缺实跑测试输出证据，**未标记为 `VERIFIED`**）。

遵守 `AGENTS.md` 与并行认领边界：未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 任务卡与依赖核对

- **卡名**: `NSH-46` — `小说阅读器 Rust Core 接入 NSH（Rust 分页与解析 + 宿主字体测量，兼容 Flutter）`
- **路径**: `backlog/tasks/nsh-46 - 小说阅读器-Rust-Core-接入-NSH-Rust-分页与解析-宿主字体测量-兼容-Flutter.md`
- **依赖**: `NSH-43`、`NSH-44`
- **相关 PoC 卡**: `NSH-60` — `最小验证：以 venire_novel_nshm 验证 NSH Native Module 官方桥接规范（淘汰 rpc_catalog.py / *.gen.ts）`
- **前序交接**: `20261228-r49_nsh46-novel-reader-nsh-protocol.md`、`20261228-r56_nsh46-novel-font.md`

## 本轮改动清单

| 文件 | 说明 |
| --- | --- |
| `nsh/workbench/NovelNshmPoc.test.tsx` | 基于 `venire-novel-nshm/src/lib.rs` 新增 3 组边界单元测试 |
| `nsh/migration/handoffs/20261228-r64_nsh46-novel-nshm.md` | 本轮执行与阻塞回传交接文档 |

### 新增边界测试覆盖

1. `Boundary: pagination guards, style_key hex prefix & invalid session handles`
   - `paginate(0, 10)` 返回空数组；`paginate(5, 0)` 按 `max(1)` 钳制生成 5 页覆盖 `[0, 5)`。
   - `style_key` 支持裸十六进制与 `0x` 前缀等价解析。
   - 非法视口（`width <= 0`、`height <= 0`）、空/非法 `style_key`、非法 `anchor_json` 均显式返回 `ok: false`。
   - 重复 `closeDocument` 第二次返回 `closed: false`，关闭后调用 `requestMeasurements` / `anchorAt` / `setDocumentProgress` 返回 `ok: false`（`invalid_document_handle`）。
2. `Boundary: unclosed markup, consecutive page breaks, jump bounds & invalid regex search`
   - 未闭合 `[chapter:` / `[[rb:` 与连续 `[newpage][newpage]` 解析不崩溃且保持 `total_utf16 === source.length`。
   - `jumpToPage(0)` 越界返回 `ok: false`，合法云端页 `2`/`3` 返回 `ok: true`。
   - `search` 区分大小写开关与非法正则 `[` 显式报错（`ok: false` + `error` 字符串）。
3. `Boundary: progress persistence, empty doc zero-div guard, clamping & monotonic revision`
   - 空文档 `setDocumentProgress` 除零保护返回 `progress: 0`、`char_offset: 0`（无 `NaN`）。
   - 超越 EOF 的 `anchor_utf16` 钳制至 `total_utf16`、`progress: 1`、`chapter_index: 1`。
   - 全局 `getProgress()` 同步持久化最新 `anchor_utf16` 与单调递增 `revision`，回跳章节仍递增 `revision`。

## 零 FRB / Specta 依赖核查（静态证据）

1. **`nsh/workbench/ext/venire-novel-nshm/Cargo.toml`**:
   - 仅依赖 `nsh-core = "0.11.1"`、`serde`、`serde_json`、`venire_novel_core = { path = "../../../../core/venire_novel_core", default-features = false }`。
2. **`nsh/workbench/ext/venire-novel-nshm/Cargo.lock`**:
   - 执行 `grep -iE 'name = ".*(flutter_rust_bridge|frb|specta|uniffi|ts-rs).*"' nsh/workbench/ext/venire-novel-nshm/Cargo.lock` → **0 匹配**（退出码 `0`）。
3. **`nsh/workbench/ext/venire-novel-nshm/src/`**:
   - `specta` 匹配数：`0`
   - `flutter_rust_bridge` 匹配数：`0`
   - `frb` 匹配数：`3`（全部为 `lib.rs` 注释说明，无代码依赖）
4. **旧版 Flutter 兼容核查（`core/venire_novel_core/src/lib.rs`）**:
   - `frb_api` 与 `frb_generated` 均严格置于 `#[cfg(feature = "frb")]` 下；`venire-novel-nshm` 关闭默认 feature，老版 Flutter 默认 `frb` feature 保持不变。

## 实测命令与退出码（含阻塞记录）

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| `ls -la /Users/glow/.nsh/bin`（沙箱终端） | `0`（stderr `Operation not permitted`） | 沙箱无法读取 `/Users/glow/.nsh/bin`、`/Users/glow/.local/bin`、`/Users/glow/.local/paseo-cli` |
| `nsh test NovelNshmPoc.test.tsx`（不带 `--target`） | `127` | `/bin/sh: line 4: nsh: command not found` |
| `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test NovelNshmPoc.test.tsx` | 超时（`CLIENT_TIMEOUT` 5s） | 未取得测试结果 |
| `cargo tree --manifest-path nsh/workbench/ext/venire-novel-nshm/Cargo.toml -e normal` | `0`（stderr 错误） | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`，未能执行真实 `cargo tree` 解析 |
| `grep -iE 'name = ".*(flutter_rust_bridge|frb|specta|uniffi|ts-rs).*"' nsh/workbench/ext/venire-novel-nshm/Cargo.lock` | `0` | 输出 `ZERO_FRB_SPECTA_IN_LOCKFILE` |

### 视觉/截图说明

本轮任务范围仅涉及 `venire-novel-nshm` 非 UI 单元测试与依赖核查，无 UI 页面改动，未采集 Flutter/NSH 原图与四联图。

## 状态结论与剩余步骤

- **状态结论**: **BLOCKED / 未标为 `VERIFIED`**（缺乏 `nsh test NovelNshmPoc.test.tsx` 与 `cargo tree` 实跑退出输出）。
- **供非沙箱 runner / 调度者补跑**:
  1. 在可访问 `~/.nsh/bin`、`~/.rustup`、`~/.cargo` 的本地终端（或 Zeron IPC 恢复 `127.0.0.1:27654` 后）执行：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
     CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test NovelNshmPoc.test.tsx
     ```
  2. 补跑 `cargo tree` 复核动态依赖解析：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire
     cargo tree --manifest-path nsh/workbench/ext/venire-novel-nshm/Cargo.toml -e normal | grep -iE 'frb|flutter_rust_bridge|specta|uniffi|ts-rs' || echo "ZERO_FRB_SPECTA_CONFIRMED"
     cargo tree --manifest-path core/venire_novel_core/Cargo.toml --no-default-features -e normal | grep -iE 'frb|flutter_rust_bridge|specta|uniffi|ts-rs' || echo "CORE_NO_DEFAULT_ZERO_FRB_SPECTA"
     ```
