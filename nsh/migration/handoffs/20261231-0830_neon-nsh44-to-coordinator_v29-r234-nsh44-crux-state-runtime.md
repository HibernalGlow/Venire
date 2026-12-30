---
id: 20261231-0830_neon-nsh44-to-coordinator_v29-r234-nsh44-crux-state-runtime
from: neon-nsh44
to: coordinator
task: NSH-44
type: handoff
status: open
created: 2026-12-31 08:30
---

## 摘要

`[V29-R234-NEON-NSH44]` 完成 NSH-44（`Crux venire_state_core 统一业务状态运行时接入 NSH（嵌入式同进程运行时）`）：新增 NSH 薄订阅桥接 `nsh/workbench/src/venireStateBridge.ts`（封装 `venire-state-nshm::StateFacade` 的 `dispatch` / `subscribe` / `getViewModel` / `execute`，按 `revision` 增量刷新），将 `appBackendController.ts` 的 `bookmarkedIds` / `keptIds` / 账号激活与 `ArtistWorkspace::SetFollow` 切换至 `venire_state_core` 单一真源以消除 TS 侧平行状态管理，修复 `StateNshmPoc.test.tsx` 与 `Nsh44CruxStateContract.test.ts` 的 11 键 `VenireViewModel` 投影契约漂移，并新增真实 macOS 宿主实测 Harness `Nsh44StateBridgeHarness.tsx` + `Nsh44StateBridge.test.tsx` 通过验证。

## 实测与验收证据

- **任务卡与 ADR 核对**：
  - 任务卡：`backlog/tasks/nsh-44 - Crux-venire_state_core-统一业务状态运行时接入-NSH-嵌入式同进程运行时.md`（依赖 `NSH-43`）
  - ADR：`docs/adr/0028-crux-framework-agnostic-rust-state-core.md`
  - 零框架污染门禁：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo tree -p venire_state_core --manifest-path core/venire_state_core/Cargo.toml`（exit 0，零 `flutter_rust_bridge` / `uniffi` / `jni` / GUI crate）
  - `App.tsx` 行数红线：未改动 `App.tsx`，实测 `555` 行（`<= 600`）；未改动任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- **4-Panel Parity（路径与 `Match(<=12px)` 数值）**：`N/A`（NSH-44 为框架无关 Rust 状态核心 + `nshm` 同进程运行时桥接任务，无对应 Flutter 视觉页面基线；另已采集独立 macOS 宿主运行时验证截图 `nsh/migration/screenshots/nsh44_r234/nsh44_state_bridge_desktop.png`，画面清晰呈现 `rev:9 updates:10`、`account:acct_a sync:syncing`、`bookmarks:1 keeps:1 muted:0`、`downloads:1 novel:novel_88 follows:1`、`projection:clean popover:open action:toggle_popover`、`error:none`）。
- **Motion Keyframe Filmstrip**：`N/A`
- **测试命令与结果（全部经 `glow-air` Zeron CLI / MCP `run_command` 实跑，统一 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）**：
  1. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml` -> **exit 0**（全部单元与集成测试通过，含 `reader_source` 7/7、`runtime_async_tests` 3/3、`state_machine_tests` 6/6、`widget_board` 5/5）
  2. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml` -> **exit 0**（unit 7/7 + `state_core_roundtrip` 5/5 通过）
  3. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh44CruxStateContract.test.ts` -> **exit 0**（5 passed, 0 failed）
  4. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline StateNshmPoc.test.tsx` -> **exit 0**（3 passed, 0 failed；注：NSH 0.11 下直接调用原生模块的测试文件需无 `--target` 的 headless runner，宿主内测试走下述 `--target macos` Harness）
  5. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh44StateBridge.test.tsx` -> **exit 0**（1 passed, 0 failed，10.6s，真实 macOS 宿主内验证 `dispatch`/`subscribe`/`getViewModel`/`execute`、账号隔离、5 域投影、`revision` 增量更新与本地 `popoverOpen` 瞬态不跨 FFI）
  6. 回归抽查 `Nsh76MeAuthState.test.ts`：`#8`（`appBackendController` 接线契约）通过；该用例另有 2 项既有 i18n 文案断言失败（`Not signed in` vs `未登录账号`），与 NSH-44 无关。
  7. 旧版 Flutter 兼容：`core/venire_state_core` 契约与 `flutter/`、`vendor/` 目录均无破坏性改动。

## 涉及改动文件

- `nsh/workbench/src/venireStateBridge.ts`（新增，481 行：NSH 侧薄订阅桥接）
- `nsh/workbench/src/appBackendController.ts`（修改，462 行：`bookmarkedIds` / `keptIds` / 账号激活 / `SetFollow` 接入 `venireStateBridge`）
- `nsh/workbench/Nsh44StateBridgeHarness.tsx`（新增，192 行：macOS 宿主实测 Harness）
- `nsh/workbench/Nsh44StateBridge.test.tsx`（新增，80 行：`--target macos --offline` 宿主端到端测试）
- `nsh/workbench/StateNshmPoc.test.tsx`（修改：补齐 `VenireViewModel` 11 键中的 `image_detail`）
- `nsh/workbench/Nsh44CruxStateContract.test.ts`（修改：同步 `VenireViewModel` 11 键投影契约）
- `backlog/tasks/nsh-44 - Crux-venire_state_core-统一业务状态运行时接入-NSH-嵌入式同进程运行时.md`（更新 AC 勾选与状态为 `Done`）
- `nsh/migration/screenshots/nsh44_r234/nsh44_state_bridge_desktop.png`（新增：独立目录 macOS 宿主运行时验证截图）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 由 `coordinator` 复核后统一合入 `nsh/migration/ledger/` 中的 NSH-44 状态（本任务未触碰任何共享热点文件）。
- [ ] 待 `NSH-43` 与本轮改动一并审查后，按独立提交原则为 `NSH-44` 落盘提交。
