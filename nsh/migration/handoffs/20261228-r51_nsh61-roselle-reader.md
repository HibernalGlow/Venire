# [V28-NEW-NSH61-ROSELLE-READER-R51] Roselle / Rossi Reader 源码盘点、GPUI 优化策略 → NSH TSX + Rust `nshm` 映射设计及核心性能边界契约

- **日期**：2026-12-28
- **任务卡**：`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`
  - **卡名 / ID**：`NSH-61` — Roselle/Rossi Reader 移植（参考 Roselle GPUI 优化写法 + Rossi 顶栏/底栏 UI，NSH TSX 跨端）
  - **Ordinal / Priority / Labels**：`priority: high`；`labels: [nsh, rossi, roselle, reader, performance, p0]`；`status: To Do`
  - **前置依赖**：`NSH-60`（`venire_novel_nshm` 最小验证 NSH Native Module 官方桥接规范，`status: To Do`，依赖 `NSH-43`）
- **交接方**：`worker (r51)` → `coordinator`
- **结论状态**：`PARTIAL`（**源码盘点 + 映射设计 + 性能边界契约已完成**；因仓库内暂无独立的 `Roselle` 子模块/源码、缺少真实 Reader 页面 `flutter_latest` 基准截图、且当前运行环境未找到 `nsh` 二进制与 Zeron IPC 监听，**不得标为 `VERIFIED`**）
- **约束遵守**：未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`*.gen.ts`、`vendor/`；未执行 `git commit`；未内嵌 GPUI。

---

## 1. 环境与验证命令实测记录

| 检查项 | 执行命令 | 退出码 | 结果摘要 |
|---|---|---:|---|
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| `vendor/rossi` 基线 | `git -C vendor/rossi log -1 --format="%ci %h %d %s"` | `0` | `2026-12-27 13:06:34 +0800 9221725f (HEAD -> venire, origin/venire) feat(wulfperl): 引入 ROSIER 媒体后端契约与无 UI 适配层` |
| `roselle` 文件查找 | `client:find_by_name(Pattern="*roselle*", SearchDirectory="Venire")` | `0` | 仅命中任务卡 `backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`；仓库内无独立 Roselle 源码目录 |
| `nsh` CLI 探测 | `which nsh` + 检查 `/Users/glow/{.local,.nsh,.cargo}/bin/nsh`、`/opt/homebrew/bin/nsh` | `0` | 未找到可执行 `nsh`；`(cd nsh/spikes/reader-gpu && nsh check --offline)` 返回 `exit=127`（`nsh: command not found`） |
| Reader 基准截图检查 | `ls -la nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/ \| grep -iE 'read\|comic\|manga\|viewer'` | `0` | 仅存在 `settings-reader.png`（桌面 `403095B`、移动 `145974B`），**无真实阅读器主视图/顶栏/底栏基线截图** |

**四联图与 Parity 指标**：
- 原图 / 四联图路径：无（缺少 Flutter Reader 实机基准截图且 `nsh` CLI 不可用，无法执行同尺寸/同主题/同状态/同时间截图采集）。
- `MAE` / `Match(<=12)`：未产生（`N/A`，不得虚构或标注 `VERIFIED`）。

---

## 2. 仓库源码盘点

### 2.1 Rossi Flutter Reader 顶栏、底栏与预取控制器（共 5,492 行）

