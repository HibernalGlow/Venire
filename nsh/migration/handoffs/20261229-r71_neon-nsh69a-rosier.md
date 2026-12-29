# 20261229-r71_neon-nsh69a-rosier — NSH-69 轨道 A：Rosier 缩略图调度与 96MB 内存预算引擎 Rust-first `nshm` 接入方案

- **任务 ID**：`V29-R71-NEON-NSH69A-ROSIER-PLAN`（Track A · 架构设计 / 只读核对）
- **关联任务**：`backlog/tasks/nsh-69 - Rosier-缩略图调度与内存预算引擎接入-NSH-图库-轻重线程池-可见集重排-96MB-ThumbCache.md`
- **参考审计**：`nsh/migration/handoffs/20261229-r68_hel-nsh69-71-audit.md`、`backlog/archive/openspec-changes/integrate-rosier-into-wulfperl/tasks.md`
- **状态**：`PLAN_READY`（架构与边界设计完稿；本轮为只读核对与方案输出，未修改任何代码，**未标记代码实现为 VERIFIED**）
- **约束合规**：
  - 未执行 `git commit`
  - 未改动 `vendor/`（`vendor/rossi/vendor/rosier`、`vendor/rossi/rust/wulfperl`、`vendor/rossi/rust/rosier_backend` 均保持只读）
  - 未触碰共享热点：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`（实测 436 行 ≤ 600）

---

## 1. 自主验证与环境核对证据

| 检查项 | 执行命令 | 退出码 | 实测结果摘要 |
|---|---|---:|---|
| Zeron 连接状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `App.tsx` 与热点文件检查 | `wc -l nsh/workbench/App.tsx && git status --short -- vendor/ nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ nsh/workbench/App.tsx` | `0` | `436 nsh/workbench/App.tsx`；`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx` 无改动（`vendor/ptilo` `?`、`vendor/rossi` `m` 为既有仓库状态，本任务未修改） |
| Rosier 滚动/预取锚点 | `grep -nE "want_ahead\|want_rows_ahead\|set_wanted\|ThumbCache\|scroll_dir" vendor/rossi/vendor/rosier/src/ui_browse.rs` | `0` | 命中 `ui_browse.rs` 行 `114`、`1144`、`1170` 等调用点 |
| NSH 原生桥调用面 | `grep -rnE "WulfperlBridge\|venire-wulfperl-native" nsh/workbench/src nsh/workbench/pages nsh/packages/venire-ui/src nsh/packages/reader-kit/src` | `0` | 所有前端调用均经由 `nsh/workbench/src/wulfperlBackend.ts` 汇聚 |
| NSH 0.11.1 类型面 | `ls -la nsh/workbench/.nsh/types/nsh/` + 检查 `types.d.ts` / `index.d.ts` | `0` | 确认 `<Image src>` 仅支持 `string \| ImageAsset`，`<List>` 原生提供 `onViewableItemsChange` / `onPrefetch` / `onScroll` / `ReadonlyListSource<T>`，另提供 `gpuView` |

---

## 2. 上游 `vendor/rossi/vendor/rosier`（`v0.23.0` / `8ff696f9`）真实 API 只读核对

上游 `rosier`（MIT，Rust edition 2024）的缩略图子系统集中在 6 个文件，其中 **核心调度与缓存层完全无 GPUI 依赖**：

### 2.1 `src/thumbpool.rs`（轻/重双线程池 + 可见集重排 + 磁盘排队 + 读预算门控）
- **关键常量**：
  - `MIN_HEAVY_WORKERS = 4`，`heavy_workers(light) = light.max(MIN_HEAVY_WORKERS)`
  - `FEW = 4`（低内存节流模式 `Pool::set_few(bool)`，把轻/重并发上限均压到 4）
  - `READ_BUDGET = 512 << 20`（512 MiB 全局并发整文件读入字节门控 `static READS: thumb::Gate`）
  - `IDLE_COLLECT = Duration::from_secs(2)`（工作线程空闲 2s 触发 `libmimalloc-sys::mi_collect(true)` 归还堆页）
- **核心类型与 API**：
  - `Job { i: usize, entry: Entry, side: u32, epoch: u64, keep: bool, blur: Option<u32> }`，去重键 `(i, side, epoch)`
  - `Done { i: usize, side: u32, epoch: u64, image: Option<Bgra> }`
  - `Pool::start(light_workers) -> (Pool, async_channel::Receiver<Done>)`
  - `Pool::set_wanted(jobs: Vec<Job>)` / `Pool::set_few(bool)` / `Drop`（置 `closed = true` 并唤醒双 `Condvar`）
- **轻/重分流与可见集重排机制**：
  1. `set_wanted(jobs)` 用新的 `wanted: HashMap<Key, usize>`（`key -> rank`）整体替换旧表，调用 `rerank(&mut heavy, &wanted)` 丢弃已离屏的 heavy 排队任务并按新 `rank` 重排，再以 `not_waiting(jobs, &heavy)` 刷新 `light` 队列。
  2. Light worker 优先查磁盘缓存 `thumb::cached()`；若未命中且 `thumb::is_heavy(&entry)`（`Kind::Video || !entry.is_jpeg()`），将该任务从 `running` 移除、通过 `place()` 按 `wanted` 中的 `rank` 二分插入 `heavy` 队列并 `heavy_cv.notify_one()`，**绝不阻塞轻量 JPEG/磁盘命中快通道**。
  3. **取消与防抖**：`read_ahead()` 在真正触发磁盘读取前再次检查 `st.wanted.contains_key(&key)`，已离屏任务在 I/O 前直接丢弃；`reads_whole(e)` 对整文件读取（非流式 TIFF 外的图片与 PDF）申请 `READS` 字节配额，对 ZIP/CBZ/CBR/CB7 归档仅按需读取成员而不占整包配额。
  4. **机械盘轮转**：`disk::line_of(&path)`（Linux `/sys/dev/block/.../queue/rotational`，Windows `IOCTL_STORAGE_QUERY_PROPERTY`，macOS 返回 `None`）串行化同盘 HDD 寻道，避免随机读抖动。

### 2.2 `src/thumbcache.rs`（泛型 `ThumbCache<T>` · 96 MiB / 24 MiB 内存预算引擎）
- **关键常量**：
  - `BUDGET_BYTES = 96 << 20`（96 MiB 默认预算）
  - `SMALL_BUDGET_BYTES = 24 << 20`（24 MiB 低内存模式）
  - `APART = 1 << 63`（独立/非主网格 epoch 掩码）
- **容量计算公式（`capacity()`）**：
  - `px = thumb::px(side)`（去掉高位 `WHOLE` 标志位）。
  - 方格模式（Square）：`per = px * px * 4`，`floor = 96`；整图比例模式（`side & WHOLE != 0`）：`per = px * px * 8`，`floor = 48`。
  - 正常模式：`(BUDGET_BYTES / per).max(floor)`；低内存模式：`(SMALL_BUDGET_BYTES / per).max(floor / 4)`。
  - 举例：`320px` 方格 ≈ `409.6 KB/张` → 96 MiB 约 245 张；`512px` 方格 ≈ `1 MiB/张` → 96 张（恰好触达 `floor = 96`）。
- **核心生命周期与防闪烁/防抖动不变量**：
  - `begin_frame()` → 渲染可见项调用 `saw(i)` → 渲染后调用 `want_ahead(i) -> bool`（当 `visible.len() + ahead.len() >= capacity()` 时立即停止预取，**根治“解码→淘汰→再请求” thrashing 死循环**）。
  - `Ask { tiles: Vec<usize>, side: u32, epoch: u64, results: u64 }`：结构相等即跳过 `Pool::set_wanted`，零冗余调度。
  - `set_side(side)` → `make_anew()`：缩放格寸时把当前 `visible` 项保留在 `stale` 槽位继续显示，仅丢弃离屏项，**彻底消除缩放白屏闪烁**。
  - `remap(Fn(usize) -> Option<usize>) -> Vec<T>`：目录增量刷新/删除/排序变化时按新旧索引映射保留有效缓存并递增 `epoch`，返回需释放的旧句柄 `Vec<T>`。
  - `evict() -> Vec<T>`：FIFO（`VecDeque<usize>`）驱逐，严格跳过 `visible` 与 `ahead` 集合（重新推回队尾），返回被驱逐的 `Vec<T>` 供宿主释放资源。
  - `take(i, side, epoch, Option<T>) -> (bool, Option<T>)`：校验 `epoch` 与 `side` 一致后入表，过时结果直接丢弃并返回释放对象。

### 2.3 `src/thumb.rs`、`src/pixels.rs`、`src/ui_browse.rs`
- **分档尺寸与派生复用（`thumb.rs`）**：
  - 档位：`SMALL_PX = 160`、`SQUARE_PX = 320`、`512`、`768`，高位 `WHOLE = 1 << 31`。
  - `160` 档复用磁盘 `320` 缓存内存下采样；`from_larger()` 从已有 `512`/`768` 磁盘缓存直接缩放派生小尺寸，不重读原图。
  - **两级优先级内存门控 `Gate`**：`HEAVY_BUDGET = 1536 << 20`、`HEAVY_SLOTS = 4`、`MAX_DECODED_BYTES = 1 << 30`，`Turn::First`（阅读器主视图）严格优先于 `Turn::Thumbnail`（图库缩略图）。
  - **磁盘缓存键与写冲突保护**：FNV-1a 哈希 `(path, size, mtime, profile/tone-map, turn_quarter)`，两级分片 `<side>/<h[..2]>/<h>.jpg`，写回前以 `written_over(e)` 核对纳秒 `mtime_ns` 防覆盖新文件。
- **方向感知预取策略（`ui_browse.rs`）**：
  - 静止且当前 `thumbs.wanted` 非空时直接返回，优先确保首屏可见瓦片最快出图；
  - 静止且首屏已齐：预取 **向下 `2 * page` 行 + 向上 `1 * page` 行**；
  - 向下滚动中：只提交 `first..last` + `last..n`（受 `want_ahead()` 容量封顶）；
  - 向上滚动中：只提交 `first..last` + `(0..first).rev()`。

### 2.4 移植边界判定（保留 vs 剔除/替换）
| 上游模块/机制 | 处置策略 | 原因 |
|---|---|---|
| `thumbcache.rs` (`ThumbCache<T>`, `Ask`, `remap`, `evict`, `stale`) | **全量吸收（纯 Rust 重建于 `core/venire_thumb_core`）** | 零 UI 依赖，逻辑严密且有完整不变量 |
| `thumbpool.rs` (双池、`rerank`、`place`、`READ_BUDGET`、取消检查) | **全量吸收，解耦 `libmimalloc-sys`** | 用可选 `AllocatorTrimHook` trait 替代硬编码 `mi_collect(true)`，避免与 NSH/Flutter 宿主分配器冲突 |
| `thumb.rs` (`Gate`、`side_for`、`from_larger`、分片磁盘缓存、`mtime_ns`) | **吸收核心算法，解码走 `ThumbDecoder` trait** | 不引入 `libmpv`/视频帧提取；AVIF/JXL 委托 `wulfperl` 的 `dav1d` + `jxl-rs-mt`，其余复用 `rosier_backend` |
| `disk.rs` (`Line` 旋转盘轮转) | **轻量内置（macOS 为 no-op，Linux/Windows 保留）** | 零外部重依赖，跨平台友好 |
| `gpui` / `ui_browse.rs` / `mpv.rs` / `video.rs` / `glass::blurred` | **彻底剔除** | 违反零 GPUI / 零 `libmpv` 护栏；隐私模糊如未来需要可按需通过可选后处理 trait 注入 |

---

## 3. 现状核对：`venire-wulfperl-native` / `venire-wulfperl-ffi` / `rosier_backend` / NSH 0.11.1

1. **`nsh/workbench/ext/venire-wulfperl-native`**（`nsh-core = "0.11.1"`, `libc = "0.2"`, 独立 `[workspace]`）：
   - 极薄 `#[native_module("venire-wulfperl-native")]` 壳层，暴露 `WulfperlBridge`（`backend_status` / `available_roots` / `list_directory` / `tag_index` / `edit_tag` / `open_source` / `render_page`），通过 `dlopen`/`dlsym` 调用预编译 `libvenire_wulfperl_ffi.{dylib,so,dll}` 的 `venire_wulfperl_dispatch_json` + `venire_wulfperl_free_string`。
   - **设计价值**：把 250+ crate 依赖隔离在 `venire-wulfperl-ffi` 中，保证 `nsh dev` / `nsh test` 重编仅需数秒。
