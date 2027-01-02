# NSH-84 只读架构盘点：nsh-gpu 阅读视口渲染器与 nshm Reader Facade

- **任务标记**: `[V29-R242N-HEL-VERIFY-NSH84]`
- **盘点模式**: 只读（不改代码、不触共享热点文件、严禁 Cargo/nsh 构建与截图采样）
- **生成时间**: `2027-01-01T17:47:01-08:00`
- **工作目录**: `/Users/glow/Base/Code/Freya/Venire`

## 1. 环境与磁盘门禁状态

- `df -h / /System/Volumes/Data`: 根卷与数据卷可用空间均为 **`4.2Gi`**（`/System/Volumes/Data` 已用 `427Gi / 460Gi`，容量 `100%`）。按任务要求未执行任何 `cargo`、`nsh test`、`compare_parity.py` 或截图采样。
- `/Users/glow/.local/zeron-cli/zeron status`: `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`（exit code `0`）。
- 未触碰 Telegram、远程浏览器或 Quill 会话；未改动任何源码、OpenSpec 或共享账本。

## 2. Backlog 任务与依赖核对（NSH-84 / NSH-70 / NSH-83）

| 卡片 | 路径 | 状态 / 优先级 | Ordinal | 依赖 | 关键发现 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **NSH-84** | `backlog/tasks/nsh-84 - nsh-gpu-阅读视口渲染器与-nshm-Reader-Facade.md` | `In Progress` / `high` | `84000` | `NSH-82`, `NSH-83` | AC `0/6`；已落地 `nsh/workbench/ext/venire-reader`，但 G1 双端实机呈现、G2 零 JS 手势证据、G3 数据集 A 卡顿/截图、系统内存警告接入与 Crux 同步仍未闭环 |
| **NSH-83** | `backlog/tasks/nsh-83 - rossi-reader-engine-Rosier-阅读器逻辑移植为框架无关-Rust-核心.md` | `In Progress` / `high` | `83000` | `NSH-82` | 实际 crate 路径 `vendor/rossi/rust/reader_engine`；`venire-reader/Cargo.toml` 刻意绕开 `core/rossi_rust` 软链（否则 `rosier_backend/build.rs` 会解析到错误的 `core/vendor/rosier`） |
| **NSH-70 (Reader)** | `backlog/tasks/nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md` | `To Do` / `high` | — | `NSH-61`, `NSH-69` | 2026-12-29 路线更新已将纯 TSX / 多层 `<Image>` 主画面方案取代为 `nsh-gpu` 视口（NSH-81..87），保留分级解码、8K 裁剪与纹理防串色目标 |
| **NSH-70 (原生能力重号)** | `backlog/tasks/nsh-70 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md` | `To Do` / `high` | — | `NSH-36`, `NSH-69` | **ID 撞号**：两张卡共用 `id: NSH-70`，建议由总控重编号消歧 |

## 3. 现有 Metal / GPUI 视口渲染边界

- **主路径（`nsh-gpu` / wgpu，`nsh/workbench/ext/venire-reader`）**:
  - `Cargo.toml` 已锁定 `nsh-core = "=0.12.0"`、`nsh-gpu = "=0.12.0"`、`nsh-platform-macos = "=0.12.0"`（`default = ["appkit-media"]`）。
  - `src/lib.rs` 通过 `#[native_module("venire-reader")]` 注册 `registry.gpu_renderer("venire-reader/viewport", viewport::Viewport::default)`。
  - `src/viewport.rs` 实现 `GpuRenderer`，后台线程在 `src/session.rs` 中执行打开、排序、解码与预取，经 `GpuWaker` 唤醒渲染线程。
- **GPUI 宿主降级边界（`image-viewport`）**:
  - `nsh/hosts/desktop-gpui/README.md` 与 `venire-reader/Cargo.toml` 注释明确指出：GPUI 后端目前跳过 `MountItem::GpuView` 挂载。
  - `src/image_viewport.rs`（`#[cfg(feature = "image-viewport")]`）提供基于同一 `ReaderCore` 的同步投影，复用相同的 `source_index`、`order`、`matched_indices` 与 `layout::spread` 语义，交由 NSH `<Image>` 渲染。
- **独立 Rossi Metal 呈现器（`vendor/rossi/rust/gpu_present`）**:
  - `src/mac_presenter.rs` 面向 Flutter：wgpu 完成视口缩放后**同步回读** BGRA，写入 `IOSurface` 支撑的 `CVPixelBuffer` 交给 Flutter 合成。
  - **边界结论**：该路径不与 `nsh-gpu` 共享 `MTLTexture` 或零拷贝纹理句柄，两者是独立的呈现适配器。

