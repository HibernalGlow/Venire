---
id: 20270101-1045_hel-nsh87-to-coordinator_v29-r239f-perf-acceptance-audit
from: hel-nsh87
to: coordinator
task: NSH-87
tag: V29-R239F-HEL-NSH-87
type: handoff
status: open
created: 2027-01-01 10:45
---

## 摘要

完成 `[V29-R239F-HEL-NSH-87]`（**NSH-87**：`[最终验收] NSH Reader 对标 Rosier 全渲染链路性能验收与回归门禁（不回归，争取全面领先）`，`ordinal: 87000`，`milestone: m-2`，`priority: high`，`status: To Do`）的**只读渲染链路对标盘点、门禁配置核对与独立验收清单**。

**本轮结论：`NOT VERIFIED`（`BLOCKED`）**。
不修改任何源码、`backlog/tasks/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`；未重启应用、未打开新标签、未触碰 Telegram / 远程浏览器 / Quill 会话。

> **新增合规告警（相比 2026-12-31 R237I 盘点）**：`nsh/workbench/App.tsx` 当前为 **`693` 行**（此前 R237I 为 `555` 行），已**超出 `AGENTS.md` `App.tsx <= 600` 行约束**（超出 93 行），需由 `coordinator` 安排拆分。

## 一、NSH Reader 与 Rosier 渲染链路差异（只读源码盘点）

| 链路环节 | NSH Reader（`nsh/workbench/ext/venire-reader/src/`） | Rosier 参考（`/Users/glow/Documents/Rossi-ROSIER-20261227/rosier/src/`） | 关键差异与性能/观测影响 |
| :--- | :--- | :--- | :--- |
| **竖向长条模型** | `viewport.rs` 使用 `rossi_reader_engine::layout::Column`（固定间距 `8. * scale`，`visible(scroll, screen.height, 0.)`）；双页/单页直接用 `Layout::spread` | `strip.rs` 使用 `Pos { top, offset }` + `GAP = 6.0`、`GUESS = 1.42`、`BEHIND = 1`、`AHEAD = 2`、`column(w, h) = w.min(h * 0.75)` 与 `rescale()` 中心锚点保持 | 预读窗口策略与列宽上限不同；NSH `plan()` 的竖向视口直接传 `overdraw = 0.`，且大尺寸（`>8192`）时按 `visible_in(screen)` 裁剪局部高清区域 |
| **纹理切片与防渗色** | `gpu.rs` `Layer::new` 按设备 `max_texture_dimension_2d` 切分 tile，`pad = anti_bleed_pad(...)`，每 tile 独立创建 `Rgba8Unorm`/`Rgba8UnormSrgb` `Texture` + `BindGroup` | 参考 `viewer` 管线按全分辨率与 tile 双路径输出（`reference.py` 解析 `viewer WxH in ... ms, tile TWxTH in ... ms`） | NSH 对超限大图保持 1:1 邻接纹素（`over_device_limit_keeps_adjacent_texels_at_one_to_one` 已覆盖）；但每个 tile 单独 `create_texture` + `create_bind_group` |
| **GPU 上传缓冲与预算** | `gpu.rs` 固定 **`RING = 3` 个 `8 MiB`（共 `24 MiB`）** staging buffer（`BYTES = 8 * 1024 * 1024`）；`upload_frame()` 单帧最多写 3 槽，累计 `>= 3 ms` 主动让出至下一帧；`draw()` 每帧动态 `create_buffer_init("Reader quads")` | 无 NSH staging ring 限制，由 GPUI / 宿主管理上传 | `upload_frame` 的 3 ms 阈值仅在单次 transfer **完成后**检查，不能保证单次 8 MiB 上传耗时 `< 3 ms`；`draw()` 每帧分配新 vertex buffer（热路径分配点） |
| **缓存与淘汰预算** | `viewport.rs` `evict()`：非 Android **`384 MiB`**、Android `96 MiB`、内存压力 `0`；`pipeline.rs` 超分 `Cache` 预算：常规 `192 MiB` / 低内存 `64 MiB`（最多 6 条），磁盘投影后释放 RGBA | 由 Rosier 自身缓存策略管理 | 需在 Dataset A 40 张 60 MP 连续翻页与 10 分钟 soak 中实测峰值 RSS 与 Metal GPU VRAM 对比 |
| **帧调度与绘制节点数** | `viewport.rs` `draw()` 中每个可见 tile 生成 **6 个顶点（2 三角形 × 20B = 120B）**，按 `(scissor_rect, bind_group)` 逐 tile 独立 `pass.draw()`；双页 + 放大镜（loupe）叠加时同帧节点线性增加 | 由 GPUI `ui_split` 绘制 | 无合批（逐 tile 切 `bind_group` + `scissor_rect`）；双页过渡 `alpha < 1` 时同时绘制 `previous` 与 `current` |
| **解码异常隔离** | `pipeline.rs` 使用 `std::panic::catch_unwind` 包裹超分任务 | `decoder.rs` 提供线程级 `GUARDED` + 全局 `Once` panic hook（仅抑制受守卫解码线程的重复栈输出） | 语义接近，但 `decoder.rs` 额外处理了非字符串 panic payload 与日志单行转义 |
| **性能埋点终点口径** | `trace.rs` 写入 `{"seq","input","ms","t"}` 及 `.stages.jsonl` 中的 `engineUs` / `archiveReadUs` / `decodeUs` / `resizeUs` / `uploadUs` / `gpuDoneMs`，**硬编码 `"endpoint":"on_gpu_done"`**（基于 `f.on_gpu_done` 回调） | `tools/perf/rosier_parity/latency.py` `checked_trace()` **强制要求 `"endpoint":"present"` 与 `presentMs`**（且 `abs(presentMs - ms) <= 0.001`），直接拒收 `on_gpu_done` | **核心阻断点**：当前无法通过 `checked_trace` 契约校验 |