| 文件路径（相对仓库根） | 行数 | 职责与关键实现要点 |
|---|---:|---|
| `vendor/rossi/lib/page/comic_read/widgets/chrome/app_bar.dart` | 740 | `ComicReadAppBar` 主容器、互斥展开二级面板（`sort` / `zoom` / `rotate` / `layout` / `slideshow` / `magnifier`）、顶栏可见性 `showTopAppBar(pinned)`、材质解析 `resolveReaderTopBarSpec`、`More` 溢出菜单 |
| `vendor/rossi/lib/page/comic_read/widgets/chrome/reader_toolbar_rows_part.dart` | 594 | MD3E 分离式悬浮岛布局（返回岛 / 标题胶囊 / 外部源专属岛 / 工具岛）、`ConnectedButtonGroup`、`VenireShapedButton`、宽/中/窄断点与宽松双行策略 |
| `vendor/rossi/lib/page/comic_read/widgets/chrome/bottom.dart` | 826 | `BottomWidget` 容器、`resolveReaderBottomBarMaxWidth` 平滑宽屏限宽、紧凑横屏与常规布局分流、视频控制栏托管 |
| `vendor/rossi/lib/page/comic_read/widgets/chrome/bottom_controls_layout_part.dart` | 433 | 进度条与缩略图条融合面板（`_fusedStripHeight = 92`，窄屏 `84`）、上下滑动手势（`vy > 220` 收起 / `vy < -220` 展开或打开总览） |
| `vendor/rossi/lib/page/comic_read/widgets/chrome/reader_bottom_toolbar.dart` | 312 | `ReaderBottomToolbar`（`ConnectedButtonGroup` + `VenireShapedButton` 突出设置钮），接入 `ReaderToolbarCustomizationStore`，窄屏承接外部源操作时设置钮自动移入更多菜单 |
| `vendor/rossi/lib/page/comic_read/widgets/chrome/bottom_thumbnail_strip.dart` | 488 | 底部胶卷缩略图条（支持原比例与 RTL 镜像） |
| `vendor/rossi/lib/page/comic_read/widgets/chrome/animated_frame_strip.dart` | 769 | 动图帧条与进度条 |
| `vendor/rossi/lib/page/comic_read/widgets/chrome/reader_chrome_transition.dart` | 87 | 顶栏/底栏显隐过渡（墨水屏/无动画直接出图） |
| `vendor/rossi/lib/page/comic_read/widgets/chrome/reader_hover_reveal_layer.dart` | 437 | 桌面端悬停唤出顶栏/底栏交互层 |
| `vendor/rossi/lib/page/comic_read/widgets/chrome/reader_page_overview_sheet.dart` | 641 | 全页总览面板 |
| `vendor/rossi/lib/page/comic_read/controller/reader_image_prefetch_controller.dart` | 165 | 在线/外部源图片预取队列：并发上限 `3`、`_requestedKeys` 去重、外部章节预热窗口 `chapterCount ∈ [1, 3]` / `imageCount ∈ [2, 10]` |

**顶栏 / 底栏核心断点与几何参数（直接摘自上述源码）**：
- 顶栏外边距：`left: 8, right: 8`，`paneWidth = availableWidth + 16`。
- 顶栏宽松双行（`usesSpaciousSplitRow`）：
  - 有外部源动作且 `paneWidth >= 600`：`< 1560` 走双行，`>= 1560` 合并为单行 4 座悬浮岛。
  - 无外部源动作：`880 <= paneWidth < 1320` 走双行，`>= 1320` 合并为单行。
- 窄屏移动模式：`availableWidth < 520`（顶栏主行固定为「返回岛 + 标题胶囊 + 更多/设置岛」，增强工具岛落入可横滚第二行）。
- 底栏融合面板最大宽度：`resolveReaderBottomBarMaxWidth(w)`：`w < 600` 为铺满（外层左右 `10dp`）；`w >= 600` 按 `clamp(580 + (w - 600) * 0.45, 580, 880)` 平滑线性增长。
- 底栏按钮尺寸：常规 `48dp`，紧凑 `44dp`；超窄屏（`< 400dp`）承接外部源操作时微缩至 `40dp`。
- 融合缩略图条高度：常规 `92dp`，窄屏 `84dp`；容器圆角 `28dp`。

### 2.2 Rossi Rust `gpu_present` 优化实现（共 6,942 行）

