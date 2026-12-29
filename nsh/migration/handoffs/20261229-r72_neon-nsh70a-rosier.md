# Handoff: V29-R72-NEON-NSH70A-ROSIER-READER — Rosier 阅读器分级高清解码、视口局部裁剪与分层合成 Rust-First `nshm` 架构设计及验收契约

- **Task**: `NSH-70` (Track A — Architecture Design & Acceptance Contract, Neon Tier)
- **Dispatch ID**: `V29-R72-NEON-NSH70A-ROSIER-READER`
- **Date**: `2026-12-29`
- **Status**: `PLAN_READY`（本轮为只读源码核对 + 架构设计与验收契约交付；未修改 `vendor/`、`nsh/packages/reader-kit/src/rossi/` 及共享热点文件；未执行 `git commit`；`nsh` CLI 受沙箱拦截待宿主复跑，故严格不标 `VERIFIED`）
- **Reference Baseline**:
  - `backlog/tasks/nsh-70 - Rosier-阅读器分级高清解码与分层合成架构落地-NSH-Reader-8K-视口局部裁剪-分层-Image-管线-纹理防串色.md`
  - Sibling Track A Design: `nsh/migration/handoffs/20261229-r71_neon-nsh69a-rosier.md`（共享 `Gate` 优先级通道 `Turn::First > Turn::Thumbnail`、`core/` 纯 Rust crate 隔离边界与 `venire-wulfperl-ffi` + `venire-wulfperl-native` 零 JS 拷贝 `file://` 数据面约定）
  - Upstream Source (Read-Only): `vendor/rossi/vendor/rosier` (`v0.23.0`, commit `8ff696f9ab24761576d13aa001ff5197d699ebb1`, MIT, Rust edition 2024)
  - Existing Reader Kit (Read-Only): `nsh/packages/reader-kit/src/rossi/`

---

## 1. 自主验证与环境合规证据（Commands & Exit Codes）

> 遵守 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `AGENTS.md`：已主动关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`；严格回报命令、退出码与真实结果。

| # | 命令 | 退出码 | 结果 / 证据 |
|---|---|---|---|
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`, `Edge: https://edge.zeron.sh`, `Mode: synced`, `Auth: signed in`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| 2 | `git -C vendor/rossi/vendor/rosier log -1 --format="%H %ci %d %s"` | `0` | `8ff696f9ab24761576d13aa001ff5197d699ebb1 2026-12-27 09:36:37 +0900 (grafted, HEAD, tag: v0.23.0) chore(release): prepare v0.23.0` |
| 3 | `wc -l nsh/workbench/App.tsx && git status --short -- vendor/ nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ nsh/workbench/App.tsx nsh/packages/reader-kit/src/rossi/` | `0` | `App.tsx = 437` 行（`<= 600` 门禁通过）；`nsh/packages/reader-kit/src/rossi/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 均干净未改动（`App.tsx` / `vendor/` 状态为预存工作区状态，本轮零修改） |
| 4 | `/Users/glow/.nsh/bin/nsh --version 2>&1` | `127`（子 shell）/ `0`（`\|\| true`） | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截 `~/.nsh` 执行，且 `bun` 不在沙箱 `PATH` 中） |

**待宿主复跑项（Host Re-run Required）**：
- 后续实施 Wave 1–3 时，须在宿主（或 Zeron 宿主终端）执行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test -p venire_reader_core`、`bun test nsh/packages/reader-kit/src/rossi/` 与 `nsh check --offline`；所有 Rust 编译产物严格落盘至 `/Volumes/BOX/rossi-target` 或 `/Volumes/BOX/nsh-target`，严禁写入内置 SSD 或 `/tmp`。

---

## 2. 上游 `vendor/rossi/vendor/rosier` (`v0.23.0`) 只读核对基线

本节逐项核对 `rosier` 源码中的常量、数据结构与并发不变式，确保 `NSH-70` 移植不丢失关键边界条件。

### 2.1 8K 分级解码与视口局部裁剪（`pane.rs` / `viewer.rs` / `resize.rs`）

