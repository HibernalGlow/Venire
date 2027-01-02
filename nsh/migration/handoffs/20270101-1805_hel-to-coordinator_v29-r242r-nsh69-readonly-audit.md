# V29-R242R-HEL-VERIFY-NSH69 — NSH-69 只读架构盘点与可派发任务清单

- **唯一标记**：`V29-R242R-HEL-VERIFY-NSH69`
- **日期**：`2027-01-01`（本机 `glow-air`）
- **任务卡片**：`backlog/tasks/nsh-69 - Rosier-缩略图调度与内存预算引擎接入-NSH-图库-轻重线程池-可见集重排-96MB-ThumbCache.md`
  - **状态 / 优先级**：`To Do` / `high`（标签：`nsh`, `rossi`, `rosier`, `wulfperl`, `gallery`, `performance`, `p0`）
  - **前置依赖**：`NSH-60`（`backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md`，当前仍为 `To Do`）
  - **同号卡片冲突**：`backlog/tasks/nsh-69 - nsh-m3-升级评估与落地-0.3.3-to-0.4.1-及组件映射增量同步.md` 复用 `id: NSH-69`（`p1`，依赖 `NSH-36`, `NSH-68`），待总控消歧重编号。
- **执行模式**：**只读架构盘点**（零源码修改、零共享热点文件改动；本机磁盘可用 `4.9Gi < 5Gi`，严格跳过所有 Cargo/nsh 构建与截图采样）。
- **状态结论**：**`READ-ONLY AUDIT COMPLETE / NOT VERIFIED`**（按铁律缺本轮实跑单测、真机截图与 `MAE/Match` 四联图证据，禁止标为 `VERIFIED`）。

## 1. 环境与红线实测快照（只读）

