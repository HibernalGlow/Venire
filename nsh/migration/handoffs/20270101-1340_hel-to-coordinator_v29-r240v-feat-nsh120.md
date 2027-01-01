---
id: 20270101-1340_hel-to-coordinator_v29-r240v-feat-nsh120
from: hel
to: coordinator
task: NSH-120
type: handoff
status: open
created: 2027-01-01 13:40
---

# V29-R240V-HEL-FEAT-NSH120 · Skwir 搜索会话保活与恢复状态机下沉 Rust Core 交接

- **任务标记**：`V29-R240V-HEL-FEAT-NSH120`
- **任务卡**：`backlog/tasks/nsh-120 - Skwir-侧栏切换时保留搜索会话和结果.md`（ordinal: `119000`，依赖：无，状态保持 `In Progress`，AC #1/#2 `[x]`，AC #3 `[ ]`）
- **前置交接核对**：
  - `nsh/migration/handoffs/20270101-1035_hel-to-coordinator_v29-r239a-nsh120-skwir-keepalive.md`
  - `nsh/migration/handoffs/20270101-1102_hel-to-coordinator_v29-r239m-verify-nsh120.md`
- **边界遵守**：未触碰共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未修改系统设置，未重启应用，未打开新标签，未触碰 Telegram / Quill 会话。

## 1. 架构下沉与代码闭环

按「业务放纯 Rust Crux，NSH 仅绘制」要求，将 NSH-120 侧栏保活缓存策略与 `boot()` 竞态恢复状态机下沉至 `core/venire_state_core`：

1. **新增纯 Rust Crux 领域切片** `core/venire_state_core/src/domain/skwir_session.rs`：
   - 定义 `SKWIR_MAX_PAUSED_FALLBACK_ENTRIES = 500`、`SkwirRootsBootState`（`Idle` / `Loading` / `Ready`）、`SkwirPauseCacheInput` / `SkwirPauseCacheDecision` 与 `resolve_skwir_pause_cache_action`。
   - 实现完整 `SkwirSessionState` 状态机（`SkwirSessionEvent` → `SkwirSessionEffect` → `SkwirSessionView`，单调递增 `revision: u64`），零 GUI / NSH / Flutter 依赖。
   - **修复前置复核指出的 `boot()` 竞态**：若 `fetchAvailableRoots()` 尚未返回（`Loading`）即切走侧栏，暂停时重置 `roots_boot_state` 为 `Idle` 并使旧 `seq` 失效，返回时自动重新发起根目录拉取而非卡死。
   - 内置 6 项针对性 Rust 单测（预算内保留、`Loading` 中切走重置重试、原生模式清理、超预算驱逐并保留目录/搜索/标签/视图模式、100 次侧栏往返零额外拉取、阅读器打开保留超预算列表）。
2. **导出领域模块** `core/venire_state_core/src/domain/mod.rs`：新增 `pub mod skwir_session;`。
3. **NSH 原生桥接暴露** `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`：在 `RossiQuery` 新增 `ResolveSkwirPauseCache`（走现有 `StateFacade::rossi_query`，零 ABI 破坏）。
4. **TS 薄桥接层** `nsh/workbench/src/skwirSessionCache.ts`：优先调用 Rust Core `StateFacade.rossiQuery({ op: "resolve_skwir_pause_cache", ... })`，仅在无原生 `venire-state-nshm` 的离线 `bun test` 环境保留 1:1 镜像回退。
5. **视图接线** `nsh/workbench/WulfperlSkwirTabView.tsx`：用 `rootsBootState: SkwirRootsBootState` 替换裸 `booted` 布尔值，在 `fetchAvailableRoots()` 失败时回落 `"idle"` 并向 Rust Core 策略传入 `rootsBootState`。
6. **单测补齐** `nsh/workbench/src/wulfperlSessionKeepAlive.test.ts`：从 6 项扩充至 8 项，新增 `rootsBootState: "loading"` 暂停重置测试与 `StateFacade.rossiQuery` 委托契约测试。

## 2. 实测验证证据（通过专用 Paseo 终端执行）