| 机制 / 符号 | 上游位置 | 精确常量 / 算法与不变式 |
|---|---|---|
| 整图纹理上限 `WHOLE_MAX` | `src/pane.rs:1562` | `pub const WHOLE_MAX: u32 = 8192;` — 整图上传给 GPU 的长边上限；超过此尺寸或高倍放大时不继续扩大整图，改走视口局部裁剪层 |
| 全分辨率 CPU 缓存像素上限 `full_res_long` | `src/pane.rs:1549–1557` | `const MAX_PIXELS: f64 = 250e6;`（~1 GiB @ BGRA 4 B/px）。若 `w * h > MAX_PIXELS`，返回 `long * (MAX_PIXELS / (w * h)).sqrt()`，防止数十亿像素全景图 OOM |
| 视口长边计算 `view_long` / `page_long` / `EARLY_LONG` | `src/viewer.rs:50–59` | `view_long(p) = p.px_size.0.max(p.px_size.1).max(256)`；双页/多页 `page_long(p, n) = h.max(w / n.max(1)).max(256)`；首帧快速预览 `EARLY_LONG = 1920` |
| 整图递增锐化迟滞 `Pane::request_sharper` | `src/pane.rs:1318–1324` | 仅当 `need > self.decoded_long + self.decoded_long / 4`（**>25% 迟滞阈值**）时才触发新一轮整图高清解码，避免拖拽/微调缩放引发解码抖动 |
| 单调锐化防回退 `Pane::sharper_arrived` | `src/pane.rs:1331–1333` | `need >= self.decoded_long` — 较慢到达的小尺寸解码结果绝不覆盖已上屏的更清晰整图 |
| 最近邻像素检视阈值 `NEAREST_FROM` / `enlarged` | `src/pane.rs:1413`, `1473–1482` | `const NEAREST_FROM: f32 = 2.0;` — 单帧静图且 `zoom > 1.0` 且 `drawn_long_px() / full_long >= 2.0` 时 `enlarged() == true`，裁剪采样切换为 `ResizeAlg::Nearest`（像素艺术/网点/线条锐利检视） |
| 细节层触发判定 `Pane::wants_detail` | `src/pane.rs:1449–1467` | 仅对单帧静图（`video.is_none() && shown.is_some() && rect.2 > 0 && sphere.is_none() && frame_count() == 1`），满足 `((full > have * 1.05 && shown > have * 1.05) \|\| self.enlarged())` 时启用细节层 |
| 视口归一化裁剪 `visible_part` | `src/pane.rs:1423–1444` | 给定 `full=(fw,fh)`、`place=(ox,oy,dw,dh)`、视口 `(w,h)`、`px_scale`、`upscale`：<br>归一化可见矩形 `n = [clamp(-ox/dw, 0, 1), clamp(-oy/dh, 0, 1), clamp((w-ox)/dw, 0, 1), clamp((h-oy)/dh, 0, 1)]`；<br>目标裁剪像素 `size`：`upscale` 时取 `screen = (b-a)*shown*px_scale`，否则取 `min(source, screen)`，最小钳位 `>= 1` |
| 单次原图解码 `full_picture` | `src/viewer.rs:800–845` | 每条目仅解码一次 `full_res: Option<(usize, Arc<Bgra>)>`，受 `full_res_loading` 互斥保护；回写前严格校验 `pane_of(generation)` + `same_file(&read_from)` + `p.shown == Some(entry)`，完成后立即链式触发 `update_detail` |
| 合并防堆积 `update_detail` | `src/viewer.rs:854–914` | `!wants_detail()` 时清空 `pane.detail`；若 `pane.detail_busy == true`，仅置位 `pane.detail_again = true; return;` 合并连续缩放/平移；否则置 `detail_busy = true; detail_again = false;` 后台执行 `resize::cut(&full, n, size, nearest)`；回写时校验 `generation` / `lib.unchanged` / `shown`，重置 `detail_busy = false`，替换 `p.detail = Some((image, n))`，若期间 `detail_again` 被置位则立即补跑最新视口一轮 |
| 切图/离页清理 `begin_item` / `forget_item` | `src/pane.rs:640–667`, `724–780` | 清空 `full_res`、`full_res_loading`、`detail`，重置 `(detail_busy, detail_again) = (false, false)`，并递增进程级原子 `generation`（`next_generation()`）使所有在途异步任务自动失效 |
| 单趟裁剪缩放 `resize::cut_from` | `src/resize.rs:76–88` | 使用 `fast_image_resize 6.2.0` (`only_u8x4`) 单趟 `.crop(x0, y0, cw, ch)`，算法在 `nearest ? ResizeAlg::Nearest : Convolution(FilterType::Bilinear)` 间切换，`.use_alpha(false)`（不透明读图加速，避免额外预乘开销） |

### 2.2 正交小图超分管线（`src/viewer/crisp.rs`）

- **触发边界**：`FROM = 1.05`（仅当显示像素 > 原图自身像素 1.05× 时启用），与高倍局部裁剪**严格正交**：`crisp()` 在 `p.enlarged() || !self.sharp_on(ix)` 时直接返回原图，绝不与 `detail` 叠层竞争。
- **全局预算与算法降级**：全局像素上限 `MOST = 64_000_000`（~256 MB 跨所有 pane 共享，LRU/淘汰控制）；`MOST_LINES = 4_000_000`（<= 4 MP 漫画/线条图走 ArtCNN 2× 线稿超分，超出回退 `resize::to` Lanczos3）。
- **容差与协作取消**：`does_for` 2% 尺寸容差（`a.abs_diff(b) * 50 <= b`）；通过 `Making { of, size, lines, stop: Arc<AtomicBool> }` 在缩放变化或切图时立刻置 `stop = true` 协作中断计算。

