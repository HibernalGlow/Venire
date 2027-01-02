# Handoff: `[V29-R242A-NEON-ARCH-NSH83]` NSH-83 `rossi-reader-engine` Rust Crux 下沉与核验

- **任务唯一标记**: `[V29-R242A-NEON-ARCH-NSH83]`
- **Backlog 卡**: `backlog/tasks/nsh-83 - rossi-reader-engine-Rosier-阅读器逻辑移植为框架无关-Rust-核心.md`（`ordinal: 83000`，`milestone: m-2`，`priority: high`，`dependencies: [NSH-82]`）
- **状态**: `In Progress`（Rust Crux 切片 + 桥接 + 单测 + 独立 NSH 截图 + 四联图已完成；因 `nsh/migration/screenshots/flutter_latest/rossi/` 为空、缺少真实 Flutter Rossi 阅读器画布基线，严格不标 `VERIFIED`）
- **日期**: `2027-01-02`
- **发送方 -> 接收方**: `neon-nsh83` -> `coordinator`

---

## 1. 架构下沉与 OpenSpec 对齐摘要

按最新 OpenSpec（`vendor/rossi/openspec/changes/fix-reader-sharp-turn-and-history/specs/reader-page-continuity/spec.md` 与 `vendor/rossi/openspec/changes/add-reader-force-upscale-and-quick-settings/specs/rossi-reader-enhancements/spec.md`）及 Rosier 源码（`viewer/pages.rs`、`viewer/column.rs`、`turn.rs`、`turns.rs`），将翻页决策、跨页排版、预取调度、阅读进度连续性、邻页就绪栅栏、临时副本生命周期与强制超分会话态下沉至框架无关 Rust Crux 核心（`core/venire_state_core`）：

1. **新增 Crux 领域切片 `RossiReaderEngine`**（按 `AGENTS.md` 1000 行上限拆分为 3 个文件）：
   - `core/venire_state_core/src/domain/rossi_reader_engine/math.rs`（522 行）：纯 Rust 翻页步进（`step_page_turn`）、单/双页 + 封面单页 + RTL 跨页排版与主纹理归属（`resolve_visible_spread`、`SpreadDecision`）、跳转历史栈（`JumpHistoryState`，深度上限 20 + RTL 进度标记）、进度与滑块离散刻度（`compute_progress_ratio` / `compute_edge_progress_ratio` / `compute_track_position_percent` / `should_show_slider_ticks`）、前 8 后 4 交错预取窗口与并发批选（`compute_prefetch_window` / `select_next_prefetch_batch` / `is_stale_prefetch_result`）、虚拟化列视口二分规划（`compute_virtualized_viewport`）。
   - `core/venire_state_core/src/domain/rossi_reader_engine/mod.rs`（678 行）：`RossiReaderEngineEvent -> RossiReaderEngineState -> RossiReaderEngineEffect -> RossiReaderEngineView`，单调递增 `revision: u64` 与 `session_epoch: u64` 栅栏：
     - **邻页预取连续性**：按当前显示物理宽度准备邻页；真实尺寸到达且宽度未增大时保留槽位；跨书/跨页/改宽/跨 epoch 拒绝过期回写；翻到已就绪邻页直接首帧复用并计数 `reused_ready_frame_count`。
     - **阅读进度连续性**：重复 `ReaderReady` 绝不覆盖用户已翻页位置也不延迟保存；保存进行中翻页并退出时等待完成并立即触发 `is_exit_flush: true` 最终落盘；Webtoon 重排期间（`BeginRelayout`..`EndRelayout`）抑制过期视口页码回写。
     - **本地读取临时副本**：默认开启（`enabled: true`），中途切书/离书时拒绝过期副本并下发 `CleanupLocalCopy` Effect；失败或关闭时自动回退原文件（`LocalCopyPhase::FallbackOriginal`）。
   - `core/venire_state_core/src/domain/rossi_reader_engine/tests.rs`（216 行）：5 组核心单元测试。
   - `core/venire_state_core/src/app/rossi_reader_engine.rs`（27 行）：Crux App 适配层，注册至 `core/venire_state_core/src/app.rs` `compose!` 与 `core/venire_state_core/src/lib.rs` 导出。
2. **补齐 `RossiReaderSession` 强制超分（`rossi-reader-enhancements`）**：
   - `core/venire_state_core/src/domain/rossi_reader_session.rs`（713 行）：新增会话级非持久化 `force_upscale: bool` 与 `SetForceUpscale` 事件（切书/关书/关闭超分自动重置，并清空 `enhancement_page_status` 触发即时重算）；`evaluate_super_resolution_condition` 在 `force_upscale: true` 时跳过 48 MP 像素上限与 1.1× 增益门槛，保留 `<= 0` 无效尺寸/倍率与动图拦截。
