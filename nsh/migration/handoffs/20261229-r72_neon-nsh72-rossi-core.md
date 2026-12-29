---
task_id: NSH-72
dispatch_id: V29-R72-NEON-NSH72-ROSSI-CORE
tier: Neon
date: 2026-12-29
mode: read-only-architecture-audit
status: PARTIAL (READ-ONLY AUDIT DONE; NSH-72 IMPLEMENTATION PENDING)
author: r72_neon
touches_vendor: false
touches_shared_files: false
---

# NSH-72 Rossi Reader 领域逻辑下沉 Rust Core 与零拷贝句柄桥接（含放大镜与径向菜单）——深度架构梳理

> **定位与状态声明**：本文件为 `backlog/tasks/nsh-72 - Rossi-Reader-领域逻辑下沉-Rust-Core-与零拷贝句柄桥接-含放大镜与径向菜单.md` 的只读深度架构梳理与零拷贝 `nshm` 边界规格，**未修改 `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 或 `nsh/workbench/App.tsx`**，亦未执行 `git commit`。因本轮为只读设计梳理且沙箱拦截 `~/.nsh`（`Operation not permitted`, exit 126），NSH-72 实现验收项（AC #1–#4）仍为待实现状态，**不标为 `VERIFIED`**。

---

## 1. 三源深度盘点总表（`flutter/packages/` vs `vendor/rossi/` vs `nsh/packages/reader-kit/`）

### 1.1 放大镜（Magnifier / Pixel Loupe）

| 维度 | `flutter/packages/` | `vendor/rossi/`（真实基准） | `nsh/packages/reader-kit/`（现状） | 下沉与迁移归属结论 |
|---|---|---|---|---|
| 现有实现 | **无阅读器像素放大镜**。仅有 `venire_design_system/lib/src/ui/venire_magnetic_lens.dart`（29,441 B，`VenireMagneticLensScope`/`Item`，`focalScale=1.28`, `influenceRadius=380`），属于**瀑布流悬停卡片磁力放大/排斥动效**，与阅读器像素放大镜完全不同域，禁止混淆复用。 | 1. **纯几何模型**：`lib/page/comic_read/model/reader_magnifier.dart`（8,694 B，仅依赖 `dart:ui` `Offset`/`Rect`/`Size`，对齐 mImageViewer `ui_fullscreen.rs`）。<br>2. **无拦截浮层**：`widgets/magnifier/reader_magnifier_layer.dart`（17,884 B，`Listener(HitTestBehavior.translucent)` + `MouseRegion(opaque: false)` + `IgnorePointer` + `CustomPaint`，`ValueNotifier<int>` 零 Widget rebuild）。<br>3. **解码源**：`widgets/magnifier/reader_magnifier_source.dart`（10,576 B，按 `pageIdentity`/`globalPageRect`/`bitmapUvSubRect`/`rotationDegrees` 惰性解码，上限 `kReaderLoupeMaxDecodeSide = 2048`，`_generation` 防竞态）。 | `RossiReaderTopBar.tsx` 仅在 `RossiReaderPanelId` 声明 `"magnifier"` 面板占位文案；`RossiReaderSurface.tsx`（340 行）**无放大镜浮层、无指针观察器、无 UV 裁剪映射**。 | **几何/UV/防拉伸/窗口翻转/旋转禁入逻辑**下沉至 Rust `rossi-reader-domain::magnifier`；**像素采样源**复用 `gpu_present` 已解码帧/纹理句柄（消除二次解码）；**指针观察层、双击锁定判定与圆形画布渲染**留给 TSX `RossiMagnifierOverlay.tsx`。 |
| 关键参数与不变量 | N/A | `size: 220 [120..400]`，`zoomPercent: 300 [150..800]`（步进 `25%`，`>=400%` 时 `50%`），`offset: 40`，`edgeInset: 4`；边缘 UV clamp 到 `[0,1]` 并等比收缩 `drawRect` 防拉伸；半页切分经 `readerLoupeBitmapUvRect` 映回完整位图 UV；`deg % 360 != 0` 旋转页显式禁用放大镜；`FilterQuality.none` 最近邻像素检视；300ms / 24dp 手动双击锁定切换（不进手势竞技场，不抢翻页/缩放）。 | 缺失 | 全部不变量必须在 `rossi-reader-domain::magnifier` 单元测试与 TSX 冲突单测中 1:1 锁定。 |

### 1.2 径向菜单（Radial Menu）与 `nsh-m3 FabMenu` 边界

| 维度 | `flutter/packages/` | `vendor/rossi/`（真实基准） | `nsh/packages/` & `nsh-m3@0.3.3` | 归属决策 |
|---|---|---|---|---|
| Rust 核心配置/几何/绑定 | 无 | **已存在于纯 Rust Core**：<br>• `vendor/rossi/rust/wulfperl/src/operation_binding/radial.rs`（16,358 B）+ `radial/{layout,validation}.rs`<br>• `vendor/rossi/rust/operation_binding_core/src/lib.rs`（仅依赖 `serde`/`serde_json`/`anyhow`，零 Flutter/FRB/NSH 依赖）<br>已完整拥有 `RadialConfig`、`RadialMenuDefinition`、`RadialMenuItem`（1..=3 同心环、每环 8..=64 槽位、`SUBMENU_RADIUS_STEP = 60.0`、`radius = 120`、`inner_radius = 40`、`start_angle = -90°`、`sweep_angle = 360°`）、`slot_layout()`、`slot_at()` 命中检测与 `InputDescriptor::Radial { menu_id, item_id }` 动作绑定解析。 | 尚未通过 `nshm` 暴露给 NSH Workbench。 | **直接复用 Rust `wulfperl::operation_binding::radial` + `operation_binding_core`**，严禁在 TypeScript 中重写槽位几何、校验或动作绑定解析。 |
| UI 浮层与交互 | `flutter/packages/venire_gesture_commands/`（`gesture_backend/host/store/models/recorder_pad/settings_pane.dart`）为**笔划/鼠标轨迹手势识别**，与同心扇区径向轮盘属于不同交互形态（但共享动作绑定目标）。 | • 纯 Flutter 渲染包：`vendor/rossi/packages/flutter_ray_menu/lib/src/`（`ray_menu{,_geometry,_models,_overlay,_presentation,_surface}.dart`，零 Rust/l10n 依赖）。<br>• 阅读器适配：`lib/page/comic_read/widgets/radial/reader_radial_menu_overlay.dart`（转发 `openingPointer` 的 move/up/cancel 避免浮层挂载竞态；支持 `moveToMenuId` 跨子轮盘跳转；`FocusNode` 捕获方向键/环切换防泄漏给翻页）+ `lib/widgets/radial/reader_ray_menu_adapter.dart`。 | `nsh/workbench/.nsh/types/nsh-m3.d.ts:1056-1088` 已确认 `nsh-m3@0.3.3` 原生提供 **`FabMenu` + `FabMenuItem`**（2–6 个胶囊形二级操作，带 M3E 交错弹簧动效）。<br>`nsh/packages/venire-ui/` 尚无多环扇区 `RadialMenu`。 | **明确双轨边界（满足 AC #4）**：<br>1. **2–6 项快捷展开/移动端工具拨盘** → **直接复用 `nsh-m3` 的 `FabMenu` + `FabMenuItem`**，遵守 `AGENTS.md` 禁止手搓 M3 标准件。<br>2. **Rossi 1–3 环、8–64 槽位扇区径向轮盘**（含 `moveToMenuId` 子轮盘、按住拖拽松手触发、键盘环/槽导航） → 在 `nsh/packages/venire-ui/` 新增轻量 TSX **`RadialMenu`**（仅负责 `<Canvas>` 扇区绘制、弹簧入场、指针拖拽与键盘焦点），所有几何布局/命中/动作解析由 Rust Core 驱动。 |

### 1.3 阅读状态机（Reading Modes / Split / Auto-Crop / Order / Spread / Prefetch / LRU / Posture）

| 子领域 | `vendor/rossi/` Flutter 层现状 | `vendor/rossi/rust/` 现有纯 Rust 资产（`core/rossi_rust`） | `nsh/packages/reader-kit/`（现状） | 下沉优先级与动作 |
|---|---|---|---|---|
| 阅读模式 & 跨页编排（Single / Double / RTL / Webtoon / Seamless） | `ARCHITECTURE.md` 记录 1 Bloc + 3 Cubits（`ReaderSeamlessCubit` ~1200+ 行）+ 7 Controllers，存在状态耦合债务。 | `wulfperl/src/book_navigation.rs`（19,190 B）、`wulfperl/src/rotation.rs`（2,348 B）、`rosier_backend/src/contract.rs`（42,005 B）。 | `rossi_reader_contract.ts`（488 行）在 TS 中手写了 `resolveVisibleSpreadIndices`、`computeVirtualizedViewport`、`updateZoomPanIsolated`。 | **P0 下沉**：单/双页跨页映射、RTL/LTR 步进、无缝多章 slot 索引下沉至 `rossi-reader-domain::layout`。 |
| 横屏宽页切分（Horizontal Page Split） | `model/page_split.dart`：`PageSlice`（`full`/`left`/`right` + `uvRect`）、`SplitDirection`（`leftFirst`/`rightFirst`）、`computePresentationSteps`、`findLandingStep`。 | **`wulfperl/src/page_split.rs`（20,749 B）已实现纯 Rust 版 M-09 切分算法**。 | **完全缺失**（`rossi_reader_contract.ts` 未接入）。 | **P0 复用**：直接由 `rossi-reader-domain` 包装暴露 `wulfperl::page_split`，TS 仅消费 `PresentationStep`（含 `uvRect`）。 |
| 自动裁边（Non-Destructive Auto-Crop / Margin Fit） | `model/page_trim.dart`：`PageTrimGeometry`、`computePageTrim`、`trimRectForScroll`（条漫仅水平裁边）、`coordinateSpreadTrim`（双页合并上下边界并保留中缝 spine）。 | **`wulfperl/src/margin_fit.rs`（34,988 B）已实现纯 Rust 边缘检测**（源自 mImageViewer）。 | **完全缺失**。 | **P0 下沉+复用**：将 `trimRectForScroll` 与 `coordinateSpreadTrim` 规则合入 `rossi-reader-domain::trim`，联动 `wulfperl::margin_fit`。 |
| 页面排序（Page Order） | `model/reader_page_order.dart` + `ReaderPageOrderCubit`。 | **`wulfperl/src/page_order.rs`（24,394 B）已实现纯 Rust 排序与手动重排**。 | 仅占位字段，无实际重排算法。 | **P1 复用**：直接复用 `wulfperl::page_order`。 |
| 预取窗口 & 调度器（Prefetch Window / Concurrency / Epoch） | `ReaderSeamlessCubit` + `mac_presenter` 协同。 | **`wulfperl/src/prefetch_policy.rs`（10,305 B）+ `page_load_scheduler.rs`（22,083 B）+ `gpu_present/src/mac_presenter/prefetch.rs`**（`FORWARD=8`, `BACKWARD=4`, `Foreground` RAII 暂停守卫、`epoch` 隔离）。 | `rossi_reader_contract.ts` 在 TS 镜像了 `computePrefetchWindow`、`selectNextPrefetchBatch`（`MAX_ONLINE_CONCURRENCY=3`）、`isStalePrefetchResult`。 | **P0 统一单一真相源**：下沉至 `rossi-reader-engine`，TS 仅发 `set_anchor(page, epoch)` 并接收状态投影，删除 TS 重复调度状态。 |
| 双轨 LRU 内存缓存（Raw / Enhanced / Memory Pressure） | Swift/Metal 宿主持有 `MacPresenter`。 | **`gpu_present/src/mac_presenter/cache.rs` (`PageCache`)**：`pages=16`, `raw_pages=3`, `bytes=1 GiB`，双轨 `raw_pixels`/`enhanced_pixels` + `pre_rendered_*` + `palette`，`trim_memory(critical)` 保活 `pinned` 页、`evict_final_pipeline_cache_for_keep_set`。 | `rossi_reader_lru.ts`（321 行）为纯 TS 镜像（`RossiPageLruCache`）。 | **P0 收敛**：Rust `PageCache` 为唯一真相源；`rossi_reader_lru.ts` 退化为纯测试夹具或只读统计投影（或随 NSH-72 迁移退役）。 |
| 四态阅读姿态（Posture）& 顶部/底部 Chrome 布局 | Venire NSH 独有设计。 | 无 | `nsh/packages/reader-kit/src/posture.ts`（94 行，`docked`/`focus`/`mini_dock`/`bar_only`）+ `resolveRossiTopBarLayout`/`BottomBarLayout`。 | **保留在 TSX UI 层**（`reader-kit`）：纯 UI 壳层姿态与窗口 chrome 显隐，不污染 Rust 领域内核。 |
| 局部高频缩放/平移手势（Zoom / Pan / Pinch） | Flutter `InteractiveViewer` / 自定义手势。 | `gpu_present/src/tile_geometry.rs`（13,448 B）处理瓦片几何。 | `RossiReaderSurface.tsx`（340 行）+ `updateZoomPanIsolated`（独立信号隔离，不触发全树重渲染）。 | **高频交互留 TSX 局部信号**，仅在手势 settle 或放大镜查询时同步轻量 `ViewportRect` 快照给 Rust 引擎。 |

---

## 2. Rust-First 分层架构与零依赖边界设计

为满足 **NSH-72 AC #1**（核心算法零 `nsh-core` / `gpui` / `frb` 依赖）并严守 **不动 `vendor/`** 约束，建议在 `core/` 下建立三层解耦 crate，直接复用 `core/rossi_rust`（指向 `vendor/rossi/rust/`）中的既有纯 Rust crate（`wulfperl`、`operation_binding_core`、`rossi_gpu_present`）：

```text
core/
├── rossi_reader_domain/          # 纯 Rust 领域层（#1：零 nsh-core / gpui / frb / wgpu / OS 依赖）
│   ├── Cargo.toml                # 仅依赖 serde, wulfperl (default-features=false), operation_binding_core
│   └── src/
│       ├── lib.rs
│       ├── session_state.rs      # ReadingMode, SpreadLayout, SplitDirection, PresentationStep 映射
│       ├── split.rs              # 包装 wulfperl::page_split + findLandingStep
│       ├── trim.rs               # PageTrimGeometry, trimRectForScroll, coordinateSpreadTrim
│       ├── magnifier.rs          # 1:1 移植 reader_magnifier.dart 纯几何/UV/防拉伸/窗口翻转/旋转禁入
│       ├── radial.rs             # 包装 wulfperl::operation_binding::radial (slot_layout / slot_at / resolve)
│       └── prefetch_plan.rs      # 包装 wulfperl::prefetch_policy（FORWARD=8, BACKWARD=4, 并发上限=3, epoch）
│
├── rossi_reader_engine/          # 纯 Rust 运行时引擎层（零 nsh-core / gpui / frb；依赖 wgpu/gpu_present）
│   ├── Cargo.toml                # 依赖 rossi_reader_domain, rossi_gpu_present, wulfperl
│   └── src/
│       ├── lib.rs
│       ├── registry.rs           # SessionRegistry: HashMap<u64, ReaderSession>（对齐 venire-novel-nshm 模式）
│       ├── handle_table.rs       # FrameHandleTable: u64 -> Arc<PagePixels> / NativeSurfaceHandle (CVPixelBuffer/IOSurface/DXGI)
│       ├── presenter_bridge.rs   # 桥接 gpu_present::MacPresenter / PageCache / PrefetchHub + margin_fit 异步管线
│       └── loupe_sampler.rs      # 直接从 handle_table 借用已解码帧/纹理执行放大镜 UV 采样（零二次解码）
│
nsh/workbench/ext/
└── venire-rossi-reader-nshm/     # 薄 nshm 适配层（仅此处允许依赖 nsh-core；dlopen 或静态链接 rossi_reader_engine）
    ├── Cargo.toml                # 依赖 nsh-core (+ libc 若走 dylib 热加载，对齐 venire-wulfperl-native)
    └── src/lib.rs                # 注册原生模块命令，严格只收发 ID / key / handle / 轻量几何 JSON