- **执行渠道**：`zeron status` 显示 `Engine: running (pid 69143), IPC: listening on 127.0.0.1:27654`，但 `zeron tool call run_command` 返回 `HTTP 403: bearer token belongs to a different agent process`。按无逃避原则在专用 Paseo 会话 `NSH-120 Skwir 搜索会话保活 (R240V)` / 终端 `nsh120-verify` 实跑全部验证命令。
- **磁盘空间**：`df -h / /Users/glow/Base/Code/Freya/Venire` → `/System/Volumes/Data` 可用 `23Gi`（已用 `95%`，非 `<1Gi`）。
- **版本核查**：`/Users/glow/.nsh/bin/nsh --version` → `nsh 0.12.0 (7b4d3a7)`；`build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`。

| 命令 | 退出码 | 实测结果 |
| --- | --- | --- |
| `(cd nsh/workbench && /opt/homebrew/bin/bun test src/wulfperlSessionKeepAlive.test.ts src/wulfperlHistorySync.test.ts)` | `0` | **13 pass, 0 fail, 123 expect() calls**（2.62s） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib skwir_session` | `0` | **6 passed; 0 failed; 224 filtered out**（0.00s，新增 `skwir_session.rs` 零警告） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo check --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline` | `0` | `Finished dev profile [unoptimized] target(s) in 1m 50s`（桥接零错误） |
| `(cd nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline WulfperlSkwirNative.test.tsx)` | `1` | 跳过旧版 `0.11.1` 报错，但链接 `nsh-app-nsh-m3-4aa20876-describe` 时失败：`ort-sys` 缺少 `ORT_LIB_PATH` / `libonnxruntime`（`_OrtGetApiBase` 未定义符号） |

## 3. 原生 dylib 源码核验发现

- `nsh/workbench/ext/venire-skwir-native/src/lib.rs:432-435` 在 `"suspended"` 属性变更时执行 `self.view.setHidden(suspended)` 并下发 `"setSuspended"` 命令。
- 在 Paseo 中检索 `/Users/glow/Base/Code/Freya/Wulfperl/embed/skwir-macos-view/src/lib.rs` 确认：**该 dylib 中不存在 `setSuspended` 专有处理分支**，命令会透传到 `self.skwir.invoke(command, args)`。当前隐藏依赖 `NSView.setHidden(suspended)`，如需在原生 Skwir 侧同步挂起搜索/焦点副作用，需在 `Wulfperl/embed/skwir-macos-view` 补充对应处理。

## 4. 未验证项与具体阻塞（不得标为 VERIFIED）

1. **`nsh test` 离线链接阻塞**：`/Users/glow/.nsh/bin/nsh`（`0.12.0`）在构建 `nsh-app-nsh-m3-4aa20876-describe` 时因 `ort-sys` 离线无 `ORT_LIB_PATH` / `pkg-config` 链接 `libonnxruntime` 失败（退出码 `1`）。
2. **AC #3 未验证（无截图/四联图/MAE）**：受 `nsh test` 链接阻塞及无现成 Flutter/NSH Skwir 同尺寸同主题同状态实时对照图限制，未产出 `compare_parity.py` 四联对照图与 MAE / `Match(<=12)` 实测值；严禁伪造截图或标为 `VERIFIED`。
3. **任务状态**：保持 `In Progress`，待配置 `ORT_LIB_PATH`（或启用 `ort-sys` prebuilt/disable-linking）后复跑 `nsh test --target macos --offline WulfperlSkwirNative.test.tsx`，并采集真实 Flutter/NSH 界面原图与四联图验收 AC #3。

## 5. 变更与交接文件

- `core/venire_state_core/src/domain/skwir_session.rs`（新增）
- `core/venire_state_core/src/domain/mod.rs`（导出 `skwir_session`）
- `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`（新增 `ResolveSkwirPauseCache`）
- `nsh/workbench/src/skwirSessionCache.ts`（改为 Rust Core `StateFacade.rossiQuery` 薄桥接）
- `nsh/workbench/WulfperlSkwirTabView.tsx`（`rootsBootState` 状态机接线，修复 `boot()` 竞态）
- `nsh/workbench/src/wulfperlSessionKeepAlive.test.ts`（扩充至 8 项单测）
- `nsh/migration/handoffs/20270101-1340_hel-to-coordinator_v29-r240v-feat-nsh120.md`（本独立交接文件）

任务唯一标记：`V29-R240V-HEL-FEAT-NSH120`