2. **`nsh/workbench/ext/venire-wulfperl-ffi`**（`cdylib` + `rlib`, 独立 `[workspace]`）：
   - 依赖 `wulfperl = { path = "../../../../vendor/rossi/rust/wulfperl", default-features = false }`。
   - **现状缺口**：完全没有缩略图池与内存预算缓存；`list_directory` 对直读图（jpg/png/webp/gif/bmp）直接吐出原始大图 `file://` URI，对归档/PDF/TIFF/HEIC/JXL 吐出 `None`；`render_page` 逐页落盘到 `~/.Freya/cache/wulfperl-nsh/<sha256[..24]>.<ext>`。这在万级图库下会直接导致大图全量解码 OOM 与主线程卡顿。
3. **`vendor/rossi/rust/rosier_backend`**（位于 `vendor/`，本任务只读）：
   - 通过 `build.rs` 声明式提取上游 `by_path/query/queue/xml/comic_info/exts/pixels/decoder/solid/rarset/archive/media/book`，已提供 `RosierMediaBackend::generate_thumbnail_with_decoder(...)`、`MediaSource`、`MediaEntry`、`ThumbnailSpec`。
   - 尚未提取 `thumbpool`/`thumbcache`/`thumb`/`disk`（OpenSpec `integrate-rosier-into-wulfperl` Task 2.3–2.4 仍为 `[ ]`）。
