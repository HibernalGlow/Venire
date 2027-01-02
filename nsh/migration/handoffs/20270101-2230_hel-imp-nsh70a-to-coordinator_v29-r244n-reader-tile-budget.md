---
id: 20270101-2230_hel-imp-nsh70a-to-coordinator_v29-r244n-reader-tile-budget
from: hel-imp-nsh70a
to: coordinator
task: NSH-70
tag: V29-R244N-HEL-IMP-NSH70A
type: handoff
status: open
created: 2027-01-01 22:30
---

# V29-R244N-HEL-IMP-NSH70A · NSH-70 纯 Rust Core 分级高清解码与纹理预算状态机落地

- **任务卡片**: `backlog/tasks/nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md`（轨道 A，P0，路线演进说明见 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md`）
- **当前判定**: **`IMPLEMENTED_PENDING_LOCK_FREE_TEST`（严禁标 `VERIFIED`）**
- **合规边界**: 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`；未触碰 Telegram/Quill。

---

## 一、本轮实际代码改动（纯 Rust Crux Core 下沉）

| 文件 | 操作 | 说明 |
| :--- | :---: | :--- |
| `core/venire_state_core/src/domain/reader_tile_budget.rs` | 新增 | 100% 框架无关纯 Rust Crux 领域切片（对齐 `thumb_budget.rs` 与 `rossi_reader_engine/` 模式）：<br>• `PlatformTierBudget`（桌面 `WHOLE_MAX=8192` / `EARLY_LONG=1920` / `250MP` / `GPU=384 MiB`；移动 `WHOLE_MAX=4096` / `EARLY_LONG=1440` / `64MP` / `GPU=96 MiB`，支持 GPU `max_texture_dim` 下调）<br>• Rosier `v0.23.0` 纯数学移植：`compute_full_res_long`、`compute_sharper_need`、`should_request_sharper`（`>25%` 迟滞）、`should_accept_sharper_arrival`（代际+单调）、`compute_anti_bleed_pad`、`compute_thumbnail_overscan_scale`（`2px` 过扫描）、`compute_roomy_scale_factor`（`ROOM_ENOUGH=512`）、`compute_visible_part`（归一化 `[n0,n1,n2,n3]` + `Nearest`/`Bilinear`）、`is_crisp_upscale_eligible`（与 `enlarged` 正交互斥）、`select_crisp_algorithm`<br>• Crux 状态机 `ReaderTileBudgetEvent -> ReaderTileBudgetState -> ReaderTileBudgetEffect -> ReaderTileBudgetView`（单调 `revision` + `generation` 防串帧、`detail_busy`/`detail_again` 单槽合并、`RegisterTexture`/`TouchTexture`/`UnpinTexture`/LRU 逐出/`SetMemoryPressure` 清零预算）<br>• 含 5 组针对性 Rust 单元测试（公式对齐、50 次视口合并、代际取消拒收、LRU 逐出与内存压力清零、`crisp`/`enlarged` 正交与裁剪边界） |
| `core/venire_state_core/src/domain/mod.rs` | 修改（+1 行） | 导出 `pub mod reader_tile_budget;` |

> 复用核验：`nsh/workbench/ext/venire-reader/src/gpu.rs` 已有复用顶点缓冲环（`vertex_buf` + `vertices`）、`anti_bleed_pad` 双线性 gutter 分块与 4 项 `gpu::tests` 单测；本轮未重复改动该热点文件。

---

## 二、验证命令、退出码与实测结果

| # | 命令 | 退出码 | 实测结果 |
| :---: | :--- | :---: | :--- |
| 1 | `df -h /` | `0` | `/dev/disk3s1s1` `460Gi` 总量 / `13Gi` 已用 / **`13Gi` 可用**（`50%`） |
| 2 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654` |
| 3 | `bun test nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts` | `0` | **`18 pass, 0 fail, 256 expect() calls`**（`bun test v1.4.5`, `10.17s`） |
| 4 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...desktop/settings-reader.png ...r242a_neon_nsh83_reader/nsh/desktop_dark_1920x1208.png ...` | `0` | **`MAE=22.99, Match(<=12)=48.2%`** → `nsh/migration/screenshots/r244n_hel_imp_nsh70a/parity/desktop_dark_vs_flutter_settings_reader_4panel.png` |
| 5 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...mobile/settings-reader.png ...r242a_neon_nsh83_reader/nsh/mobile_dark_584x1208.png ...` | `0` | **`MAE=26.11, Match(<=12)=50.6%`** → `nsh/migration/screenshots/r244n_hel_imp_nsh70a/parity/mobile_dark_vs_flutter_settings_reader_4panel.png` |
| 6 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh70AReaderOriginalContract.test.ts` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| 7 | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| 8 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib reader_tile_budget --offline` | 被锁中止 | 持续等待并行进程占用的构建目录锁：`Blocking waiting for file lock on build directory`（已干净终止等待进程） |
| 9 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib gpu::tests --offline` | 被锁中止 | 同上，等待 `nsh/workbench/target` 构建锁（已干净终止） |
| 10 | `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh70AReaderOriginalContract.test.ts` | 被锁中止 | 版本确认为 `nsh 0.12.0 (7b4d3a7)`；持续等待 `.nsh/rust/.describe.lock`（已干净终止） |

---

## 三、四联对照图与截图路径（本轮隔离产出）

- 桌面四联图（`settings-reader.png` vs `r242a_neon_nsh83_reader/nsh/desktop_dark_1920x1208.png`）：
  - `nsh/migration/screenshots/r244n_hel_imp_nsh70a/parity/desktop_dark_vs_flutter_settings_reader_4panel.png`（`MAE=22.99`, `Match(<=12)=48.2%`）
- 移动四联图（`settings-reader.png` vs `r242a_neon_nsh83_reader/nsh/mobile_dark_584x1208.png`）：
  - `nsh/migration/screenshots/r244n_hel_imp_nsh70a/parity/mobile_dark_vs_flutter_settings_reader_4panel.png`（`MAE=26.11`, `Match(<=12)=50.6%`）

> 如实说明：上述两张四联图基于现有 `settings-reader.png` 与 `r242a_neon_nsh83_reader` 原图生成，**尚未覆盖 `nsh-gpu` 实机 `200%–400%` 局部裁剪与防串色色边采样**（也未补齐 `trace.rs` 的 `presentMs`）。

---

## 四、具体阻塞路径与下一步建议（锁释放后一键复跑）

1. **Cargo 锁释放后复跑**：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib reader_tile_budget --offline
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib gpu::tests --offline
   ```
2. **NSH `.describe.lock` 释放后使用 0.12.0 复跑**：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh70AReaderOriginalContract.test.ts
   ```
3. **后续接入（独立任务）**：在 `nsh/workbench/ext/venire-reader/src/viewport.rs` 将 `evict()` / 局部裁剪调度对齐至 `venire_state_core::domain::reader_tile_budget::ReaderTileBudgetState`，并在 `nsh-gpu` 桌面与 Android 真机采样 `100% / 200% / 400%` 防串色对照图后方可评估 `VERIFIED`。

**唯一标记**: `V29-R244N-HEL-IMP-NSH70A`
