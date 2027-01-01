---
id: NSH-83
title: 'rossi-reader-engine：Rosier 阅读器逻辑移植为框架无关 Rust 核心（分级解码 + 局部高清 + 翻页许可 + 内存预算）'
status: In Progress
assignee: []
created_date: '2026-12-29T15:30:00Z'
labels:
  - rust-first
  - rosier
  - rossi
  - reader
  - performance
  - p0
milestone: m-2
priority: high
ordinal: 83000
dependencies:
  - NSH-82
references:
  - vendor/rossi/vendor/rosier/src/viewer.rs
  - vendor/rossi/vendor/rosier/src/viewer/
  - vendor/rossi/vendor/rosier/src/turn.rs
  - vendor/rossi/vendor/rosier/src/turns.rs
  - vendor/rossi/vendor/rosier/src/resize.rs
  - vendor/rossi/vendor/rosier/src/thumbpool.rs
  - vendor/rossi/vendor/rosier/src/thumbcache.rs
  - vendor/rossi/vendor/rosier/src/archive.rs
  - vendor/rossi/vendor/rosier/src/book.rs
  - vendor/rossi/rust/rosier_backend/
  - vendor/rossi/rust/wulfperl/rosier_sources.json
  - vendor/rossi/rust/wulfperl/src/avif_native.rs
  - nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts
  - nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.ts
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
把 Rosier 阅读器中不依赖 GPUI 的决策逻辑，与 `rosier_backend` / `wulfperl` 的解码和调度能力，合并为**框架无关**的 `rossi-reader-engine`（位于 `vendor/rossi/rust/` 下，Venire 侧经 `core/rossi_rust` 软链接入）。Flutter FRB、NSH nshm、GPUI 都可以复用同一份核心。

### 移植清单

先逐一核对 `rosier_sources.json` 与 `rosier_backend/src/stubs.rs` 的现状，确认哪些模块已经抽取、哪些只是空壳。

| Rosier 来源 | 落地内容 |
| :--- | :--- |
| `viewer.rs::full_picture` / `update_detail` | 分级解码：首帧只解码到视口分辨率 → 放大后升档到 `WHOLE_MAX`（8K）→ 超过 8K 时只解码一次全尺寸缓冲，再按归一化可见区域 `[x0,y0,x1,y1]` 用 `resize::cut` 裁剪出屏幕分辨率的局部图；用 `detail_busy` + `detail_again` 合并连续请求，只处理最新视口 |
| `viewer/pages.rs` | 单页 / 双页 / 首页单独 / 左右开阅读方向的跨页规划 |
| `viewer/column.rs` | 条漫纵向连续布局与可见区间计算 |
| `viewer/loupe.rs` | 放大镜几何与采样区域 |
| `viewer/crisp.rs` | 小图锐化放大（`MOST = 64_000_000` 像素预算 + 原子 `stop` 取消），作为可选开关 |
| `turn.rs` / `turns.rs` | 翻页许可与方向性预取，与 Wulfperl `FsPageLoadScheduler`、`prefetch_policy.rs` 统一为同一套调度，不允许并存两套 |
| `thumbpool.rs` / `thumbcache.rs` / `queue.rs` | 轻重双线程池、`READ_BUDGET` 读闸门、带 `epoch` / `stale` 的可取消队列；底栏缩略图条与 NSH-69 共用同一实现 |
| `archive.rs` / `book.rs` / `open_book.rs` / `solid/*` / `rarset.rs` | ZIP（用 `chardetng` 识别非 UTF-8 条目名）、RAR、7z 固实、TAR、PDF、EPUB 的随机访问读取；固实包按窗口解压 |
| `resize.rs` | `fast_image_resize` 缩放，参数与 Rosier 一致 |

### 解码器

- **AVIF**：默认使用 Wulfperl `dav1d` 多线程解码。60 MP 页面的首帧路径要尽量避免先完整解码再整图缩放，可选手段包括按网格（grid）分块解码后边解边缩、ROI 优先。
- **超越 Rosier 的方向（实验开关，要附实测数据）**：本机 Apple M4 支持 VideoToolbox AV1 硬件解码。评估用它解码 AVIF 位流（失败时回退到 dav1d），Android 同理评估 MediaCodec AV1。Rosier 走 libmpv 软件路径，这里有明显的领先空间。
- **JXL**：沿用 Wulfperl 默认的 `jxl` 0.7 多线程直连后端。
- **Release profile**：与 Rosier `Cargo.toml` 的 release 配置（opt-level、LTO、codegen-units、panic）对齐，并同样使用 mimalloc，保证对比公平。

### 内存预算

- 按设备内存给出预算档位，桌面默认值参照 Rosier。60 MP 的全尺寸缓冲同一时间最多保留 1 份，离开当前页立即释放或降级为视口分辨率版本。
- 预取窗口受预算约束：快速翻页时只沿翻页方向预取，被越过的页在读档之前就取消。