### 2.3 声明式分层合成与 GPU 纹理防串色（`ui_split.rs` / `ui.rs` / `ui_browse.rs` / `resize.rs`）

- **分层叠加顺序（`src/ui_split.rs:1333–1416`, `pane_layers` & `Layer::element`）**：
  1. `fade_from`：幻灯/切页过渡旧帧（仅 `zoom <= 1.0`，smoothstep `t*t*(3-2*t)`）；
  2. `frame`（或 `crisp(frame)`）：主底层整图，放置在 `(ox, oy, dw, dh)`，**经过 `ui::media` 防串色包装**；
  3. `detail`：当 `wants_detail()` 成立且 `detail` 就绪时覆盖于主图之上，精确落在 `(ox + n[0]*dw, oy + n[1]*dh, (n[2]-n[0])*dw, (n[3]-n[1])*dh)`，`detail: true` 直接走 `img()`（不额外加 `media` pad，因其尺寸已对齐视口像素）；
  4. `tones.mask`：高光/阴影裁剪遮罩层（半透明叠加）；
  5. `motion_frame`：动态照片层（仅 `zoom <= 1.0`；Venire NSH 侧视频/动态帧维持 `Unsupported`）。
- **GPU Texture-Atlas 防串色三道防线**：
  1. **阅读器主图 `ui::media`（`src/ui.rs:93–130`）**：GPUI 纹理图集采用双线性采样时，边缘半个纹素会渗入相邻纹理颜色。`pad(shown, texels) = (shown / (2.0 * (texels.max(2) as f32 - 1.0))).ceil().max(1.0)`；外层容器 `overflow: hidden` 保持精确 `(w, h)`，内层 `<Image>` 偏移 `left: -pw, top: -ph`，宽高扩展为 `(w + 2*pw, h + 2*ph)`，把半纹素渗色推到裁切区外。
  2. **浏览缩略图 `ui_browse::tile_scale`（`src/ui_browse.rs:1460–1490, 1625`）**：非 `whole` 铺满模式下采用 `((tile_w + 4.0) / w).max((side + 4.0) / h)`，即四边各 2 px 过扫描 + 外层 `overflow: hidden`。
  3. **小图整倍预放大 `resize::roomy`（`src/resize.rs:20–47`）**：`ROOM_ENOUGH = 512`，对长边 `< 512 px` 的小图执行整数倍预放大 `times = long.div_ceil(side * 2).max(1)`，确保半纹素渗色范围压在 `<= 1` 屏幕像素内。

---

## 3. 现有 `nsh/packages/reader-kit/src/rossi/` 只读差距审计

当前 `nsh/packages/reader-kit/src/rossi/` 包含 8 个源码文件 + 8 个单测文件，整体设计清晰但停留在单图 CSS 缩放阶段：

| 模块 | 当前现状 | 相对 `NSH-70` 缺失项 |
|---|---|---|
| `rossi_reader_contract.ts` (405L) | 定义 `ROSSI_ZOOM_MAX = 8.0`、`RossiReaderPage`（单 `src`/`width`/`height`）、`RossiReaderViewport`（`zoom`/`panX`/`panY`/`rotation`）、`RossiDetailState`（仅用于信息抽屉侧栏） | 1. 缩放上限需支持至 `16.0`（或高倍超分/像素检视 `enlarged >= 2.0×`）<br>2. 缺少分级解码状态（`generation`、`decodedLong`、`fullSize`、`detailLayer`、`detailBusy`、`detailAgain`、`nearestActive`、`crispActive`）<br>3. 缺少 `nshm` 阅读器会话接口类型与事件流协议 |
| `rossi_reader_lru.ts` (297L) | 完整实现 Rossi `PageCache` 语义（`maxPages = 16`、`maxRawPages = 3`、`maxBytes = 1 GiB`、`trimMemory(level)`） | 与单页 8K `full_res`（桌面 250 MP / 1 GiB、移动受限内存）尚无协同预算协议；若不联动，双 1 GiB 叠加在移动端/低内存设备上存在 OOM 风险 |
| `RossiReaderSurface.tsx` (267L) | 仅渲染**单张** `<Image src={page.src} style={{ transform: scale(...) translate(...) rotate(...) }} />` | 1. 无声明式多层 `<Image>` 叠层（`fade_from` → `base\|crisp` → `detail` → `clipping_mask`）<br>2. 无 `ui::media` 防串色 `overflow: hidden` + `pad` 扩展容器<br>3. 无视口几何 `(ox, oy, dw, dh)` 与归一化裁剪框 `n = [n0,n1,n2,n3]` 驱动的 `detail` 精准定位<br>4. 未区分主图 `<Image>` 层与 `<Canvas>` HUD 层（直方图/选区/裁剪遮罩） |
| `RossiReaderView.tsx` (242L) / `RossiReaderWithDetail.tsx` (175L) | 负责手势、键盘、双页/条漫/单页切换与抽屉联动 | 需接入防抖/合并驱动：平移/缩放事件直接上报视口几何给 Rust `nshm` 会话，不阻塞 JS 主线程，并在翻页时即时递增 `generation` 丢弃过时细节层 |