3. **补齐 NSH 状态桥接只读查询算子**：
   - `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`（467 行）：新增 `ReaderResolveSpread`、`ReaderStepPageTurn`、`ReaderComputePrefetchWindow`、`ReaderComputeVirtualizedViewport`、`ReaderProgressMetrics` 5 个只读查询 op。
   - `nsh/workbench/ext/venire-state-nshm/src/tests.rs`：在 `VenireViewModel` 轻量键集断言中纳入 `"rossi_reader_engine"`。
4. **端到端 Crux 运行时集成测试**：
   - `core/venire_state_core/tests/rossi_reader_engine.rs`（173 行）：覆盖 `VenireStateRuntime::with_noop_handler()` 端到端翻页连续性、退出落盘与 `force_upscale` 会话生命周期。

---

## 2. 执行命令、退出码与核验结果

因 Zeron CLI `tool call run_command` 报 `ZERON_RUN_FILE: No such file or directory (os error 2)`，按「验证不可逃避铁律」在独立 Paseo 终端（工作区 `V29-R242A NSH-83 Rossi Reader Engine` / 终端 `nsh83-verify`）完成全部编译、单测、依赖门禁、截图与四联图核验：

| 验证项 | 命令 | 退出码 | 结果摘要 |
|---|---|---:|---|
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654`（`tool call run_command` 因 `ZERON_RUN_FILE` 缺失不可用，已切 Paseo 终端） |
| 磁盘容量检查 | `df -h / /Users/glow` | `0` | `/System/Volumes/Data` 可用 `7.5Gi`（`99%`，全程未触发 `no space left on device`） |
| `venire_state_core` Rossi 单测 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib rossi_reader` | `0` | **7 passed, 0 failed**（注：全量 `--lib` 为 265 passed / 1 failed，唯一失败为既有无关用例 `domain::skwir_session::tests` 第 850 行 `mount_eff` 断言） |
| `venire_state_core` 集成测试 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test rossi_reader_engine` | `0` | **2 passed, 0 failed** |
| `venire-state-nshm` 全量测试 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --offline -j2` | `0` | **37 passed, 0 failed**（27 lib + 10 integration） |
| `rossi-reader-engine` 全量测试 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path vendor/rossi/rust/reader_engine/Cargo.toml --offline -j2` | `0` | **28 passed, 0 failed**（3 unit + 5 archives + 5 core_modules + 5 order + 10 reader） |
| `venire-reader` 单测 | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --offline --lib -j2` | `0` | **68 passed, 0 failed, 9 ignored** |
| 零禁止依赖门禁 (`venire_state_core`) | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo tree --manifest-path core/venire_state_core/Cargo.toml --offline \| /usr/bin/grep -E "gpui\|nsh-core\|flutter_rust_bridge\|libmpv"` | `1` (无匹配) | `TREE_STATE_CORE=CLEAN`（零 UI/GPUI/FRB/libmpv 依赖） |
| 零禁止依赖门禁 (`rossi-reader-engine`) | `CARGO_TARGET_DIR=.../nsh/workbench/target cargo tree --manifest-path vendor/rossi/rust/reader_engine/Cargo.toml --offline \| /usr/bin/grep -E "gpui\|nsh-core\|flutter_rust_bridge\|libmpv"` | `1` (无匹配) | `TREE_READER_ENGINE=CLEAN`（零 UI/GPUI/FRB/libmpv 依赖） |
| `reader-kit/rossi` Bun 测试 | `bun test nsh/packages/reader-kit/src/rossi/` | `1` | 166 pass, 3 fail（既有 TS 用例失败，本轮未改 TSX/TS 契约） |
| NSH-83 独立截图测试 | `cd nsh/migration/screenshots/r242a_neon_nsh83_reader && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiReaderNsh83Parity.test.tsx` | `0` | **2 passed, 0 failed**（桌面 `1920x1208` 暗/亮各 26 文本节点；移动 `584x1208` 暗 20 文本节点） |
| 四联图对比 (`compare_parity.py`) | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`（3 组） | `0` / `0` / `0` | 全部生成成功，见下节实测表 |

---

## 3. 截图、四联图与实测 MAE / Match(<=12)

