---
id: 20261229-r74_neon-nsh60-envelope
from: r74-neon
to: coordinator
task: V29-R74-NEON-NSH60-ENVELOPE-SWEEP
type: handoff
status: open
created: 2026-12-29 04:08
---

## 摘要

承接 `20261229-r71_neon-nsh60-facade.md`，全量只读核查了 `nsh/workbench/ext/venire-ptilo-native/`（`lib.rs` / `facades.rs`）与 `vendor/ptilo/rust/crates/ptilo-engine/src/` 中所有通过 `dispatch_async` 暴露及上游分发的 RPC 方法返回信封契约。**关键新发现**：除 `system.capabilities` 外，`PtiloArtworkFacade::media_fetch_image` 调用的上游 `media.fetch_image`（以及 `ptiloBackend.ts` 直接经 `dispatchRpc` 调用的 `media.fetch_external_image`）同样返回**裸 JSON 对象**（无 `{"ok":true,"data":...}` 信封）；`local_store/dispatch.rs` 中另有 **17 个**非标准信封方法（14 个裸对象、1 个裸数组、2 个仅 `{"ok":true}` 无 `data`）。已在 `facades.rs` 与 `PtiloNshmFacade.test.tsx` 补齐缺失边界单测，未改 `vendor/`、`App.tsx` 及共享热点文件，未执行 `git commit`。

## `venire-ptilo-native` 暴露面与防御总表

### A. `Ptilo*Facade` 全量 13 个方法（均经 `dispatch_facade_async` → `normalize_rpc_envelope` 归一化）

| Facade 模块与方法 | 上游 RPC 方法 | 上游实现位置（只读） | 上游返回形态 | `facades.rs` 防御状态 |
| --- | --- | --- | --- | --- |
| `PtiloSearchFacade::parse_smart_route` | `search.parse_smart_route` | `dart_migrated.rs:24` | `{"ok":true,"data":{...}}` | 已归一化（原样保留） |
| `PtiloArtworkFacade::media_fetch_image` | `media.fetch_image` | `service/media_and_tools.rs:40,52-57` | **裸对象** `{"url","path","sizeBytes","cached"}` | **已防御（R71 兜底，R74 实锤并补测）** |
| `PtiloArtworkFacade::illustration_detail` | `illustration.detail` | `service.rs:569,575` | `envelope(...)` | 已归一化（原样保留） |
| `PtiloArtworkFacade::illustration_comments` | `illustration.comments` | `service.rs:588,603` | `envelope(...)` | 已归一化（原样保留） |
| `PtiloArtworkFacade::bookmark_add` | `bookmark.add` | `service/bookmark_actions.rs:10,101` | `envelope(...)` | 已归一化（原样保留） |
| `PtiloArtworkFacade::bookmark_remove` | `bookmark.remove` | `service/bookmark_actions.rs:166,179` | `envelope(...)` | 已归一化（原样保留） |
| `PtiloArtworkFacade::keep_toggle` | `keep.toggle` | `local_store/dispatch.rs:300` | `envelope(...)` | 已归一化（原样保留） |
| `PtiloArtworkFacade::user_follow` | `user.follow` | `service.rs:866,902` | `envelope(...)` | 已归一化（原样保留） |
| `PtiloArtworkFacade::user_unfollow` | `user.unfollow` | `service.rs:904,925` | `envelope(...)` | 已归一化（原样保留） |
| `PtiloDownloadFacade::booru_download_list` | `booru_download.list` | `booru_download_and_diag.rs:204,214` | `{"ok":true,"data":{...}}` | 已归一化（原样保留） |
| `PtiloDownloadFacade::booru_download_resume` | `booru_download.resume` | `booru_download_and_diag.rs:268,278` | `{"ok":true,"data":{...}}` | 已归一化（原样保留） |
| `PtiloSystemFacade::system_capabilities` | `system.capabilities` | `local_store/dispatch.rs:181` | **裸对象** `{"protocolVersion",...}` | **已防御（R71 修复并验证）** |
| `PtiloSystemFacade::dictionary_presets` | `dictionary.presets` | `dictionary_rpc.rs:310,503` | `envelope(...)` | 已归一化（原样保留） |

### B. `lib.rs` 原始透传入口（刻意保留兼容，TS 侧靠 `decodeReply` 兼容）

| 入口 | 实现 | 是否经过 `normalize_rpc_envelope` | 下游调用方防御 |
| --- | --- | --- | --- |
| `PtiloBackend::dispatch_json` | `lib.rs:246` 直调 `dispatch_async` | 否（原始透传） | `ptiloBackend.ts` 经 `decodeReply` 兼容信封/裸对象/裸数组/错误抛出；`catalog.gen.ts:588` 为透传生成封装 |
| `PtiloBackend::dispatch_json_sync` | `lib.rs:251` 直调 `dispatch_blocking` | 否（原始透传） | 调用方需自行兼容或改走 `dispatch_json` |

## 上游 `vendor/ptilo/rust/crates/ptilo-engine/src/` 裸 JSON 风险清查表（只读）

### 1. `service/media_and_tools.rs` 真实裸 JSON（2 项）