---

## 4. Rust-First `nshm` 架构设计与模块边界

遵循 `AGENTS.md` 与 `NSH-69`（`20261229-r71_neon-nsh69a-rosier.md`）确立的 Rust-first 分层原则，**核心调度、解码、裁剪与预算全部留在纯 Rust `core/` crate**，NSH UI 层仅做声明式布局与极薄桥接：

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ NSH TSX Layer (`nsh/packages/reader-kit/src/rossi/`)                       │
│  • RossiReaderSurface.tsx: 声明式 <View> + 多层 <Image> 合成 + pad 防串色  │
│  • RossiReaderHudCanvas.tsx (可选): <Canvas> 仅用于直方图/选区/裁剪 HUD    │
│  • rossi_reader_session.ts: 薄状态机，转发视口几何与消费 Rust 句柄事件     │
└───────────────────────────────▲────────────────────────────────────────────┘
                                │ JSON + `file://` (或未来 GPU texture handle)
                                │ 零 JS 像素数组拷贝（严禁传 BGRA Uint8Array）
┌───────────────────────────────▼────────────────────────────────────────────┐
│ NSH Native Module (`nsh/workbench/ext/venire-wulfperl-native`)             │
│  • 沿用 `#[native_module("venire-wulfperl-native")]` + `dlopen`/`dlsym`    │
│  • 新增 `WulfperlBridge::reader_*` 异步方法（全部走 `run_blocking`）       │
└───────────────────────────────▲────────────────────────────────────────────┘
                                │ C-ABI `venire_wulfperl_dispatch_json`
┌───────────────────────────────▼────────────────────────────────────────────┐
│ FFI Bridge (`nsh/workbench/ext/venire-wulfperl-ffi`, cdylib + rlib)        │
│  • 复用 `wulfperl` (`default-features = false`: dav1d AVIF + jxl-rs-mt)    │
│  • 串联 `core/venire_thumb_core` (Gate::Turn::Thumbnail)                   │
│  • 串联 `core/venire_reader_core` (Gate::Turn::First — 阅读器最高优先)     │
└───────────────────────────────▲────────────────────────────────────────────┘
                                │ 纯 Rust 调用（零 GPUI / 零 FRB / 零 nsh-core）
┌───────────────────────────────▼────────────────────────────────────────────┐
│ Pure Rust Core (`core/venire_reader_core`)                                 │
│  • Session & Generation / Epoch 取消器（单调原子 generation）              │
│  • TieredDecoder: Early(1920) → ViewLong(<=8192) → FullRes(<=250MP/移动帽) │
│  • DetailScheduler: `detail_busy` + `detail_again` 单槽合并调度            │
│  • CropEngine: `fast_image_resize 6.2.0` (`only_u8x4`) Bilinear/Nearest    │
│  • CrispEngine (可选正交): 1.05x / 256MB / 4MP 阈值 + `AtomicBool` 取消    │
│  • CutoutFilePool: 内存级/临时缓存目录 `file://` 原子落盘与代际自动回收    │
└────────────────────────────────────────────────────────────────────────────┘
```

### 4.1 关键边界约束

1. **零 `vendor/` 修改**：不改 `vendor/rossi/vendor/rosier`，所有复用逻辑以纯 Rust 重写或抽入 `core/venire_reader_core`（遵循 MIT 许可署名）。
2. **与 `NSH-69` 共享 `Gate` 抢占通道**：`core/venire_reader_core` 的视口整图解码与 `full_res` 解码使用 `Gate::Turn::First`，自动抢占 `core/venire_thumb_core` 的 `Gate::Turn::Thumbnail` 后台缩略图任务，保证阅读器翻页与缩放首帧延迟不受图库扫描拖慢。
3. **编解码器与不支持项**：
   - AVIF / JXL / WebP / PNG / JPEG / CBZ / ZIP / CBR / RAR 全部复用 `wulfperl`（`dav1d` + `jxl-rs-mt`），**不**引入第二套解码栈。
   - **严禁移植 `libmpv`**：视频与动态照片在 `venire_reader_core` 中显式返回 `code: "UNSUPPORTED_MEDIA"`，由上层降级静态占位或跳过。
4. **零 JS 像素拷贝数据面**：NSH 0.11.1 `<Image src>` 接受 `string | ImageAsset`（`file://` / `asset:/`）。Rust 侧将整图与裁剪块编码为极速无压缩或低开销 PNG/BMP/WebP（首选无压缩/level-1 PNG 或平台支持最快的本地位图格式，按 `sessionId_gen_kind_seq` 写入会话临时缓存目录并原子重命名），只向 JS 返回 `file://` URI、精确 `(texelW, texelH)` 及归一化框 `n = [n0, n1, n2, n3]`；翻页/销毁会话时 Rust 同步 unlink 过期文件。架构保持句柄类型泛型，待 NSH 暴露原生 GPU texture handle / `gpuView` 时可无缝切换零落盘通道。