```

### 2.1 与现有 `nsh/workbench/ext/` 模块的协作关系
1. **现状痛点（实测证据）**：`nsh/workbench/ext/venire-wulfperl-ffi/src/lib.rs:342-403` 中当前 `render_page` 对压缩包页面调用 `source.page_bytes(idx)` 后，将整页字节落盘写入 `~/.Freya/cache/wulfperl-nsh/<sha256[..24]>.<ext>` 并返回 `file://` URI。该路径存在三重问题：
   - 压缩包解压 → 磁盘写入 → UI 层重新读取解码，产生**多次内存与磁盘拷贝**；
   - 无 `session_id` / `epoch` 隔离，快速翻页或切书易触发旧帧回写竞态；
   - 无双轨 LRU（raw/enhanced）、无后台预取、无水平切分/自动裁边/放大镜共享帧。
2. **编译隔离策略**：沿用 `venire-wulfperl-native` 的 **featherweight `nsh-core` + `dlopen` 预编译 dylib** 策略（或将 `rossi_reader_engine` 编入 `/Volumes/BOX/rossi-target` 下的 `libvenire_rossi_reader_ffi.dylib`），确保 `nsh dev` / `nsh test` 增量编译不拉起 250+ crate 依赖树；所有 Cargo 构建强制使用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`。
3. **与 `venire-state-nshm`（Crux）边界**：`venire_state_core` 仅保存**跨页面轻量书签/阅读进度/设置**（`bookId`, `chapterId`, `pageIndex`, `readingMode`），严禁将高频 `viewport`、`magnifierCursor`、`frameHandle` 或 `PrefetchHub` 状态塞进 Crux `VenireViewModel`（符合 `venire-state-nshm/src/lib.rs` 既有的防泄漏约束）。

---

## 3. 零拷贝句柄桥接 `nshm` 边界清单（满足 AC #2）

### 3.1 严格禁令（Hard Guardrails）
以下数据**绝对禁止**穿过 JS ↔ `nshm` JSON 边界：
- 原始像素缓冲区（RGBA / BGRA / R8Unorm `Vec<u8>` / `Uint8Array`）
- Base64 编码图片字符串（`data:image/...;base64,...`）
- 压缩包原始字节流（CBZ/ZIP/RAR/7z/EPUB 二进制分片）
- 临时磁盘落盘拷贝作为主渲染通路（`file://` 落盘仅允许作为无 GPU Surface 时的显式降级 debug 路径，且不得作为 `rossi-reader-nshm` 默认契约）