4. **NSH 0.11.1 真实能力边界（实测 `nsh/workbench/.nsh/types/nsh/{types,index}.d.ts`）**：
   - `<Image src?: string | ImageAsset placeholder?: string | ImageAsset />` 与 `Image.prefetch(src)` **仅接受 URL（`file://` / `asset:/` / `data:` / `http(s):`）或 `ImageAsset`，不接受 JS 侧裸 `Uint8Array` BGRA 像素缓冲**。
   - `<List>` 原生提供 `onViewableItemsChange`、`onPrefetch({ first, last })`、`onScroll`、`onScrollEnd`、`numColumns` 及支持高达 4,194,304 行的惰性 `ReadonlyListSource<T>`。
   - 另存在 `gpuView(name, spec)`（`nsh-gpu` `gpu_renderer`）用于未来需要自定义原生 GPU 纹理管线的高阶场景。

---

## 4. Rust-first `nshm` 接入方案与 Crate 边界（零 `vendor/` 改动）

### 4.1 分层架构与 Crate 边界图

```
┌────────────────────────────────────────────────────────────────────────────┐
│ NSH Workbench TypeScript (nsh/workbench/src/wulfperlBackend.ts + Gallery)  │
│  • <List onViewableItemsChange / onScroll / numColumns>                    │
│  • 节流 + 行段去重 → 仅传 viewport(first, last, scrollDir, tilePx, mode)   │
│  • 接收轻量 ThumbReadyEvent { index, epoch, side, uri: "file://...", w, h }│
│  • <Image src={uri} placeholder={staleUri} /> (零 base64 / 零像素拷贝)      │
└───────────────────────────────▲────────────────────────────────────────────┘
                                │ nshm (nsh-core 0.11.1) — 轻量 JSON / 结构句柄
┌───────────────────────────────┴────────────────────────────────────────────┐
│ nsh/workbench/ext/venire-wulfperl-native (薄壳 #[native_module])           │
│  • 继续保持零重依赖 + dlopen/dlsym，保证 nsh dev/test 秒级编译              │
│  • 新增 WulfperlBridge 缩略图方法（或独立 #[native_object] ThumbSession）   │
└───────────────────────────────▲────────────────────────────────────────────┘
                                │ C-ABI (venire_wulfperl_dispatch_json)
┌───────────────────────────────┴────────────────────────────────────────────┐
│ nsh/workbench/ext/venire-wulfperl-ffi (cdylib + rlib 宿主胶水层)           │
│  • 链接 core/venire_thumb_core + wulfperl (default-features = false)       │
│  • 实现 ThumbDecoder trait：                                               │
│      - 常规图/归档/PDF/EPUB → 调 wulfperl / rosier_backend 只读 API        │
│      - AVIF/JXL → 调 wulfperl dav1d + jxl-rs-mt                            │
│      - Video → 返回 Unsupported(VideoNotSupported)，绝不引入 libmpv        │
│  • 持有进程级 SessionMap<SessionId, ThumbEngine>                           │
└───────────────▲───────────────────────────────────────────▲────────────────┘
                │ (纯 Rust 依赖，零 nsh-core/FRB/GPUI)      │ (只读使用，不改 vendor/)
┌───────────────┴────────────────────────┐  ┌───────────────┴────────────────┐
│ NEW: core/venire_thumb_core            │  │ READ-ONLY: vendor/rossi/rust/  │
│  • cache.rs   — 泛型 ThumbCache<T>     │  │  • wulfperl                    │
│  • pool.rs    — 轻/重双池 + rerank     │  │  • rosier_backend (contract)   │
│  • gate.rs    — READ/HEAVY 双优先级门控│  │  • vendor/rosier (v0.23.0 参考)│
│  • disk_cache.rs — 分片落盘/from_larger│  └────────────────────────────────┘
│  • prefetch.rs — 方向感知预取规划器    │
│  • disk_line.rs — HDD 轮转(macOS noop) │
│  • decoder.rs — ThumbDecoder trait     │
└────────────────────────────────────────┘
```

