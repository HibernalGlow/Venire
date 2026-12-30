# V29-R142-HEL-NSH84-DOC-PLAN — `NSH-84` `G2` 闭环后最小落地清单

- **Task**: `V29-R142-HEL-NSH84-DOC-PLAN`
- **Date**: 2026-12-30
- **Basis**: 只读整理自
  - `nsh/migration/handoffs/20261230-r135_hel-nsh84-trace.md`（`trace.rs` 77 行只读核实）
  - `nsh/migration/handoffs/20261230-r126_hel-nsh84-ext-audit.md`（`Cargo.toml` / `src/lib.rs` 只读审计，前 100 行）
- **约束遵守**: 仅做只读规划与文档落盘；未调用 `run_command`；未修改任何源码、`App.tsx`（448 行 <= 600）、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。

## 1. 当前门控状态（基于 `r126` + `r135`）

- **G2（`VENIRE_OPTRACE` 闭环）**: **已只读闭环**（`r135` 确认无需改码）。`VENIRE_OPTRACE` 通过 `OnceLock` 仅读取并缓存一次，稳态关闭态零格式化、无锁原子读。
- **G1（接口与诊断面）**: **待决策/待补齐**（除 `open(source_descriptor) -> u32` 外其余 13 个方法均为 `-> ()`，无状态回读、无 `open()` 失败原因、无 `memory_pressure()`/`close()` 完成回执）。
- **G3（GPU Viewport 与会话生命周期）**: **待宿主机实机/单测验证**（多页 `Ptilo` / 本地 `file:///` 解码、`memory_pressure()` 实际释放效果、快速切书覆盖旧 `SESSION` 时的异步 `Close` 与 GPU fencing）。

## 2. 最小落地清单（exact file / line / guard 断言）

### A. 锁定 `G2`（已核实，无需改源码）

| 文件 | 行号 / 符号 | 现有 Guard / 断言要点 | 结论 |
| --- | --- | --- | --- |
| `nsh/workbench/ext/venire-reader/src/trace.rs` | L18 `static WRITER: OnceLock<Option<Writer>>` | 进程内仅初始化一次，稳态为无锁原子读（无 `Mutex` / `RwLock`） | 保持现状 |
| `nsh/workbench/ext/venire-reader/src/trace.rs` | L30–L32 `Trace::start` / `WRITER.get_or_init` | `std::env::var("VENIRE_OPTRACE").ok()?` 仅读一次并缓存；未设置/非法 UTF-8/打开失败缓存 `None` | 保持现状 |
| `nsh/workbench/ext/venire-reader/src/trace.rs` | L34–L35 `file(&path)` / `format!("{path}.stages.jsonl")` | `file(&path)` 失败即 `?` 返回（空串 `""` 亦如此），关闭态不执行 `format!`、不建 `mpsc::channel`、不起后台线程 | 保持现状 |
| `nsh/workbench/ext/venire-reader/src/trace.rs` | L42–L49 `serde_json::json!` / `writeln!` | 仅在开启态后台线程内执行，关闭态零格式化 | 保持现状 |
| `nsh/workbench/ext/venire-reader/src/trace.rs` | L57 `.as_ref()?` | 关闭态直接返回 `None`，不构造 `Trace`、不调用 `Instant::now()`；`Trace` 字段 `start`/`input` 私有且无其他公开构造函数 | 保持现状 |
| `nsh/workbench/ext/venire-reader/src/trace.rs` | L71 `Trace::finish` / `WRITER.get()` | 仅匹配 `Some(Some(writer))` 后才注册回调 | 保持现状 |
| `nsh/workbench/ext/venire-reader/Cargo.toml` | 全局（无 `[features]` 段） | 无编译期 feature 裁剪门控；依赖 `nsh-core = "=0.11.1"`、`nsh-gpu = "=0.11.1"` | 暂不新增 feature，避免扩大改动面 |

> 仅当后续 `r135` 非阻塞观察项需要显式防御时，才可在 `src/trace.rs` L30–L32 后补充 `if path.is_empty() { return None; }`；当前 `file(&path)` 失败已兜底返回 `None`，故最小落地集合中 **不改 `trace.rs`**。

### B. 收敛 `G1` 与 `G3` 的最小核查范围（只列已定位文件与符号）

| 门控 | 目标文件 / 位置 | 最小断言 / 检查点 |
| --- | --- | --- |
| G1 | `nsh/workbench/ext/venire-reader/src/lib.rs`（`#[native_module("venire-reader")]`、`Reader` 导出方法） | 若不扩 ABI，仅在调用方文档注明：`open()` 非法入参返回 `0`（合法从 `1` 起 `AtomicU32::Relaxed`），`set_sort` / `set_mode` / `set_direction` / `set_fit` / `zoom_to` / `rotate` 非法参数静默忽略；`close()` 解绑 `SESSION` 并发送 `Command::Close`，不等待异步销毁。若后续需要诊断回读，再单开工单评审最小只读 getter。 |
| G3 | `nsh/workbench/ext/venire-reader/src/lib.rs`（`static SESSION: Mutex<Option<Arc<session::Session>>>`、`open()`、`memory_pressure()`、`close()`）及子模块 `viewport.rs`、`gpu.rs`、`session.rs` | 1. 校验 `Local { path }`（`/` 或 `file:///` 开头）与 `Ptilo { artworkId, pages }`（非空，每页 `src`/可选 `thumbnailUrl` 为 `/`、`http://`、`https://`、`file:///`）在实机路径下的解码行为；2. 验证 `memory_pressure()` 触发 `Command::Pressure` 后缓存释放；3. 验证快速连续 `open()` 覆盖旧 `SESSION` 并发送 `Command::Close` 时无悬挂任务/GPU fencing 异常。 |

## 3. 宿主机 AGY 验证命令

> 以下指令仅供宿主机 AGY 执行，本任务未运行任何 shell 命令。

1. **构建与单测检查（`venire-reader` 独立 `[workspace]`）**：
   ```bash
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml
   ```
2. **确认 `G2` 无回归（静态断言 `OnceLock` 缓存与关闭态无 `VENIRE_OPTRACE` 泄漏到 `lib.rs`）**：
   ```bash
   grep -nE "WRITER|VENIRE_OPTRACE|OnceLock|get_or_init|as_ref\(\)\?" nsh/workbench/ext/venire-reader/src/trace.rs
   grep -n "VENIRE_OPTRACE" nsh/workbench/ext/venire-reader/src/lib.rs || true
   ```
3. **AGENTS.md 红线核对（行数与禁碰路径）**：
   ```bash
   wc -l nsh/workbench/src/App.tsx
   git status --short -- vendor/ nsh/workbench/ext/venire-reader/ nsh/packages/venire-ui/src/index.ts ledger/
   ```
   - 预期：`App.tsx` 行数 `<= 600`（当前基准 `448` 行）；`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 无未授权变更。
4. **G3 实机核查（在宿主机运行态切换本地/Ptilo 多页资源与快速切书）**：
   - 验证 `VENIRE_OPTRACE` 未设置时不生成 `<path>.stages.jsonl` 且无多余开销。
   - 验证触发 `memory_pressure()` 与快速切书（连续 `open()` → `close()`）后无崩溃、无资源泄漏。

## 4. 未决边界（不阻塞 `G2` 闭环）

- 本文档基于 `r135` 与 `r126` 前 100 行证据整理，未直读 `viewport.rs`、`gpu.rs`、`session.rs` 源码行号；G3 的具体行级 guard 需宿主机/后续只读审计按第 2B 节补齐。
- 未写入 `done_queue.jsonl`，由调度端/宿主机 AGY 按流程收口。