### 3.2 允许跨边界传输的轻量数据类型（White-List）
仅允许以下四类标量/轻量结构通过 `nshm` JSON 往返：
1. **不透明句柄（Opaque Handles）**：`sessionId: u64`、`epoch: u64`、`frameHandle: u64`、`surfaceHandle: u64`（底层在 macOS 映射 `IOSurfaceID` / `CVPixelBuffer` 指针索引，在 Windows 映射 `DXGI` shared handle，在 Android/Vulkan 映射 `AHardwareBuffer` / `wgpu` 纹理句柄）。
2. **资源标识与缓存键**：`sourcePath` / `sourceUri`、`pageIndex: u32`、`pageKey: string`（`<epoch>:<pageIndex>:<variant>`）、`variant: "raw" | "enhanced" | "original_preview"`。
3. **纯几何与排版元数据**：`PresentationStep`（`stepIndex`, `pageIndex`, `slice`, `uvRect: [f32; 4]`）、`PageTrimRect`（`[f32; 4]`）、`LoupeGeometry`（`windowRect`, `drawRect`, `bitmapUvRect`, `clamped`）、`RadialSlotLayout`（槽位起止角、内外半径、命中 `itemId`）。
4. **缓存与预取统计投影**：`CacheStatsDto`（`cachedPages`, `rawPages`, `usedBytes`, `maxBytes`, `pinnedPage`, `prefetchInFlight`）。