### 4.2 关键边界决策与理由

1. **为什么新建 `core/venire_thumb_core`，而不是修改 `vendor/rossi/rust/rosier_backend`？**
   - 严守任务红线 **“不改 `vendor/`”**；
   - 符合 `AGENTS.md` 与仓库现有布局（`core/venire_state_core`、`core/venire_novel_core`、`core/venire_bubbles_core` 均为零 `nsh-core`、零 FRB 的纯 Rust 核心 crate）；
   - 通过 `ThumbDecoder` trait 倒置依赖，使 `core/venire_thumb_core` 既不反向绑定 `vendor/rossi`，又可在 NSH（`venire-wulfperl-ffi`）、Flutter/FRB（后续直接接入）、未来 GPUI 宿主间 100% 共享同一套调度与 96 MB 预算内核。
2. **为什么继续挂在 `venire-wulfperl-native` + `venire-wulfperl-ffi`，而不是另起一个直接静态链接的 `venire-thumb-nshm`？**
   - 直接在 `nsh/workbench/ext/` 新建静态链接 `wulfperl` + `rosier_backend` 的 `nshm` crate，会把 250+ 解码 crate 拉入 NSH CLI 每次热编译路径，拖慢全团队 `nsh dev`/`nsh test`；
   - 沿用 `venire-wulfperl-native`（薄 `dlopen` 壳）+ `venire-wulfperl-ffi`（预编译 `cdylib`）可复用同一份 `DirectoryIndex` / `MediaSource` 会话，且把缩略图会话与图库浏览绑定在同一 Rust 进程内存中，避免跨 dylib 重复维护目录表与两份 `Gate` 内存预算。
   - 两者不冲突：若未来需要脱离 `wulfperl` 的独立测试壳，只需在 `venire-wulfperl-ffi` 提供 `rlib` feature 供集成测试直连。