| 检查项 | 实测输出 | 说明 |
| --- | --- | --- |
| `df -h / /Users/glow` | `/System/Volumes/Data`：**460Gi 总量 / 427Gi 已用 / 4.9Gi 可用（99%）** | 严格低于 `5Gi` 红线，禁止 `cargo` / `nsh` 构建与截图采样 |
| `/Users/glow/.local/zeron-cli/zeron status` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` | Zeron IPC 未监听；本轮纯只读静态盘点无需启动构建 |
| `build/nsh/nsh-latest/bin/nsh --version` | `nsh 0.11.1 (9b9260c)` | 与 `venire-wulfperl-native/Cargo.toml` 的 `nsh-core = "0.12.0"` 版本不匹配 |
| `/Users/glow/.nsh/bin/nsh --version` | `Operation not permitted` | 沙盒未授予直接执行权限（既有 R240Y 记录显示离线 `0.12.0` describe 受 `ort-sys` 缺 `libonnxruntime` / `ORT_LIB_PATH` 阻塞） |
| 上游 Rosier 源码 | `vendor/rossi/vendor/rosier/src/`（115 项，含 `thumb.rs` 90.9KB、`thumbcache.rs` 21.3KB、`thumbpool.rs` 21.5KB、`ui_browse.rs` 74.5KB） | 只读上游保持零修改 |
| `nsh/workbench/App.tsx` | **711 行** | 已超出 AGENTS.md 的 `<= 600` 行红线（较早先盘点 `555` 行有漂移；本轮未触碰） |

## 2. 调度与缓存分层边界盘点（含最新代码增量）

| 层级 | 文件路径 | 行数 | 职责边界 | 当前状态 |
| --- | --- | ---: | --- | --- |
| 上游参考（只读） | `vendor/rossi/vendor/rosier/src/{thumbcache,thumbpool,thumb,ui_browse}.rs` | — | 96MiB/24MiB 预算、`READ_BUDGET=512MiB`、轻重池、`rerank`/`place`、`stale`/`remap`/`epoch` | 只读零修改 |
| 纯 Rust Crux 域切片 | `core/venire_state_core/src/domain/thumb_budget.rs` | 606 | 框架无关状态机（`DESKTOP_BUDGET_BYTES=96MiB`、`LOW_MEMORY_BUDGET_BYTES=24MiB`、`DESKTOP_READ_BUDGET_BYTES=512MiB`、`LOW_MEMORY_READ_BUDGET_BYTES=128MiB`、`MIN_HEAVY_WORKERS=4`、`LOW_MEMORY_WORKER_CAP=4`、帧签名去重、方向性预取、过期 `epoch` 遥测丢弃） | 已实现并由 `domain/mod.rs:58` 导出；**尚未接入 `app.rs`** |
| 纯 Rust 缓存内核 | `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/cache.rs` | 572 | 泛型 `ThumbCache<T>`（仅依赖 `std`）：`visible`/`ahead` 保活淘汰、`want_ahead` 防抖动、`set_side` 保留 `stale`、`remap`、`Ask` 去重 | 已落地（含 6 个单测，R240Y 记录已通过） |
| 纯 Rust 调度内核 | `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/scheduler.rs` | 556 | `ThumbScheduler`（双队列状态机）、`plan_viewport_frame`、`ReadBudgetGate`（并发整文件读字节闸门） | 已落地（含 6 个单测；**无真实 OS Worker 线程**） |
| 集成与 20k 基准 | `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs` | 271 | 导出 `cache`/`scheduler`，含端到端测试与 `benchmark_20k_rapid_scroll_budget_and_resize` | 已落地（R240Y 实测：`peak_mib=96.00`、`low_mem_peak_mib=23.83`、`us_per_frame=205.8`、`handed_to_heavy=859`、`resize_stale_retained=16`） |
| `nshm` 桥接层 | `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs` | 506 | 挂载 `THUMB_CACHE` + `THUMB_SCHEDULER`，暴露 **7 个缩略图桥接方法**（旧 4：`thumb_cache_plan`/`finish`/`set_small`/`clear`；新 3：`thumb_cache_plan_viewport`/`remap_shift`/`thumb_scheduler_stats`） | 已挂载（`Cargo.toml` 为 `libc = "0.2"` + `nsh-core = "0.12.0"`） |
| TS 桥接封装 | `nsh/workbench/src/wulfperlThumbCache.ts` | 282 | 全部 7 个桥接方法的可选调用与安全降级封装 | 已落地 |
| TS 控制器 | `nsh/workbench/src/wulfperlThumbCacheController.ts` | 385 | `sourceKey` 切换自动 `clear`、`finishTile` 防跨源/旧 `epoch`、`planViewport` 帧去重与旧 4 方法回退、`remapShift`/`getStats` | 已落地 |
| 控制器单测 | `nsh/workbench/WulfperlThumbCacheController.test.ts` | 419 | 8 个内存 mock 用例 | 既有环境阻塞，未绿 |

### 职责边界确认
- **Rust Core（`core/venire_state_core`）**：预算策略、容量/压力比计算、方向性预取规则、帧签名去重、跨源/缩放/`remap` 的 `epoch` 状态机、遥测聚合投影。
- **Native 宿主（`venire-wulfperl-native` / 未来 `rosier_backend`）**：实际解码线程池、磁盘缓存 I/O、`ReadBudgetGate` 读闸门、内存回收（`mi_collect`）、`ThumbCache<T>` 持有与 `render_page` 旁路读写。
- **NSH TSX UI**：仅负责 `<List>` 可见窗口上报、缩略图渲染、`stale` 占位绘制、滚动偏移与临时视口态；**严禁在 TSX 再造平行业务状态或解码逻辑**。
- **文件所有权**：目录增删改、排序与 source identity 归 Rossi 文件管理器；上游 `vendor/rossi/vendor/rosier` 零修改。

## 3. NSH 现状缺口（经直接源码检索确认）

1. **【P0】UI / 图库层真实接线为 0**
   - 在 `nsh/workbench/src`、`nsh/workbench/pages`、`nsh/packages/venire-ui/src`、`nsh/packages/reader-kit/src` 检索 `createWulfperlThumbCacheController`、`planThumbViewportFrame`、`remapThumbCacheShift`、`getThumbSchedulerStats`、`planWulfperlVisibleThumbnails`、`thumb_cache_plan`、`thumb_cache_remap`、`thumb_scheduler_stats`、`render_page`，除 `wulfperlThumbCacheController.ts` 与 `wulfperlTabViewHelpers.ts` 内部定义/重导出外，**无任何页面/组件真实调用点**。
2. **【P0】`thumb_cache_plan_viewport` 未按文件类型/体积分流重任务**
   - `lib.rs` 中提交至 `ThumbScheduler::set_wanted` 的所有任务当前硬编码为 `JobClass::Light` 与 `byte_size = 0`，未区分 PNG/TIFF/PDF/CBZ/CBR 等重解码格式，也未向 `ReadBudgetGate` 传入真实文件字节数。
3. **【P0】缺少真实后台 `light`/`heavy` Worker 线程池与 `render_page` 缓存旁路**
   - `thumb_pool/scheduler.rs` 当前是无线程锁队列状态机 + `ReadBudgetGate` 原语，尚未驱动真实 `light`/`heavy` 后台线程、读前磁盘取消与空闲 2s 回收（`mi_collect(true)`）。
   - `WulfperlBridge::render_page` 仍直接透传 `libvenire_wulfperl_ffi.dylib`，未按 `(sourceKey, page_index, side, epoch)` 读写 `THUMB_CACHE`。
4. **【P1】`core/venire_state_core/src/domain/thumb_budget.rs` 尚未接入 Crux 根状态机**
   - `grep -n "thumb_budget|ThumbBudget" core/venire_state_core/src/app.rs` 无匹配；`thumb_budget` 目前为孤立域切片，未接入 `VenireEvent` / `Model` / `Effect` / `ViewModel` 与 `venire-state-nshm`。
5. **【P1】离线测试工具链阻塞与 `App.tsx` 行数告警**
   - `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，与 `venire-wulfperl-native/Cargo.toml` 的 `nsh-core = "0.12.0"` 不一致；`nsh 0.12.0` 离线 describe 缺 `libonnxruntime` / `ORT_LIB_PATH`。
   - `nsh/workbench/App.tsx` 当前 `711` 行（超过 `<= 600` 行红线），需由 `coordinator` 安排拆分。
   - 存在两张同号 `NSH-69` backlog 卡片，待重编号。