### 3.3 `venire-rossi-reader-nshm` 接口清单（Contract Specification）

| 命令名 | 入参（JS → Rust，轻量 JSON） | 出参（Rust → JS，轻量 JSON） | 底层零拷贝机制 |
|---|---|---|---|
| `reader_open_session` | `{ sourcePath, readingMode, splitMode, trimEnabled, orderMode }` | `{ sessionId, epoch, pageCount, stepCount, firstStep }` | 创建 `ReaderSession` 并递增 `epoch`，绑定 `gpu_present::MacPresenter::open`，不解码全部页。 |
| `reader_close_session` | `{ sessionId }` | `{ ok }` | 释放 `SessionRegistry` 条目并取消 `PrefetchHub` 旧 `epoch` 任务，回收全部 `frameHandle`。 |
| `reader_update_layout_config` | `{ sessionId, readingMode?, splitDirection?, autoCrop?, spreadOffset?, rotationDeg? }` | `{ epoch, stepCount, landingStepIndex, visibleSteps[] }` | 纯计算调用 `rossi-reader-domain`（`page_split` + `trim` + `layout`），返回最新 `PresentationStep` 与 `uvRect`。 |
| `reader_set_anchor` | `{ sessionId, epoch, stepIndex, viewportW, viewportH, scaleFactor }` | `{ visibleFrames: FrameRefDto[], prefetchQueued: u32[] }` | 触发 `PrefetchHub::publish(epoch, anchor)`（`FORWARD=8, BACKWARD=4`），直接返回可见页的 `FrameRefDto { pageIndex, pageKey, frameHandle, surfaceHandle, width, height, uvRect, trimRect, ready }`。 |
| `reader_acquire_frame_handle` | `{ sessionId, epoch, pageIndex, targetW, targetH, variant }` | `{ ready, frameHandle, surfaceHandle, pixelFormat, width, height, stale }` | 命中 `PageCache` 时零拷贝借用 `Arc<PagePixels>` / GPU 纹理句柄并递增引用计数；未命中则异步解码并通过事件通知 `frame_ready(sessionId, epoch, pageKey, frameHandle)`。 |
| `reader_release_frame_handle` | `{ sessionId, frameHandle }` | `{ ok }` | 递减句柄引用计数，允许 `PageCache` 按 LRU 回收。 |
| `reader_present_to_surface` | `{ sessionId, frameHandle, nativeSurfaceId, dstRect, uvRect, filter }` | `{ presented, frameTimeUs }` | Rust 侧直接通过 `gpu_present`（Metal `IOSurface`/`CVPixelBuffer`、Windows `DXGI`、或 `nsh` GPU texture slot）提交帧，**像素全程不经过 JS 堆**。 |
| `reader_compute_loupe` | `{ sessionId, frameHandle, pointerX, pointerY, pageRect, viewportRect, zoomPercent, sizePx, mode, rotationDeg }` | `{ visible, disabledReason?, windowRect, drawRect, bitmapUvRect, sampleSurfaceHandle }` | 调用 `rossi-reader-domain::magnifier` 计算不拉伸 UV 与翻转窗口，直接返回复用的 `sampleSurfaceHandle`（同一帧句柄，零二次解码）。 |
| `reader_radial_resolve` | `{ menuId, pointerDx, pointerDy, activeRing, configRevision }` | `{ hitRing, hitSlot, itemId?, actionId?, moveToMenuId?, slotsLayout[] }` | 直接调用 `wulfperl::operation_binding::radial::{slot_layout, slot_at}` 与 `operation_binding_core` 绑定解析。 |
| `reader_memory_pressure` | `{ sessionId, level: "warning" | "critical", pinnedPageIndex }` | `{ evictedCount, remainingBytes }` | 调用 `PageCache::trim_memory(critical)`，保留 `pinned` 页并清理非保活 `enhanced` 缓存。 |

