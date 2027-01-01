---
task_id: NSH-72
dispatch_id: V29-R240G-HEL-VERIFY-READER-LOGIC
from: hel-nsh72
to: coordinator
tier: Helium
date: 2027-01-02
mode: audit-fix-verify
status: PARTIAL (RUST_CORE_VERIFIED_PRE_CONCURRENT_EDIT; LOUPE_ZOOM_AND_PINCH_LOCK_FIXED; PARALLEL_VENIRE_STATE_CORE_COMPILE_ERROR; NO_FLUTTER_ROSSI_BASELINE)
touches_shared_files: false
touches_vendor: false
git_commit: false
---

# NSH-72 Rossi Reader 领域逻辑下沉成果核验与差异修复（V29-R240G）

> **边界声明**：本轮仅修改了 `nsh/workbench/ext/venire-reader/src/viewport.rs` 与 `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx` 两处最小手术级修复，并新增独立隔离截图 harness 目录 `nsh/migration/screenshots/r240g_hel_nsh72_reader/` 与本独立交接文件。**未修改** `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 或历史交接文件，也未执行 `git commit`。由于并行会话中途改坏 `core/venire_state_core`（复跑时报错）且 `nsh/migration/screenshots/flutter_latest/rossi/` 为空，本轮**不宣称 `VERIFIED`**。

## 1. 任务卡与执行器状态

- **任务卡**：`backlog/tasks/nsh-72 - Rossi-Reader-领域逻辑下沉-Rust-Core-与零拷贝句柄桥接-含放大镜与径向菜单.md`（`id: NSH-72`, `status: To Do`, `priority: high`, `dependencies: [NSH-60, NSH-61]`）。
- **磁盘空间**：`df -h / /Users/glow` -> `/System/Volumes/Data` 可用 **35Gi**（92%），未触发磁盘告警。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` 退出码 `0`（`Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654`），但 `zeron tool call run_command --stdin` 返回 `HTTP 403: bearer token belongs to a different agent process`。按 `No-Dodge Rule` 立即切换至独立 Paseo 工作区 **NSH-72 Rossi Reader Logic Verify R240G**（终端 `verify-nsh72`）完成全部构建与单测实跑。

## 2. 核验矩阵（Rust Core 下沉 vs TSX 残留）

| 领域模块 | Rust Core 真源 | TSX 残留核查 | 本轮结论 / 修复 |
| --- | --- | --- | --- |
| **翻页决策 / 跨页 / 旋转 / 裁切 / 布局** | `vendor/rossi/rust/reader_engine/src/{layout,tile_plan}.rs`（零 `nsh-core`/`gpui`/`frb` 依赖）；`nsh/workbench/ext/venire-reader/src/reader_core.rs`（`ReaderCore` 单调/幂等 `revision` + stale-session fencing） | `RossiNativeReader.tsx` 仅调用 `session()?.run(r => r.next()/prev()/goTo()/setMode()/setDirection()/setFit()/rotate()/zoomTo())`，并保留 `jumpHistory` 轻量导航栈 | 已下沉至 Rust Core；TSX 仅保留瞬态 UI/布局/动画 |
| **预取调度与 LRU** | `vendor/rossi/rust/reader_engine/src/scheduler.rs` + `nsh/workbench/ext/venire-reader/src/viewport.rs::evict`（压力态 `0`、Android `96 MiB`、桌面 `384 MiB`） | `nsh/packages/reader-kit/src/rossi/rossi_reader_lru.ts` **未被 `RossiNativeReader.tsx` 引用**（仅作纯 TS 参考模型供单测）；`rossi_reader_contract.ts` 仅被引用 `createRossiJumpHistory` / `recordRossiJump` / `stepRossiJumpBack` / `stepRossiJumpForward` 及类型 | 运行时单一真源已在 Rust Core |
| **阅读进度 / 幻灯片 / 滚轮门控** | `reader_core.rs`（`page`/`source_page`/`page_count`/`order`/`slideshow_interval_ms`/`slideshow_paused`/`wheel: ReaderWheel`） | `RossiNativeReader.tsx` 仅绑定 `onPageChanged`/`onOrderChanged`/`onSettingsChanged` 投影与瞬态 HUD 动画 | 已下沉至 Rust Core |
| **放大镜（Loupe）** | `vendor/rossi/rust/reader_engine/src/layout.rs::loupe` 支持 `zoom` clamp `1.25..=8.`；原 `viewport.rs:741` **硬编码 `2.`** | 原 `RossiNativeReader.tsx:704` 在 `loupe()` 开启时仍保留 `pinch={{ scale: pinch }}` 并发响应 | **已直接修复**：1) `viewport.rs` 新增 `Input::loupe_zoom`、`set_animated_number("loupeZoom", v.clamp(1.25, 8.))` 并替换硬编码 `2.`；2) `RossiNativeReader.tsx` 暴露 `Viewport` `loupeZoom` prop 并将手势锁改为 `pinch={loupe() ? undefined : { scale: pinch }}` |
| **径向菜单与九宫格（OperationBinding）** | `nsh/workbench/ext/venire-reader/src/bindings.rs` 薄封装 `wulfperl::operation_binding`（含 `radial_layout`、`radial_hit_test`、`resolve_nine_grid_cell`、`check_conflicts`、`validate_and_migrate_bundle`，自带 7 个单测） | `RossiRadialMenuOverlay.tsx` 仅消费 `OperationBinding.radialLayout` 渲染；**无**平行几何算法。注：通用 `@venire/ui` `RadialMenu` / `FabMenu` 原语与拖拽 `radialHitTest` 尚未抽离 | Rust 几何与命中已就绪，通用 UI 原语抽离待后续单卡收口 |
| **句柄边界（零字节流 JSON）** | `ReaderCore::view()` 仅投影轻量 `ReaderViewModel`（无 `rgba`/`pixels`/`bytes`/`hover`/`popover`/`draft_input`） | 无像素/归档字节流 JSON 序列化 | 符合 AC #2 |

