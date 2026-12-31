---
id: 20261231-0900_hel-nsh44-to-coordinator_v29-r237n-nsh44-domain-adapters
from: hel-nsh44
to: coordinator
task: NSH-44
type: handoff
status: open
created: 2026-12-31 09:00
---

## 摘要

`[V29-R237N-HEL-NSH-44]` 完成 `NSH-44`（业务状态运行时接入 Crux/`nshm`：`Event → Model → Effect → ViewModel`）的增量闭环补齐。在核对 `r234`（`20261231-0830_neon-nsh44-to-coordinator_v29-r234-nsh44-crux-state-runtime.md`）与 `core/venire_state_core`、`venire-state-nshm::StateFacade` 现状后，于**独立适配文件**中补齐了 `venireStateBridge.ts` 尚未类型化/封装的剩余业务域接入（零 TS 平行状态机、零修改共享热点），并发现一处 TS/Rust 投影契约漂移。

**状态声明**：Rust 侧单测与集成测试全部通过（`core/venire_state_core` 55/55、`venire-state-nshm` 12/12），但因当前执行环境下 `nsh test --target macos --offline` 与 `nsh check --offline` 均返回 `error File exists (os error 17)`，本轮新增 `Nsh44DomainAdapters.test.tsx` 未能完成真实宿主执行及截图采集，故本轮增量**不宣称 `VERIFIED`**。

## 核对发现（基于 `r234` 与源码）

1. `core/venire_state_core` 与 `venire-state-nshm::StateFacade` 已具备完整的 5 域（`AccountSync`、`LibraryGuard`、`Download`、`NovelProgress`、`ArtistWorkspace`）及扩展域（`ReaderProgress`、`ImageDetail`、`WidgetBoard`）Crux `Event → Model → Effect → HostAck → ViewModel` 闭环。
2. `nsh/workbench/src/venireStateBridge.ts`（`r234`）仍有以下缺口：
   - `download` payload 仍为 `Record<string, unknown>`，缺少 10 个事件的强类型与薄分发函数。
   - `novel_progress` payload 仍为 `Record<string, unknown>`，缺少 3 个事件的强类型与薄分发函数。
   - `artist_workspace` 仅类型化了 `set_follow`，且 `VenireArtistWorkspaceView` 存在**契约漂移**：TS 侧声明 `{ active_artist, active_tab, followed_artist_keys }`，而 Rust `core/venire_state_core/src/domain/artist_workspace.rs::ArtistWorkspaceView` 实际输出 `{ active: Option<ActiveArtistSummary>, followed_artist_keys, recent_artist_keys }`。
   - `library_guard` 缺少 `add_muted_pixiv_user` / `remove_muted_pixiv_user` / `add_muted_pixiv_work` / `remove_muted_pixiv_work` / `add_muted_external_work` / `remove_muted_external_work` / `hydrate_account_library` 分发器。
   - `account_sync` 缺少 `request_sync` / `update_sync_status` 分发器。

## 新增独立文件（未动共享热点）

- `nsh/workbench/src/venireStateDomainAdapters.ts`（新增）：纯薄 Rust-First 五域类型适配器，封装 `createVenireDomainAdapters(bridge)`；零 TS 可变状态/零平行状态机，全部写操作透传 `bridge.dispatch(...)`，全部读操作直读 `bridge.snapshot().data.*`（`artistWorkspace.view()` 按 Rust 权威契约 `{ active, followed_artist_keys, recent_artist_keys }` 投影）。
- `nsh/workbench/Nsh44DomainAdaptersHarness.tsx`（新增）：独立 macOS 宿主测试 Harness，覆盖 `AccountSync`、`LibraryGuard`（含 Pixiv/External 静音隔离与 hydration）、`DownloadQueue` 全生命周期、`NovelProgress`、`ArtistWorkspace` 开关/切换/标签过滤/关注。
- `nsh/workbench/Nsh44DomainAdapters.test.tsx`（新增）：对应 `--target macos --offline` 端到端测试，截图输出隔离至 `nsh/migration/screenshots/nsh44_r237n/nsh44_domain_adapters_desktop.png`。
- 红线检查：未改动 `App.tsx`（实测 `555` 行 `<= 600`）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`venireStateBridge.ts`、`appBackendController.ts`、`flutter/`、`vendor/`。

## 实测命令与退出码（`glow-air`）

统一构建目录：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml` | `0` | **55/55 passed**（unit 16、effect_router 3、m3_domain 2、nsh51 5、quick_review 8、reader_source 7、runtime_async 3、state_machine 6、widget_board 5） |
| `cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml` | `0` | **12/12 passed**（unit 7、`state_core_roundtrip` 5） |
| `wc -l nsh/workbench/App.tsx` | `0` | `555 App.tsx`（`<= 600`） |
| `nsh test --target macos --offline Nsh44DomainAdapters.test.tsx` | `1` | 阻塞：`error File exists (os error 17)`（在当前 `client:run_command` 沙盒中复现） |
| `nsh test --target macos --offline Nsh44CruxStateContract.test.ts` | `1` | 阻塞：`error File exists (os error 17)` |
| `nsh test --offline Nsh44DomainAdapters.test.tsx` / `Nsh44CruxStateContract.test.ts` | `1` | 阻塞：`error File exists (os error 17)` |
| `nsh check --offline` | `0`（stderr 报 `os error 17`） | `error File exists (os error 17)`；无 `.d.ts`/类型输出 |

- **4-Panel Parity / MAE / Match(<=12)**：`N/A`（NSH-44 为 Rust 状态核心与薄运行时适配任务，无对应 Flutter 视觉页面基线）。
- **新增截图**：因 `nsh test --target macos --offline` 报 `os error 17` 未生成 `nsh/migration/screenshots/nsh44_r237n/nsh44_domain_adapters_desktop.png`（历史 `r234` 截图 `nsh/migration/screenshots/nsh44_r234/nsh44_state_bridge_desktop.png` 保留未动）。

## 阻塞原因与剩余步骤

- **环境阻塞**：`zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，无法通过 `zeron tool call run_command` 绕过本地执行环境；直接通过 `client:run_command` 调用 `nsh`（无论 `--target macos --offline`、headless `--offline` 还是 `nsh check --offline`）均报 `error File exists (os error 17)`。此前已关联 `/Users/glow/.cargo`、`/Users/glow/.rustup` 并定位 `/opt/homebrew/opt/rustup/bin/cargo` 后 Cargo 单测成功跑通。
- **剩余步骤（供具备正常 Zeron IPC 或非受限宿主终端的会话补跑）**：
  1. 在 `glow-air` 非受限终端运行：
     `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh44DomainAdapters.test.tsx`
  2. 核对生成的 `nsh/migration/screenshots/nsh44_r237n/nsh44_domain_adapters_desktop.png` 画面状态（`sync:succeeded`、`mute:tag=spoiler pu=2 pw=0 ext=2`、`dl:t1/q1/...`、`novel:last=none tracked=1 done=1`、`artist:pixiv:1234 tab:manga filter:landscape follow:true`、`error:none`）。
  3. 由 `coordinator` 决定是否将 `venireStateBridge.ts` 中的 `VenireArtistWorkspaceView` 修正为 Rust 权威结构 `{ active, followed_artist_keys, recent_artist_keys }` 并统一合入 `ledger`。
