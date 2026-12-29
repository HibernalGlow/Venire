---
id: NSH-84
title: 'nsh-gpu 阅读视口渲染器与 nshm Reader Facade（零 JS 热路径 + 分块上传 + 全链路埋点）'
status: In Progress
assignee: [astra-84]
created_date: '2026-12-29T15:30:00Z'
labels:
  - nsh
  - nshm
  - nsh-gpu
  - reader
  - performance
  - p0
milestone: m-2
priority: high
ordinal: 84000
dependencies:
  - NSH-82
  - NSH-83
references:
  - backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md
  - nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/src/lib.rs
  - nsh/spikes/reader-gpu/README.md
  - nsh/hosts/desktop-gpui/README.md
  - vendor/rossi/vendor/rosier/src/ui_split.rs
  - vendor/rossi/vendor/rosier/src/ui.rs
  - vendor/rossi/rust/gpu_present/
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
在 NSH 中用 `gpuView("venire-reader/viewport")` 承载 Reader 主画面。渲染器在 Rust 侧通过 `nsh-gpu` 的 `gpu_renderer` 注册，内部调用 NSH-83 的引擎。nshm 模块负责暴露 Facade 并生成 `.d.ts`。

### 先过门禁（与决策文档 §5 一致）

- **G1**：渲染器能在 NSH 0.11.1 的 macOS（AppKit）与 Android 后端运行，可以拿到帧回调和 present 时间点。以 `nsh/spikes/reader-gpu` 为起点，先恢复其 native 依赖并完成实测，同时关闭 NSH-10 AC #3。
- **G2**：缩放、平移、滚动不经过 JS。优先方案是原生手势配合 `AnimatedNode` 动画值，直接绑定到 `gpuView` props。如果 NSH 做不到，评估 `nsh-gpu` 输入 API 或给上游提补丁，并记录结论。
- **G3**：60 MP 页面上传不能导致渲染线程单帧卡顿。用暂存缓冲环分块上传，超过 GPU `max_texture_dimension_2d` 的页面切成多块纹理；纹理接缝按 Rosier `ui.rs` 的 `pad = ceil(shown / (2*(n-1))).max(1)` 处理，避免图集串色。

### 渲染器职责

- 分层合成参照 Rosier `ui_split.rs::pane_layers`：底层是旧帧或低清图，中层是当前页（或锐化层），顶层是局部高清覆盖层，位置为 `(ox + n0*dw, oy + n1*dh)`。
- 单页 / 双页 / 条漫纵向滚动三种模式，翻页过渡在渲染器内完成，动画参数由 TSX 以动画值形式传入。
- 放大镜叠层由渲染器绘制，几何规则来自引擎。
- 纹理生命周期跟随引擎的 `epoch` 与内存预算；离屏纹理按 LRU 回收；收到系统内存警告时降级。

### nshm Facade

- 命令：`open(sourceDescriptor)`、`goTo(page)`、`next/prev`、`setMode`、`setDirection`、`setFit`、`zoomTo`、`rotate`、`close`。
- 事件（低频）：`pageChanged`、`loadState`、`zoomChanged`、`error`。
- 字节和像素**只通过句柄与资源 ID 传递**，禁止 JSON 搬运图像或归档内容。
- 业务状态（进度、模式、设置、书签）同步到 `core/venire_state_core`（Crux），TSX 只消费 ViewModel。

### 埋点（服务 NSH-82 / NSH-87）

- 在 `VENIRE_OPTRACE=<path>` 环境变量下输出与 Rosier `optrace` 同 schema 的 JSONL。未设置时埋点完全编译剔除或零开销。
- 分段记录：`input → engine → archive read → decode → resize → upload → present`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 G1、G2、G3 都有实测结论，并回填到决策文档。任何一项不通过，都要先把替代方案写清楚并经用户确认，才能继续实现。
- [ ] #2 用 Instruments 或埋点证明：翻页、缩放、平移、滚动期间 JS 线程没有逐帧调用。
- [ ] #3 数据集 A 在 200% / 400% 缩放与 1:1 下，无整图卡顿、无接缝色边（附截图）。
- [ ] #4 `venire.jsonl` 通过 NSH-82 的 schema 校验，NSH-82 harness 能完整驱动 NSH Reader 跑完全部操作。
- [ ] #5 NSH-82 对比中，本卡负责的链路各段均不回归；如有回归，要定位到具体阶段并修复。
- [ ] #6 `nsh check --offline` 零报错，Rust 与桥接契约测试通过。
<!-- AC:END -->

## 2026-12-30 后台验证记录

- 状态为 In Progress，AC 0/6。按用户最新要求，默认原像素，所有检查仅后台、无窗口。未运行桌面或手机界面，未注入输入。
- 新增 `nsh/workbench/ext/venire-reader`，在 `nsh/workbench/nsh.json` 注册。Reader 命令与 GPU 事件见 `nsh/migration/handoffs/nsh-84-reader-api.md`。采用 NSH-83 的实际路径 `vendor/rossi/rust/reader_engine`，经 `core/rossi_rust` 软链构建会令 rosier_backend/build.rs 解析到错误的 core/vendor/rosier。
- 单双页请求完整原图，默认 1:1。原图纹理在主动适配、缩放时复用。平移逻辑点只乘一次屏幕倍率，取整并限制到图像边缘。未完成的缩略图、原始尺寸不符、未完成过渡都不能报 ready。条漫使用显式宽度适配。后台线程处理本地打开、在线解析与解码，GPU 通过 GpuWaker 唤醒。上传用三个 8 MiB 缓冲区，每帧至多一次分块拷贝，接缝带邻接像素。
- `CARGO_TARGET_DIR="$PWD/build/perf/reader-target" cargo +1.98.1 test --lib --locked --offline -j2 --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml` 实测 6/6。包含生成声明、非法描述符、旧请求丢弃、分块与局部覆盖、宽度超过设备单纹理上限的像素读回、真实 demo.cbz 以 2× 密度显示到 64×96 物理像素首帧与四角、缩放重置、192×128 横屏旋转。未使用数据集 A 做 GPU 性能或截图验收。
- 离屏 `build/perf/reader-target/nsh84-check-v2.jsonl` 经 NSH-82 `reference.parse_event` 校验 6/6，input 为 startup、next、setFit、setFit、zoomTo、rotate，t 为相对追踪起点的操作开始秒数。未伪造键盘输入。旁路 `.stages.jsonl` 使用 on_gpu_done，未填 presentMs。主机实际呈现需宿主或外部观测。
- 未闭环的项目包括 G1 双端实机呈现、G2 原生手势端到端 JS 调用证据、G3 数据集 A 无卡顿与真实截图、NSH-82 全链路对比、整工作台 nsh check、系统内存警告接入、Crux 模式设置与书签同步。进度由 NSH-86 从 pageChanged 送既有 StateFacade。NSH-10 spike、共享决策与账本未动。无正式基线，不做性能结论。