## 3. 代码变更（最小手术级）

1. `nsh/workbench/ext/venire-reader/src/viewport.rs`（`+11 / -5`）：
   - `Input` 新增 `loupe_zoom: f32`；
   - `Viewport::update` 中 `loupe_zoom` 使用 `if self.input.loupe_zoom > 0. { self.input.loupe_zoom.clamp(1.25, 8.) } else { 2. }`，传入 `layout::loupe` 与 draw rect 缩放；
   - `set_animated_number` 新增 `"loupeZoom" => self.input.loupe_zoom = v.clamp(1.25, 8.)`。
2. `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`（`+3 / -2`）：
   - `Viewport` `gpuView` `props` 新增 `"loupeZoom"`；
   - `rossi-native-gestures` 在 `loupe()` 开启时禁用 `pinch`（`pinch={loupe() ? undefined : { scale: pinch }}`），防止放大镜拖拽被双指缩放抢占。

## 4. 实跑命令与退出码（均在独立 Paseo 终端执行）

| # | 命令 | 退出码 / 结果 | 关键输出 |
| --- | --- | --- | --- |
| 1 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path vendor/rossi/rust/reader_engine/Cargo.toml --offline --lib` | `0`（**PASS**） | `test result: ok. 3 passed; 0 failed; 0 ignored; finished in 0.01s`（含 `pan_keeps_one_read_but_reversal_cancels_before_dispatch`、`detail_busy_keeps_one_pending_and_discards_stale_completion`、`avif::odd_tiles_match_native_rgba_with_subsampled_chroma`） |
| 2 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline --lib`（修改前基线） | `0`（**PASS**） | `test result: ok. 67 passed; 0 failed; 9 ignored; finished in 1.63s`（覆盖 `reader_facade_dispatch_subscribe_execute_and_get_view_model`、`wheel_page_gate_is_session_scoped...`、`gpu_tiles_and_detail_match_exact_pixels`、`preview_tests`、`page_turn_tests`、`sr_tests`、`translate::tests`） |
| 3 | `build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh72RossiMagnifier.test.ts` | 报错 | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`（版本核查：`build/nsh/nsh-latest/bin/nsh` = `0.11.1`，`~/.nsh/bin/nsh` 与 `/Users/glow/.local/bin/nsh` = `0.12.0`） |
| 4 | `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh72RossiMagnifier.test.ts` | 编译失败（并行脏树） | `error[E0428]: the name native_primitives is defined multiple times`（`core/venire_state_core/src/domain/mod.rs:45-46`）与 `variant field name kind conflicts with internal tag`（`native_primitives.rs:226`） |
| 5 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline --lib`（修改 `viewport.rs` 后复跑） | 编译失败（并行脏树） | 同样被并行改动中的 `core/venire_state_core` 拦截（`9 previous errors`，含 `WheelPaging::clamp` 未实现 `reader_bindings.rs:681`），**未触及**本轮修改的 `viewport.rs` |
| 6 | `nsh/migration/screenshots/r240g_hel_nsh72_reader/` 隔离副本 `RossiReaderR237qParity.test.tsx`（补齐 `LinearProgressIndicator` 与 17 个缺失 icon stub 后） | 跑通 1.1s，断言失败 | `error 2 tests: 0 passed, 2 failed (1.1s)`（`expected 0 to be greater than 0` on `desktopDark.texts()` / `mobileDark.texts()`，无 PNG 产出；`nsh/migration/screenshots/flutter_latest/rossi/` 为空目录，无真实 Flutter Rossi Reader 基线图可喂给 `compare_parity.py`） |

## 5. 具体阻塞路径与后续收口步骤

1. **并行会话阻塞 `core/venire_state_core`**：需由对应会话修复 `core/venire_state_core/src/domain/mod.rs`（重复声明 `pub mod native_primitives;`）、`native_primitives.rs`（`serde(tag = "kind")` 与字段冲突）、`reader_bindings.rs:681`（`WheelPaging::clamp`）。修复后复跑：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-reader/Cargo.toml --offline --lib
   (cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh72RossiMagnifier.test.ts)
   ```
2. **NSH 版本不一致**：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-m3` 要求 `0.12.0`（本机 `~/.nsh/bin/nsh` 已是 `0.12.0`），请 `coordinator` 更新软链/验证命令文档。
3. **截图与四联图 Parity**：当前 `nsh/migration/screenshots/flutter_latest/rossi/` 为空，需补齐真实 Flutter Rossi Reader 基线截图并修复 `r240g_hel_nsh72_reader` mock 中 `texts()` 为空的问题，再运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_4panel_png> "NSH-72 Rossi Reader"`。
