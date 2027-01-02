---
id: 20270101-1745_hel-nsh87-to-coordinator_v29-r242k-perf-acceptance-inventory
from: hel-nsh87
to: coordinator
task: NSH-87
tag: V29-R242K-HEL-VERIFY-NSH87
type: handoff
status: open
created: 2027-01-01 17:45
---

# V29-R242K-HEL-VERIFY-NSH87 · NSH-87 只读静态盘点与分阶段验收清单

- **任务卡片**: `NSH-87`（`[最终验收] NSH Reader 对标 Rosier 全渲染链路性能验收与回归门禁（不回归，争取全面领先）`，`ordinal: 87000`，`milestone: m-2`，`priority: high`，`status: To Do`）
- **Repo HEAD**: `3f663d3fa82de186daad2cd150fcf9c597931ae1`（`docs(handoffs): archive V29-R242I git commit handoff report`）
- **执行模式**: 纯只读静态盘点 · 零 Cargo/NSH 构建 · 零新截图采样 · 不改代码、不触共享热点文件
- **当前判定**: **`INVENTORY_COMPLETE / NOT_VERIFIED (BLOCKED)`**

---

## 一、环境与合规核查（实测）

| 检查项 | 命令 / 依据 | 退出码 | 实测结果 |
| :--- | :--- | :---: | :--- |
| **本机磁盘空间** | `df -h / /Users/glow` | `0` | `/System/Volumes/Data` `460Gi` 总量 / `427Gi` 已用 / **`3.9Gi` 可用**（`100%` Capacity），严格禁止 Cargo/nsh 构建或新截图采样 |
| **Zeron CLI 状态** | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，**`IPC: not listening on 127.0.0.1:27654`** |
| **Rosier 子模块洁净度** | `git -C vendor/rossi/vendor/rosier status --short` | `0` | 空输出（干净） |
| **`App.tsx` 行数合规** | `wc -l nsh/workbench/App.tsx` | `0` | **`711` 行**（超出 `AGENTS.md` `<= 600` 行上限 **111 行**；较 R239F 的 `693` 行再增 18 行） |
| **回归门禁入口** | `grep -n "perf:reader-parity\|rosier_parity\|rosier-parity" Taskfile.yml` | `0` | `NO_TASKFILE_MATCH`（AC #5 缩减版 5 轮门禁尚未接入） |
| **Harness 单测** | `python3 -B -m unittest discover -s tools/perf/rosier_parity -v` | `0` | **`Ran 9 tests in 0.004s` → `OK`** |
| **外部基准输入访问** | `ls -lh "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip" /Applications/Rosier.app build/nsh/nsh-latest/bin/nsh nsh/migration/tools/compare_parity.py` | `0` | `nsh`（`84M`）与 `compare_parity.py`（`2.5K`）存在；`/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 与 `/Applications/Rosier.app` 在受限 shell 下返回 **`Operation not permitted`** |

---

## 二、依赖卡片状态与最新 OpenSpec 映射

### 1. NSH-82 ~ NSH-86 依赖矩阵（全部未收口）

| 卡号 | 标题摘要 | 状态 | `ordinal` | 关键现状与对 NSH-87 的阻塞点 |
| :--- | :--- | :---: | :---: | :--- |
| **NSH-82** | 先行门禁：Rosier 对标性能基准 Harness 与参考基线 | `In Progress` | `82000` | 已有 9/9 单测通过的 `tools/perf/rosier_parity/` 与后台 1:1 解码诊断；缺正式窗口呈现基线、A/A 噪声（`noise50`/`noise90`）、macOS `ready.py`/`soak.py`/读屏驱动；`reference.py` 仍硬编码 `build/perf/rosier-ref` 与 `build/perf/reader-target`，未读取 `CARGO_TARGET_DIR=.../nsh/workbench/target` |
| **NSH-83** | `rossi-reader-engine`：Rosier 阅读器逻辑移植为框架无关 Rust 核心 | `In Progress` | `83000` | 已落地 1:1 默认原图、邻页编码预取、`ReaderSource` 大包索引（2027-01-01 记录 30,000 页 1 GiB CBZ 打开中位 1202/1192/1220 ms → 119/132/140 ms）；缺正式 NSH-82/87 对照、全格式归档逐一回归、硬解评估仍为暂不采用 |
| **NSH-84** | `nsh-gpu` 阅读视口渲染器与 `nshm` Reader Facade | `In Progress` | `84000` | `nsh/workbench/ext/venire-reader/src/` 共 37 个 `.rs` 文件、**13,377 行**（`lib.rs` 1,001L 略超 1,000L 卫生线）。`gpu.rs` 固定 `RING = 3 × 8 MiB`（24 MiB）、`draw()` 每帧 `create_buffer_init("Reader quads")`；**`trace.rs` 仍硬编码 `"endpoint":"on_gpu_done"`，不满足 `latency.py::checked_trace` 要求的 `"endpoint":"present"` 与 `presentMs`** |
| **NSH-85** | Rossi 顶栏/底栏 1:1 与 `ComicReadPage` 全功能迁移 | `In Progress` | `85000` | 控件层未收口；`nsh-85-controls-evidence.md` 等交接存在，待宿主实机呈现与叠层遮挡/性能核验 |
| **NSH-86** | Ptilo NSH 点图进入新 Reader 全入口接入与在线图源链路 | `In Progress` | `86000` | 已落地默认 original / 1× 缩放与 Crux 投影 Storage 持久化；缺宿主重启续读、真实在线网络请求、缓存命中首帧与返回滚动恢复实测 |

### 2. 最新 OpenSpec（`vendor/rossi/openspec/changes/` @ `66a5d644`）对 NSH-87 验收的影响

依据最新盘点 `nsh/migration/handoffs/20270101-1735_hel-to-coordinator_v29-r242e-openspec-inventory.md` 与 `backlog/docs/specs/`（13 份长期规范）：

- **`add-reader-force-upscale-and-quick-settings` (`rossi-reader-enhancements`)**：
  - 需在性能验收中覆盖**开启/关闭 `force_upscale`** 两种会话状态（尤其是绕过 48 MP 上限后对 60 MP 数据集 A 显存峰值、帧耗时与取消回收的影响）。
  - 缺口：尚缺 `>=600dp` 非模态右侧抽屉宿主接线与浮层主开关统一 `testID`。
- **`fix-reader-sharp-turn-and-history` (`reader-page-continuity`)**：
  - 直接关系到 NSH-87 翻页连续性与冷/热路径：默认开启「复制到内置盘后读取」（`LocalReadCopy`）、翻页预览邻页预取连续性与旧视口通知隔离、退出串行等待写库。
  - 缺口：`LocalReadCopy` 与 `NeighborPagePrefetch` 虽已有 Rust 实现，但尚未接 `venire-state-nshm`/设置页开关；`reader-feature-ledger.json` 中 `rossi-91`/`rossi-92` 仍标 `NOT_STARTED`。
- **`retain-embedded-file-panel` (`embedded-file-panel`)** 与 **`sync-skwir-via-rossi` (`settings-sync`)**：
  - 不直接阻塞数据集 A Reader 核心渲染帧耗时，但与 Skwir 入口（NSH-86 链路）及 `app.rs`/`effect.rs`/`rossi.rs` 合入安全性相关（注意 `ResolveSkwirPauseCache` 未合并回归风险）。
- **`backlog/docs/specs/` 关联长期规范**：`motion-tier-system.md`、`reactive-action-glow.md`、`ptilo-reader-auto-save.md`、`venire-design-system-tactile-expressive.md`（验收时需确认 `VenireMotionTier.off` 零 Canvas/Ticker 退化路径无回归）。

---

## 三、现有性能门禁、Filmstrip 与四联图证据目录盘点

### 1. 性能基线目录：`build/perf/rosier-parity/`（共 10 个历史目录）

- 最新诊断目录：`build/perf/rosier-parity/20261230-000220-029816-70f722bd/compare.md`（9/9 后台 1:1 解码诊断，**明确标注 `No window, GPU presentation or screen timing. NSH-87 INCOMPLETE`**）：
  - 原包封面 `9504×6336`：Rosier `1871.8 ms` vs engine `198.042 ms`
  - 原包前 5 页 60 MP 散图：Rosier `614.4–724.7 ms` vs engine `154.909–177.699 ms`
  - 合成变分辨率 AVIF（`1024×768` → `4096×3072` → `1024×768`）：Rosier `16.2 / 145.7 / 11.9 ms` vs engine `21.998 / 33.534 / 5.355 ms`（首张 `1024×768` 引擎慢 `5.798 ms`，待复测）
- **离屏像素保真**：`nsh/migration/handoffs/nsh-87-native-pixel-check.md`（2026-12-30 `PARTIAL`）：横图 `9504×6336`、竖图 `6336×9504` 各 `6,144,000` 像素一致（调试构建离屏 ready `1.919–4.916 s`，无窗口/桌面合成/系统呈现证据）。
- **大包打开夹具**：`nsh/workbench/ext/venire-reader/bench/open_book.py`（1,037 B，生成 30,000 页 / ~1 GiB 合成 CBZ）。
- **上游参考脚本**：`vendor/rossi/vendor/rosier/scripts/bench/` 已存在 `books.py`、`ready.py`、`soak.py`、`test_books.py`、`test_ready.py`；但 `tools/perf/rosier_parity/` 下**尚未移植 macOS 版 `soak.py` 与读屏驱动**。

### 2. Filmstrip 与四联图证据目录：`nsh/migration/screenshots/`

- **Filmstrip（动效帧带）**：
  - 现有 Filmstrip 证据集中在**侧栏 / 瀑布流 / 动效组件**（如 `v29_r241i_hel_nsh1/compare/venire_sidebar_motion_filmstrip.png`、`r225_neon_nsh68_motion/compare/r225_keyframe_filmstrip_0_300ms.png`、`r241i_hel_nsh3_feed_cards/compare/r241i_v2_feed_cards_motion_filmstrip.png`、`r242a_hel_nsh68_motion/`）。
  - **缺失**：**无任何 Reader 主画布翻页 / 缩放 / 局部高清 / 条漫滚动的 Keyframe Filmstrip**。
- **四联图（`*_4panel*.png`）**：
  - 现有与 `reader`/`detail` 相关的四联图均为**详情页壳层**或**阅读器设置页**（如 `nsh70_r240g/parity_detail_{desktop,mobile}_4panel.png`、`nsh94_{r223,r237g,r239b,r242b}/parity/{desktop,mobile}_settings_reader_4panel.png`、`r238d_hel_nsh4_detail/compare/ptilo_detail_real_*_4panel.png`）。
  - **缺失**：**无数据集 A 60 MP 渲染画布、200%/400% 缩放接缝、双页与条漫模式的真实 Flutter/Rosier vs NSH 四联图**。

---

## 四、分阶段验收清单与未达标缺口

### Phase 0 · 前置阻断解除（当前停滞点）
- [ ] **磁盘清理**：将 `/System/Volumes/Data` 可用空间从 `3.9Gi` 提升至足以安全完成 `CARGO_TARGET_DIR=.../nsh/workbench/target` release 构建与大尺寸截图输出。
- [ ] **环境访问恢复**：恢复 Zeron IPC（`127.0.0.1:27654`），并解除受限 shell 对 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 与 `/Applications/Rosier.app` 的 `Operation not permitted`。
- [ ] **合规与路径统一**：拆分 `nsh/workbench/App.tsx`（`711` → `<= 600` 行）；统一 `tools/perf/rosier_parity/reference.py` 的构建目录至 `nsh/workbench/target`（或显式读取 `CARGO_TARGET_DIR`）。
- [ ] **依赖收口**：确认 `NSH-82`~`NSH-86` 逐卡完成并补齐 `force_upscale` 抽屉接线、`local_copy` 开关接线与 `reader-feature-ledger.json` 状态同步。

### Phase 1 · 埋点契约与热路径修复（NSH-84 协同）
- [ ] 将 `nsh/workbench/ext/venire-reader/src/trace.rs` 升级为输出真实宿主 **`"endpoint":"present"`** 与 **`presentMs`**，消除 `latency.py::checked_trace()` 拒收阻塞（AC #1/#4）。
- [ ] 在 `.stages.jsonl` 补充每帧结构化计数（`tile_count`、`draw_calls`、`vertex_bytes`、`bind_group_switches`）。
- [ ] 评估将 `gpu.rs` `draw()` 每帧 `create_buffer_init("Reader quads")` 改为复用缓冲环，并核查 `RING = 3 × 8 MiB` 在 60 MP 局部高清切换时是否触发 `>= 3 ms` 帧预算抖动。
- [ ] 拆解 `nsh/workbench/ext/venire-reader/src/lib.rs`（`1,001` 行）与 `core/venire_state_core/src/domain/rossi_reader_engine.rs`（`1,406` 行）至 `<= 1,000` 行。

### Phase 2 · 数据集 A / B 正式对照与 10 分钟 Soak（AC #1~#4）
- [ ] **机器就绪检查与 A/A 噪声**：完成 macOS `ready.py` 检查，运行 Rosier-vs-Rosier A/A 测出本机 `noise50` / `noise90`。
- [ ] **数据集 A（热缓存判定组 + 冷存储参考组）**：覆盖 NSH-82 §5 全部 14 项操作（含 `book.burst` 30 连按、`actual-size`、`pan.detail`），1 轮预热 + 20 轮 ABAB，满足 `NSH.median <= Rosier.median + max(2ms, noise50)` 与 `NSH.p90 <= Rosier.p90 + max(4ms, noise90)`；记录整场 RSS 峰值、稳态 RSS、CPU 总时间与 Metal GPU 显存峰值。
- [ ] **数据集 B（CBZ/CBR/CB7/PDF 200 页）**：补齐 macOS 读屏交叉校验驱动，验证读屏计时与内部埋点差值 `<= 1 帧 (16.7 ms)` 且 NSH 不慢于 Rosier。
- [ ] **10 分钟持久运行（Soak）**：基于 `vendor/rossi/vendor/rosier/scripts/bench/soak.py` 移植 macOS 版，连续翻页 + 缩放 10 分钟，确认 RSS 无持续增长、帧时间 p99 无劣化。
- [ ] **视觉与动效证据补齐**：通过 Zeron 运行 `nsh test --target macos --offline` 与 `compare_parity.py`，产出数据集 A（1:1 / 200% / 400% / 双页 / 条漫）四联图及 Reader 翻页/缩放 Keyframe Filmstrip，报告写入 `build/perf/rosier-parity/<run>/compare.md`。

### Phase 3 · 回归门禁固化（AC #5）
- [ ] 在根目录 `Taskfile.yml` 接入 `task perf:reader-parity`（缩减版：5 轮/操作；合入主分支前跑完整版 20 轮）。
- [ ] 故意引入一次可控回归提交，演示门禁退出码非零并成功拦截，记录日志后回滚。

---

## 五、本轮改动与未验证说明

- **唯一新增文件**：`nsh/migration/handoffs/20270101-1745_hel-nsh87-to-coordinator_v29-r242k-perf-acceptance-inventory.md`
- **未修改文件**：所有源码、`backlog/tasks/`、`Taskfile.yml`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- **未执行项**：按本轮约束（只读盘点、磁盘仅 `3.9Gi`）严禁执行 Cargo/nsh 构建、`nsh test --target macos --offline` 与新截图采样；无新增原图、四联图、`MAE` 或 `Match(<=12)`，严禁标记 `VERIFIED`。

**唯一标记**: `V29-R242K-HEL-VERIFY-NSH87`