### NSH 实测原图（独立目录 `nsh/migration/screenshots/r242a_neon_nsh83_reader/nsh/`）
- Desktop Dark (`1920×1208` @2x Retina, 逻辑 `960×604`): `nsh/migration/screenshots/r242a_neon_nsh83_reader/nsh/desktop_dark_1920x1208.png`（189K）
- Desktop Light (`1920×1208` @2x Retina, 逻辑 `960×604`): `nsh/migration/screenshots/r242a_neon_nsh83_reader/nsh/desktop_light_1920x1208.png`（230K）
- Mobile Dark (`584×1208` @2x Retina, 逻辑 `292×604`): `nsh/migration/screenshots/r242a_neon_nsh83_reader/nsh/mobile_dark_584x1208.png`（109K）

> 根因修复记录：沿用 `r240g` 范本时因入口组件缺失 `mount(...)` 且逻辑尺寸传入 `1920×1209`（@2x 超出屏幕）导致 `the window is not on screen`；补齐 `mount(...)`、完整 `venire-state-nshm` mock、85 个图标导出并修正为逻辑 `960×604` / `292×604` 后，三张真实截图均一次性渲染通过（顶栏、工具栏、画布页码与缩放胶囊、底栏缩略图条与进度条完整清晰）。

### 四联图对比（`nsh/migration/screenshots/r242a_neon_nsh83_reader/compare/`）

| 对照项 | 参考图 | NSH 实拍图 | 四联图路径 | 实测 MAE | 实测 Match(<=12) | 说明 |
|---|---|---|---|---:|---:|---|
| Desktop Dark vs 现有最近基线 | `flutter_latest/ptilo/desktop/settings-reader.png` | `r242a_neon_nsh83_reader/nsh/desktop_dark_1920x1208.png` | `nsh/migration/screenshots/r242a_neon_nsh83_reader/compare/desktop_dark_vs_ptilo_settings_reader_4panel.png` | `22.99` | `48.2%` | 基线为 Ptilo 阅读设置页，非 Rossi 阅读器画布 |
| Mobile Dark vs 现有最近基线 | `flutter_latest/ptilo/mobile/settings-reader.png` | `r242a_neon_nsh83_reader/nsh/mobile_dark_584x1208.png` | `nsh/migration/screenshots/r242a_neon_nsh83_reader/compare/mobile_dark_vs_ptilo_settings_reader_4panel.png` | `26.11` | `50.6%` | 基线为 Ptilo 移动阅读设置页，非 Rossi 阅读器画布 |
| Desktop Dark vs Light 主题验证 | `r242a_neon_nsh83_reader/nsh/desktop_dark_1920x1208.png` | `r242a_neon_nsh83_reader/nsh/desktop_light_1920x1208.png` | `nsh/migration/screenshots/r242a_neon_nsh83_reader/compare/desktop_dark_vs_light_theme_4panel.png` | `219.15` | `0.1%` | 证实暗/亮动态色主题在全画布与顶底栏正确切换 |

### 诚实未验证项与阻塞说明
- `nsh/migration/screenshots/flutter_latest/rossi/` 目前为空目录，仓库内尚无真实 Flutter Rossi 阅读器画布（桌面/移动端同页同主题）基线截图；因此上述与 `ptilo/*/settings-reader.png` 的对比不构成同类页面 `>=95%` 像素达标，本轮**不标 `VERIFIED`**。
- 后续待 `flutter_latest/rossi/{desktop,mobile}/` 补齐真实 Flutter Rossi 阅读器截图后，可直接复用 `r242a_neon_nsh83_reader` 独立 harness 复跑 `compare_parity.py` 达成 `>=95%` 验收。

---

## 4. 变更文件清单（零共享热点触碰）

- 新增：
  - `core/venire_state_core/src/domain/rossi_reader_engine/math.rs`
  - `core/venire_state_core/src/domain/rossi_reader_engine/mod.rs`
  - `core/venire_state_core/src/domain/rossi_reader_engine/tests.rs`
  - `core/venire_state_core/src/app/rossi_reader_engine.rs`
  - `core/venire_state_core/tests/rossi_reader_engine.rs`
  - `nsh/migration/screenshots/r242a_neon_nsh83_reader/`（独立 harness、3 张原图、3 张四联图）
  - `nsh/migration/handoffs/20270102-0948_neon-nsh83-to-coordinator_v29-r242a-rossi-reader-engine.md`
- 修改：
  - `core/venire_state_core/src/domain/mod.rs`
  - `core/venire_state_core/src/app.rs`
  - `core/venire_state_core/src/lib.rs`
  - `core/venire_state_core/src/domain/rossi_reader_session.rs`
  - `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`
  - `nsh/workbench/ext/venire-state-nshm/src/tests.rs`
- 未触碰任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`），未执行 `git commit`。
