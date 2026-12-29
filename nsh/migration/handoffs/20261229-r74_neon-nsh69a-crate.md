# 20261229-r74_neon-nsh69a-crate — NSH-69 轨道 A：`ThumbCache` 96MB 预算淘汰与可见集优先级调度器纯 Rust PoC

- **任务 ID**：`V29-R74-NEON-NSH69A-THUMBPOOL`（Track A · Neon 核心 PoC 实现）
- **承接文档**：`nsh/migration/handoffs/20261229-r71_neon-nsh69a-rosier.md`
- **关联任务**：`backlog/tasks/nsh-69 - Rosier-缩略图调度与内存预算引擎接入-NSH-图库-轻重线程池-可见集重排-96MB-ThumbCache.md`
- **状态**：`POC_UNIT_TESTED`（纯 Rust `thumb_pool` 模块 13/13 单测通过；既有 FFI 动态库加载测试 `loads_precompiled_wulfperl_ffi_and_reports_status` 因当前沙箱未挂接预编译 `libvenire_wulfperl_ffi.dylib` 失败，**未标记 NSH-69 整体为 VERIFIED**）
- **约束合规**：
  - 未执行 `git commit`
  - 未改动 `vendor/`（`vendor/ptilo` `?`、`vendor/rossi` `m` 为既有仓库状态，本任务未修改）
  - 未触碰共享热点：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`（实测 `437` 行 `<= 600`）
  - 未向 `nsh/workbench/ext/venire-wulfperl-native/Cargo.toml` 引入任何新增外部 crate 依赖，保持 `dlopen` 薄壳秒级编译特性
  - Rust 编译严格落盘外置 SSD：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target/venire-wulfperl-native-poc`

---

## 1. 产出文件清单（全部纯 `std` Rust，零框架/FFI 依赖）

| 文件路径 | 行数 | 职责 |
|---|---:|---|
| `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/cache.rs` | `572` | 泛型 `ThumbCache<T>`：96 MiB 默认 / 24 MiB 低内存预算、方格(`px*px*4`, floor 96)与整图(`px*px*8`, floor 48)容量公式、FIFO 淘汰且严格保护 `visible`+`ahead`、`want_ahead` 防 thrashing 封顶、`set_side` 可见项 `stale` 防闪烁、`remap` 递增 `epoch` 丢弃过时回调、`Ask` 去重 |
| `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/scheduler.rs` | `556` | `plan_viewport_frame` 方向感知预取规划（`Idle` 首屏优先 / 静止 `2*page↓ + 1*page↑` / 滚动单向预取）、`ThumbScheduler` 轻/重双队列 `set_wanted` + `rerank` + `not_waiting` + `place` 二分插队、`confirm_wanted_before_io` I/O 前离屏取消与统计、`low_memory` 4 并发封顶、`ReadBudgetGate` 512 MiB 整文件并发读门控 |
| `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs` | `112` | 模块统一重导出 + 端到端集成单测（快滚跳页 + 重排 + I/O 前取消 + 96 MiB 淘汰 + 缩放 `stale` 保留） |
| `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs` | `318` | 仅新增 `pub mod thumb_pool;`（1 行），未改动既有 `WulfperlBridge` 契约 |

---

## 2. 自主验证命令、退出码与实测结果

| 检查项 | 执行命令 | 退出码 | 实测结果摘要 |
|---|---|---:|---|
| Zeron 连接状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| `thumb_pool` 单元测试 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target/venire-wulfperl-native-poc cargo test thumb_pool -- --nocapture`（nightly 1.103.0-nightly） | `0` | `test result: ok. 13 passed; 0 failed; 0 ignored; 1 filtered out; finished in 0.07s`（0 warnings） |
| 全量 `cargo test`（含既有 FFI 壳测试） | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target/venire-wulfperl-native-poc cargo test -- --nocapture` | `101` | `13 passed; 1 failed`：13 个 `thumb_pool` 单测全过；既有 `tests::loads_precompiled_wulfperl_ffi_and_reports_status` 因当前沙箱未挂载预编译 `libvenire_wulfperl_ffi.dylib` 返回 `FFI_UNAVAILABLE`（**待宿主预编 `venire-wulfperl-ffi` 后复跑全量 `cargo test`**） |
| 行数与热点红线检查 | `wc -l nsh/workbench/App.tsx ... && git status --short -- vendor/ nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ nsh/workbench/App.tsx nsh/workbench/ext/venire-wulfperl-native/` | `0` | `App.tsx` = `437` 行；仅 `lib.rs`（`M`）与 `src/thumb_pool/`（`??`）变更，共享热点与 `vendor/` 零改动 |