---

## 5. 三大核心子系统详细设计

### 5.1 子系统 A：8K 分级高清解码与视口局部裁剪状态机

#### A.1 分级路径与常量表（与 Rosier `v0.23.0` 对齐 + 移动端分级预算）

| 参数 | Desktop (macOS/Linux/Win) | Mobile (Android) | 说明 |
|---|---|---|---|
| `EARLY_LONG` | `1920` | `1440` | 首帧快速预览长边（大文件/归档优先出图） |
| `WHOLE_MAX` | `8192` | `4096`（可按 GPU `max_texture_dimension_2d` 探测下调） | 整图 GPU 纹理长边上限，严禁超限上传 |
| `FULL_RES_MAX_PIXELS` | `250_000_000` (~1 GiB BGRA) | `64_000_000` (~256 MiB BGRA) | CPU 全分辨率 BGRA 缓存像素上限 |
| `SHARPER_HYSTERESIS` | `+25%` (`need > decoded + decoded/4`) | `+25%` | 整图重解码迟滞阈值 |
| `DETAIL_TRIGGER_RATIO` | `1.05` (`full > have*1.05 && shown > have*1.05`) | `1.05` | 触发局部裁剪的清晰度缺口阈值 |
| `NEAREST_FROM` | `2.0` (`drawn_long_px / full_long >= 2.0`) | `2.0` | 切换 `ResizeAlg::Nearest` 像素检视阈值 |
| `CRISP_FROM` / `CRISP_MOST` | `1.05` / `64_000_000` px (~256 MB) | `1.05` / `16_000_000` px (~64 MB) | 正交小图超分触发比与全局像素帽 |
| `CRISP_MOST_LINES` | `4_000_000` px | `2_000_000` px | 线稿超分上限，超出回退 Lanczos3 |

#### A.2 状态流转不变式

1. **打开页面 (`begin_item`)**：
   - 原子递增 `generation = NEXT_GEN.fetch_add(1, Relaxed) + 1`；
   - 立即置 `crisp_stop = true`、清空 `full_res` / `full_res_loading` / `detail`、重置 `detail_busy = false; detail_again = false; decoded_long = 0`。
2. **整图渐进清晰 (`request_sharper` / `sharper_arrived`)**：
   - 计算当前需求 `need = clamp(view_long(viewport_px) * zoom, 256, min(WHOLE_MAX, full_long))`；
   - 仅当 `decoded_long == 0` 或 `need > decoded_long + decoded_long / 4` 时提交 `Gate::Turn::First` 解码；
   - 回写门禁：`task.generation == pane.generation && task.source_fingerprint == pane.source_fingerprint && task.need >= pane.decoded_long`（单调不回退）。
3. **8K 视口局部裁剪 (`full_picture` → `visible_part` → `resize::cut`)**：
   - 当 `wants_detail()` 为真时，若 `full_res` 未就绪且 `!full_res_loading`，启动单次 `full_picture` 解码（长边按 `full_res_long` 封顶），解码完成后缓存为 `Arc<BgraBuffer>` 并自动触发 `update_detail`；
   - 计算归一化裁剪框 `n = [clamp(-ox/dw, 0, 1), clamp(-oy/dh, 0, 1), clamp((vw-ox)/dw, 0, 1), clamp((vh-oy)/dh, 0, 1)]`；
   - 若 `n[2] <= n[0]` 或 `n[3] <= n[1]`（视口完全偏离图像），跳过裁剪；
   - 计算目标裁剪尺寸 `cut_size`：
     - `enlarged == true`（`zoom > 1.0 && drawn_long_px / full_long >= 2.0`）：`cut_size = round((n_span) * shown_px)`，算法 = `ResizeAlg::Nearest`；
     - `enlarged == false`：`cut_size = min(source_crop_px, screen_crop_px).max(1)`，算法 = `Convolution(FilterType::Bilinear)`；
   - 使用 `fast_image_resize` (`only_u8x4`, `use_alpha(false)`) 单趟裁剪缩放并原子写入 `detail` 缓存文件。