3. **与 Rossi 文件管理器的职责边界**：
   - 缩略图引擎**严格只读**（索引消费、解码、缓存落盘、驱逐）；一切重命名/移动/删除/回收站由 Rossi 文件管理器执行。
   - 文件变更后，宿主向引擎发送 `remap_entries`（传入新旧 `source_id` 列表或 `Vec<Option<usize>>` 映射），引擎调用 `ThumbCache::remap` 保留未变项、递增 `epoch` 并丢弃在途旧任务。

---

## 5. 零拷贝与 96 MB `ThumbCache` 数据面设计（NSH 0.11.1 务实落地方案）

### 5.1 关键约束辨析：为什么不能走“JS 传 `Uint8Array` / `data:image/jpeg;base64`”
- NSH 0.11.1 的 `<Image src>` 不支持直接绑定裸 `Uint8Array` BGRA 缓冲；
- 若走 `data:image/...;base64,...` 跨 `nshm`→QuickJS，会造成 **33% 膨胀 + Rust 编码 + JS 字符串分配 + NSH 解码** 三重拷贝，1000 张缩略图即撑爆 JS 堆。

### 5.2 P0 主方案（推荐）：零 JS 像素拷贝 `file://` 磁盘句柄数据面 + Rust 96 MB 预算闭环
1. **Rust 侧解码与分片落盘（Zero-JS-Copy）**：
   - `ThumbPool` 在轻/重池中解码并缩放到目标档位（`160 | 320 | 512 | 768`，支持 `WHOLE` 标志与 `from_larger()` 派生复用），编码为紧凑 JPEG（或 WebP，quality 82–85，典型 15–40 KB），原子写入 `~/.Freya/cache/venire-thumbs/<side>/<h[..2]>/<h>.jpg`（写前校验 `mtime_ns`，临时文件 `rename` 防半写脏图）。
   - 若命中磁盘缓存，Light worker **零像素解码、零磁盘写入**，直接返回已有 `file://` URI 与宽高元数据。