### 13 项通过的纯 Rust 单元测试覆盖矩阵
1. `thumb_pool::cache::tests::capacity_matches_96mb_and_24mb_budget_formulas`（320/512/768px 方格与 `WHOLE_FLAG` 整图、96 MiB / 24 MiB 档位与 floor 校验）
2. `thumb_pool::cache::tests::eviction_enforces_96mb_budget_while_sparing_visible_and_ahead`（超 96 MiB 预算 FIFO 驱逐且零误删 `visible`/`ahead`）
3. `thumb_pool::cache::tests::want_ahead_caps_prefetch_to_prevent_thrashing`（多帧收敛，零解码→淘汰→再请求死循环）
4. `thumb_pool::cache::tests::set_side_keeps_visible_as_stale_and_drops_offscreen`（缩放保留可见项为 `stale`、释放离屏项、拒绝旧 `epoch`）
5. `thumb_pool::cache::tests::remap_preserves_surviving_tiles_and_rejects_old_epoch_results`（增删映射保留存活项与失败标记、拒绝旧 `epoch`）
6. `thumb_pool::cache::tests::ask_dedup_changes_when_immediately_evicted_result_arrives`（结果计数推进 `Ask` 去重边界）
7. `thumb_pool::scheduler::tests::idle_viewport_prioritizes_first_screen_before_prefetch`（静止首屏未齐零预取；齐后 `2*page↓ + 1*page↑`）
8. `thumb_pool::scheduler::tests::directional_scroll_prefetches_only_in_travel_direction`（向下/向上单向近邻预取）
9. `thumb_pool::scheduler::tests::heavy_queue_reranks_on_pagedown_and_places_late_visible_first`（翻页重排剪枝离屏 heavy + `place` 可见项插队）
10. `thumb_pool::scheduler::tests::pre_io_cancellation_skips_offscreen_work_and_clears_running`（I/O 前离屏取消、释放 `running`、递增 `cancelled_before_io`）
11. `thumb_pool::scheduler::tests::low_memory_mode_caps_active_workers_to_few`（低内存模式 4 并发封顶与 `heavy_workers` 下限校验）
12. `thumb_pool::scheduler::tests::read_budget_gate_bounds_concurrent_file_bytes`（多线程并发整文件读入字节门控上限校验）
13. `thumb_pool::tests::end_to_end_scroll_budget_rerank_and_cancel_pipeline`（视口规划 + 双队列重排 + I/O 前取消 + 96 MiB 淘汰 + 缩放 `stale` 串联）

---

## 3. 下一波交接建议（Wave 2 / Wave 3）

1. **宿主复跑项**：在宿主（已预编译 `libvenire_wulfperl_ffi.dylib` 并挂接 `/Volumes/BOX/nsh-target` 或 `WULFPERL_NATIVE_LIB`）下运行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test` 确认 14/14 全绿。
2. **Wave 2（Neon）**：将 `src/thumb_pool/` 下沉/复用到 `core/venire_thumb_core`（或直接由 `venire-wulfperl-ffi` 链接），挂接 `wulfperl`/`rosier_backend` 解码器与分片磁盘缓存，并在 `WulfperlBridge` 暴露 `thumb_*` 命令。
3. **Wave 3（Helium）**：在 `nsh/workbench/src/wulfperlBackend.ts` 与图库 `<List>` 接入 `ThumbSessionClient`，完成 1,000+ 混合媒体真机压测与截图/指标采集后再将 NSH-69 标记为 `VERIFIED`。