## 4. 纹理复用、分块上传与零拷贝句柄

- **暂存缓冲环与分块上传（`src/gpu.rs`）**:
  - 固定 `RING = 3` 个 `8 MiB` staging buffer（`BufferUsages::COPY_SRC | COPY_DST`），`upload_frame` 单帧上传时间预算上限 `3ms`，按 `COPY_BYTES_PER_ROW_ALIGNMENT` 对齐行距。
  - 超过设备 `max_texture_dimension_2d` 时按 `anti_bleed_pad(w, w).max(anti_bleed_pad(h, h))` 计算邻接像素 gutter（`stride = limit - 2 * pad`），每个 quad 仅采样内部区域以防止双线性接缝串色。
  - 纹理格式跟随 swapchain（`Rgba8UnormSrgb` / `Rgba8Unorm`）；当前 `sampler` 为 `mag_filter: Nearest`、`min_filter: Linear`。
- **纹理缓存与内存预算（`src/viewport.rs`、`src/sr_gpu.rs`）**:
  - 主轨缓存预算：桌面 `384 MiB`、Android `96 MiB`、`Command::Pressure` 时 `0`（LRU 驱逐跳过当前帧 `c.used == self.frame`）。
  - 单/双页模式在 `Viewport::plan` 中统一将解码请求规范化为 `Fit::Original` / `zoom = 1.`，缩放/平移/适配切换直接复用已上传原图纹理，避免反复重解码上传。
  - 手势移动窗口（`gesture_until = now + 75ms`）内只重投影现有纹理并推迟细节重请求。
  - 超分副轨 `sr_gpu::Tracks` 独立预算：桌面 `384 MiB`、Android `96 MiB`、低内存或压力下 `64 MiB`，与主轨共享布局与裁剪，支持 `original_preview` 旁路。
- **句柄与零拷贝核验**:
  - **跨 JS 边界零像素搬运**：`ReaderViewModel`（`src/reader_core.rs`）只包含轻量状态与单调递增 `revision`，单测 `view_model_stays_lightweight_without_pixel_or_ui_transient_keys` 禁止 `rgba`/`pixels`/`bytes`/`hover`/`popover`/`draft_input`。
  - **GPU 端非真正零拷贝**：`nsh-gpu` 路径当前仍是 CPU RGBA → staging ring → `copy_buffer_to_texture` 拷贝上传；尚未使用 `IOSurface` / `MTLSharedEvent` 跨进程或跨引擎零拷贝导入。

## 5. `nshm` Facade 声明与契约漂移

- `src/lib.rs` 中 `#[native_module("venire-reader")]` 注册了 3 个模块 + 1 个 GPU 渲染器：
  1. `Reader`（`open`、`go_to`、`next`、`prev`、`set_mode`、`set_direction`、`set_fit`、`zoom_to`、`rotate`、`set_sort`、`set_slideshow`、`pause_slideshow`、`memory_pressure`、`close`，以及增强/翻译/媒体与结构化 Crux 风格接口 `dispatch`/`subscribe`/`execute`/`get_view_model`）。
  2. `preview::ReaderPreview`。
  3. `bindings::OperationBinding`（**注意**：`src/bindings.rs` 是操作绑定与九宫格/径向菜单/冲突校验 Facade，调用 `venire_state_core::domain::reader_bindings` 与 `reader_wheel`，并非视口渲染 Facade）。
  4. `gpu_renderer("venire-reader/viewport", viewport::Viewport::default)`。
- **契约文档漂移**:
  - `nsh/migration/handoffs/nsh-84-reader-api.md` 仍停留在 NSH `0.11.1` v1 契约，未记录当前 `=0.12.0` 依赖、`BreezeComic`、`sort`/`slideshow`/`upscale`/`translate`/`media_*` 及 `dispatch`/`subscribe`/`execute`/`get_view_model` 等新增接口。
- **埋点（`src/trace.rs`）**:
  - 通过运行时环境变量 `VENIRE_OPTRACE=<path>` 开关（未编译期剔除），同时输出事件 JSONL 与 `.stages.jsonl`（`engineUs`/`archiveReadUs`/`decodeUs`/`resizeUs`/`uploadUs`/`gpuDoneMs`），终点为 `on_gpu_done`，不包含真实 swapchain `present` 时间戳。

## 6. Pure `core/*` 零框架污染门禁