| 模块路径 | 行数 | 已落地优化策略与实测常量 |
|---|---:|---|
| `vendor/rossi/rust/gpu_present/src/mac_presenter/cache.rs` | 594 | `PageCache` 双轨缓存（`raw_pixels` + `enhanced_pixels` + 各自 `pre_rendered_*` 视口帧）；默认上限 `pages = 16`、`raw_pages = 3`、`bytes = 1 GiB`；`pinned` 保护当前页不逐出；`trim_memory(critical)` 响应内存压力；随原图像素顺手采样 `AmbientPalette` |
| `vendor/rossi/rust/gpu_present/src/mac_presenter/prefetch.rs` | 302 | 事件唤醒式 `PrefetchHub`（`Condvar`），预取窗口 `FORWARD = 8`、`BACKWARD = 4`（交错顺序）；`Foreground` RAII 守卫优先前台；发布时校验 `epoch` 与 `Arc::ptr_eq` 防旧结果覆盖新轨 |
| `vendor/rossi/rust/gpu_present/src/pixel_budget.rs` | 323 | RAII `PixelBudget` / `PixelPermit` 在途字节预算控制器（默认基线 `16 MiB`），支持 `calculate_buffer_bytes`（区分 `row_align=1` CPU 与 `256` wgpu）、`shrink()` 早释放、`cancel` 原子取消唤醒 |
| `vendor/rossi/rust/gpu_present/src/tile_geometry.rs` | 425 | 纯 CPU 分片与 mip 几何规划器（`RossiFloorShift` vs `LumiaCeilDiv`、`lanczos3_halo`、半开区间 `PixelRect` 精确无重叠裁剪 `verify_exact_scissor_partition`、长条漫可见视口裁剪 `visible_viewport`） |
| `vendor/rossi/rust/gpu_present/src/wgpu_resampler.rs` + `source.rs` + `render.rs` | 976+ | 按实际采样级分配 mip（`Lanczos` 仅到 `floor(log2(1/scale))`，`Anime4K` 仅第 0 级）；以 `Weak<PagePixels>` 复用不可变源像素上传，不延长 RGBA 生命周期 |
| `vendor/rossi/rust/gpu_present/src/mac_presenter/methods.rs` | 947 | 呈现器方法、阶段计时与诊断（`decodeMs` / `renderMs` / `uploadMs` / `gpuWaitMs` / `cpuCopyMs` / `sourceReused`） |
| `vendor/rossi/rust/gpu_present/src/ambient.rs` / `enhance.rs` | 508 / 358 | 边缘调色板采样与超分轨选择判据（单一真源） |
| `vendor/rossi/rust/gpu_present/src/presenter.rs` / `platform_windows.rs` / `web_presenter.rs` | 883 / 547 / 158 | Windows D3D12 共享纹理与 Web 呈现路径 |

**实测基准参考**（`vendor/rossi/docs/macos_gpu_present_performance.md`，Apple M4 16 GiB，Release 原生库）：
- `12.6 MP (4096×3072) → 2560×1600`：冷页 p50 `83.07 ms`、缓存页 p50 `0.40 ms`（p95 `0.49 ms`）。
- `60.2 MP (9504×6336) → 3840×2160`：冷页 p50 `331.24 ms`（`decodeMs` 中位数约 `246 ms`，`renderMs` 约 `86 ms`）、缓存页 p50 `0.82 ms`（p95 `1.06 ms`）。
- 连续 resize 复用不可变源像素：60.2 MP 4K p50 从 `360.28 ms` 降至 `201.60 ms`（配对差中位数 `-150.73 ms`，每次跳过 `229.71 MiB` 上传）。
- 按需 mip 分配：60.2 MP 仅读第 1 级时从 `14 级 / 306.28 MiB` 降至 `2 级 / 287.14 MiB`。

### 2.3 现有 NSH 侧 Reader 资产（共 1,756 行 `reader-kit` + GPU Spike）