### 边界

- 引擎 API 是纯 Rust 的命令 / 事件 / 句柄接口（如 `open(source) -> BookHandle`、`request(view_state) -> FrameSet`、`cancel(epoch)`），不包含 UI 类型。
- `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts` 与 `rossi_tile_crop_planner.ts` 里的计算逻辑迁到 Rust，TS 侧只保留类型和薄适配；现有 TS 单测改写为 Rust 单测或桥接契约测试。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `rossi-reader-engine` 实现上表全部能力，`cargo tree` 不含 `gpui` / `nsh-core` / `flutter_rust_bridge` / `libmpv`。
- [ ] #2 每个移植来源都有 Rust 单测，覆盖跨页规划、局部裁剪坐标、请求合并、取消、`epoch` 过期结果丢弃，并标注对应的 Rosier 源文件与符号。
- [ ] #3 无 UI 微基准（参照 Rosier `bench.rs` 的形式）在数据集 A 上给出：单页首帧解码耗时、全尺寸解码耗时、局部裁剪耗时、峰值内存，并与 Rosier 同一函数路径对比，结果不得更差。
- [ ] #4 硬件 AV1 解码实验得出结论：采纳（附数据）或放弃（附原因）。
- [ ] #5 `vendor/rossi` 按「先子后主」在 `venire` 分支提交，并在 OpenSpec 中记录抽取的文件与符号边界。
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-29，Rossi `venire` 分支独立 crate `rust/reader_engine/`，接口见 `nsh/migration/handoffs/nsh-83-reader-api.md`。本卡按总控要求只改 Rust、任务卡和专属交接。保留原有适配器变更，未提交、未更新 gitlink。

- `src/engine.rs::BookHandle` 走 `RosierMediaBackend::{list_pages,read_page_bytes}`，复用已抽取的 book、archive、solid、rarset，支持路径和有序文件列表。Wulfperl 的 `rosier_sources.json` 排除 viewer 系列，backend 的 heif、jxl 探尺寸与 resize 为替代实现。引擎使用实际解码尺寸与 FIR，JXL 走 Wulfperl 的默认 jxl-rs-mt。
- `src/avif.rs::preview` 使用 dav1d 与 mp4parse，8 位静图先缩 YUV 再转 RGBA。A 首张只有单个 av01 项，仍需整帧 AV1 解码。特殊格式回退 Wulfperl。`raster.rs::Plan`、`cut_with_stop`、`crisp` 对应 viewer 的全图、局部层和 Lanczos3 放大，256 行分段取消。缓存按页释放全尺寸图，8K 活动底图与全图共用预算。
- `src/layout.rs` 复用 Rosier book::Layout 并实现单列、放大镜、视口和裁剪几何。`scheduler.rs` 的 Queue 合并请求，复用 Wulfperl FsPageLoadScheduler、interleaved_prefetch_positions。上游 turn.rs 实际处理旋转，turns.rs 处理图库动态缩略图轮转。
- 后台无界面，内置盘 target 为 `build/perf/reader-target/nsh83`。在 crate 目录执行 `cargo test --offline --locked -j2`，1 项单测和 9 项集成测试全部通过。`cargo tree --offline --locked -p rossi-reader-engine` 无 gpui、nsh-core、flutter_rust_bridge、libmpv。
- `examples/probe.rs` 使用 mimalloc，开发构建单次只读 A，枚举 40 页，首张 9504×6336。1920×1280 首帧总计 251915 µs，其中读档 39328 µs、解码 174324 µs、缩放与转色 37637 µs。原尺寸档 8192×5461 底图和 1901×1267 局部层，解码 133876 µs、总计 611543 µs。同页平移读档与解码 0 µs、局部裁剪 10443 µs、总计 10485 µs。进程峰值 705642496 字节。并行构建期间的开发探针，未与 Rosier 同路径正式对照。
- 硬解暂不采用。本机 VTIsHardwareDecodeSupported(AV1) 为 true。A 首张 av1C 为 81 3f 02 00，要求硬件加速时 VTDecompressionSessionCreate 在 9504×6336 与 1920×1080 都返回 -12910，替换为对照配置 81 08 0c 00 两者均返回 0。会话创建探针不能代表实际硬解性能，Android MediaCodec 尚未验证。
- 剩余门禁包括 NSH-82/87 正式基线与对照、跨端实测、各归档格式逐一回归、NSH-69 共用缩略图池、TS 迁移与完整布局对照。当前为每书前台和预取各一个工作线程，未知条目按 64 MiB 估算读闸门，预算限制常驻缓存，未限制全部瞬时开销。NSH-84 当前同步 render 路径由宿主排队，自动预取仅在 request 路径启用。未运行 GUI。