## 二、既有基准、门禁与依赖核对

### 1. 依赖任务状态（`backlog/tasks/nsh-8[2-6]*.md`）

| 卡号 | 状态 | 与 NSH-87 关联 |
| :--- | :---: | :--- |
| `NSH-82` | `In Progress` | Rosier 对标性能基准 Harness 与参考基线、A/A 噪声 |
| `NSH-83` | `In Progress` | `rossi-reader-engine` 核心移植 |
| `NSH-84` | `In Progress`（`@astra-84`） | `nsh-gpu` 视口渲染器、分块上传与全链路埋点（仍缺 `presentMs`） |
| `NSH-85` | `In Progress`（`@Astra-85`） | Rossi 顶栏/底栏与 ComicReadPage 控件层 |
| `NSH-86` | `In Progress` | Ptilo NSH 全入口接入与在线图源链路 |

### 2. 基准与门禁配置核对

- **`tools/perf/rosier_parity/`**：单元测试 **`9/9 OK`**（0.018s）。
- **`reference.py` 目标目录未统一**：仍硬编码 `TARGET = PERF / "rosier-ref"` 与 `target = PERF / "reader-target"`，未读取 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。
- **`Taskfile.yml`**：检索 `perf:reader-parity|rosier_parity|rosier-parity` **无匹配项**；`nsh/Taskfile.yml` 不存在。AC #5 要求的缩减版门禁（5 轮/操作）尚未接入。
- **既有基线产物**（`build/perf/rosier-parity/` 共 10 个目录）：最新 `20261230-000220-029816-70f722bd/compare.md` 为 9/9 后台 1:1 解码诊断（封面 `1871.8 ms` vs `198.042 ms`；5 页 60 MP 散图 `614.4–724.7 ms` vs `154.909–177.699 ms`；合成变分辨率 AVIF `16.2/145.7/11.9 ms` vs `21.998/33.534/5.355 ms`），报告明确标注 `No window, GPU presentation or screen timing. NSH-87 INCOMPLETE`。
- **离屏像素检查**（`nsh/migration/handoffs/nsh-87-native-pixel-check.md`）：2026-12-30 `PARTIAL`，横/竖图各 `6,144,000` 像素一致，但不覆盖桌面合成与系统呈现。
- **新增 CPU-only 基准脚本**：`nsh/workbench/ext/venire-reader/bench/open_book.py`（生成 30,000 页 / ~1 GiB `first_visible_page_latency` 合成 CBZ，配合 `READER_OPEN_FIXTURE=1`）。

## 三、可复现的无界面基准项与缺口

| 观测维度 | 现有可复现无界面项 | 当前缺口 |
| :--- | :--- | :--- |
| **节点数 / Draw calls / 顶点缓冲** | 可通过 `gpu.rs` 静态核算与 `tests.rs` 离屏用例（`gpu_tiles_and_detail_match_exact_pixels`、`over_device_limit_keeps_adjacent_texels_at_one_to_one`）观测 tile 数量与每 tile 6 顶点（120 B） | 缺少运行时结构化计数埋点（每帧 `draw_calls`、`tile_count`、`vertex_bytes`、`bind_group_switches` 尚未写入 `.stages.jsonl`） |
| **分配次数 / Staging 与缓存预算** | `gpu.rs` 静态常量 `RING=3 × 8 MiB = 24 MiB`；`viewport.rs` 预算 `384 MiB`（Android `96 MiB`）；`pipeline.rs` `cache_tests` 验证 RGBA 释放与文件租约回收 | `draw()` 每帧 `create_buffer_init("Reader quads")` 尚未复用环缓冲；缺少全局/每帧堆分配计数（如 `dhat`/自定义 allocator 统计）与 Metal GPU VRAM 采样 |
| **帧耗时 / 分段耗时观测** | `trace.rs` 已输出 `engineUs` / `archiveReadUs` / `decodeUs` / `resizeUs` / `uploadUs` / `gpuDoneMs`；`tools/perf/rosier_parity/reference.py` 可复现后台 1:1 解码对比；`bench/open_book.py` 可生成 30k 页打开夹具 | 缺少宿主真实 **`endpoint="present"` / `presentMs`** 呈现时间戳；缺少 10 分钟 `soak.py` 连续翻页+缩放脚本；缺少 `book.burst`（30 连按）与数据集 B 读屏交叉校验 |
| **回归门禁与报告自动化** | `latency.py` `compare_latency` 已实现 NSH-82 §6 门禁判定公式（`median <= ref + max(2ms, noise50)`、`p90 <= ref + max(4ms, noise90)`），支持 `rounds=5` 与 `20` | `Taskfile.yml` 未接入 `task perf:reader-parity`；无故意回归拦截演示记录 |

