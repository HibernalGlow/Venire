---
id: 20270101-1402_hel-nsh44-to-coordinator_v29-r240z2-hel-feat-nsh44
from: hel-nsh44
to: coordinator
task: NSH-44
type: handoff
status: open
created: 2027-01-01 14:02
---

## 摘要

`[V29-R240Z2-HEL-FEAT-NSH44]` 完成 `NSH-44`（Crux `venire_state_core` 统一业务状态运行时接入 NSH 嵌入式同进程运行时）的核验闭环与真实宿主阻塞定位。

- **Rust 核心、桥接扩展与契约生成全绿**：
  - `core/venire_state_core` 与 `nsh/workbench/ext/venire-state-nshm` 在统一 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 下 `cargo check --offline` 与 `cargo test --offline` 全部通过（exit 0）。
  - `cargo tree -p venire_state_core` 零 UI/FFI/桥接依赖（`ZERO_UI_DEPS_OK`）。
  - `npm --prefix tools/state-contracts run check` 通过（exit 0，3 份生成契约与 Rust Serde 一致）。
  - 核实 `r237n` 报告的 `ArtistWorkspaceView` TS/Rust 契约漂移已消除：`venireStateClient.ts` 与 `venireStateDomainAdapters.ts` 均直接消费 `./stateContracts/inputs` 与 `./stateContracts/outputs`。
- **NSH 宿主测试未标 `VERIFIED`（精确阻塞已定位）**：
  - 因 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，已在独立 Paseo 会话 `NSH-44 Crux Runtime Verify (V29-R240Z2)` / 终端 `nsh44-verify` 中执行全部 `nsh test` 命令。
  - 发现两处真实环境/构建阻塞：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`（不满足 `nsh-m3` 要求的 `0.12.0`）；切换至 `~/.nsh/bin/nsh`（`0.12.0`）后，在编译 `nsh-app-nsh-m3-4aa20876-describe` 时被 `ort-sys` 缺少 `libonnxruntime`（`_OrtGetApiBase` 未定义）阻塞。

## 实测命令与退出码

统一目标目录：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`

| 命令 | 执行器 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `df -h /` | `client:run_command` | `0` | 根分区可用 `14Gi`（未触发磁盘满） |
| `/Users/glow/.local/zeron-cli/zeron status` | `client:run_command` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| `cargo check --offline --manifest-path core/venire_state_core/Cargo.toml` | `client:run_command` | `0` | 通过（27.81s） |
| `cargo check --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml` | `client:run_command` | `0` | 通过（13.55s） |
| `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml` | `client:run_command` | `0` | 通过（含 `reader_source` 9/9、`runtime_async_tests` 3/3、`scroll_chrome` 4/4、`state_machine_tests` 6/6、`widget_board` 5/5；仅 2 处测试文件 `unused_imports` 警告） |
| `cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml` | `client:run_command` | `0` | **35/35 passed**（unit 25、`detail_translation` 2、`feed_density_crux` 1、`reader_carousel` 1、`state_core_roundtrip` 5、`state_delta` 1） |
| `cargo tree -p venire_state_core`（过滤 `flutter\|uniffi\|jni\|nsh\|gpui\|tauri\|gtk\|cocoa\|appkit`） | `client:run_command` | `0` | `ZERO_UI_DEPS_OK` |
| `npm --prefix tools/state-contracts run check` | `client:run_command` | `0` | `Client verified: Rust patch, selectors, no-op, null, fallback, reset and legacy subscription`；`Validated Rust event, snapshots and patch. 3 generated files verified` |
| `wc -l nsh/workbench/App.tsx` | `client:run_command` | `0` | `711` 行（本轮未修改；低于 `<=1000` 硬上限，但高于 `<=600` 目标线） |
| `build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh44DomainAdapters.test.tsx` | Paseo `nsh44-verify` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `~/.nsh/bin/nsh test --target macos --offline Nsh44DomainAdapters.test.tsx` | Paseo `nsh44-verify` | `1` | 链接失败：`ort-sys` 缺少 `libonnxruntime`（`_OrtGetApiBase` undefined for `arm64`） |
| `~/.nsh/bin/nsh test --target macos --offline Nsh44StateBridge.test.tsx` | Paseo `nsh44-verify` | `1` | 同上（`nsh-app-nsh-m3-4aa20876-describe` 链接 `_OrtGetApiBase` 失败） |
| `~/.nsh/bin/nsh test --target macos --offline Nsh44CruxStateContract.test.ts` | Paseo `nsh44-verify` | `1` | 同上（`nsh-app-nsh-m3-4aa20876-describe` 链接 `_OrtGetApiBase` 失败） |
| `~/.nsh/bin/nsh test --offline StateNshmPoc.test.tsx` | Paseo `nsh44-verify` | `1` | 同上（`nsh-app-nsh-m3-4aa20876-describe` 链接 `_OrtGetApiBase` 失败） |

## 截图与四联图状态

- **既有 macOS 宿主运行时截图（已视觉复核）**：`nsh/migration/screenshots/nsh44_r234/nsh44_state_bridge_desktop.png`（111,958 bytes，画面实显 `rev:9 updates:10`、`account:acct_a sync:syncing`、`bookmarks:1 keeps:1 muted:0`、`downloads:1 novel:novel_88 follows:1`、`projection:clean popover:open action:toggle_popover`、`error:none`）。
- **新增截图（未生成，受阻塞）**：`nsh/migration/screenshots/nsh44_r237n/nsh44_domain_adapters_desktop.png`（目录不存在，因 `nsh 0.12.0` 编译 workbench 宿主时 `ort-sys` 链接失败）。
- **四联图 / `MAE` / `Match(<=12)`**：`N/A`（NSH-44 为纯 Rust 状态核心 + `nshm` 运行时桥接任务，无对应 Flutter 页面视觉基线）。

## 阻塞路径与后续步骤

1. **解决 `ort-sys` 离线链接阻塞**：本机 `/opt/homebrew`、`/usr/local`、`/Users/glow/.cache`、`/Users/glow/Library/Caches`、`build/`、`nsh/workbench/target` 均未检出预置 `libonnxruntime`。需配置 `ORT_LIB_PATH` / 安装 `libonnxruntime` / 配置 `pkg-config` 或在依赖链为测试关闭 `ort` 默认链接后，重新用 `/Users/glow/.nsh/bin/nsh`（`0.12.0`）运行：
   - `Nsh44DomainAdapters.test.tsx`（生成 `nsh/migration/screenshots/nsh44_r237n/nsh44_domain_adapters_desktop.png`）
   - `Nsh44StateBridge.test.tsx`
   - `Nsh44CruxStateContract.test.ts`
   - `StateNshmPoc.test.tsx`
2. **更新 `build/nsh/nsh-latest` 软链/版本**：当前指向 `nsh 0.11.1`，而 `nsh-m3` 已要求 `nsh 0.12.0`（本机 `~/.nsh/bin/nsh` 已是 `0.12.0`）。
3. **提醒 `coordinator`**：`nsh/workbench/App.tsx` 当前为 `711` 行，已超过 `<= 600` 行目标线（本轮未修改 `App.tsx` 或任何共享热点文件）。
