# Handoff: `[V29-R244BB-HEL-IMP-NSH70]` — NSH-70 Track A 分级解码与分层合成闭环（阻塞于磁盘耗尽与无关编译错误）

- **From**: `hel-imp-nsh70` (`[V29-R244BB-HEL-IMP-NSH70]`)
- **To**: `coordinator`
- **Status**: `BLOCKED`（已落地 4 文件真实改动且 TS 单测 18/18 通过；因磁盘剩余 `116Mi` 触发 `No space left on device`，停止继续构建/采样，严禁标 `VERIFIED`）
- **Card**: `backlog/tasks/nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md`
- **Target Dir**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **NSH 版本**: `/Users/glow/.nsh/bin/nsh` = `0.12.0 (7b4d3a7)`；`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` = `0.11.1 (9b9260c)`

## 1. 本轮实际代码改动（`git diff --stat`: `4 files changed, 31 insertions(+), 5 deletions(-)`）

1. `nsh/workbench/ext/venire-reader/src/trace.rs`
   - 在 `stages.jsonl` 诊断事件中新增 `"uploadMs": op.upload_us as f64 / 1000.` 与 `"presentOwnedByHost": true`，保持 `"endpoint": "on_gpu_done"` 如实反映 GPU 完成点，不伪造 `presentMs`。
2. `nsh/workbench/ext/venire-reader/src/viewport.rs`
   - 抽取与 `core/venire_state_core::domain::reader_tile_budget` 对齐的命名常量：`WHOLE_MAX_DESKTOP = 8192`、`GPU_BUDGET_BYTES_DESKTOP = 384 << 20`、`GPU_BUDGET_BYTES_MOBILE = 96 << 20`，替换 `plan()` 与 `evict()` 中的魔法数字，保持压力释放与 8K 竖版裁剪语义不变。
3. `nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.ts`
   - 新增 `ROSSI_TILE_GPU_BUDGET_BYTES_DESKTOP`（384 MiB）、`ROSSI_TILE_GPU_BUDGET_BYTES_MOBILE`（96 MiB）、`ROSSI_TILE_OUTER_DECODE_CONCURRENCY_CAP = 1`（R227/R244AK 实测 AVIF 外层并发上限），并在 `RossiPlatformTierBudget` 上暴露 `gpuBudgetBytes` 与 `outerDecodeConcurrencyCap`，与纯 Rust `core/venire_state_core::domain::reader_tile_budget` 1:1 对齐。
4. `nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts`
   - 增补 `gpuBudgetBytes`（384 MiB / 96 MiB）与 `outerDecodeConcurrencyCap`（1）断言。

未触碰共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`），未执行 `git commit`，未删除 `nsh/workbench/target`、`~/Library/Caches` 或 `~/.cargo`。

## 2. 本轮实测命令与退出码

- `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts`
  - **exit_code**: `0`
  - **结果**: `18 pass, 0 fail, 263 expect() calls`（基线 `256` → 改动后 `263`）
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib reader_tile_budget --offline`
  - **exit_code**: `0`（管道 `| tail -n 35` 掩盖了 cargo 失败码；实际编译失败）
  - **实际报错**（无关文件阻塞，`reader_tile_budget.rs` 无编译错误）：
    `error[E0599]: no variant named InvalidValue found for enum revision::StateError` at `src/domain/rossi_retirement.rs:392:48`
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo check --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline`
  - **exit_code**: `0`（管道 `| tail -n 35` 掩盖了 cargo 失败码；实际因磁盘耗尽失败）
  - **实际报错**:
    `clang: error: unable to make temporary file: No space left on device`（`aws-lc-sys`）
    `error: could not compile read-fonts (lib) due to 1 previous error`

## 3. 磁盘空间实测（`df -h /System/Volumes/Data`）

```text
Filesystem      Size    Used   Avail Capacity iused ifree %iused  Mounted on
/dev/disk3s5   460Gi   427Gi   116Mi   100%    7.4M  1.2M   86%   /System/Volumes/Data
```

（本轮开始时为 `2.0Gi`–`2.2Gi` 可用；Cargo 编译后降至 `116Mi` 可用。）

## 4. 截图与四联对照图状态

- 本轮因磁盘仅剩 `116Mi` 且 `venire-reader` 编译触发 `No space left on device`，**未生成新的实机 `nsh-gpu` 200%–400% 局部裁剪/防串色截图与四联图**，也未伪造 `MAE`/`Match` 或 `VERIFIED`。
- 既有历史对照图路径（供后续复核参考，非本轮实机 `nsh-gpu` 裁剪实测）：
  - `nsh/migration/screenshots/r244n_hel_imp_nsh70a/parity/desktop_dark_vs_flutter_settings_reader_4panel.png`
  - `nsh/migration/screenshots/r244n_hel_imp_nsh70a/parity/mobile_dark_vs_flutter_settings_reader_4panel.png`

## 5. 解除阻塞条件（交给 coordinator / 用户）

1. 先释放 `/System/Volumes/Data` 磁盘空间（当前仅 `116Mi`，本任务按禁令未删除任何缓存/构建目录）。
2. 修复无关文件 `core/venire_state_core/src/domain/rossi_retirement.rs:392:48` 的 `StateError::InvalidValue` `E0599` 编译错误（或单独切分修复）。
3. 解除后用 `/Users/glow/.nsh/bin/nsh`（`0.12.0`）与 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 补跑：
   - `cargo test --manifest-path core/venire_state_core/Cargo.toml --lib reader_tile_budget --offline`
   - `cargo check --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline`
   - 实机 `nsh-gpu` 200%–400% 局部裁剪/防串色截图采集及 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 四联对照图。