2. **Rust `ThumbCache<ThumbHandle>` 精准控管 96 MB / 24 MB 预算**：
   - `ThumbHandle { uri: String, width: u32, height: u32, est_decoded_bytes: usize, side: u32 }`。
   - 虽然像素最终由 NSH 原生图片管线从 `file://` 直接 mmap/解码入纹理（**不经过 JS 堆**），Rust 仍按 Rosier 精确公式（`px * px * 4` 方格 / `px * px * 8` 整图，`96 MiB` 桌面默认、`24 MiB` 移动/低内存模式）计算 `capacity()` 并执行 `evict()`：
     - 超过预算时 `evict()` 按 FIFO 驱逐非 `visible`/非 `ahead` 条目，并将 `evicted_indices: Vec<usize>` 随 `poll_ready` 一起回传 TS；
     - TS 层收到 `evicted_indices` 后立即清理对应 Map 引用，使离屏 `<List>` 回收单元不再持有旧 URI/纹理引用，从而把宿主原生图像解码内存稳稳锁死在 96 MB（移动 24 MB）预算内。
   - **缩放防闪烁**：网格列数/瓦片尺寸切换调用 `set_tile_side(tile_px)` → `ThumbCache::set_side()`，将当前可见项转入 `stale` 槽位；TS 将 `stale.uri` 传给 `<Image placeholder={staleUri} src={freshUri} />`，实现 **零白屏平滑切换**。
3. **P1/P2 可选演进路径（`nsh-gpu` `gpuView` 真 GPU 零拷贝纹理）**：
   - `ThumbCache<T>` 保持泛型 `T`；若后续实测 `<List>` + `<Image file://>` 在 120Hz 超快滚（>50,000 张）下出现平台图片解码队列瓶颈，可在不改 `core/venire_thumb_core` 的前提下，将 `T` 从 `ThumbHandle(file://)` 切换为 `GpuTextureHandle`，通过 NSH 0.11.1 原生 `gpuView` + `nsh-gpu` 直接上传 BGRA 纹理。

---

## 6. 轻重线程池、并发门控、可见集重排与 NSH `<List>` 协议

### 6.1 平台自适应预算档位
| 参数 | Desktop 默认（macOS/Linux/Win） | Mobile / Low-Memory（`set_few(true)` + `small`） | 来源依据 |
|---|---:|---:|---|
| `ThumbCache` 预算 | `96 MiB` (`BUDGET_BYTES`) | `24 MiB` (`SMALL_BUDGET_BYTES`) | `rosier/src/thumbcache.rs` |
| `capacity()` 保底 | Square `96` / Whole `48` | Square `24` / Whole `12` | `rosier/src/thumbcache.rs` |
| Light workers | `min(cores, 8)`（默认） | `4` (`FEW`) | `rosier/src/thumbpool.rs` |
| Heavy workers | `light.max(4)` (`MIN_HEAVY_WORKERS`) | `4` (`FEW`) | `rosier/src/thumbpool.rs` |
| `READ_BUDGET` | `512 MiB` | `128 MiB` | `rosier/src/thumbpool.rs` |
| `HEAVY_BUDGET` / `SLOTS` | `1536 MiB` / `4` | `384 MiB` / `2` | `rosier/src/thumb.rs` |
| `IDLE_COLLECT` | `2s` 空闲触发可选内存回收钩子 | `2s` 空闲触发可选内存回收钩子 | `rosier/src/thumbpool.rs` |

### 6.2 任务路由与取消状态机
1. **视口更新**：NSH `<List>` 的 `onViewableItemsChange` + 节流 `onScroll` 计算 `(first_row, last_row, cols, scroll_dir: Idle | Down | Up, tile_px)`；若 `(first_row, last_row, scroll_dir, tile_px)` 与上次一致则 **完全不调用 `nshm`**。
2. **Rust 侧计划与去重**：
   - `cache.begin_frame()` → 标记 `visible`（`first..=last` 索引）；
   - 按 `ui_browse.rs` 同款策略填充 `ahead`：
     - `Idle` 且 `visible` 有缺口：跳过预取，100% 算力供给首屏可见项；
     - `Idle` 且首屏就绪：预取向下 `2 * page` 行 + 向上 `1 * page` 行；
     - `Down`：仅预取 `last+1..total`，受 `cache.want_ahead(i)` 容量上限截断；
     - `Up`：仅预取 `(0..first).rev()`，受 `cache.want_ahead(i)` 容量上限截断；
   - 生成 `ask = cache.ask()`；若 `ask == last_ask` 直接返回，否则调用 `pool.set_wanted(cache.jobs(&ask, &entries))`。
