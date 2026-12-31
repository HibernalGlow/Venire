---
id: 20261231-0920_hel-to-coordinator_v29-r237s-hel-nsh48
from: hel-nsh48
to: coordinator
task: NSH-48
marker: V29-R237S-HEL-NSH-48
type: handoff
status: open
verdict: NOT_VERIFIED
created: 2026-12-31 09:20
---

# V29-R237S-HEL-NSH-48 交接报告

## 摘要

已核对既有交接（`r77`、`r87`、`r89`、`r91`）、任务卡 `backlog/tasks/nsh-48 - 下载-同步与-Freya-存储统一后端接入-NSH.md` 以及 `core/` 六大 crate 与 `nsh/workbench/ext/` 现有实现，并在**独立后端适配目录** `nsh/workbench/ext/venire-freya-nshm/` 中新增纯 Rust `nshm` 适配 crate，补齐 `freya_core`、`freya_download_core`、`venire_model_runtime` 的直连 `nshm` 封装（含单元测试）。

- **未触碰任何共享热点**：`App.tsx`（43 行）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/nsh.json`、`nsh/workbench/ext/venire-ptilo-native/src/facades.rs`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 均零改动；未执行 `git commit`。
- **验证结论**：**不得标为 `VERIFIED`**。本轮因 Zeron CLI 子命令缺少会话变量（`neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`）且本地沙箱隔离 `$HOME` / `~/.rustup` / `~/.nsh`，未能在当前会话完成真实 `cargo test`、`nsh test --target macos --offline` 与四联图截图对比。

## 一、六大 Core Crate 接入现状核对

| Crate | 当前状态 | 现有接入 / 本轮补齐 | 备注 |
| --- | --- | --- | --- |
| `core/freya_core` | 本轮补齐独立 `nshm` 门面 | 新增 `nsh/workbench/ext/venire-freya-nshm` → `FreyaStorageFacade`（`inspect_layout`、`ensure_skeleton`、`load_manifest`、`probe_capabilities`、`android_mediastore_target`） | 保持 Rossi/Ptilo 各自 `projects/{rossi,ptilo}/` 隔离与 `shared/` 共享层独立（AC #2） |
| `core/freya_download_core` | 已有 `PtiloDownloadFacade`（经 `dlopen`）；本轮补齐直连 `nshm` 门面 | 新增 `FreyaDownloadFacade`（`roots_get`、`roots_set_delivery_mode`、`roots_set_android_unified`、`roots_set_active`、`nomedia_list`、`nomedia_set`、`migration_plan`） | 零 `dlopen` 依赖，统一 `{ ok, data } / { ok, error: { message } }` 信封；`ptiloDownloadStorage.ts` 与 `downloadStorageAdapter.ts` 已在库 |
| `core/venire_model_runtime` | 本轮补齐独立 `nshm` 门面（先前缺失） | 新增 `FreyaModelFacade`（`resolve_default_models_dir`、`list`、`path_of`、`remove`） | 强制宿主注入绝对路径 `models_dir`，拒绝相对路径；不破坏 Flutter `.freya/shared/models/manifest.json` 兼容（AC #3） |
| `core/venire_sync_core` | 已有 `PtiloSyncFacade` + `ptiloSyncClient.ts` | `sync.status`、`sync.test`、`sync.now`、`sync.config.save`、`sync.export_zip`、`sync.import_zip` 已在 `facades.rs` 与 `ptiloSyncClient.ts` | 待宿主机验证 |
| `core/venire_source_core` | 独立 Rust crate（依赖 `ptilo-contracts`/`ptilo-network`） | 尚未新建独立 `venire-source-nshm` | 后续切片按需单独接入 |
| `core/venire_translation_core` | 已有 `translation.translate`（`catalog.gen.ts:471`） | 依赖 `NSH-57` 路由编辑器与凭据安全存储 | 既有交接记录离线缺 `aws-lc-rs v1.19.0` |

## 二、本轮新增文件

- `nsh/workbench/ext/venire-freya-nshm/Cargo.toml`（442 bytes）
- `nsh/workbench/ext/venire-freya-nshm/src/lib.rs`（475 行，含 3 个 `#[test]` 单元测试：Rossi/Ptilo 隔离与 shared 层校验、`deliveryMode` 与 `.nomedia` 策略校验、`ModelStore` 相对路径拒绝与 install/list/path_of/remove 往返校验）
- `nsh/migration/handoffs/20261231-0920_hel-to-coordinator_v29-r237s-hel-nsh48.md`（本文件）

## 三、实测命令、退出码与结果

| 命令 | 退出码 | 结果 / 错误摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`, `Mode: synced`, `Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`（跑 `Nsh48FacadeIntegration.test.tsx`） | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh48FacadeIntegration.test.tsx` | `1` | 未加 rustup PATH 时报 `error run cargo metadata: No such file or directory (os error 2)`；加 `RUSTUP_HOME=/Users/glow/.rustup` 后报 `error cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml: error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `cargo test --offline --manifest-path core/{freya_core,freya_download_core,venire_model_runtime}/Cargo.toml`（带 `RUSTUP_HOME=/Users/glow/.rustup`） | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml` | `1` | 沙箱 `$HOME` 被重定向至 `/Users/glow/.gemini/users/user1`，rustup 尝试下载 `channel-rust-stable.toml.sha256` 触发 DNS 失败 |
| `git status --short -- nsh/workbench/ext/venire-freya-nshm nsh/workbench/src/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/workbench/nsh.json nsh/workbench/ext/venire-ptilo-native/src/facades.rs` | `0` | 仅输出 `?? nsh/workbench/ext/venire-freya-nshm/`（零热点改动） |

## 四、四联图与截图状态

- 原图 / 四联图 / `MAE` / `Match(<=12)`：`N/A`（本轮为后端 `nshm` 适配切片且沙箱隔离 `~/.rustup` / `~/.nsh`，未产出截图；**缺真实测试与截图证据，不得标为 `VERIFIED`**）。

## 五、待调度者 / 无沙箱宿主执行项

1. 在无沙箱宿主环境（具备正常 `$HOME`、`~/.rustup`、`~/.nsh`）执行并留存退出码：
   ```bash
   export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
   cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml
   cargo test --offline --manifest-path core/freya_core/Cargo.toml
   cargo test --offline --manifest-path core/freya_download_core/Cargo.toml
   cargo test --offline --manifest-path core/venire_model_runtime/Cargo.toml
   cd nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh48FacadeIntegration.test.tsx
   ```
2. 测试全部通过后，由 `coordinator` 决定是否将 `"venire-freya-nshm": { "path": "ext/venire-freya-nshm" }` 注册到共享热点 `nsh/workbench/nsh.json`，并推进 `venire_source_core` 与 `venire_translation_core`（协同 `NSH-57`）后续切片。
3. 待涉及下载存储/同步/模型 UI 的实机截图经 `compare_parity.py` 产出四联图且 `Match(<=12)` 达标后，方可将 `NSH-48` 标为 `VERIFIED`。
