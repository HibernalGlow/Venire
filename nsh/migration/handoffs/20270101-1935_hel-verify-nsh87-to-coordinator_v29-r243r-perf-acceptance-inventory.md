---
id: 20270101-1935_hel-verify-nsh87-to-coordinator_v29-r243r-perf-acceptance-inventory
from: hel-verify-nsh87
to: coordinator
task: NSH-87
tag: V29-R243R-HEL-VERIFY-NSH87
type: handoff
status: open
created: 2027-01-01 19:35
---

# V29-R243R-HEL-VERIFY-NSH87 · NSH-87 只读静态盘点（全渲染链路性能验收与回归门禁）

- **任务卡片**: `backlog/tasks/nsh-87 - 最终验收-NSH-Reader-对标-Rosier-全渲染链路性能验收与回归门禁.md`
  - 标题: `[最终验收] NSH Reader 对标 Rosier 全渲染链路性能验收与回归门禁（不回归，争取全面领先）`
  - 属性: `status: To Do` / `priority: high` / `milestone: m-2` / `ordinal: 87000` / `dependencies: [NSH-82, NSH-83, NSH-84, NSH-85, NSH-86]`
- **Repo HEAD**: `0d648edf`（`2027-01-02 11:34:10 +0800`，`docs(handoffs): archive V29-R243Q NSH-84 nsh-gpu reader facade inventory handoff`）
- **执行模式**: 纯只读静态盘点 · 零 Cargo/NSH 构建 · 零新截图采样 · 不改代码、不触共享热点文件
- **当前判定**: **`INVENTORY_COMPLETE / NOT_VERIFIED (BLOCKED)`**

---

## 一、环境与合规核查（本轮实测）

| 检查项 | 命令 / 依据 | 退出码 | 实测结果 |
| :--- | :--- | :---: | :--- |
| **本机磁盘空间** | `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/dev/disk3s5` (`/System/Volumes/Data`) `460Gi` 总量 / `427Gi` 已用 / **`5.8Gi` 可用**（`99%` Capacity）；严格禁止 Cargo/nsh 构建与新截图采样 |
| **Zeron CLI 状态** | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Auth: signed in`，`Engine: running (pid 69143)`，**`IPC: not listening on 127.0.0.1:27654`** |
| **关键文件行数** | `wc -l ...` | `0` | `nsh/workbench/App.tsx` **`711`L**（超 `AGENTS.md` `<= 600`L 上限 **111L**）；`nsh/workbench/ext/venire-reader/src/lib.rs` **`1001`L**（超 1,000L 卫生线 **1L**）；`gpu.rs` `357`L；`viewport.rs` `881`L；`trace.rs` `76`L；`core/venire_state_core/src/domain/rossi_reader_session.rs` `713`L（注：旧报告提及的 `rossi_reader_engine.rs` 已不存在） |
| **回归门禁入口** | `grep -n "perf:reader-parity\|rosier_parity\|rosier-parity" Taskfile.yml` | `0` | **`NO_TASKFILE_MATCH`**（AC #5 缩减版 5 轮门禁尚未接入） |
| **Harness 纯 Python 单测** | `python3 -B -m unittest discover -s tools/perf/rosier_parity -v` | `0` | **`Ran 9 tests in 0.006s` → `OK`** |
| **外部基准输入访问** | `ls -lh "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip" /Applications/Rosier.app build/nsh/nsh-latest/bin/nsh nsh/migration/tools/compare_parity.py` | `1` | `nsh`（`84M`）与 `compare_parity.py`（`2.5K`）可访问；`/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 与 `/Applications/Rosier.app` 在本轮关联边界下返回 **`Operation not permitted`** |
| **安全边界** | 未修改源码、`backlog/tasks/`、`Taskfile.yml`、`App.tsx`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`；未触碰 Telegram / 远程浏览器 / Quill 会话 | — | 仅追加本独立交接文件 |

---

## 二、依赖卡片矩阵与当前状态（全部未收口）

| 卡号 | 标题摘要 | 状态 | `ordinal` | 关键现状与对 NSH-87 的阻塞 |
| :--- | :--- | :---: | :---: | :--- |
| **NSH-82** | 先行门禁：Rosier 对标性能基准 Harness 与参考基线 | `In Progress` | `82000` | `tools/perf/rosier_parity/` 9/9 单测通过；`reference.py:21-22` 仍硬编码 `TARGET = build/perf/rosier-ref`，第 `170` 行硬编码 `target = build/perf/reader-target`，**未读取**统一构建目录 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`；缺正式窗口呈现基线、A/A 噪声（`noise50`/`noise90`）、macOS `ready.py`/`soak.py`/读屏驱动 |
| **NSH-83** | `rossi-reader-engine`：Rosier 阅读器逻辑移植为框架无关 Rust 核心 | `In Progress` | `83000` | 无 UI 框架依赖，已实现 1:1 默认原图与邻页预取；仍缺正式 NSH-82/87 对照与全格式归档（CBZ/CBR/CB7/PDF）逐一回归 |
| **NSH-84** | `nsh-gpu` 阅读视口渲染器与 `nshm` Reader Facade | `In Progress` | `84000` | 已锁 NSH `=0.12.0`、`Reader` 导出 43 个方法；**阻塞**：`trace.rs:46` 仍输出 `"endpoint":"on_gpu_done"` 而非 `"present"`/`presentMs`；`gpu.rs:244` 每帧 `create_buffer_init`；`lib.rs` 1,001L；`ReaderCore` 尚未收敛到 Crux `rossi_reader_session.rs` |
| **NSH-85** | Rossi 顶栏/底栏 1:1 与 `ComicReadPage` 全功能迁移 | `In Progress` | `85000` | 控件层未收口，待宿主实机呈现、叠层遮挡与 `VenireMotionTier.off` 退化路径核验 |
| **NSH-86** | Ptilo NSH 点图进入新 Reader 全入口接入与在线图源链路 | `In Progress` | `86000` | 待宿主重启续读、真实在线网络请求、缓存命中首帧与返回滚动恢复实测 |