3. **双池执行与 I/O 前取消**：
   - Light worker 取队头 → 查分片磁盘缓存（命中直接发 `Done`）→ 若 `is_heavy`（非 JPEG 原图、CBZ/CBR/CB7/PDF/EPUB 封面、AVIF/JXL/TIFF）转投 `heavy` 队列按 `rank` 插入；
   - Heavy worker 取队头 → 执行 `read_ahead` 前二次检查 `st.wanted.contains_key(&key)`（已离屏则立即取消，零磁盘 I/O）→ 申请 `READ_BUDGET` 与 `HEAVY_BUDGET(Turn::Thumbnail)` → 解码并写入分片磁盘缓存 → 发 `Done`；
   - 当阅读器主视图请求单页解码时，走 `Turn::First` 高优通道，自动压制后台图库缩略图重解码。
4. **批量交付（Batch Drain）**：
   - TS 通过单次 `poll_ready(session_id, max_batch = 32)`（或 `requestAnimationFrame` / 16ms 定时器驱动，有待处理任务时才活跃，队列空时自动休眠）一次性拉取 `{ ready: ThumbReadyItem[], evicted: number[], pending: number }`，合并为单次 React state 更新，避免每张图一次桥接抖动。

### 6.3 `nshm` 接口契约草案（挂载于 `WulfperlBridge`）
在 `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs` 新增以下薄转发方法（经既有 `dispatch_json` 转发至 `venire-wulfperl-ffi`，保持 ABI 零破坏）：

```rust
// 1. 为当前目录/集合绑定缩略图会话（复用 list_directory 产出的 entries，避免重复扫盘）
pub fn thumb_open_session(&self, request_json: String) -> String
// Input:  { sessionId, rootPath, entries: [{ index, sourceId, path, kind, size, mtimeSecs, mtimeNanos }], tilePx, whole, lowMemory }
// Output: { ok, sessionId, epoch, side, capacity }

// 2. 上报可见集与滚动方向（内部完成 Ask 去重 + set_wanted + rerank + evict）
pub fn thumb_set_viewport(&self, request_json: String) -> String
// Input:  { sessionId, first, last, cols, pageRows, scrollDir: "idle"|"down"|"up", tilePx? }
// Output: { ok, epoch, side, submitted, evicted: [usize], hits: [{ index, uri, staleUri?, w, h }] }

// 3. 批量拉取已就绪结果与驱逐列表（非阻塞 try_recv drain，最多 maxBatch 条）
pub fn thumb_poll_ready(&self, request_json: String) -> String
// Input:  { sessionId, maxBatch }
// Output: { ok, epoch, ready: [{ index, side, uri, w, h, failed }], evicted: [usize], inflight, cached, budgetBytes }

// 4. 目录增删/重排时增量映射缓存（保留未变项，递增 epoch，自动取消旧任务）
pub fn thumb_remap_entries(&self, request_json: String) -> String
// Input:  { sessionId, entries: [...], oldToNew: [Option<usize>] }
// Output: { ok, epoch, evicted: [usize] }

// 5. 低内存/前后台切换与会话关闭
pub fn thumb_set_memory_mode(&self, request_json: String) -> String  // { sessionId, lowMemory: bool }
pub fn thumb_close_session(&self, request_json: String) -> String    // { sessionId }
pub fn thumb_stats(&self, request_json: String) -> String            // { cached, visible, ahead, stale, capacity, budgetBytes, lightInflight, heavyInflight, diskHits, diskMisses, cancelled }
```

---

## 7. 实施路线与 Neon / Helium 分工（对齐 NSH-69 AC #1–#3）