4. **与 `RossiPageLruCache` 内存协同**：
   - 当 `full_res` 分配超过 128 MiB（或收到 `trimMemory(moderate|critical)`）时，Rust 侧发出 `memory_pressure` 提示，TS 侧对 `RossiPageLruCache` 降配 `maxRawPages`（3 → 1）；
   - 离开放大态（`zoom <= 1.0` 且持续 > 10s 或翻页）时，自动释放 `full_res` 与 `detail` 缓存，避免常驻内存膨胀。

---

### 5.2 子系统 B：`detail_busy` / `detail_again` 合并调度与代际取消

```text
  ViewportChanged(gen, ox, oy, dw, dh, vw, vh, dpr)
         │
         ▼
  [!wants_detail()] ──► clear detail layer; detail_again = false; return
         │ (yes)
         ▼
  [full_res is None] ──► if !full_res_loading { spawn full_picture(gen) }
         │               record latest_viewport; return
         ▼ (full_res ready)
  [detail_busy == true] ──► detail_again = true; latest_viewport = current; return
         │ (false)
         ▼
  detail_busy = true; detail_again = false; snap = latest_viewport;
  spawn_blocking(resize::cut(Arc::clone(&full_res), snap))
         │
         ▼ (on completion)
  if task.gen != pane.gen || !same_source { discard & unlink temp file; return }
  pane.detail = Some(DetailResult { uri, n, texel_w, texel_h, nearest });
  pane.detail_busy = false;
  emit(ReaderEvent::DetailReady { gen, ... });
  if pane.detail_again { pane.detail_again = false; re-trigger update_detail(latest_viewport) }
```

**核心调度保证**：
- **在途裁剪数恒 `<= 1`**：无论用户以 120 Hz 连续双指缩放还是快速拖拽，后台线程池同一 pane 最多只有 1 个 `resize::cut` 任务在执行，绝不队列堆积。
- **最新状态必达**：拖拽结束后的最后一帧视口永远通过 `detail_again` 补跑一次，保证停手后视口清晰度与最终几何 100% 匹配。
- **零陈旧闪回**：翻页/切换文档时 `generation` 立即递增，所有旧代际的 `sharper`、`full_picture`、`detail`、`crisp` 回调在门禁处直接丢弃并清理临时文件。

---

### 5.3 子系统 C：声明式分层 `<Image>` 合成与 GPU 纹理防串色

#### C.1 严禁 `<Canvas>` 光栅化主图原则

- **主图合成层**：必须全部使用 NSH 原生 `<View>` + 多层 `<Image>` 声明式定位，完全走 GPUI / 平台原生纹理管线，保留硬件合成与高帧率手势响应。
- **`<Canvas>` 唯一允许职责**：仅用于轻量 HUD 叠加（如亮度直方图、高光/暗部过曝统计图、OCR/AI 选区框、裁切参考线），严禁把整页漫画或 8K 局部块绘制到 `<Canvas>`。

#### C.2 分层渲染栈（自底向上，严格对齐 `ui_split.rs::pane_layers`）

```tsx
<View style={{ position: 'relative', width: vw, height: vh, overflow: 'hidden' }}>
  {/* Layer 1: fade_from（切页淡出旧帧，仅 zoom <= 1.0 且过渡期存在） */}
  {zoom <= 1.0 && fadeFrom && (
    <AntiBleedMediaFrame rect={fadeFrom.rect} texels={fadeFrom.texels} opacity={fadeFrom.opacity}>
      <Image src={fadeFrom.uri} style={FILL} />
    </AntiBleedMediaFrame>
  )}

  {/* Layer 2: Base / Crisp 主整图层（经 ui::media pad 防串色包装） */}
  <AntiBleedMediaFrame rect={{ x: ox, y: oy, w: dw, h: dh }} texels={activeBase.texels}>
    <Image src={activeBase.uri} style={FILL} />
  </AntiBleedMediaFrame>

  {/* Layer 3: Detail 8K 视口局部裁剪层（精确定位，不加额外 pad） */}
  {wantsDetail && detail && detail.generation === generation && (
    <Image
      src={detail.uri}
      style={{
        position: 'absolute',
        left: ox + detail.n[0] * dw,
        top: oy + detail.n[1] * dh,
        width: (detail.n[2] - detail.n[0]) * dw,
        height: (detail.n[3] - detail.n[1]) * dh,
      }}
    />
  )}

  {/* Layer 4: Clipping / Tone Mask（可选高光/阴影遮罩层） */}
  {clippingMask && (
    <Image src={clippingMask.uri} style={{ position: 'absolute', left: ox, top: oy, width: dw, height: dh, opacity: clippingMask.opacity }} />
  )}

  {/* Layer 5: HUD Overlay（唯一允许使用 <Canvas> 的层：直方图/选区框） */}
  {hudEnabled && <RossiReaderHudCanvas ... />}
</View>
```

