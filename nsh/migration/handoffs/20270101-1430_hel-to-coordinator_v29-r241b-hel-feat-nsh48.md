---
id: 20270101-1430_hel-to-coordinator_v29-r241b-hel-feat-nsh48
from: hel-nsh48
to: coordinator
task: NSH-48
marker: V29-R241B-HEL-FEAT-NSH48
type: handoff
status: open
verdict: NOT_VERIFIED
created: 2027-01-01 14:30
---

# V29-R241B-HEL-FEAT-NSH48 交接报告

## 摘要

在独立 Rust `nshm` 适配目录 `nsh/workbench/ext/venire-freya-nshm/` 中补齐 `NSH-48` 与前端 `ptiloDownloadStorage.ts` / `venire_model_runtime` 契约的剩余方法及单元测试；未触碰任何共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/nsh.json`、`nsh/migration/ledger/`、`vendor/`、`flutter/`），未执行 `git commit`。

- **验证结论**：**`NOT_VERIFIED`**（严禁标为 `VERIFIED`）。当前沙箱会话内 `~/.local/paseo-cli`、`~/.nsh/bin`、`~/.rustup` 受 macOS 沙箱隔离（`Operation not permitted` / `os error 17`），`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1` 而 `nsh-m3` 要求 `0.12.0`，且 `zeron tool call run_command` 缺少 `ZERON_RUN_FILE` / `ZERON_MCP_URL`，因此未能产出真实的 `cargo test`、`nsh test` 与四联对照图实测结果。

## 一、本轮变更

- 更新 `nsh/workbench/ext/venire-freya-nshm/src/lib.rs`（共 545 行，`<= 1000` 行）：
  - 新增 `parse_root_kind` 与 `parse_engine` 参数校验函数。
  - `FreyaDownloadFacade` 补齐 `roots_register`（支持 `fs_path` / `android_media_store` / `android_saf_tree`，强制校验 `tree_uri`）与 `roots_update_health`（更新权限健康状态与可选 `file_count`），与 `nsh/workbench/src/ptiloDownloadStorage.ts` 中 `DownloadStorageFacadeTransport` 完全对齐。
  - `FreyaModelFacade` 补齐 `register_existing`（直连 `ModelStore::register_existing`，原地校验 SHA-256 注册预置模型权重，避免大文件拷贝）。
  - 新增 2 个单元测试：
    - `download_facade_registers_switches_and_updates_root_health`（含 SAF 缺 `tree_uri` 拒绝、`roots_set_active`、`roots_update_health`、`migration_plan` dry-run）
    - `model_facade_registers_existing_and_rejects_bad_checksum`（含 SHA-256 不匹配拒绝与非法引擎拒绝）
- 新增交接：`nsh/migration/handoffs/20270101-1430_hel-to-coordinator_v29-r241b-hel-feat-nsh48.md`（本文件）。

## 二、实测命令、退出码与真实阻塞路径

| 命令 | 退出码 | 结果 / 阻塞原因 |
| --- | ---: | --- |
| `df -h / /Users/glow && /Users/glow/.local/zeron-cli/zeron status` | `0` | `/System/Volumes/Data` 可用 `11Gi`（98% 已用）；Zeron `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654` |
| `export PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:$PATH"; export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target; cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml` | `1` | 沙箱将 `$HOME` 重定向至 `/Users/glow/.gemini/users/user1`，rustup 尝试联网下载 `channel-rust-stable.toml.sha256` 报 DNS 失败 |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh48FacadeIntegration.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `ls -la /Users/glow/.nsh/bin` | `0`（stderr 拒绝） | `ls: /Users/glow/.nsh/bin: Operation not permitted` |
| `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace create ...` | `126` | `Operation not permitted`（沙箱阻止访问 `~/.local/paseo-cli/node_modules/.bin/paseo`，无法在当前会话代开 Paseo 终端） |

## 三、四联图与截图状态

- 原图 / 四联图 / `MAE` / `Match(<=12)`：**未执行**（因上述无沙箱执行通道受阻且本轮聚焦后端 `nshm` 适配切片；**严禁标为 `VERIFIED`**）。

## 四、待无沙箱宿主 / coordinator 执行项

1. 在无沙箱宿主环境执行以下命令并回填退出码：
   ```bash
   export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
   cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml
   cargo test --offline --manifest-path core/freya_core/Cargo.toml
   cargo test --offline --manifest-path core/freya_download_core/Cargo.toml
   cargo test --offline --manifest-path core/venire_model_runtime/Cargo.toml
   ```
2. 升级或指定 `nsh 0.12.0` 二进制后运行：
   ```bash
   cd nsh/workbench && nsh test --target macos --offline Nsh48FacadeIntegration.test.tsx
   ```
3. 由 `coordinator` 审阅后决定将 `"venire-freya-nshm": { "path": "ext/venire-freya-nshm" }` 注册至 `nsh/workbench/nsh.json`，并按需要补跑下载存储/同步/模型 UI 的 `compare_parity.py` 四联图采样后再标 `VERIFIED`。