---

## 4. 放大镜交互与手势冲突防抢占设计（满足 AC #3）

参考 `vendor/rossi/lib/page/comic_read/widgets/magnifier/reader_magnifier_layer.dart` 的实战设计，在 NSH TSX 层实现 `RossiMagnifierOverlay.tsx` 时，必须锁定以下四条手势隔离不变量：

1. **观察者零拦截原则（Observer-Only Pointer Layer）**：
   - 未锁定时，放大镜浮层对指针事件采取**只观察不消费**（等效 `pointer-events: none` + 宿主容器捕获阶段只读监听），绝不抢占 `RossiReaderSurface.tsx` 的双指缩放（Pinch）、单指拖拽平移（Pan）、边缘点击翻页或条漫惯性滚动。
2. **手动双击锁定不进手势竞技场**：
   - 在触控模式下，通过轻量时间戳 + 位移阈值（`<= 300ms` 且位移 `<= 24dp`）判定双击锁定/解锁，不注册独占式双击手势识别器，防止延迟单次翻页点击响应。
   - **已锁定态**仅在顶部拖拽把手（Grip Handle）区域开启 `pointer-events: auto` 接收拖动，镜面其余区域仍保持穿透，确保用户可在锁定放大镜的同时正常缩放或翻页。
3. **状态互斥矩阵（Gesture Conflict Matrix）**：

