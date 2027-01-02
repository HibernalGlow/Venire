# Handoff: NSH-36 Rust Core Shape Config Bridge

- **Tag**: `[V29-R244BE-HEL-IMP-NSH36]`
- **From**: `gemini`
- **To**: `coordinator`
- **Card**: `backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`
- **Status**: `BLOCKED_VERIFICATION` (代码改动已完成；构建/单测/截图因沙箱权限、工具版本错配与磁盘紧张受阻，未伪造 `VERIFIED`)

## 1. 本轮核查与已完成改动

在 `nsh/workbench/ext/venire-state-nshm/` 中逐项核查三条 M3E Rust Core 桥接切片：
- `motion_config`：**已接入**（`src/motion_config.rs`、`src/lib.rs:25`、`src/facade.rs:26`）
- `theme_pack`：**已接入**（`src/theme_pack.rs`、`src/lib.rs:29`、`src/facade.rs:31`）
- `shape_config`：**本轮补齐**

### 改动文件
1. **新增** `nsh/workbench/ext/venire-state-nshm/src/shape_config.rs`
   - 解析 `ShapeConfigRequest` JSON（camelCase：`morphEnabled`、`randomTrigger`、`randomIntervalSeconds`、`fixedHeroPreset`、`applyAvatars`、`applyHero`、`applyEmptyStates`、`applyBadges`、`applyMediaAccents`、`launchSeed`、`periodicTick`）。
   - 委托 `venire_state_core::domain::shape_config::{ShapeConfig, ShapeConfigSnapshot, ShapePresetId, ShapeRandomTrigger}` 生成规范 `ShapeConfigSnapshot` JSON。
   - 内含 4 个单元测试：`shape_config_bridge_returns_canonical_default_snapshot`、`shape_config_bridge_clamps_interval_and_gates_surfaces`、`shape_config_bridge_disables_all_surfaces_when_morph_off`、`shape_config_bridge_rejects_malformed_json`。
2. **修改** `nsh/workbench/ext/venire-state-nshm/src/lib.rs`
   - 注册 `mod shape_config;`。
3. **修改** `nsh/workbench/ext/venire-state-nshm/src/facade.rs`
   - 新增 `StateFacade::shape_config(request_json: String) -> String`（经 `wire::response(shape_config::request(&request_json))` 返回）。

未触碰 `App.tsx`、共享热点（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未执行 `git commit`，未删除任何缓存或构建目录。

## 2. 验证命令与实测结果

| 检查项 | 命令 / 路径 | 结果 |
| --- | --- | --- |
| 磁盘余量 | `df -h /System/Volumes/Data` | `460Gi Size, 423Gi Used, 4.8Gi Avail, 99% Capacity`（持续告急，较前次 `6.9Gi` 进一步下降） |
| 可用工具 | `which cargo rustc node uv python3 nsh` | `node v26.15.0`、`uv 0.13.15`、`/opt/homebrew/bin/python3`；`cargo` / `rustc` / `nsh` 不在沙箱 `PATH` |
| `nsh test`（仓库内） | `build/nsh/nsh-latest/bin/nsh test --target macos --offline --headless ExpressiveShowcase.test.tsx` | 失败：`nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| 外部 CLI（沙箱阻塞） | `/Users/glow/.nsh/bin/` | `Operation not permitted` |
| 外部 CLI（沙箱阻塞） | `/Users/glow/.local/zeron-cli/zeron`、`/Users/glow/.local/bin/nsh` | `Operation not permitted` |
| 截图与四联图 | `compare_parity.py` | 未伪造截图与 MAE/Match；因无可用 `nsh 0.12.0` 与 `cargo`，无法采集新 NSH 截图与同视角 Flutter 对照图 |

## 3. 宿主机补跑命令（解除阻塞后执行）

1. Rust 单测（复用统一 target 目录）：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml shape_config
   ```
2. NSH headless 测试与截图（需 `nsh 0.12.0`）：
   ```bash
   nsh test --target macos --offline ExpressiveShowcase.test.tsx
   ```
3. 四联图对照：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     <flutter_png> <nsh_png> <out_png> "NSH-36 Expressive"
   ```

## 4. 风险与备注
- 当前 `/System/Volumes/Data` 仅剩 **4.8Gi**，建议在宿主机补跑 Rust/NSH 编译前先确认空间，避免 `no space left on device`。
- `shape_core_adapter.ts` 与 `motion_core_adapter.ts` 均已就绪并与 `venire_state_core::domain::{shape_config,motion_config}` schema 对齐，后续可在 TSX 侧直接经 `StateFacade.shape_config` / `StateFacade.motion_config` / `StateFacade.theme_pack` 调用。