- `nsh/packages/reader-kit/src/reader/`（8 个文件，均 `<= 320` 行）：
  - `ptilo_manga_reader_view.tsx`（252 行）：当前仅为简易回退阅读器（顶栏 `ARROW_BACK` + 标题 + `翻页/条漫` Chip + 更多，底栏上一页/页码/下一页），**尚未对齐 Rossi 分离式悬浮岛顶栏与融合底栏**。
  - `ptilo_novel_reader_view.tsx`（216 行）、`ptilo_novel_download_studio.tsx`（320 行）、`ptilo_novel_series_workspace_host.tsx`（244 行）、`ptilo_novel_workspace_view.tsx`（217 行）、`ptilo_feed_navigation_controls.tsx`（239 行）、`ptilo_reader_handoff.tsx`（177 行）、`ptilo_resume_progress_banner.tsx`（91 行）。
- `nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/src/lib.rs`：已跑通 `nsh_gpu::GpuRenderer` + `wulfperl::rosier_adapter::RosierMediaBackend` 打开真实 CBZ 并上传 `Rgba8Unorm` 纹理的路径；但尚无 LRU、预取、取消、内存压力、超高清分片与 `PixelBudget`。

---

## 3. 映射设计：Roselle GPUI 优化策略 → NSH TSX + Rust `nshm`（不内嵌 GPUI）

> **架构红线**：NSH 仅使用自身 `nsh_gpu::GpuRenderer`（`wgpu` 表面）与 TSX Chrome 层；**不内嵌 GPUI 窗口/事件循环**，不把高分辨率漫画像素塞进普通 TSX `<Image>` 节点。`core/*` 保持零 NSH、零 FRB 依赖。

| 优化维度 | Roselle / Rossi 原优化策略 | NSH TSX 职责（`nsh/packages/reader-kit/` + `venire-ui`） | Rust `nshm` + `nsh_gpu` 职责（单一真源） |
|---|---|---|---|
| **归档与目录枚举** | `LocalSource` / `RosierMediaBackend` 自然序枚举 | 仅接收 `PageMeta[]`（页号、尺寸、显示名）渲染页码与总览 | `rossi_reader_nshm` 封装 `wulfperl::rosier_adapter`，异步返回有序页表，淘汰 `*.gen.ts` |
| **视口裁剪与分片** | `tile_geometry::plan_tiles` 半开区间无重叠裁剪 + Lanczos3 halo | 仅在滚动/缩放结束或低频节流时发送 `ViewportCommand { w, h, scrollY, zoom, rotation }` | 在 Rust GPU 渲染线程内执行 `plan_tiles` 与 `verify_exact_scissor_partition`，仅解码/绘制可见分片 |
| **首帧解码优先级** | `PrefetchHub::foreground()` RAII 守卫 + `showQueueWaitMs` 优先 | 翻页/跳转仅触发 `dispatch(ReaderEvent::JumpToSlot(slot))` | 前台请求抢占未启动的后台任务；同一 `(index, epoch)` 命中 `in_flight` 则等待而非重复解码 |
| **邻页预取窗口** | `FORWARD = 8`、`BACKWARD = 4` 交错；在线并发上限 `3` | 不在 TSX 维护预取队列或 `Image` 预热 | 后台 `Condvar` 线程按交错顺序预取原图轨，发布前校验 `epoch` + `Arc::ptr_eq` |
| **双轨内存 LRU** | `PageCache`：`16` 页 / `3` 原图 / `1 GiB`（desktop），保护 `pinned` 当前页 | 仅订阅轻量的 `ReaderViewModel`（页码、显隐、轨状态、调色板），**零像素字节过桥** | 维护 `raw_pixels` + `enhanced_pixels` + 视口帧；移动端按设备内存收敛为独立预算档位 |
| **超高清图分片 / 降采样** | 按实际采样级分配 mip（`floor(log2(1/scale))`）+ `Weak<PagePixels>` 复用上传 | 不感知纹理/mip 细节 | 复用 `wgpu_resampler` 逻辑至 `nsh_gpu::wgpu`，同一 `Arc<PagePixels>` 改视口跳过整图上传 |
| **在途字节预算与取消** | `PixelBudget` / `PixelPermit`（RAII 回收 + `shrink()` + `AtomicBool` 取消） | 快速连翻或切书时发 `CancelStale` / `SwitchSource` 事件 | 切书递增 `epoch`，翻转旧任务取消令牌并唤醒 `cvar`，防止 OOM 与旧帧覆盖 |
| **虚拟列表零抖动** | `ImageSizeCubit` + `source_size` 持久化（像素淘汰后保留宽高） | 条漫占位高度与缩略图槽位由 Rust 返回的 `estimatedHeights` 驱动，禁止用上一页尺寸兜底 | 淘汰 `raw_pixels` 时保留 `source_size` 与 `AmbientPalette` |
| **滚动/缩放零全树重渲染** | 精确 `context.select` 字段订阅（如 `fitMode`、`pinned`） | 使用细粒度 `signal` 仅绑定单个 Island/Chip/Slider；**禁止在滚动/缩放回调中重绘顶栏与底栏树** | 状态机统一收敛到 Crux `venire_state_core`（`Event → Model → Effect → ViewModel`） |