| 当前活跃交互 | 放大镜状态（Hover / Touch / Locked） | 预期行为（单测断言基线） |
|---|---|---|
| 单指拖拽平移（已缩放 `scale > 1`） | Touch 未锁定 | 隐藏实时跟随镜片，平移优先，抬手不误触锁定 |
| 双指 Pinch 缩放中 | Hover / Touch | 缩放期间暂停采样更新（防抖动），Locked 态保持位置并在缩放 settle 后重算 `bitmapUvRect` |
| 单击左右边缘翻页 | Touch 未锁定 | 立即翻页，不因 300ms 双击窗口阻塞翻页；翻页后递增 `epoch` 自动作废旧页放大镜 |
| 双击（`<=300ms`, `<=24dp`） | Touch | 切换 `locked` 状态，不触发页面缩放重置 |
| 旋转页（`rotationDeg % 360 != 0`） | 任意模式 | Rust `magnifier::supported_for_rotation` 返回 `false`，UI 显式禁用并提示，不产生错位采样 |
| 横屏半页切分（`PageSlice::Left`/`Right`） | 任意模式 | 经 `bitmap_uv_rect` 将半页局部 UV 映射回完整位图 UV，保证边缘裁剪不拉伸、不越界到另一半页 |

---

## 5. `nsh-m3 FabMenu` vs 多环 `RadialMenu` 归属决策与测试计划（满足 AC #4）