#### C.3 GPU 纹理防串色公式（`AntiBleedMediaFrame` + 缩略图 2 px 过扫描 + 小图 `roomy`）

1. **阅读器主图 `pad`（精确移植 `vendor/rossi/vendor/rosier/src/ui.rs:93–130`）**：
   ```ts
   export function computeAntiBleedPad(shownPx: number, texels: number): number {
     if (shownPx <= 0) return 0;
     const denom = 2.0 * (Math.max(2, Math.floor(texels)) - 1);
     return Math.max(1, Math.ceil(shownPx / denom));
   }
   ```
   - 外层容器：`position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden'`；
   - 内层 `<Image>`：`position: 'absolute', left: -pw, top: -ph, width: w + 2 * pw, height: h + 2 * ph`。
2. **浏览缩略图 2 px 过扫描（精确移植 `ui_browse.rs:1460–1490`）**：
   - `cover`/裁切铺满瓦片采用 `scale = max((tileW + 4) / w, (tileH + 4) / h)`，外层 `overflow: 'hidden'`，保证四边各 2 px 过扫描。
3. **小图整数倍预放大 `resize::roomy`（`resize.rs:20–47`）**：
   - Rust 解码端对长边 `< 512 px` 的小图执行 `times = long.div_ceil(side * 2).max(1)` 整数倍预放大后再输出纹理文件，把图集边缘半纹素渗色压至 `<= 1` 屏幕像素。
4. **跨端纹理防串色验证关注点**：
   - **Desktop GPUI (`gpui-fast 0.1.x`)**：重点验证高对比度纯白/纯黑边界图在 100% / 200% / 400% 缩放以及暗色主题背景下的 1 px 边缘无彩色/灰白渗边。
   - **Android 端**：验证 `overflow: 'hidden'` 裁剪与小图 `roomy` 在不同 DPR（2.0 / 2.75 / 3.0）下无亚像素缝隙（对 `left`/`top`/`width`/`height` 在物理像素对齐处做 `Math.round(v * dpr) / dpr` 验证）。

---

## 6. `nshm` 桥接协议与 TypeScript 契约草案（Proposed, Read-Only）

### 6.1 `WulfperlBridge` 新增方法（`venire-wulfperl-native` → `venire-wulfperl-ffi`）

所有方法沿用 `venire-wulfperl-native/src/lib.rs` 的 `dispatch_blocking(method, params_json)` + `run_blocking` 范式：

| Method | Request JSON | Response JSON (`ok: true`) |
|---|---|---|
| `reader_open_session` | `{ sessionId, sourcePath, pageIndex, viewportW, viewportH, dpr, platformTier: "desktop"\|"mobile" }` | `{ generation, sourceFingerprint, fullW, fullH, initialUri, decodedLong, texelW, texelH }` |
| `reader_update_viewport` | `{ sessionId, generation, ox, oy, dw, dh, viewportW, viewportH, dpr, zoom, crispEnabled }` | `{ accepted, sharperScheduled, fullResScheduled, detailState: "idle"\|"scheduled"\|"coalesced"\|"cleared", wantsDetail, enlarged }` |
| `reader_poll_events` | `{ sessionId, afterSeq }` | `{ seq, events: ReaderCoreEvent[] }`（`SharperReady` / `DetailReady` / `CrispReady` / `MemoryPressure` / `UnsupportedMedia` / `Error`） |
| `reader_switch_page` | `{ sessionId, sourcePath, pageIndex, viewportW, viewportH, dpr }` | 同 `reader_open_session`（内部原子递增 `generation` 并清理上一页 `full_res` + `detail`） |
| `reader_trim_memory` | `{ sessionId, level: "moderate"\|"critical" }` | `{ evictedFullRes, freedBytes, remainingBytes }` |
| `reader_close_session` | `{ sessionId }` | `{ closed: true, cleanedFiles }` |

### 6.2 `ReaderCoreEvent` 关键负载