## 4. 可派发任务清单（按依赖与并行边界拆分）

| 子任务 ID | 优先级 | 归属层 / 允许改动文件 | 核心目标 | 阻塞 / 前置 |
| --- | --- | --- | --- | --- |
| **NSH-69-T1** | P0 | 环境 / `coordinator` | 释放本机磁盘至 `>= 10Gi`，对齐 `build/nsh/nsh-latest` 与 `nsh-core 0.12.0`，配置离线 `ORT_LIB_PATH`，重编号重复 `NSH-69`（`nsh-m3` 升级卡） | 无（优先解锁全量构建与单测） |
| **NSH-69-T2** | P0 | `core/venire_state_core` + `nsh/workbench/ext/venire-state-nshm` | 将 `domain/thumb_budget.rs` 接入 Crux `app.rs`（`VenireEvent` / `Model` / `Effect` / `ViewModel`），通过 `nshm` 输出只读预算遥测视图与事件入口 | 需避开并行改 `app.rs` 的冲突；可与 T3 并行 |
| **NSH-69-T3** | P0 | `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/` + `lib.rs` | 在 `thumb_pool` 落地真实 `light`/`heavy` 后台线程、`ReadBudgetGate` 接入、按格式/体积分级（非硬编码 `Light/0`）与空闲回收；在 `render_page` 旁路接入 `THUMB_CACHE` `(sourceKey, page_index, side, epoch)` | 依赖 T1 解锁 `cargo test`；依赖 `NSH-60` 确认最终 `nshm` 规范 |
| **NSH-69-T4** | P0 | NSH 图库页面 / `WulfperlSkwirTabView.tsx`（不动 `App.tsx`） | 将 `createWulfperlThumbCacheController` 与 `planViewport`/`remapShift`/`getStats` 真实接入 `<List>` 虚拟化图库：可见行变更才上报、切源 `clear`、缩放保留 `stale`、离屏任务取消不回传 | 依赖 T3；并同步控制 `App.tsx` 拆分至 `<= 600` 行 |
| **NSH-69-T5** | P1 | 测试与视觉验收 | 跑通 `WulfperlThumbCacheController.test.ts`（8 用例）、`thumb_pool`（14 用例）、`thumb_budget`（3 用例），在桌面/移动端采集 Flutter 与 NSH 同状态截图并用 `compare_parity.py` 生成四联图（记录 `MAE / Match(<=12)`） | 依赖 T1 + T4；磁盘可用 `>= 10Gi` |

## 5. 约束与未执行项核对

- **源码 / 共享热点文件改动**：无（`App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/` 均未改动）。
- **Cargo / `nsh` 构建与截图采样**：因本机可用磁盘实测 `4.9Gi < 5Gi`，按指令**严格未执行**，无新截图/四联图/MAE/Match 产物。
- **Telegram / 远程浏览器 / Quill**：未触碰。
- **本轮唯一新增交接文件**：`nsh/migration/handoffs/20270101-1805_hel-to-coordinator_v29-r242r-nsh69-readonly-audit.md`
