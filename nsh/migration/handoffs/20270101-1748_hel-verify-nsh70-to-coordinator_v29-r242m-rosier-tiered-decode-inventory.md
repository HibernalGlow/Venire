---
id: 20270101-1748_hel-verify-nsh70-to-coordinator_v29-r242m-rosier-tiered-decode-inventory
from: hel-verify-nsh70
to: coordinator
task: NSH-70
tag: V29-R242M-HEL-VERIFY-NSH70
type: handoff
status: open
created: 2027-01-01 17:48
---

# V29-R242M-HEL-VERIFY-NSH70 · NSH-70 只读架构盘点（Rosier 分级高清解码与分层合成）

- **任务卡片**: `backlog/tasks/nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md`（轨道 A，P0，`dependencies: [NSH-61, NSH-69]`，**注：与同号轨道 B 任务卡 `nsh-70 - 采纳-NSH-原生能力替代手搓层-...` 存在 ID 碰撞**）
- **Repo HEAD**: `3f663d3f docs(handoffs): archive V29-R242I git commit handoff report`
- **执行模式**: 纯只读架构盘点 · 零 Cargo/nsh 构建 · 零截图采样 · 不改源码、不触共享热点文件
- **当前判定**: **`INVENTORY_COMPLETE / NOT_VERIFIED (READ-ONLY)`**

---

## 一、环境与合规实测