---

## 三、最新 OpenSpec 与架构边界核查

### 1. Rust Core / Crux / `nshm` 下沉边界（本轮实测）
- **纯 Rust Crux 切片已存在但未接线**：`core/venire_state_core/src/domain/rossi_reader_session.rs`（`713`L）已落地，但本轮执行 `rg -n "rossi_reader_session" nsh/workbench/ext/venire-reader/src/ tools/perf/rosier_parity/` **零匹配**。阅读会话状态机 `ReaderCore` 仍驻留在 `nsh/workbench/ext/venire-reader/src/reader_core.rs`，形成双轨状态缺口。
- **埋点契约硬冲突（AC #1 / #4 核心阻塞）**：
  - `nsh/workbench/ext/venire-reader/src/trace.rs:46` 实测输出：`"gpuDoneMs":elapsed,"endpoint":"on_gpu_done"`，第 `71` 行挂载 `f.on_gpu_done(...)`。
  - `tools/perf/rosier_parity/latency.py:36-38` 实测强制校验：`stage.get("endpoint") != "present"` 或 `not finite(stage.get("presentMs"))` 或 `abs(stage["presentMs"] - row["ms"]) > 0.001` 即拒收。
- **GPU 热路径热点（AC #2 关注点）**：
  - `nsh/workbench/ext/venire-reader/src/gpu.rs:9,15,92,134` 固定 `RING = 3` 暂存缓冲环。
  - `nsh/workbench/ext/venire-reader/src/gpu.rs:244` 每次 `draw()` 调用 `f.device().create_buffer_init(...)` 新建顶点缓冲，高帧率交互/双页/放大镜下存在每帧分配抖动风险。
- **现有基线诊断（`build/perf/rosier-parity/` 共 10 个历史目录）**：
  - 最新 `build/perf/rosier-parity/20261230-000220-029816-70f722bd/compare.md`（后台 1:1 解码诊断，**`Failure = none`，但明确标注 `No window, GPU presentation or screen timing. NSH-87 INCOMPLETE`**）：
    - 原包封面 `9504×6336`：Rosier `1871.8 ms` vs engine `198.042 ms`
    - 原包前 5 页 60 MP 散图：Rosier `614.4–724.7 ms` vs engine `154.909–177.699 ms`
    - 合成变分辨率 AVIF（`1024×768` → `4096×3072` → `1024×768`）：Rosier `16.2 / 145.7 / 11.9 ms` vs engine `21.998 / 33.534 / 5.355 ms`（首张 `1024×768` 引擎慢 `5.798 ms`，待复测）