### 3.1 `nshm` 稳定 UI Facade 草案（对齐 `NSH-60` 规范）

```rust
// 仅示意 Facade 契约边界；实际实现待 NSH-60 PoC 收敛后落地于 rossi_reader_nshm
// 核心原则：零像素 Vec 过桥、零手写 *.gen.ts、纯 core/* 零 NSH 依赖。

pub enum ReaderCommand {
    OpenSource { source_uri: String, initial_slot: u32 },
    SwitchSourceEpoch { epoch: u64 },
    JumpToSlot { slot: u32 },
    UpdateViewport { width_px: u32, height_px: u32, zoom: f32, scroll_y: f32, rotation_deg: u16 },
    SetReadingMode { mode: ReaderLayoutMode, double_page: bool, rtl: bool },
    SetBypassEnhanced { bypass: bool },
    SetPrefetchEnabled { enabled: bool },
    TrimMemory { critical: bool },
}

pub struct ReaderViewModel {
    pub epoch: u64,
    pub total_slots: u32,
    pub current_slot: u32,
    pub title: String,
    pub subtitle: Option<String>,
    pub layout_mode: ReaderLayoutMode,
    pub double_page: bool,
    pub rtl: bool,
    pub active_track: ReaderTrack, // Raw | Enhanced
    pub ambient_palette_hex: Option<[String; 2]>,
    pub page_sizes: Vec<(u32, u32)>,
    pub prefetch_stats: ReaderCacheStats,
}
```

### 3.2 Rossi 风格顶栏 / 底栏 NSH TSX 组件拆分（`nsh/packages/reader-kit/`）

全部通用 M3 组件统一复用 `nsh-m3 0.3.3` + `nsh-base` 模板，通过 `VenireExpressiveThemeProvider` 读取动态色彩（禁止硬编码 hex）：

1. `RossiReaderTopBar.tsx`：分离式悬浮岛容器（`返回岛` + `标题胶囊` + `外部源专属岛` + `阅读工具岛`），精确复用 `paneWidth` 断点（`<520` 移动两行、`600..1559` 带外部源双行、`880..1319` 常规双行、`>=1320/1560` 单行 4 岛）。
2. `RossiReaderToolbarPanel.tsx`：互斥展开二级面板（`sort` / `zoom` / `rotate` / `layout` / `slideshow` / `magnifier`）。
3. `RossiReaderBottomBar.tsx`：融合面板（`resolveReaderBottomBarMaxWidth`: `clamp(580 + (w - 600) * 0.45, 580, 880)`），常规 `48dp` / 紧凑 `44dp` / 超窄屏 `<400dp` 外源下沉 `40dp`。
4. `RossiReaderThumbnailStrip.tsx`：胶卷缩略图条（融合高度 `92dp` / 窄屏 `84dp`，支持原比例与 RTL 镜像，上滑展开总览、下滑收起）。
5. `RossiReaderSurface.tsx`：薄封装 `<GpuView renderer="rossi-reader/page" ... />` 原生视口，仅在 `epoch` / `slot` / `viewport` 变化时传递轻量属性，与顶栏/底栏 Chrome 解耦。