| 检查项 | 命令 / 依据 | 退出码 | 实测结果 |
| :--- | :--- | :---: | :--- |
| **磁盘空间** | `df -h /` | `0` | `/dev/disk3s1s1` `460Gi` 总量 / `13Gi` 已用 / **`4.4Gi` 可用**（Capacity `75%`）；严禁 Cargo/nsh 构建或截图采样 |
| **Zeron CLI** | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Auth: signed in`，`Engine: running (pid 69143)`，**`IPC: not listening on 127.0.0.1:27654`** |
| **App.tsx 行数** | `wc -l nsh/workbench/App.tsx` | `0` | **`711` 行**（超出 `AGENTS.md` `<= 600` 行上限 **111 行**） |
| **venire-reader 最大文件** | `wc -l nsh/workbench/ext/venire-reader/src/*.rs` | `0` | `lib.rs` **`1,001` 行**（略超 1,000 行卫生线）；`archive_frames.rs` `882`L、`viewport.rs` `881`L、`reader_core.rs` `807`L、`math_core.rs` `734`L |
| **重复任务卡 ID** | `find_by_name *70*` in `backlog/tasks/` | — | 存在两张 `id: NSH-70`：轨道 A（本卡，2026-12-28）与轨道 B（原生原语替代，2026-12-29，建议按 `r77` 方案重编号为 `NSH-77`） |

---

## 二、路线演进与 `NSH-70` → `NSH-83..87` 逐项映射（补齐 `r143` 缺口）

依据 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md`（2026-12-29 路线决策 + 2026-12-30 用户确认默认 1:1 原像素约束）：

- **默认 1:1 原像素优先**：首次打开和重置均按 `Fit::Original` 显示（1 源像素 = 1 物理像素），保留全部图像，超出视口可平移至四角，禁止默认裁边、放大小图或以低清占位报 `ready`。
- **渲染器路线已切换**：原 `NSH-70` 的纯 TSX 多层 `<Image>` 主画面路线已**废止**，改为 **Rust `nsh-gpu` 视口（`gpuView("venire-reader/viewport")`）+ TSX Rossi 顶栏/底栏**。

| 原 `NSH-70` 条款 | 当前状态 | 精确归口子卡与 AC | 说明 |
| :--- | :---: | :--- | :--- |
| **Desc #1 / AC #1**：分级高清解码（`WHOLE_MAX` 8K、归一化局部裁剪 `resize::cut`、`detail_busy` + `detail_again` 合并、可选 `crisp.rs`） | **已迁移并演进** | **`NSH-83` AC #1/#2/#3** | `rossi-reader-engine` 已落地；默认 1:1 模式保留完整原图，显式适配/条漫超 8K 才启用分级与局部裁剪 |
| **Desc #2 / AC #2**：声明式多层 `<Image>` 主画面、禁用 `<Canvas>` 承载主图 | **已废止** | 由 `NSH-84` 决策取代 | 主画面改由 Rust `nsh-gpu`（`wgpu`）直接合成；辅助 HUD/标注仍留在 TSX 层 |
| **Desc #3 / AC #3**：纹理图集边缘防串色与 `200%–400%` 缩放无色边/卡顿 | **已并入** | **`NSH-84` AC #3**、`NSH-87` AC #1/#2 | `gpu.rs::Layer::new` 已实现 bilinear gutter 防串色；**缺桌面与 Android 真机截图证据** |
| **Desc #4**：AVIF/JXL 走 `wulfperl` 的 `dav1d` + `jxl-rs-mt`，不移植 `libmpv` | **边界延续** | **`NSH-83` AC #1/#4** | `cargo tree -p rossi-reader-engine` 已确认无 `gpui`/`nsh-core`/`frb`/`libmpv`；VideoToolbox AV1 硬解探测失败（`-12910`）暂不采用 |
| **AC #4**：`nsh check --offline` 与 Rust/TSX 契约测试通过 | **并入验收门禁** | **`NSH-84` AC #6**、`NSH-87` AC #5 | `Nsh70AReaderOriginalContract.test.ts`（4 条纯契约）保留作为回归基线 |

---

## 三、分层架构只读盘点

### 1. 原版 Rosier 源码对照（只读参考）

- **完整参考子模块**：`vendor/rossi/vendor/rosier/src/`（115 项，**`v0.23.0` / `8ff696f9`**）：
  - `pane.rs:1562`：`pub const WHOLE_MAX: u32 = 8192;`（整图解码封顶上限）。
  - `viewer.rs:611, 648, 947`：按视口与缩放计算 `need` 并受 `WHOLE_MAX` 约束；`viewer.rs:864-907`：`detail_busy` + `detail_again` 合并连续拖拽/缩放局部高清请求。
  - `resize.rs:81`：`pub fn cut(b: &Bgra, n: [f32; 4], size: (u32, u32), nearest: bool) -> Result<Bgra>`（归一化视口局部裁剪）。
  - `viewer/crisp.rs:159`：小图锐化放大校验 `1..=WHOLE_MAX`（附 256 MB 预算与原子取消）。
  - `ui_split.rs:1038, 1333`：`pane_layers(&self, ix: usize, w: f32, h: f32) -> (Vec<Layer>, bool)`（底图/旧帧 -> 当前页 -> 局部高清覆盖层）。
  - `ui.rs:102-110`：GPU 纹理图集边缘防串色公式 `pad = (shown / (2.0 * (n - 1.0))).ceil().max(1.0)` + `overflow_hidden` 裁边。
- **独立快照目录**：`/Users/glow/Documents/Rossi-ROSIER-20261227/rosier/src/` 仅含 5 个文件（`decoder.rs`、`pixels.rs`、`strip.rs`、`turbo.rs`、`solid/`），不包含 `viewer.rs` / `ui.rs` / `pane.rs`。后续核验应以 `vendor/rossi/vendor/rosier/src/` 为准。

### 2. `nsh-gpu` 渲染器与纹理/GPU 边界现状

**主路径（`nsh/workbench/ext/venire-reader/src/`）**：
- **`gpu.rs`（357L）**：
  - 使用 `nsh_gpu::{GpuFrame, wgpu::*}` 自建 `RenderPipeline`（`ALPHA_BLENDING`）+ `Sampler`（`mag_filter: Nearest`, `min_filter: Linear`）。
  - **分块上传与暂存环**：`RING = 3`、`BYTES = 8 MiB`（共 24 MiB 暂存缓冲环）；`upload_frame()` 设单帧 `3 ms` 软预算，逐块 `copy_buffer_to_texture` 上传，避免 60 MP 单帧阻塞。
  - **防串色接缝**：`Layer::new()` 调用 `rossi_reader_engine::layout::anti_bleed_pad`，按 `stride = limit - 2 * pad` 切块，每块纹理包含 `pad` 像素邻接边，顶点 quad 仅覆盖内部区间，配合 `uv` 内缩，消除跨块双线性采样接缝。
  - **待优化热点**：`draw()` 每帧调用 `create_buffer_init("Reader quads")` 创建新顶点缓冲；在 60 MP 多分块/双页/放大镜高频交互下建议改为复用缓冲环。
- **`viewport.rs`（881L）**：
  - 实现 `nsh_gpu::GpuRenderer`，通过 `set_animated_number` 接收 `panX`/`panY`/`scrollY`/`pinch`/`loupe*`/`transitionMs` 等动画值（设计为热路径零 JS）。
  - 单/双页模式强制保持 `Fit::Original` 完整原图纹理，仅改投影矩形（平移乘 `scale` 取整并夹紧到图像边缘）；条漫纵向模式在 `source.0.max(source.1) > 8192 && r.width.max(r.height) > 8192.` 时计算归一化 `v.visible` 触发局部裁剪。
  - 缓存预算（`evict()`）：桌面 `384 MiB`、Android `96 MiB`；收到 `Command::Pressure` 时清至 `0` 并清理待传队列与超分轨道。
  - **双端路径差异**：`image_viewport.rs`（265L）为 GPUI 宿主（不挂载 `GpuRenderer`）提供的同步投影；`archive_tiles.rs`（132L）为 GPUI 图集预切 `1024×1024` BGRA 图块（仅在 `rgba.len() > AHEAD_BYTES || w.max(h) > 8192` 时分块）。
- **`trace.rs`（74L）**：
  - **已知阻塞**：硬编码 `"endpoint":"on_gpu_done"`，不输出 `"endpoint":"present"` 与 `presentMs`，导致 `tools/perf/rosier_parity/latency.py::checked_trace()` 拒收（阻塞 NSH-87 AC #1/#4）。
- **`pipeline.rs`（548L）**：
  - 每阅读器单条可取消超分推理通道（`AtomicBool` 停止标志 + `sync_channel(1)` 背压），48 MP 输出上限（`MAX_UPSCALE_OUTPUT_PIXELS`），缓存预算低内存 `64 MiB` / 常规 `192 MiB`、最多 6 页，流式写临时 PNG（256 KiB 分块检查取消）。
- **`nsh-platform-gpui` 现状**：`/Users/glow/Base/Code/Freya/Wulfperl/embed/vendor/nsh-platform-gpui/src/` 下 `image.rs`（93 KiB）与 `image/turn.rs` 为 GPUI 后端既有管线，与 `nsh-gpu`（AppKit/Android `gpuView`）解耦。

### 3. Rust Core 下沉点与 TSX 职责边界

- **已下沉**：
  - `vendor/rossi/rust/reader_engine/`（`rossi-reader-engine`）承担解码、裁剪、布局、跨页规划、预取调度与 `anti_bleed_pad`。
  - `nsh/workbench/ext/venire-reader/src/reader_core.rs`（807L）承接命令、加载态、排序、翻页与设置投影，向 `core/venire_state_core` 同步。
- **尚未完全收口**：
  - `nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.ts`（28.7 KiB）仍保留一整套纯 TS 分级裁剪/防串色/多层 `<Image>` 规划器及其单测（与 Rust 侧 `rossi-reader-engine` 重复）；应按 `NSH-83` 边界要求收敛为薄类型/适配层或标记仅用于无 GPU 降级路径。
  - `nsh/workbench/ext/venire-reader/src/lib.rs`（1,001L）略超 1,000 行卫生线。

---

## 四、可执行的分阶段任务与依赖

| 阶段 | 任务项 | 依赖 / 归口 | 风险与关键产出 |
| :--- | :--- | :--- | :--- |
| **Phase 0（前置解除）** | 清理本机磁盘（当前仅 `4.4Gi` 可用）；恢复 Zeron IPC（`127.0.0.1:27654`）；拆分 `App.tsx`（`711 -> <=600`L）；按 `r77` 方案消解双 `NSH-70` 重号并正式回写轨道 A 状态为 `Superseded (Merged into NSH-83..87)` | 总控 | 磁盘未释放前禁止 Cargo/nsh 构建与截图 |
| **Phase 1（埋点与热路径加固）** | ① `trace.rs` 补齐真实宿主 `"endpoint":"present"` 与 `presentMs`；② `gpu.rs::draw()` 顶点缓冲改为复用缓冲环，核查 `RING=3×8MiB` 在 60 MP 局部高清切换下的帧抖动；③ 拆分 `venire-reader/src/lib.rs`（`1,001`L）至 `<=1,000`L | `NSH-84` | 消除 `NSH-82`/`NSH-87` 验收拒收阻塞 |
| **Phase 2（TS 边界收敛）** | 将 `rossi_tile_crop_planner.ts` 中与 `rossi-reader-engine` 重复的调度/裁剪计算收敛为薄适配与类型定义（明确仅降级路径调用）；保留 `Nsh70AReaderOriginalContract.test.ts`（4 条 1:1 契约基线） | `NSH-83`、`NSH-85` | 避免 TSX 与 Rust 双重实现漂移 |
| **Phase 3（真机防串色与性能闭环）** | 在 `nsh/workbench` 经 Zeron 跑 `nsh test --target macos --offline`；采集 **桌面 `1920×1209` + Android `585×1209`** 在 `100% / 200% / 400%` 下的真实渲染图与 `compare_parity.py` 四联图，记录 `MAE` / `Match(<=12)`；跑 `NSH-82`/`NSH-87` 数据集 A/B 与 10 分钟 Soak | `NSH-84`、`NSH-87` | 缺真实截图与 `presentMs` 前禁止标 `VERIFIED` |

---

## 五、本轮变更与未验证说明

- **唯一新增文件**: `nsh/migration/handoffs/20270101-1748_hel-verify-nsh70-to-coordinator_v29-r242m-rosier-tiered-decode-inventory.md`
- **未修改文件**: 所有源码、`backlog/tasks/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`。
- **未执行项（严格遵循本轮只读约束与磁盘告警）**: 未执行任何 Cargo/nsh 构建、`nsh test --target macos --offline` 或截图采样；无新增原图、四联图、`MAE` 或 `Match(<=12)` 实测值。

**唯一标记**: `V29-R242M-HEL-VERIFY-NSH70`