| 扫描目录 | 匹配正则 | 命中数 | 结论 |
| :--- | :--- | :--- | :--- |
| `core/` | `\b(gpui\|nsh-core\|nsh_core\|nsh-gpu\|nsh_gpu\|flutter_rust_bridge\|libmpv)\b` | **`0`** | 通过 |
| `vendor/rossi/rust/reader_engine/src/` | `\b(gpui\|nsh-core\|nsh_core\|nsh-gpu\|nsh_gpu\|flutter_rust_bridge\|libmpv)\b` | **`0`** | 通过 |

- `core/venire_state_core/Cargo.toml` 仅依赖 `crux_core = "0.20"`、`serde`、`serde_json`、`thiserror`、`tokio`、`venire_bubbles_core`（及可选 `schemars`），无任何 UI/桥接框架污染。
- **架构归属待收口项**：`ReaderCore`（`nsh/workbench/ext/venire-reader/src/reader_core.rs`）虽未直接 import `nsh-core`/`nsh-gpu`，但文件位于 `nsh/workbench/ext/venire-reader` crate 内而非 `core/venire_state_core`；与 `OperationBinding` 已将领域状态沉到 `venire_state_core::domain::reader_bindings` 的做法不一致。

## 7. 分阶段任务清单与风险

### 分阶段清单

1. **P0（磁盘恢复至安全水位后）**:
   - 修复/更新 `nsh-84-reader-api.md` 至 NSH `0.12.0` 实际导出契约，并在 backlog 消除两个 `NSH-70` 撞号。
   - 在可用磁盘充足后运行 `nsh check --offline` 与 `venire-reader` 单元/集成测试（使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）。
2. **P1（门禁 G1–G3 实测闭环）**:
   - **G1**：在 macOS AppKit 与 Android 真机验证 `venire-reader/viewport` 首帧与 `on_gpu_done` / 宿主 `present` 观测边界。
   - **G2**：补齐 `AnimatedNode` 驱动 `panX`/`panY`/`scrollY`/`pinch` 时 JS 线程零逐帧调用的 Instruments / trace 证据。
   - **G3**：用数据集 A 在 1:1 / 200% / 400% 下采集真实截图，核验分块上传接缝与单帧耗时（并记录 `compare_parity.py` MAE/Match）。
3. **P2（架构收口与状态统一）**:
   - 将 `ReaderCore` 状态切片与模式/设置/书签同步下沉至 `core/venire_state_core`（Crux），保持 `venire-reader` 为纯薄 Facade + GPU 适配器。
   - 接入 macOS / Android 系统内存警告事件到 `Command::Pressure`。
   - 对齐 `trace.rs` 的编译期零开销门控决策（feature flag 或文档修订）。

### 主要风险

1. **磁盘风险（高）**：`/System/Volumes/Data` 仅余 `4.2Gi`（`100%`），任何 Cargo / `nsh` 构建或大文件截图都可能直接触发 `no space left on device`。
2. **GPUI `GpuView` 缺失（中）**：`desktop-gpui` 仍跳过 `MountItem::GpuView`，只能走 `image-viewport` 降级路径；双路径语义一致性依赖持续单测覆盖。
3. **契约与真实呈现偏差（中）**：`nsh-84-reader-api.md` 仍写 `0.11.1`；`on_gpu_done` 无法替代真实 swapchain `present` 时延。
4. **`ReaderCore` 位置漂移（低-中）**：虽零 `nsh` import，但位于扩展 crate 内，存在与 `venire_state_core` 分裂维护的风险。
5. **非零拷贝上传开销（低-中）**：60 MP 页面在 `Fit::Original` 模式下通过 3×8 MiB staging ring 拷贝上传，需在 G3 实测确认是否满足不掉帧红线。

## 8. 未验证项（受本机磁盘 `4.2Gi` 只读限制）

- **未执行** `cargo test` / `cargo tree` / `nsh check --offline` / `nsh test --target macos --offline`。
- **未采集** Flutter 与 NSH 真实截图，**未生成** 四联对照图，无 MAE / Match(<=12) 实测值。
- 因此 NSH-84 维持 **`In Progress`**，**严禁标记为 `VERIFIED`**。

---

- **任务唯一标记**: `[V29-R242N-HEL-VERIFY-NSH84]`
- **代码变更**: 无（严格只读盘点）
- **新增交接文件**: `nsh/migration/handoffs/20270101-1747_hel-verify-nsh84-to-coordinator_v29-r242n-nsh-gpu-reader-facade-inventory.md`
- **截图/四联图文件**: 无（本机磁盘可用 `4.2Gi`，按要求严禁构建与截图采样）