```ts
export type NormalizedRect = readonly [number, number, number, number]; // [n0, n1, n2, n3] in [0, 1]

export interface ReaderDetailLayer {
  readonly generation: number;
  readonly uri: string; // file:// handle
  readonly n: NormalizedRect;
  readonly texelWidth: number;
  readonly texelHeight: number;
  readonly nearest: boolean;
}

export interface ReaderTieredState {
  readonly sessionId: string;
  readonly generation: number;
  readonly fullWidth: number;
  readonly fullHeight: number;
  readonly decodedLong: number;
  readonly baseUri: string;
  readonly baseTexelWidth: number;
  readonly baseTexelHeight: number;
  readonly crispUri?: string;
  readonly crispTexelWidth?: number;
  readonly crispTexelHeight?: number;
  readonly detail?: ReaderDetailLayer;
  readonly detailBusy: boolean;
  readonly detailAgain: boolean;
  readonly wantsDetail: boolean;
  readonly enlarged: boolean;
}
```

---

## 7. 实施路线（Wave 1–3）与分工建议（Neon / Helium）

| Wave | 难度分层 | 目标范围 | 关键产出 |
|---|---|---|---|
| **Wave 1** | **Neon** | 新建 `core/venire_reader_core` 纯 Rust crate + 接入 `venire-wulfperl-ffi` / `venire-wulfperl-native` | `WHOLE_MAX=8192`、`full_res_long` (250MP/64MP)、`request_sharper` (>25%)、`sharper_arrived`、`visible_part`、`resize::cut` (`fast_image_resize` Bilinear/Nearest)、`detail_busy`/`detail_again`、原子 `generation` 取消、`roomy` (<512px) + 完整 Rust 单测 |
| **Wave 2** | **Neon → Helium** | `nsh/packages/reader-kit/src/rossi/` 分层合成落地 | 扩展 `rossi_reader_contract.ts`（`ROSSI_ZOOM_MAX=16.0` + `ReaderTieredState`）、重构 `RossiReaderSurface.tsx` 为声明式多层 `<Image>` + `AntiBleedMediaFrame` (`pad`)、联动 `RossiPageLruCache` 内存修剪、新增 TSX/纯函数单测 |
| **Wave 3** | **Helium / 宿主实测** | 8K/100MP 大图压测 + GPUI/Android 纹理防串色实机验收 | 100MP/8K 200%–400% 缩放录屏/截图对比、高对比边缘 0 串色检查、`nsh check --offline` 与宿主双端实测 |

---

## 8. 可量化验收契约（1:1 映射 `NSH-70` AC #1–#4）

| `NSH-70` AC | 验收项 | 量化门禁与验证命令 / 判定标准 |
|---|---|---|
| **AC #1** | 8K 分级高清解码与视口局部裁剪 | 1. Rust 单测验证：`WHOLE_MAX == 8192`、`full_res_long((20000, 20000))` 正确受 `MAX_PIXELS=250e6` 封顶、`request_sharper` 严格遵守 `>25%` 迟滞、`sharper_arrived` 拒绝回退、`visible_part` 在边界/平移越界下输出合法 `[0,1]` 归一化框、`enlarged >= 2.0` 自动切换 `ResizeAlg::Nearest`。<br>2. 实机验证：8K / 100MP 测试图缩放至 200%–400% 时仅裁剪可见视口，整图纹理长边不超过 `8192`，交互不卡顿、无 OOM。 |
| **AC #2** | `detail_busy` 合并调度与代际取消 | 1. Rust 并发单测验证：连续注入 50 次视口变更时，同一时刻在途裁剪任务数 `<= 1`，`detail_again` 确保最终视口必达。<br>2. 切页/取消测试：递增 `generation` 后，旧代际迟到的 `sharper`/`full_picture`/`detail` 回包被 100% 丢弃且临时文件自动清理，无旧图闪回。 |
| **AC #3** | 声明式分层 `<Image>` 合成与零 `<Canvas>` 主图 | 1. 源码审查与单测：`RossiReaderSurface.tsx` 渲染栈为 `<View>` + 多层 `<Image>`（`fade_from` → `base\|crisp` → `detail` → `clipping_mask`），主图路径零 `<Canvas>` 引用；`detail` 定位公式精确等于 `(ox + n[0]*dw, oy + n[1]*dh, (n[2]-n[0])*dw, (n[3]-n[1])*dh)`。<br>2. `crisp` 与 `enlarged()` 互斥单测：`enlarged == true` 时绝不叠加 `crisp` 层。 |
| **AC #4** | GPU 纹理图集防串色（Desktop GPUI + Android） | 1. 算法单测：`computeAntiBleedPad(shown, texels)` 与 Rosier `ui.rs:93–130` 误差为 0；小图 `< 512 px` 触发 `resize::roomy` 整数倍预放大；浏览瓦片应用 `2 px` 过扫描 + `overflow: hidden`。<br>2. 视觉核验：高对比黑白/纯色边缘测试图在 Desktop GPUI 与 Android 100%/200%/400% 缩放下，边缘 1 px 区域无相邻纹理渗色，且 `App.tsx <= 600` 行、`nsh check --offline`（宿主复跑）与 `cargo test` 全绿。 |