- `media.fetch_image`（line 40, return line 52-57）：**BARE_OBJECT**（`PtiloArtworkFacade::media_fetch_image` 已通过 `normalize_rpc_envelope` 兜底）
- `media.fetch_external_image`（line 59, return line 99-104）：**BARE_OBJECT**（`ptiloBackend.ts` 通过 `dispatchRpc` + `decodeReply` 兼容）

> 注：初筛正则命中的 `booru.search`（line 575→584 `Ok(envelope(data))`）、`booru.popular`（line 715→724 `Ok(envelope(data))`）、`service.rs` 中 `user.novels`（line 749→755）、`user.bookmarks`（line 846→852）经逐行核实均为闭包内构造，外层**已包裹 `envelope(...)`**，属假阳性。

### 2. `local_store/dispatch.rs` 非标准信封方法（17 项）

| 方法 | 行号 | 返回形态 | 风险说明 |
| --- | --- | --- | --- |
| `system.ping` | 176 | `BARE_OBJECT` | 裸对象（无 `ok`/`data`），若经 `PtiloBackend.dispatchJson` 直调需靠 `decodeReply` |
| `system.capabilities` | 181 | `BARE_OBJECT` | 已由 `PtiloSystemFacade` 归一化 |
| `mute.list` | 441 | `BARE_OBJECT` | 裸对象 `{tags, allowTags, users, works}` |
| `mute.tag.add` | 484 | `OK_ONLY` | 仅 `{"ok":true}`，无 `data` 键 |
| `mute.tag.remove` | 501 | `OK_ONLY` | 仅 `{"ok":true}`，无 `data` 键 |
| `pool.create` | 563 | `BARE_OBJECT` | 裸对象 |
| `pool.delete` | 615 | `BARE_OBJECT` | 裸对象 |
| `pool.query` | 626 | `BARE_OBJECT` | 裸对象 |
| `pool.stats` | 645 | `BARE_OBJECT` | 裸对象 |
| `gesture.templates` | 651 | `BARE_ARRAY` | 裸数组 `[...]` |
| `gesture.config.get` | 669 | `BARE_OBJECT` | 裸对象 |
| `gesture.config.set` | 675 | `BARE_OBJECT` | 裸对象 |
| `gesture.preview` | 697 | `BARE_OBJECT` | 裸对象 |
| `gesture.recognize` | 717 | `BARE_OBJECT` | 裸对象 |
| `ranking.secondary_filter` | 739 | `BARE_OBJECT` | 裸对象 |
| `booru.plan_query` | 763 | `BARE_OBJECT` | 裸对象 |
| `storage.inspect` | 793 | `BARE_OBJECT` | 裸对象 |

## 改动清单

- `nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（454 行，`<= 1000`）：
  - 在 `normalizes_bare_and_enveloped_rpc_payloads_accurately` 补齐：`media.fetch_image` / `media.fetch_external_image` 裸对象形态、`OK_ONLY`（`{"ok":true}`）保留行为、JSON 原始值（`null` / `true` / `123`）包裹行为、数组与空白换行前顶层 `"ok"` 识别边界；
  - 新增 `normalizes_live_bare_and_enveloped_dispatch_endpoints` 对 live `system.ping`（裸对象）、`gesture.templates`（裸数组）、`booru_download.list`（已封装）做端到端归一化断言。
- `nsh/workbench/PtiloNshmFacade.test.tsx`（171 行，`<= 1000`）：
  - 在 `NSH-60 R71` 用例补齐 `decodeReply` 对裸 `media.fetch_image` 对象、裸 `gesture.templates` 数组、`OK_ONLY`（`mute.tag.add`）的契约断言。
- 新增：`nsh/migration/handoffs/20261229-r74_neon-nsh60-envelope.md`。

## 实测与验收证据

- **约束核对**：`git status --short` 确认仅修改 `nsh/workbench/ext/venire-ptilo-native/src/facades.rs` 与 `nsh/workbench/PtiloNshmFacade.test.tsx`；未改 `vendor/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。
- **Zeron 连接检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 结果：`Mode: synced` / `Engine: running (pid 695)` / `IPC: not listening on 127.0.0.1:27654`
- **沙箱内已通过验证**：
  - 命令：`/opt/homebrew/bin/bun -e '... new Bun.Transpiler({ loader: "tsx" }).transformSync(...) ...'`
  - 退出码：`0`
  - 结果：`PtiloNshmFacade.test.tsx transpiles cleanly`
  - 命令：`/opt/homebrew/bin/node -e '... R74 decodeReply edge cases ...'`
  - 退出码：`0`
  - 结果：`R74 decodeReply edge cases PASSED`
- **沙箱拦截项（待宿主机复跑）**：
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/.cargo/bin/cargo test --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml -- --nocapture` → 退出码 `127`（`/Users/glow/.cargo/bin/cargo: No such file or directory`，沙箱不可见）
  - `/Users/glow/.nsh/bin/nsh test PtiloNshmFacade.test.tsx` → 退出码 `126`（`Operation not permitted`，沙箱拦截 `~/.nsh/bin`）
- **校验状态**：`PENDING_HOST_VERIFY`（缺宿主 `cargo test` 与 `nsh test` 实测证据，不标为 `VERIFIED`）。

## 待宿主机复跑命令

```bash
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-ptilo-native/Cargo.toml -- --nocapture
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test PtiloNshmFacade.test.tsx
```