### 5.1 组件归属边界
- **复用 `nsh-m3@0.3.3` `FabMenu` + `FabMenuItem`**（已验证存在于 `nsh/workbench/.nsh/types/nsh-m3.d.ts:1056-1088`）：
  - 适用场景：2–6 个平铺快捷操作（如移动端快速工具栏、单层阅读快捷开关、标准 M3E 浮动菜单）。
  - 禁止在 `venire-ui` 中另建仿制 `FabMenu`。
- **新建轻量 TSX `RadialMenu`（`nsh/packages/venire-ui/src/components/RadialMenu.tsx`）**：
  - 适用场景：Rossi 专属 1–3 同心环、8–64 槽位扇区轮盘、跨子菜单跳转（`moveToMenuId`）、按住呼出-滑动选中-松手触发（解决 `openingPointer` 挂载竞态）、键盘方向键环/槽导航与 `Focus` 锁定防泄漏。
  - **薄 UI 原则**：TSX 仅负责扇区 `<Canvas>` 绘制、主题色 token 绑定、弹簧入场与指针/键盘事件转发；所有配置校验、同心环 `band(level)` 布局（`SUBMENU_RADIUS_STEP = 60.0`）、`slot_at` 命中检测和 `InputDescriptor::Radial` 动作解析均由 Rust `wulfperl::operation_binding::radial` + `operation_binding_core` 通过 `reader_radial_resolve` 提供。

