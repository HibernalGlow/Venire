# NSH-84 只读静态盘点：nsh-gpu 阅读视口渲染器与 nshm Reader Facade

- **任务标记**: `[V29-R243Q-HEL-VERIFY-NSH84]`
- **盘点模式**: 只读静态盘点（未修改任何源码、未触碰共享热点文件、严禁 Cargo/nsh 构建与截图采样）
- **生成时间**: `2027-01-01T19:23:06-08:00`
- **工作目录**: `/Users/glow/Base/Code/Freya/Venire`

## 1. 环境与磁盘门禁状态

| 检查项 | 命令 / 结果 | 退出码 | 说明 |
| :--- | :--- | :--- | :--- |
| 磁盘可用空间 | `df -h / /Users/glow` → 根卷与 `/System/Volumes/Data` 可用 **`5.8Gi`**（`427Gi / 460Gi`，容量 `99%`） | `0` | 按任务要求（磁盘接近告警线、严禁构建与截图采样）未执行任何 `cargo`、`nsh test`、`compare_parity.py` 或截图采样 |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` | `0` | 仅只读检查状态 |
| 安全边界 | 未触碰 Telegram、远程浏览器或 Quill 会话；未改动 `nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx` 或 `vendor/` | — | 仅追加本独立交接文件 |

## 2. Backlog 任务卡、依赖与 OpenSpec 对齐

- **NSH-84**: `backlog/tasks/nsh-84 - nsh-gpu-阅读视口渲染器与-nshm-Reader-Facade.md`
  - 状态：`In Progress` / 优先级：`high` / `ordinal: 84000` / `milestone: m-2` / 依赖：`NSH-82`, `NSH-83` / AC：`0/6`。
- **重号风险（仍未消歧）**: `backlog/tasks/` 下仍存在两张 `NSH-70` 卡片：
  - `nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md`
  - `nsh-70 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md`
- **相关迁移后规格文档**（`backlog/docs/specs/`）:
  - `backlog/docs/specs/ptilo-reader-auto-save.md`
  - `backlog/docs/specs/module-integration.md`
- **历史交接基线**:
  - `nsh/migration/handoffs/20261231-0345_neon-nsh84-to-coordinator_v29-r223-reader-facade-core.md`
  - `nsh/migration/handoffs/20270101-1747_hel-verify-nsh84-to-coordinator_v29-r242n-nsh-gpu-reader-facade-inventory.md`
  - `nsh/migration/handoffs/nsh-84-reader-api.md`（**严重漂移**，仍停留在 `0.11.1` v1 契约，见 §4）

## 3. NSH 渲染视口与扩展现状（对照最新磁盘源码）

### 3.1 `nsh/workbench/ext/venire-reader/Cargo.toml`
- 锁定 NSH **`=0.12.0`**：`nsh-core = "=0.12.0"`、`nsh-gpu = "=0.12.0"`、`nsh-platform-macos = "=0.12.0"`（`default = ["appkit-media"]`）。
- 引擎依赖直接指向 `../../../../vendor/rossi/rust/reader_engine`（`features = ["super-resolution"]`），刻意绕开 `core/rossi_rust` 软链以避免 `rosier_backend/build.rs` 路径解析错位。
- 新增/扩展依赖：`venire_media_core`（`features = ["http-probe"]`）、`venire_state_core`、`rossi_ocr_core`、`wulfperl`、`venire-ptilo-native`、`venire-breeze-native`。
- 保留 `image-viewport` feature：注释明确 `GPUI currently skips NSH GpuView mounts. Use the same reader model with NSH Image.`

### 3.2 GPU 管线与纹理策略（`src/gpu.rs` & `src/viewport.rs`）
- **暂存缓冲环与分块上传（`src/gpu.rs`）**：`RING = 3` 个 `8 MiB` staging buffer（`BufferUsages::COPY_SRC | COPY_DST`），`upload_frame` 单帧上传时间预算上限 `3ms`，行距按 `COPY_BYTES_PER_ROW_ALIGNMENT` 对齐。
- **防串色接缝**：超 `max_texture_dimension_2d` 页面通过 `anti_bleed_pad(w, w).max(anti_bleed_pad(h, h))` 计算邻接 gutter（`stride = limit - 2 * pad`），每个 quad 仅采样内部区域。
- **采样器与格式**：纹理格式跟随 swapchain（`Rgba8UnormSrgb` / `Rgba8Unorm`）；当前 `mag_filter: Nearest`、`min_filter: Linear`。
- **视口复用与手势窗口（`src/viewport.rs`）**：
  - 单/双页模式在 `Viewport::plan` 内强制规范化请求为 `Fit::Original` / `zoom = 1.`，缩放/平移/适配切换直接复用已上传原图纹理；仅预览图在缓存中时临时以 `Fit::Contain` 投影避免缩略图跳变。
  - 手势移动窗口 `gesture_until = now + 75ms`，期间重投影现有纹理并推迟细节重请求。
  - LRU 预算：桌面 `384 MiB`、Android `96 MiB`、`Command::Pressure` 时 `0`（跳过当帧 `c.used == self.frame`）。
  - GPU 端当前仍为 CPU RGBA → staging ring → `copy_buffer_to_texture` 拷贝上传，**不是**跨进程/跨引擎零拷贝 `IOSurface` 句柄共享。
- **GPUI 降级路径（`src/image_viewport.rs`）**：与主路径共享 `ReaderCore`，支持 `standalone_pages`（防混排跳过视频）、`matched_indices` 子集与自然排序，保持 `source_page` 语义一致。

### 3.3 TSX 侧消费情况（`nsh/packages/reader-kit/src/rossi/`）
- `RossiNativeReader.tsx`：
  - 第 103 行挂载 `gpuView<ReaderViewportProps, ReaderEvents>("venire-reader/viewport", ...)`。
  - 第 233 / 334 行直接调用 `Reader.getViewModel()`，第 347–348 行调用 `Reader.dispatch(...)`，未见 `useState`/`createSignal` 平行维护视口业务状态。
- `rossi_native_session.ts`：定义 `RossiSourceDescriptor`（含 `local` / `ptilo` / `breezeComic`）、`ReaderUpscaleState`、`ReaderTranslateState` 与轻量 `readerThumbs` 投影；`openReaderSession` 仅做单例 session 防串扰守卫，注释明确禁止把屏幕 backing scale 作为 `zoom` 传入。

## 4. `nshm` Facade 导出清单与契约漂移

`nsh/workbench/ext/venire-reader/src/lib.rs` 注册 3 个模块（`Reader`、`preview::ReaderPreview`、`bindings::OperationBinding`）及 1 个渲染器（`venire-reader/viewport`）。其中 `#[module] impl Reader` 实际导出 **43 个方法**：

