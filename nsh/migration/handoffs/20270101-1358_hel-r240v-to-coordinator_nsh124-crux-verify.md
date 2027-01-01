# Handoff: [V29-R240V-HEL-FEAT-CRUX-124] NSH-124 Crux 子应用组合、按域版本订阅与状态契约复核

- **Task**: `NSH-124`（`V29-R240V-HEL-FEAT-CRUX-124`）
- **Card Status**: `Done`（`backlog/tasks/nsh-124 - Crux-子应用组合、按域版本订阅与-Rust-状态契约自动生成.md`，主体已由并行提交 `2b0f7bba`、`199294c3`、`0a76c79e` 落库）
- **From**: `hel-r240v`（Gemini）
- **To**: `coordinator`
- **Date**: `2027-01-01`（PST）
- **Host / Runner**: `glow-air`；`/Users/glow/.local/zeron-cli/zeron status` 返回引擎运行中（`IPC: listening on 127.0.0.1:27654`），但 `zeron tool call run_command --stdin` 返回 `HTTP 403: bearer token belongs to a different agent process`，因此按规范切至专用 Paseo 工作区（`V29-R240V-HEL-FEAT-CRUX-124` / 终端 `crux-124-verify`）完成全量验证。
- **Build Target**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Git Commit**: 未执行（按规则不提交）

## 磁盘与代码边界审计

- `df -h / /Users/glow`：`/System/Volumes/Data` 总容量 `460Gi`，已用 `413Gi`，可用 `20Gi`（`96%`），未触发 `no space left on device`。
- 关键文件行数（均 `<= 1000` 行）：
  - `core/venire_state_core/src/app.rs`: `208` 行（19 个子应用经 `compose!` 注册，根层仅保留跨域协调与回执）
  - `nsh/workbench/ext/venire-state-nshm/src/lib.rs`: `476` 行
  - `nsh/workbench/ext/venire-state-nshm/src/contracts.rs`: `80` 行
- `core/venire_state_core/src/revision.rs`：`Revisioned<T>` 维护单调递增 `revision: u64`，非法迁移/空操作保持原子性与 `revision` 不变。
- `core/venire_state_core/src/app/composition.rs`：声明式生成 `VenireEvent`、`VenireModel`、`DomainVersions`、`VenireViewModel` 与 `ViewDelta`，并按域版本 `delta_since` 增量投影。
- `nsh/workbench/ext/venire-state-nshm/src/contracts.rs`：导出 `StateEvent`、`StateViewModel`、`RevisionedViewModel`、`DispatchResult`、`SubscribeResult`、`ExecuteResult`、`StateCommand`、`DeltaResult`（含 `generation:revision` 游标）。

## 实测验证结果（全部 EXIT 0）

完整日志：`/tmp/crux124_verify.log`（执行脚本 `/tmp/run_crux124.sh`）

| 步骤 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- |
| 1 | `df -h / /Users/glow` | `0` | 可用 `20Gi`（`/System/Volumes/Data` 96%） |
| 2 | `cargo check --manifest-path core/venire_state_core/Cargo.toml` | `0` | 通过（`Finished dev profile in 5m 16s`，含等待共享构建锁） |
| 3 | `cargo test --manifest-path core/venire_state_core/Cargo.toml --test domain_deltas --test effect_router_tests` | `0` | `domain_deltas`: `3 passed; 0 failed`（0.01s）；`effect_router_tests`: `3 passed; 0 failed`（0.02s） |
| 4 | `cargo check --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml` | `0` | 通过（`Finished dev profile in 1m 14s`） |
| 5 | `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --test state_delta` | `0` | `delta_is_scoped_and_recovers_invalid_or_expired_cursors`: `1 passed; 0 failed`（0.01s） |
| 6 | `cargo tree --manifest-path core/venire_state_core/Cargo.toml -e normal \| grep -E "schemars\|flutter\|dart\|frb\|uniffi\|jni\|nsh\|gpui\|appkit\|winit"` | `0` | `CLEAN_CORE_TREE`（无框架/schema 污染依赖） |
| 7 | `npm --prefix tools/state-contracts run check` | `0` | `Client verified: Rust patch, selectors, no-op, null, fallback, reset and legacy subscription`；`Validated Rust event, snapshots and patch. 3 generated files verified` |

## 未验证项与桌面隔离说明

- 本卡为纯 Rust Core / `nshm` 桥接 / Rust→TS 契约自动生成的无界面架构任务，无对应独立页面 UI 截图变更。
- 严格遵守 `AGENTS.md` 后台桌面隔离规则：未启动任何图形应用、GUI 测试宿主或 `nsh test --target macos` 窗口采样，未产出 UI 截图或四联对照图（无 MAE/Match 实测值；不将本卡标为 UI `VERIFIED`）。
- 已知外部阻塞：`/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` 返回 `HTTP 403: bearer token belongs to a different agent process`，已在 Paseo 专用终端闭环全部无界面验证；未触碰用户原生 Telegram 对话及其远程浏览器/Quill 会话。
- 变更边界：本轮未修改任何既有源码或共享热点文件，仅追加本交接文件。