### 5.2 分层测试矩阵（供后续 NSH-72 实现阶段落地）
1. **Rust 单元测试（`rossi-reader-domain` & `rossi-reader-engine`）**：
   - `page_split`：横屏宽页 `LeftFirst`/`RightFirst` 切分、`find_landing_step` 锚点保持。
   - `trim`：`trim_rect_for_scroll` 条漫仅水平裁边、`coordinate_spread_trim` 双页保中缝。
   - `magnifier`：边缘 UV clamp 防拉伸、视口翻转 + 4dp 边界、半页切分 UV 映射、旋转页禁入。
   - `radial`：1–3 环 `slot_layout`/`slot_at` 命中、死区（`r < inner_radius`）取消、`moveToMenuId` 跳转。
   - `engine`：`epoch` 过期帧丢弃、`PageCache` 16 页 / 3 raw / 1GiB 预算与 `trim_memory(critical)` 保活 `pinned`。
2. **NSH / TypeScript 组件与冲突测试（`nsh/packages/reader-kit` & `venire-ui`）**：
   - 放大镜手势冲突单测：Pinch/Pan/翻页/双击锁定四向互不抢占。
   - `RadialMenu` 组件单测：打开后转发 `openingPointer` 拖拽松手触发、键盘焦点捕获不泄漏给翻页、跨环子菜单跳转；并与 `nsh-m3 FabMenu` 路由分界验证。
   - 顺手修复 R71 审计遗留 P1：`RossiReaderView.tsx` 中 `syncRestoredViewport` 补齐 `effect()` 响应式追踪。

---

## 6. 本轮只读验证命令、退出码与结果（Verbatim）

| # | 命令 | 工作目录 | 退出码 | 关键输出 / 结果 |
|---|---|---|---:|---|
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `/Users/glow/Base/Code/Freya/Venire` | `0` | `Data dir: /Users/glow/.zeron` / `Mode: synced` / `Engine: running (pid 695)` / **`IPC: not listening on 127.0.0.1:27654`** |
| 2 | `wc -l nsh/workbench/App.tsx nsh/packages/reader-kit/src/posture.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts nsh/packages/reader-kit/src/rossi/rossi_reader_lru.ts nsh/packages/reader-kit/src/rossi/RossiReaderView.tsx nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx` | `/Users/glow/Base/Code/Freya/Venire` | `0` | `App.tsx`: **437**（<=600 行红线通过）；`posture.ts`: 94；`rossi_reader_contract.ts`: 488；`rossi_reader_lru.ts`: 321；`RossiReaderView.tsx`: 288；`RossiReaderSurface.tsx`: 340 |
| 3 | `git status --short vendor/ flutter/ nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger nsh/workbench/App.tsx` | `/Users/glow/Base/Code/Freya/Venire` | `0` | `M nsh/workbench/App.tsx`、`? vendor/ptilo`、`m vendor/rossi`（均为会话前既有工作区状态，本轮零修改） |
| 4 | `/Users/glow/.nsh/bin/nsh --version` | `/Users/glow/Base/Code/Freya/Venire` | `126` | stderr: `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截 `~/.nsh` 执行，待宿主复跑） |

### 待宿主环境复跑清单（实现阶段启用）
在宿主机（无 `~/.nsh` 沙箱限制且外置盘 `/Volumes/BOX` 挂载）执行：
1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/rossi_reader_domain/Cargo.toml`
2. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/rossi_reader_engine/Cargo.toml`
3. `cd nsh/workbench && ~/.nsh/bin/nsh check --offline && ~/.nsh/bin/nsh test --target macos`
4. 确认 `nsh/workbench/App.tsx` 行数仍 `<= 600`，且 `vendor/` 保持零改动。