---

## 4. 核心性能边界契约（Hard Boundaries）

1. **渲染边界**：高分辨率漫画页**必须**走 `nsh_gpu::GpuRenderer`（`wgpu`），禁止内嵌 GPUI，禁止使用普通 TSX `<Image>` 渲染原图。
2. **桥接边界**：`nshm` 只传输控制命令、页表元数据、尺寸与轻量 `ReaderViewModel`，**严禁**将 RGBA/BGRA 像素数组序列化通过 JS/TSX 桥。
3. **内存预算边界**：
   - Desktop 默认对齐 `PageCache`：`pages <= 16`、`raw_pages <= 3`、`bytes <= 1 GiB`（仅计 `PageCache`，不含 GPU 纹理、staging buffer 与临时解码帧）。
   - Mobile / 低内存设备需通过平台参数下调 `PageCache` 与 `PixelBudget`（默认基准 `16 MiB` 在途），并监听系统 `TrimMemory(critical)` 释放非当前页。
   - **当前页（`pinned`）不可逐出**：单页超过预算时保留当前页并上报 `over_budget_bytes`。
4. **并发与取消边界**：
   - 本地预取窗口 `FORWARD = 8`、`BACKWARD = 4`；在线/外部源预取并发上限 `3`。
   - 前台显示优先级高于未启动的后台任务；切换来源递增 `epoch`，丢弃一切旧 `epoch` 回填结果。
5. **交互响应边界**：
   - 缓存页命中目标（Apple M4 Release 参考口径）：`p50 < 1 ms`（原 macOS 探针实测 `0.40–0.82 ms`）。
   - 滚动与缩放期间禁止触发顶栏/底栏/设置面板全树重渲染。
6. **兼容与文件约束**：
   - `core/*` 与 `vendor/rossi/rust/gpu_present` 保持零 NSH、零 FRB 依赖，老版 Flutter 通过独立桥接复用同一 Core。
   - 自有 TSX/RS 文件严格 `<= 1000` 行；`App.tsx` 禁止堆叠阅读器逻辑。

---

## 5. 阻塞项与后续执行步骤

1. **依赖阻塞**：需先完成 `NSH-60`（`venire_novel_nshm` 最小 PoC），确认官方 `nshm` 异步调用、事件推送及自动生成 TSX 声明工作流后再编写 `rossi_reader_nshm`。
2. **基线截图阻塞**：仓库缺少真实 Rossi Reader 页面（桌面/移动、顶栏展开/收起、底栏融合缩略图条、亮/暗主题）的 `flutter_latest` 基准截图；后续需用真实 Rossi Flutter 页面采集，不能使用 `settings-reader.png` 替代。
3. **本机 CLI 环境**：当前执行环境未在 `PATH` 及常用目录检测到 `nsh` 二进制，且 Zeron IPC `127.0.0.1:27654` 未监听；请在恢复 `nsh` CLI 与 Zeron IPC 后补跑 `nsh check --offline`（包括 `nsh/spikes/reader-gpu` 与新组件单测）及四联图对比（`nsh/migration/tools/compare_parity.py`）。
4. **Roselle 源码来源确认**：仓库内无独立 `Roselle` 源码目录，本轮映射基于 `vendor/rossi/rust/gpu_present/` 与 `docs/macos_gpu_present_performance.md`；若另有外部 `Roselle` 仓库，请后续关联其目录以补充差异核对。