- **媒体播放与探测（7）**：`media_probe`、`media_reader_visible`、`media_available`、`media_attach`、`media_detach`、`media_status`、`media_control`。
- **打开与异步投影（7）**：`open`、`prepare_local`、`local_page_uri`、`image_page_uri`、`restore_enhancement`、`image_enhancement`、`image_presented`。
- **导航 / 布局 / 排序 / 幻灯片（11）**：`go_to`、`next`、`prev`、`set_sort`、`set_slideshow`、`pause_slideshow`、`set_mode`、`set_direction`、`set_fit`、`zoom_to`、`rotate`。
- **超分与原图对比（5）**：`set_upscale`、`set_force_upscale`、`set_denoise`、`set_original_preview`、`set_upscale_model`。
- **翻译与双语面板（7）**：`toggle_page_translation`、`set_translation_visible`、`set_translation_display_mode`、`set_bilingual_panel`、`start_chapter_pre_translate`、`pause_chapter_pre_translate`、`stop_chapter_pre_translate`。
- **生命周期与压力（2）**：`memory_pressure`、`close`。
- **结构化 Crux 风格 Facade（4）**：`dispatch`、`subscribe`、`get_view_model`、`execute`。

**契约文档漂移**：`nsh/migration/handoffs/nsh-84-reader-api.md` 仍停留在 `0.11.1` v1 契约，缺失 `=0.12.0`、`breezeComic`、`media_*`、`upscale`/`translate` 与 `dispatch`/`subscribe`/`execute`/`getViewModel` 声明。

## 5. Pure Rust Crux 下沉边界与零框架污染核验

### 5.1 零框架污染扫描（`rg`）
命令：`rg -n '\b(gpui|nsh-core|nsh_core|nsh-gpu|nsh_gpu|flutter_rust_bridge|libmpv)\b' core/ vendor/rossi/rust/reader_engine/src/`（退出码 `0`）

| 目录 | 实测结论 |
| :--- | :--- |
| `core/venire_state_core/` | **0 处框架/桥接依赖**（仅注释声明 ZERO dependencies） |
| `vendor/rossi/rust/reader_engine/src/` | **0 处框架/桥接依赖** |
| `core/venire_media_core/` | 仅存在动态 `dlopen`/`dlsym` `libmpv` 加载代码（零编译期静态链接），无 UI 框架依赖 |