## 四、本轮实测命令与证据

- **Repo HEAD**：`27d141b68ce3e998f53424c05950fb562fe3ca01`
- **构建目标约定**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`（本轮为只读验收盘点，未触发 Cargo 重编以免与在跑任务争用 target 锁）

| 命令 | 退出码 | 输出摘要 |
| :--- | :---: | :--- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `python3 -B -m unittest discover -s tools/perf/rosier_parity -v` | `0` | `Ran 9 tests in 0.018s` → `OK` |
| `wc -l nsh/workbench/App.tsx` | `0` | **`693 nsh/workbench/App.tsx`**（超出 `AGENTS.md` `<= 600` 行上限 93 行） |
| `grep -n "perf:reader-parity\|rosier_parity\|rosier-parity" Taskfile.yml` | `0`（`\|\| echo`） | `NO_TASKFILE_MATCH`（门禁未接入） |
| `git rev-parse HEAD` | `0` | `27d141b68ce3e998f53424c05950fb562fe3ca01` |
| `ls -lh "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip" /Applications/Rosier.app build/nsh/nsh-latest/bin/nsh nsh/migration/tools/compare_parity.py` | `0`（`\|\| true`） | `nsh`（84M）与 `compare_parity.py`（2.5K）存在；`/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 与 `/Applications/Rosier.app` 返回 `Operation not permitted` |
| `for f in backlog/tasks/nsh-8[2-6]*.md; do head -n 12 "$f"; done` | `0` | `NSH-82`~`NSH-86` 全部为 `status: In Progress` |

- **截图与四联图（`compare_parity.py`）**：本轮未执行（只读盘点、前置 `NSH-82~86` 未完成、Zeron IPC 未监听 `127.0.0.1:27654`、且不重启应用/不抢占桌面焦点），无新增原图、四联图、`MAE` 或 `Match(<=12)`。
- **`nsh test --target macos --offline`**：本轮未执行（同上）。

## 五、阻塞项与可执行验收清单

### 阻塞项
1. **前置依赖未收口**：`NSH-82`~`NSH-86` 均为 `In Progress`，0 项 `VERIFIED`。
2. **呈现终点埋点缺失**：`trace.rs` 仍输出 `endpoint="on_gpu_done"`，不满足 `latency.checked_trace` 的 `endpoint="present"` + `presentMs` 约束。
3. **回归门禁未接入**：`Taskfile.yml` 缺少 `perf:reader-parity`（缩减 5 轮/操作）。
4. **构建目录未统一**：`tools/perf/rosier_parity/reference.py` 仍指向 `build/perf/rosier-ref` 与 `build/perf/reader-target`。
5. **环境访问受限**：Zeron IPC 未监听 `127.0.0.1:27654`；当前受限 shell 对 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip` 与 `/Applications/Rosier.app` 返回 `Operation not permitted`。
6. **热点文件行数越界**：`nsh/workbench/App.tsx` 当前 `693` 行（超出 `<= 600` 行上限）。

### 解除阻塞后的验收步骤
- [ ] **1.** 恢复 Zeron IPC（`127.0.0.1:27654`）与数据集 A / `Rosier.app` 访问权限；统一 `reference.py` 构建目录至 `nsh/workbench/target`。
- [ ] **2.** 拆分 `nsh/workbench/App.tsx` 至 `<= 600` 行。
- [ ] **3.** `NSH-84` 补齐宿主 `endpoint="present"` / `presentMs` 以及每帧 `tile_count` / `draw_calls` / `vertex_bytes` 观测字段；评估将 `gpu.rs` `draw()` 每帧 vertex buffer 改为复用。
- [ ] **4.** 确认 `NSH-82`~`NSH-86` 收口后，执行数据集 A（14 项操作 × 20 轮 ABAB + A/A 噪声 + RSS/CPU/Metal VRAM）、数据集 B（读屏交叉校验 `<= 16.7 ms`）与 10 分钟 soak，报告写入 `build/perf/rosier-parity/<run>/compare.md`。
- [ ] **5.** 在 `Taskfile.yml` 接入 `task perf:reader-parity`（5 轮/操作），演示一次人为回归拦截（退出码非零）并回滚。
- [ ] **6.** 通过 Zeron 执行 `nsh test --target macos --offline` 与 `compare_parity.py` 四联图对比，满足全部 AC 后方可标为 `VERIFIED`。

## 涉及改动文件

- 新增独立交接文件：`nsh/migration/handoffs/20270101-1045_hel-nsh87-to-coordinator_v29-r239f-perf-acceptance-audit.md`
- 未修改任何源码、`backlog/tasks/` 或共享热点文件。