2026-12-30 用户确认默认 1:1。此项取代上述默认视口降采样及 8K 封顶路径。显式选择适配时才按物理尺寸请求分级图。原像素模式保留活动页完整 RGBA，禁用按视口估算的自动预取，单页驻留可超过可选缓存预算。原点对齐整数物理像素。NSH-84 已收到同步说明。

后台执行 `cargo test --lib --test reader -j2 --offline --locked`，11/11 通过。覆盖 8195×31 透明渐变逐像素比较、横竖屏及平移共享同一分配、五类 AVIF 与 Wulfperl 结果逐字节对照。无界面开发探针读取 A 首张，1920×1280 视口返回 9504×6336 完整原图，无局部层，首次读档 69792 µs、解码 1833925 µs、缩放 0 µs，进程峰值 713785344 字节。同页平移复用相同 Arc，读档、解码和缩放均为 0 µs。未实测 GPU 呈现与正式基线，状态保持 In Progress。
2026-12-30 后续更新。默认 1:1 保持不变，原像素改为沿显示顺序预取一份邻页编码数据，取代完全关闭预取的临时处理。同步 render、render_ordered 及异步 request 已接入。新增排序、缓存统计与多格式归档测试。后台 19/19 通过，数据集 A 实测取消后原图与邻页缓存归零。详见 `nsh/migration/handoffs/nsh-83-sorting.md` 与 `nsh/migration/handoffs/nsh-83-prefetch-evidence.md`。正式基线及宿主验收尚未完成。

2027-01-01 GPUI 普通阅读的内存与翻页。Rossi 内部才能消除全尺寸临时副本、按调用方顺序交出解码结果并控制预读平面生命周期。改动限于 `rust/reader_engine/src/lib.rs::BasePixels`、`engine.rs::{BookHandle::render_base,BookHandle::preload_encoded,Book::decode_page,Book::read_ahead,CacheStats}`、`scheduler.rs::{Staged,Queue::take_encoded}`、`avif.rs::{decode,Planes,preview}`、`tests/order.rs` 和 `rust/wulfperl/src/decode.rs::decode_rgba_scaled`。边界与合并注意事项见 Rossi `docs/upstream-sync.md`。嵌套 Rosier 保持原样。现有同步和异步 API 保留自身缓存策略。

GPUI 单页原图保留 1:1。普通邻页按显示预算预解码，本地 12 MiB 用于编码单槽。超大静态 AVIF 可在一个邻页中暂存原生平面。内存充足且旧页纹理退出后，可继续转为 BGRA 图块，平面随即释放。宿主只传递纹理存活标记，Rust 决定预读。适应窗口和原像素分别检查像素一致性。三页原图 AVIF 后台进程峰值 1146.3 → 702.8 MiB，40 页另测每页停留 550 ms，39 次取帧中位 0.042 ms。计时不含 UI 与 GPU。详见 `nsh/migration/handoffs/20270101-0351_reader-to-coordinator_plain-reader-memory.md`。未提交、未更新 gitlink 或验收账本，维持 In Progress。

2027-01-01 超大压缩包与历史续读。参考 Rosier 8ff696f 的 `viewer.rs::Early::start` 与 `viewer/pages.rs::prefetch_spread`。原有适配层拿到句柄时已经逐项读完 ZIP 本地头，重新打开引擎还会再枚举。Rossi 增加 `rust/wulfperl/src/reader_source.rs::ReaderSource` 与独立读游标 `Cursor`，由 `lib.rs` 导出，复用 `zip_source.rs::MAX_ENTRY_BYTES`，`page_order.rs::sort_natural` 缓存大列表排序键。`rust/reader_engine/src/engine.rs::Pages` 和 `BookHandle::{from_index,start}` 复用会话目录，`tests/archives.rs` 检查受损无关条目、限额、同名和并发读。合并边界见 Rossi `docs/upstream-sync.md`，未改动嵌套 Rosier。

GPUI 在后台排序并保留恢复页的源下标，原尺寸静图可在原生组件挂载前解码。缩略图等待主图，邻页按剩余空间预读。1 GiB 乱序 30,000 页包交替测 5 轮，首页、按名恢复和末页从 Reader::open 到 CPU 图块的中位数分别由 1202、1192、1220 ms 降到 119、132、140 ms。引擎 23 项、Reader 无界面 72 项、实模 5 项及三页大图超分通过。Reader TS 155 项，入口与历史 15 项通过。当前 Skwir 工作树的编译阻塞、隔离宿主检查和完整复现条件见 `nsh/migration/handoffs/20270101-0351_reader-to-coordinator_plain-reader-memory.md`。未启动 GUI，未变更验收状态。
<!-- SECTION:NOTES:END -->