> 所有 Rust 构建必须遵守外接 SSD 目标目录规范：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`（或 `/Volumes/BOX/nsh-target`），严禁写入内置 SSD 或 `/tmp`。

### Wave 1（Neon — 高难内核）：`core/venire_thumb_core` 纯 Rust 引擎
- **产出**：新建 `core/venire_thumb_core`（零 `nsh-core`、零 FRB、零 GPUI、零 `libmpv`）：
  - `cache.rs`：`ThumbCache<T>`（96/24 MiB 预算、`capacity()`、`stale` 防闪烁、`remap`、`evict`、`want_ahead` 防 thrashing、`Ask` 去重）
  - `gate.rs`：`Gate`（`READ_BUDGET` 512/128 MiB、`HEAVY_BUDGET` 1536/384 MiB、`Turn::First > Turn::Thumbnail` 优先级队列）
  - `pool.rs`：`ThumbPool`（轻/重双线程池、`rerank`/`place` 可见集重排、I/O 前取消检查、空闲 2s 可选内存回收钩子）
  - `disk_cache.rs`：分片磁盘缓存（`160/320/512/768`、`from_larger()` 派生、FNV-1a 键、`mtime_ns` 原子写防冲突）
  - `prefetch.rs`：方向感知预取规划器（静止 `2*page↓ + 1*page↑`、滚动单向预取）
- **必过单测（`cargo test -p venire_thumb_core`）**：
  1. `budget_eviction_never_evicts_visible_or_ahead`（验证 96 MiB / 24 MiB 上限与零 thrashing）
  2. `set_wanted_reranks_heavy_and_cancels_offscreen_before_io`（验证快滚取消计数 > 0 且可见项先于旧任务完成）
  3. `set_side_preserves_visible_as_stale_and_drops_offscreen`（验证缩放无白屏）
  4. `remap_increments_epoch_and_drops_stale_done`（验证过时回调被丢弃）
  5. `gate_prioritizes_viewer_turn_over_thumbnail_turn`（验证阅读器抢占图库重解码）
  6. `disk_cache_from_larger_and_mtime_guard`（验证派生复用与文件变更不写脏缓存）

### Wave 2（Neon — 原生桥接）：`venire-wulfperl-ffi` + `venire-wulfperl-native` 接入
- **产出**：
  - 在 `nsh/workbench/ext/venire-wulfperl-ffi` 中链接 `core/venire_thumb_core`，实现 `WulfperlThumbDecoder`（委托现有 `wulfperl` / `rosier_backend` 处理 JPEG/PNG/WebP/TIFF/AVIF/JXL/CBZ/CBR/CB7/PDF/EPUB；视频返回 `VideoNotSupported`），注册 `thumb_*` JSON 命令。
  - 在 `nsh/workbench/ext/venire-wulfperl-native` 暴露对应 `WulfperlBridge::thumb_*` 方法（仍走 `dlopen`，零新增重依赖）。
  - 预编译产物写入约定路径供 `venire-wulfperl-native` 运行时加载。
- **验收**：`cargo test` 通过真实混合夹具（JPEG + PNG + AVIF + CBZ + PDF + 损坏包 + MP4 拒绝）与并发取消压测。

### Wave 3（Helium — 前端接入与端到端验真）：NSH 图库 `<List>` 接入
- **产出**：
  - 在 `nsh/workbench/src/wulfperlBackend.ts` 封装 `ThumbSessionClient`（行段去重 + 16ms 批量 `poll_ready` + 空闲停轮询 + `evicted` 清理）。
  - 图库页 `<List>` 接入 `onViewableItemsChange` / `onScroll` / `numColumns`，`<Image>` 绑定 `src={freshUri}` + `placeholder={staleUri}`。
  - 接入 NSH-69 AC #3 的 1,000+ 混合媒体压测（内存峰值、快速滚动丢帧率、首屏出图延迟、离屏取消率），输出真实运行日志后再更新任务状态为 `VERIFIED`。

---

## 8. 风险与注意事项

1. **Zeron IPC 状态**：本机实测 `zeron status` 显示 `Engine: running (pid 695)` 但 `IPC: not listening on 127.0.0.1:27654`；后续 Wave 1–3 执行本地验证若需经 Zeron IPC 跑构建/测试，应先确认宿主 Zeron 守护进程 IPC 监听状态（或在宿主终端复跑并记录完整输出）。
2. **`nsh/workbench/ext/venire-wulfperl-ffi` 构建产物同步**：由于 `venire-wulfperl-native` 采用 `dlopen` 加载预编译 `libvenire_wulfperl_ffi.dylib`，Wave 2 完成后需在 Taskfile/构建文档中明确先编 `venire-wulfperl-ffi` 再跑 `nsh dev`，避免旧 dylib 缺符号（`native` 壳需对未知 command 返回明确 `UnsupportedCommand` JSON 以便诊断）。
3. **沙箱与磁盘缓存目录**：默认落盘 `~/.Freya/cache/venire-thumbs`（与现有 `~/.Freya/cache/wulfperl-nsh` 保持同级一致），并支持环境变量 `VENIRE_THUMB_CACHE_DIR` 覆盖，便于 CI/单测使用临时目录隔离。