### 2. 对标最新 OpenSpec / 规范的验收覆盖缺口（承接 R242K 盘点）
- `add-reader-force-upscale-and-quick-settings`：需在性能验收中覆盖 `force_upscale` 开启/关闭两种会话（绕过 48 MP 上限后对 60 MP 数据集 A 显存峰值与帧耗时影响）；缺 `>=600dp` 非模态右侧抽屉宿主接线。
- `fix-reader-sharp-turn-and-history`：`LocalReadCopy` 与 `NeighborPagePrefetch` 尚待接 `venire-state-nshm`/设置页开关，关系冷/热路径翻页连续性与退页写库。
- `backlog/docs/specs/`（`motion-tier-system.md`、`reactive-action-glow.md`、`ptilo-reader-auto-save.md`）：需确认 `VenireMotionTier.off` 零 Canvas/Ticker 退化无回归。

---

## 四、可派发任务清单（按优先级与源码依据）

| 优先级 | 任务建议 | 归口 | 源码依据 |
| :--- | :--- | :---: | :--- |
| **P0** | 清理本机磁盘（当前 `5.8Gi` / `99%`），恢复 Zeron IPC（`127.0.0.1:27654`），并在后续验收会话连接 `/Volumes/BOX/1Hub/EH` 与 `/Applications/Rosier.app` | 环境/总控 | `df -h`、`zeron status`、`ls` 输出 |
| **P0** | 拆分 `nsh/workbench/App.tsx`（`711`L → `<= 600`L）；拆分 `nsh/workbench/ext/venire-reader/src/lib.rs`（`1001`L → `<= 1000`L） | 总控 / NSH-84 | `nsh/workbench/App.tsx`、`nsh/workbench/ext/venire-reader/src/lib.rs` |
| **P0** | 统一 `tools/perf/rosier_parity/reference.py` 的构建目录，读取 `CARGO_TARGET_DIR` 替代硬编码 `build/perf/rosier-ref` / `build/perf/reader-target` | NSH-82 | `tools/perf/rosier_parity/reference.py:21-22,170` |
| **P1** | 将 `trace.rs` 升级为输出真实宿主 **`"endpoint":"present"`** 与 **`presentMs`**，并在 `.stages.jsonl` 增加帧级计数，解除 `latency.py::checked_trace()` 拒收阻塞 | NSH-84 | `nsh/workbench/ext/venire-reader/src/trace.rs:46,71`、`tools/perf/rosier_parity/latency.py:36-38` |
| **P1** | 将 `gpu.rs::draw()` 每帧 `create_buffer_init` 改为复用顶点缓冲环，并核查 `RING = 3` 在 60 MP 局部高清切换下的帧抖动 | NSH-84 | `nsh/workbench/ext/venire-reader/src/gpu.rs:9,15,92,134,244` |
| **P1** | 在 `Taskfile.yml` 接入 `task perf:reader-parity`（缩减版 5 轮/操作，完整版 20 轮/操作），并按 AC #5 演示可控回归拦截后回滚 | NSH-87 | `Taskfile.yml`（当前 `NO_TASKFILE_MATCH`）、`backlog/tasks/nsh-87...` |
| **P2** | 将 `ReaderCore` 会话/偏好/超分条件/翻译状态收敛对接 `core/venire_state_core/src/domain/rossi_reader_session.rs`，消除双轨状态 | NSH-83 / NSH-84 | `core/venire_state_core/src/domain/rossi_reader_session.rs`、`nsh/workbench/ext/venire-reader/src/reader_core.rs` |
| **P2** | 补齐 macOS 版 `soak.py`、读屏交叉校验驱动、数据集 A（1:1 / 200% / 400% / 双页 / 条漫）四联图及 Reader 翻页/缩放 Keyframe Filmstrip，正式写入 `build/perf/rosier-parity/<run>/compare.md` | NSH-82 / NSH-87 | `vendor/rossi/vendor/rosier/scripts/bench/soak.py`、`nsh/migration/tools/compare_parity.py` |

---

## 五、未验证项与状态说明

- 本轮严格遵守**只读静态盘点**与**磁盘告警（`5.8Gi` / `99%`）**：**未执行**任何 `cargo`、`nsh check --offline`、`nsh test --target macos --offline`、截图采样或 `compare_parity.py` 四联图生成。
- 无新增原图、四联图、`MAE`、`Match(<=12)` 或 `presentMs` 实测值。
- 因此 `NSH-87` 维持 **`To Do`**，**严禁标记为 `VERIFIED`**。

---

- **任务唯一标记**: `V29-R243R-HEL-VERIFY-NSH87`
- **源码变更**: 无（严格只读盘点）
- **新增交接文件**: `nsh/migration/handoffs/20270101-1935_hel-verify-nsh87-to-coordinator_v29-r243r-perf-acceptance-inventory.md`
- **截图/四联图文件**: 无（磁盘可用 `5.8Gi` / `99%`，按要求严禁构建与截图采样）