### 5.2 **核心架构缺口：双轨 Reader 状态切片尚未收敛**
- `core/venire_state_core/src/domain/rossi_reader_session.rs`（`2027-01-02`）已实现纯 Rust Crux 切片（含 `GlobalReadPreference`、`ComicReadPreferenceOverride`、`evaluate_super_resolution_condition`、`resolve_quick_read`、`RossiReaderSessionEvent/State/View` 与 `session_epoch` 隔离）。
- **但实测 `rg -n 'rossi_reader_session|reader_preferences|reader_transform' nsh/workbench/ext/venire-reader/src/` 返回 `NO_REF_TO_CRUX_READER_SESSION`**：
  - `venire-reader` 目前仅接入了 `venire_state_core::domain::reader_wheel::ReaderWheel`（在 `reader_core.rs`）与 `reader_bindings`（在 `bindings.rs`）。
  - 阅读会话状态机 `ReaderCore` 仍驻留在扩展 crate `nsh/workbench/ext/venire-reader/src/reader_core.rs` 内，尚未与 Crux `rossi_reader_session` 统一为单一真相源。

### 5.3 埋点现状（`src/trace.rs`）
- `VENIRE_OPTRACE` 通过运行时 `OnceLock` 开关（关闭态零格式化），**尚未**改为编译期 feature 彻底剔除。
- 同时写入事件 JSONL 与 `.stages.jsonl`（`engineUs`/`archiveReadUs`/`decodeUs`/`resizeUs`/`uploadUs`/`gpuDoneMs`），终点为 `on_gpu_done`，**不包含**真实 swapchain `present` 时间戳。

## 6. 可派发任务清单与源码依据

| 优先级 | 任务建议 | 关键源码依据 |
| :--- | :--- | :--- |
| **P0** | 更新 `nsh/migration/handoffs/nsh-84-reader-api.md` 至 NSH `0.12.0` 与 43 个导出方法契约；由总控消除两个 `NSH-70` 撞号 | `nsh/workbench/ext/venire-reader/src/lib.rs:237-876`、`Cargo.toml`、`backlog/tasks/nsh-70*` |
| **P0** | 磁盘恢复安全水位（>10Gi）后，使用统一 `CARGO_TARGET_DIR` 跑 `nsh check --offline` 与 `venire-reader` 全量单测（含确认 `bindings::tests::nine_grid_maps_all_nine_cells_accurately` 归属修复） | `nsh/workbench/ext/venire-reader/src/bindings.rs`、`tests.rs` |
| **P1** | 闭环 **G1**（macOS AppKit + Android 真机首帧与 `present` 观测）、**G2**（`AnimatedNode` 驱动 `panX`/`panY`/`scrollY`/`pinch` 时 JS 零逐帧调用 Instruments/trace 证据）、**G3**（数据集 A 在 1:1 / 200% / 400% 下实机截图 + `compare_parity.py` 四联图 MAE/Match） | `backlog/tasks/nsh-84...`、`src/viewport.rs`、`src/gpu.rs`、`src/trace.rs` |
| **P2** | 将 `ReaderCore` 会话/偏好/超分条件/翻译状态收敛对接 `core/venire_state_core/src/domain/rossi_reader_session.rs`，使 `venire-reader` 退化为纯薄 `nshm` Facade + GPU 适配器 | `core/venire_state_core/src/domain/rossi_reader_session.rs`、`nsh/workbench/ext/venire-reader/src/reader_core.rs` |
| **P2** | 将 macOS / Android 系统内存警告回调接入 `Command::Pressure`（当前仅暴露 JS/命令手动触发） | `src/lib.rs:468`、`src/viewport.rs:195` |
| **P2** | 明确 `trace.rs` 是维持 `OnceLock` 运行时开关还是补充编译期 feature 剔除门控 | `src/trace.rs:18-65` |

## 7. 未验证项与状态结论

受本机磁盘可用空间限制（`df -h` 实测 `5.8Gi`，容量 `99%`）及本轮只读静态盘点铁律约束：
- **未执行** `cargo check` / `cargo test` / `nsh check --offline` / `nsh test --target macos --offline`。
- **未采集** Flutter 与 NSH 真实截图，**未生成** 四联对照图，无 MAE / Match(<=12) 实测值。
- 因此 NSH-84 维持 **`In Progress`**，**严禁标记为 `VERIFIED`**。

---

- **任务唯一标记**: `[V29-R243Q-HEL-VERIFY-NSH84]`
- **源码变更**: 无（严格只读盘点）
- **新增交接文件**: `nsh/migration/handoffs/20270101-1923_hel-verify-nsh84-to-coordinator_v29-r243q-nsh-gpu-reader-facade-inventory.md`
- **截图/四联图文件**: 无（本轮只读盘点，磁盘可用 `5.8Gi`，按要求严禁构建与截图采样）
