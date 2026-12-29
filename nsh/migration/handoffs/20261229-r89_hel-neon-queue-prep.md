---
id: 20261229-r89_hel-neon-queue-prep
from: hel-r89
to: coordinator
task: NEON-QUEUE-PREP
type: handoff
status: open
created: 2026-12-29 07:55
---

# V29-R89-HEL-NEON-QUEUE-PREP · 00:57 Neon 额度重置备战队列（Top 8 无写冲突硬核任务）

## 摘要

已扫描今晚 `r72–r88` 全部 **118 份**交接文件并对照 `AGENTS.md` 与项目 `.agents/skills/flutter-to-nsh-migration/SKILL.md`，提炼出 **00:57 Neon 额度重置后可直接并行派发的 Top 8 硬核任务**（覆盖核心 Rust/Crux/`nshm`、Rosier 96MB/8K、Ugoira/MPV、FRB 剥离、QR 垂直切片、`catalog.gen.ts` 下线）。所有任务均已完成**两两文件写边界去冲突切分**，并显式剥离共享热点文件交由 `coordinator` 统一合入。本次仅写入本规划 handoff，**未修改任何源码、未执行 `git commit`、未写入 `done_queue.jsonl`**。

## 自主验证与环境状态

| 检查项 | 命令 / 对象 | 退出码 / 结果 |
| --- | --- | --- |
| 技能与规则核对 | 读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md` | 已核对；严守 `App.tsx <= 600`、不动 `vendor/`、不碰共享热点、单测禁 `node:*` 仅用 `nsh/test` |
| 目录关联 | `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` | 已连接（`NEWLY_CONNECTED`） |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `exit 0`；`Mode: synced`、`Auth: signed in`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| `App.tsx` 行数红线 | `wc -l nsh/workbench/App.tsx` | **`437` 行**（符合 `<= 600` 目标线与 `<= 1000` 硬上限） |
| 热点与子模块状态 | `git status --short -- vendor/ nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ nsh/workbench/App.tsx` | 共享热点与 `App.tsx` 干净；仅预存 `? vendor/ptilo`、`m vendor/rossi`（未触碰） |
| `r72–r88` 全量扫描 | Python 扫描 `nsh/migration/handoffs/20261229-r{72..88}_*.md`（共 118 份） | 已提取所有 `Neon` 分层标记、缺口、待宿主复跑项与依赖关系 |
| 沙箱受限项 | `~/.nsh/bin/nsh` 与 `cargo` | 沙箱拦截 `~/.nsh`（`Operation not permitted`）且无宿主 `cargo`；下方验收命令均标明于宿主/Zeron 非沙箱环境执行，外置盘 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` |

---

## Top 8 无写冲突并发矩阵总览

> **全局禁碰（8 任务均不修改，统一由 `coordinator` 在合入阶段单点编辑）**：
> - `vendor/`、`nsh/workbench/App.tsx`（当前 `437` 行）
> - `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/detail/index.ts`
> - `nsh/workbench/nsh.json`、`nsh/migration/ledger/`
> - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`（`mod` / `registry.module` 注册行由 `coordinator` 合并 T5 + T8）

| 编号 | 任务 ID | 类别 | 核心目标 | 独占写边界摘要 | 前序依据 |
| --- | --- | --- | --- | --- | --- |
| **T1** | `NSH-44` | Crux / `nshm` | `venire_state_core` 生产 UI 首波接线 + `HostEffectHandler` 持久化接口 | `nsh/workbench/ext/venire-state-nshm/`、`src/venireStateClient.ts`、`src/appBackendController.ts` | `r85_hel-nsh44-crux-audit` |
| **T2** | `NSH-69A` | Rosier 96MB | `ThumbCache` 96MB 下沉纯 Rust crate 并挂接 `WulfperlBridge` | `core/venire_thumb_core/`、`venire-wulfperl-native/src/thumb_pool/`、`src/lib.rs`、`wulfperlBackend.ts` | `r74_neon-nsh69a-crate` |
| **T3** | `NSH-70A` | Rosier 8K | 8K 视口局部裁剪 `venire_reader_core` + `RossiReaderSurface` 分层 `<Image>` & 防串色 & P1 点击修复 | `core/venire_reader_core/`、`nsh/packages/reader-kit/src/rossi/{rossi_reader_contract.ts,RossiReaderSurface.tsx,AntiBleedMediaFrame.tsx,rossi_reader_session.ts}` | `r72_neon-nsh70a-rosier`、`r78_hel-nsh61-rossi-diff` |
| **T4** | `NSH-74` | MPV 原生 | `core/venire_media_core` (`libmpv` 动态 `dlopen`) + `venire-mpv-nshm` macOS 零拷贝渲染表面 PoC | `core/venire_media_core/`、`nsh/workbench/ext/venire-mpv-nshm/` | `r72_neon-nsh74-mpv-player` |
| **T5** | `NSH-73` | Ugoira / AI 对比 | `PtiloUgoiraFacade` 极薄 `nshm` + 播放器控制栏收口 + 60 FPS 手势分屏对比 | `venire-ptilo-native/src/facades_ugoira.rs`、`detail/ptilo_detail_ugoira_player.tsx`、`detail/ptilo_ai_compare_viewer.tsx` | `r78_hel-nsh73-ugoira-slice` |
| **T6** | `NSH-43` | FRB 剥离 | Slice 2：`venire_novel_core` 剥离 `flutter_rust_bridge` 迁出 `bindings/venire_novel_frb/` | `core/venire_novel_core/`、`bindings/venire_novel_frb/`、`nsh/workbench/ext/venire-novel-nshm/` | `r88_hel-nsh43-slice1` |
| **T7** | `NSH-71B` | QR 垂直切片 | `core/venire_state_core` 水合规范化收口 + `runtime.rs` `validator_model` 同步 + 零逐帧 RPC 闭环 | `core/venire_state_core/src/{domain/library_guard.rs,runtime.rs}`、`core/venire_state_core/tests/quick_review_zero_rpc_contract_tests.rs` | `r74_neon-nsh71b-qr-impl` |
| **T8** | `NSH-60` | `catalog.gen.ts` 下线 | Batch 0 删 `catalog.gen.ts`/`search.gen.ts` + Batch 1A/1C 收口 `search`/`booru` 薄 Facade | `src/ptilo/{catalog,search}.gen.ts`、`contracts.ts`、`facades.rs`、`facades_booru.rs`、`searchBackend*.ts` | `r80_hel-nsh60-catalog-spec` |

> **写边界零冲突自检**：
> - `core/venire_state_core/` 仅 **T7** 写（T1 仅通过 `venire-state-nshm` 只读依赖）。
> - `venire-wulfperl-native/src/lib.rs` 仅 **T2** 写（T3 本波只建纯 `core/venire_reader_core/` 与 `reader-kit/src/rossi/`，待 T2 合入后再开 Wave 2 挂接 `WulfperlBridge::reader_*`）。
> - `venire-ptilo-native/src/facades.rs` 仅 **T8** 写；**T5** 新建独立 `facades_ugoira.rs`；`lib.rs` 模块注册行留 `coordinator` 合入。
> - `core/venire_novel_core/` 与 `bindings/venire_novel_frb/` 仅 **T6** 写；**T4** 全部为新建目录 `core/venire_media_core/` 与 `ext/venire-mpv-nshm/`。

---

## Top 8 逐项详细派发卡

### T1 · `NSH-44` — Crux `venire_state_core` 生产 UI 首波接线与 `HostEffectHandler` 接口

- **痛点（来自 `r85`）**：`core/venire_state_core`（5 域 + 3 通道 `EffectRouter`）与 `venire-state-nshm` 已就绪，但生产 UI 接线度仍为 **`0/5`**（`222` 个生产文件、`720` 处 `signal(...)`），且 `dispatch_and_resolve` 仍以 `HostAck::Ok` 原地空确认 `Persist*` / `TriggerSync`。
- **独占文件边界**：
  - 修改：`nsh/workbench/ext/venire-state-nshm/src/lib.rs`（或拆出 `src/host_handler.rs`）
  - 新增：`nsh/workbench/src/venireStateClient.ts`（薄封装 `dispatch` / `subscribe(lastRevision)` / `getViewModel` → 单一 NSH `signal<Revisioned<VenireViewModel>>`）
  - 修改：`nsh/workbench/src/appBackendController.ts`（将 `activeAccountId`、`bookmarkedIds`、`keptIds`、`followedArtists` 改为派发 `VenireEvent` + 读 `ViewModel` 投影）
  - 回归验证：`nsh/workbench/StateNshmPoc.test.tsx`
- **禁碰**：`core/venire_state_core/`（归 T7）、`App.tsx`、共享热点。
- **验收命令（宿主）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml
  cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/r89-t1 nsh test --offline StateNshmPoc.test.tsx
  cd nsh/workbench && nsh check --offline
  ```
- **推荐 Neon Prompt 摘要**：
  > 【V29-NEON-NSH44-WIRE】在 `venire-state-nshm` 引入可插拔 `HostEffectHandler` trait 替换 `HostAck::Ok` 空确认，新建 `nsh/workbench/src/venireStateClient.ts` 并把 `appBackendController.ts` 的账号/收藏/留存/关注 4 组状态接入 `StateFacade`。严禁改 `core/venire_state_core/`、`App.tsx`、`theme.json`、`index.ts`、`ledger/`；不将瀑布流或 UI 瞬态放入 `ViewModel`；单测仅用 `nsh/test`。

---

### T2 · `NSH-69A` — Rosier 96MB `ThumbCache` 下沉纯 Rust Crate 与 `WulfperlBridge` 挂接

- **痛点（来自 `r74`）**：`thumb_pool/` 13/13 单测已通过，但仍寄宿在 `venire-wulfperl-native` 壳内，尚未下沉为纯 Rust `core/venire_thumb_core` 也未挂接 `WulfperlBridge` 的 `thumb_*` 命令与 `wulfperlBackend.ts`。
- **独占文件边界**：
  - 新增：`core/venire_thumb_core/`（迁移 `cache.rs`、`scheduler.rs`、`mod.rs`，保持纯 `std` 零框架/FFI 依赖）
  - 修改：`nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs`（薄重导出或切换依赖）、`nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`（仅新增 `thumb_*` 桥接方法）
  - 修改：`nsh/workbench/src/wulfperlBackend.ts`（新增 `ThumbSessionClient` 薄封装）
- **禁碰**：`core/venire_reader_core/`、`nsh/packages/reader-kit/src/rossi/`（归 T3）、`vendor/`。
- **验收命令（宿主）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_thumb_core/Cargo.toml
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path nsh/workbench/ext/venire-wulfperl-native/Cargo.toml
  ```
- **推荐 Neon Prompt 摘要**：
  > 【V29-NEON-NSH69A-WAVE2】将 `venire-wulfperl-native/src/thumb_pool/` 下沉为纯 Rust `core/venire_thumb_core/`（保留 96MiB/24MiB 预算、`want_ahead` 防 thrashing、`set_side` stale 与 `ReadBudgetGate` 512MiB），在 `venire-wulfperl-native/src/lib.rs` 暴露 `thumb_*` 命令并接入 `wulfperlBackend.ts`。严禁改 `reader-kit/src/rossi/`、`vendor/`、共享热点。

---

### T3 · `NSH-70A` — Rosier 8K 视口局部裁剪与分层 `<Image>` 防串色合成（含 `NSH-61` Surface P1 修复）

- **痛点（来自 `r72` / `r75` / `r78`）**：`RossiReaderSurface.tsx` 仍停留在单张 `<Image>` CSS 缩放，缺 `WHOLE_MAX=8192` 局部裁剪、`detail_busy`/`detail_again` 单槽合并、防串色 `pad` 包装；同时 `r78` 实查发现 `syncRestoredViewport()` 未包 `effect()` 且整页 `onPress` 吞掉 `onToggleChrome`。
- **独占文件边界**：
  - 新增：`core/venire_reader_core/`（纯 Rust：`WHOLE_MAX=8192`、`full_res_long` 250MP/64MP、`>25%` 迟滞、`enlarged >= 2.0` 切 `Nearest`、`detail_busy`/`detail_again`、原子 `generation` 取消、`roomy <512px`）
  - 修改：`nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`（`ROSSI_ZOOM_MAX=16.0` + `ReaderTieredState`）、`nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx`（声明式多层 `<Image>` + 零 `<Canvas>` 主图 + `effect(syncRestoredViewport)` + 修复整页点击吞掉 `onToggleChrome` + 拖拽平移/双击缩放）
  - 新增：`nsh/packages/reader-kit/src/rossi/AntiBleedMediaFrame.tsx`、`nsh/packages/reader-kit/src/rossi/rossi_reader_session.ts`
- **禁碰**：`venire-wulfperl-native/src/lib.rs`（归 T2；待 T2 合入后再开 Wave 2 挂接 `WulfperlBridge::reader_*`）、`vendor/`、`App.tsx`、共享热点。
- **验收命令（宿主）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_reader_core/Cargo.toml
  cd nsh/workbench && nsh check --offline
  ```
- **推荐 Neon Prompt 摘要**：
  > 【V29-NEON-NSH70A-WAVE1】新建纯 Rust `core/venire_reader_core/` 实现 Rosier v0.23.0 8K 分级解码、250MP/64MP 上限、`detail_busy`/`detail_again` 单槽合并与 `roomy` 预放大；同步重构 `RossiReaderSurface.tsx` 为声明式多层 `<Image>` + `AntiBleedMediaFrame` 防串色，并合并修复 `r78` P1 `effect(syncRestoredViewport)` 与点击热区冲突。暂不改 `venire-wulfperl-native/src/lib.rs`。

---

### T4 · `NSH-74` — `core/venire_media_core` 与 `venire-mpv-nshm` 零拷贝原生渲染表面 PoC

- **痛点（来自 `r72`）**：NSH 内置 `<Video>` 缺自定义 HTTP 头、ASS/SSA 外挂字幕、多音轨、A-B 循环、滤镜、逐帧步进与截图；宿主机已存在 `/opt/homebrew/lib/libmpv.2.dylib`，亟需搭建 `dlopen` 动态加载核与 macOS `dev.venire/mpv-surface` 零拷贝 PoC。
- **独占文件边界**：
  - 新增：`core/venire_media_core/`（`contracts.rs`、`state_machine.rs`、`mpv_commands.rs`、`mpv_ffi.rs` 动态加载、`mpv_engine.rs` 100ms 位置节流、`MockMpvDriver`、`waveform.rs`、`frame_preview.rs`）
  - 新增：`nsh/workbench/ext/venire-mpv-nshm/`（`MpvPlayerFacade` + macOS `#[native_components(macos)] dev.venire/mpv-surface` 最小 `NSView`/`CAMetalLayer` PoC）
- **禁碰**：`nsh/workbench/nsh.json`（提交 `shared-file-request` 给 `coordinator`）、`nsh/packages/venire-ui/src/index.ts`、`vendor/`、`App.tsx`。
- **验收命令（宿主）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_media_core/Cargo.toml
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path nsh/workbench/ext/venire-mpv-nshm/Cargo.toml
  ```
- **推荐 Neon Prompt 摘要**：
  > 【V29-NEON-NSH74-MPV-POC】新建 `core/venire_media_core`（纯 Rust、`dlopen` 动态加载 `libmpv`、100ms 节流、A-B 循环与路由判定 + `MockMpvDriver` 单测）与 `nsh/workbench/ext/venire-mpv-nshm`（`MpvPlayerFacade` + macOS `dev.venire/mpv-surface` 零拷贝渲染表面 PoC，缺 `libmpv` 时优雅返回 `available: false`）。严禁硬链接 `libmpv` 或向 JS 桥传像素帧。

---

### T5 · `NSH-73` — Ugoira 极薄 `nshm` Facade 与 AI Compare Viewer 60 FPS 手势分屏

- **痛点（来自 `r78`）**：`core/ptilo_rust/crates/ptilo-engine` 已实现 5 个 Ugoira JSON-RPC（零像素序列化），但 `venire-ptilo-native` 未暴露 Facade；`ptilo_detail_ugoira_player.tsx` 与 `ptilo_ai_compare_viewer.tsx` 仍为静态骨架（~25%–30%），缺真实播放/控制栏收口与水平拖拽裁剪。
- **独占文件边界**：
  - 新增：`nsh/workbench/ext/venire-ptilo-native/src/facades_ugoira.rs`（`PtiloUgoiraFacade` 5 方法，复用 `validate_positive_int` / `validate_non_empty_str` / `dispatch_facade_async`）
  - 修改：`nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx`（复用 `PtiloUgoiraControlsOverlay`、不可见自动暂停、`dispose` 清理、失败重试）
  - 修改：`nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx`（真实双图叠加裁切、UI 线程零逐帧 RPC 水平拖拽、3px 分割线 + 36px 手柄、动态色令牌零硬编码 hex）
- **禁碰**：`venire-ptilo-native/src/facades.rs`（归 T8）、`venire-ptilo-native/src/lib.rs`（`registry.module` 注册交 `coordinator`）、`detail/index.ts`。
- **验收命令（宿主）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml
  cd nsh/workbench && nsh check --offline
  ```
- **推荐 Neon Prompt 摘要**：
  > 【V29-NEON-NSH73-UGOIRA-COMPARE】在新建 `facades_ugoira.rs` 中暴露 `PtiloUgoiraFacade` 5 个零像素 JSON 方法（不改 `facades.rs`/`lib.rs`），重构 `ptilo_detail_ugoira_player.tsx` 接入 `PtiloUgoiraControlsOverlay` 与不可见暂停，重构 `ptilo_ai_compare_viewer.tsx` 实现 60FPS UI 线程双图裁切拖拽对比与动态主题色。

---

### T6 · `NSH-43` — FRB 剥离 Slice 2：`venire_novel_core` 纯 Core 抽取与 `bindings/venire_novel_frb/`

- **痛点（来自 `r88`）**：`venire_bubbles_core`（Slice 1）边界已完全确定且可交 Helium 搬迁；真正需要 Neon 攻坚的是无 `src/ffi.rs` 的 **`venire_novel_core`**（`frb_api.rs` 203L + `frb_generated.rs` 706L，且 `venire-novel-nshm` 直接复用 `{anchor,document,layout,model,prefs}`），需设计零 FRB 纯 Core 边界并保 `rustContentHash` 兼容。
- **独占文件边界**：
  - 修改：`core/venire_novel_core/`（移除 `flutter_rust_bridge` 依赖与 `frb_*` 文件，按需沉淀纯 Rust JSON 契约入口）
  - 新增：`bindings/venire_novel_frb/`（保留 `[lib] name = "venire_novel_core"` 与 `flutter_rust_bridge = "=2.13.0"`，兼容旧版 Flutter 动态库名）
  - 按需回归：`nsh/workbench/ext/venire-novel-nshm/`
- **禁碰**：`core/venire_bubbles_core/`（留给 Helium Slice 1）、`vendor/`、共享热点。
- **验收命令（宿主）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo check --manifest-path core/venire_novel_core/Cargo.toml
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_novel_core/Cargo.toml
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo tree --manifest-path core/venire_novel_core/Cargo.toml | grep -i flutter_rust_bridge && exit 1 || echo "OK: zero FRB"
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path bindings/venire_novel_frb/Cargo.toml
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path nsh/workbench/ext/venire-novel-nshm/Cargo.toml
  ```
- **推荐 Neon Prompt 摘要**：
  > 【V29-NEON-NSH43-SLICE2-NOVEL】剥离 `core/venire_novel_core/` 中的 `flutter_rust_bridge` 并迁出至 `bindings/venire_novel_frb/`（保持 `[lib] name = "venire_novel_core"`），确保 `cargo tree` 零 FRB 且 `venire-novel-nshm` 与既有 `frb_generated.rs` 兼容。不动 `core/venire_bubbles_core/`、`vendor/` 与共享热点。

---

### T7 · `NSH-71B` — Quick Review 零逐帧 RPC 垂直切片闭环（`runtime.rs` 修复 + Core 回归）

- **痛点（来自 `r74`）**：`library_guard.rs` `+33L` 与 8 项 `quick_review_zero_rpc_contract_tests.rs` 尚未完成宿主 `cargo test` 实证，且 `r74` 实查记录 `runtime.rs::update_serialized` 未同步刷新 `coordinator.validator_model`，若后续启用双向 `Serialized` 事件输入会出现校验状态分叉。
- **独占文件边界**：
  - 修改：`core/venire_state_core/src/domain/library_guard.rs`（复核并收口 `HydrateAccountLibrary` 全集合规范化）
  - 修改：`core/venire_state_core/src/runtime.rs`（修复 `update_serialized` 同步刷新 `coordinator.validator_model`）
  - 扩充：`core/venire_state_core/tests/quick_review_zero_rpc_contract_tests.rs`（增补 `update_serialized` 与 `validator_model` 一致性断言）
- **禁碰**：`nsh/workbench/ext/venire-state-nshm/`、`appBackendController.ts`（均归 T1）、`App.tsx`、共享热点。
- **验收命令（宿主）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml
  ```
- **推荐 Neon Prompt 摘要**：
  > 【V29-NEON-NSH71B-CORE-CLOSE】复核 `core/venire_state_core/src/domain/library_guard.rs` 现有 `+33L` 水合规范化改动，修复 `runtime.rs::update_serialized` 未同步 `coordinator.validator_model` 的风险，并在 `quick_review_zero_rpc_contract_tests.rs` 补齐断言后跑通全量 `cargo test --offline`。严禁改动 `venire-state-nshm/` 与 `appBackendController.ts`。

---

### T8 · `NSH-60` — `catalog.gen.ts` / `search.gen.ts` 下线与高频 `nshm` Facade 收口（Batch 0 + 1A/1C）

- **痛点（来自 `r80`）**：`catalog.gen.ts`（589 行 / 576 方法）与 `search.gen.ts`（18 行，仅剩 1 处运行时 import）仍滞留仓库；`searchBackend.ts` 与 `ptiloBackend.ts` 存在动态 `method` 分发与 `siteIds` vs `sources` 跨源参数漂移。
- **独占文件边界**：
  - 删除：`nsh/workbench/src/ptilo/catalog.gen.ts`、`nsh/workbench/src/ptilo/search.gen.ts`
  - 修改：`nsh/migration/ptilo_ast/rpc/contracts.ts`（改对 `Ptilo*Facade` 做类型断言）、`nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（Batch 1A 补齐 `PtiloSearchFacade` 高频方法）
  - 新增：`nsh/workbench/ext/venire-ptilo-native/src/facades_booru.rs`（Batch 1C `PtiloBooruFacade`，消除动态分发与 `siteIds`/`sources` 漂移）
  - 修改：`nsh/workbench/search/searchBackend.ts`、`nsh/workbench/search/searchBackendHelpers.ts`（切至显式 `PtiloSearchFacade` / `PtiloBooruFacade`）
- **禁碰**：`facades_ugoira.rs`（归 T5）、`venire-ptilo-native/src/lib.rs`（`mod facades_booru` 与 `registry.module` 交 `coordinator` 合入）、`vendor/`、共享热点。
- **验收命令（宿主）**：
  ```bash
  git grep -n "catalog\.gen\|search\.gen" nsh/ || echo "OK: zero gen refs"
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml
  cd nsh/workbench && nsh check --offline
  ```
- **推荐 Neon Prompt 摘要**：
  > 【V29-NEON-NSH60-RETIRE-GEN】执行 Batch 0 下线 `catalog.gen.ts` 与 `search.gen.ts` 并更新 `contracts.ts`；在 `facades.rs` 扩展 `PtiloSearchFacade`（Batch 1A）、新建 `facades_booru.rs` 承载 `PtiloBooruFacade`（Batch 1C），改造 `searchBackend.ts` / `searchBackendHelpers.ts` 消除动态 `method` 分发。不碰 `facades_ugoira.rs` 与 `lib.rs`。

---

## 候补 Neon 队列（第二波次，待 Top 8 收口后排期）

1. **`NSH-50` S3**：`core/venire_plugin_host/src/{host.rs,driver.rs,tests.rs}` 运行时 `PluginPermission` 缺省拒绝拦截（来自 `r81_hel-nsh50-gesture-spec.md`）。
2. **`NSH-61` 波次 B**：`RossiReaderBottomBar.tsx` 双层胶囊/融合卡片结构倒置修复 + 上下滑手势（来自 `r78_hel-nsh61-rossi-diff.md`）。
3. **`NSH-75` P1**：`SOCKS5` 代理统一收敛至 `EffectiveNetworkConfig` + Android `MediaStore` 相册写入 / `Foreground Service` 保活（来自 `r87_hel-nsh75-platform-slice.md`）。
4. **`NSH-70A` Wave 2**：在 T2、T3 均合入后，将 `core/venire_reader_core` 正式挂接至 `venire-wulfperl-ffi` 与 `venire-wulfperl-native/src/lib.rs`。

## 00:57 重置前 `coordinator` / 宿主准备清单

- [ ] 若需要通过 Zeron IPC 调度宿主命令，确认 `127.0.0.1:27654` 监听恢复（当前 `zeron status` 显示 `Engine: running (pid 695)`、`IPC: not listening`）。
- [ ] 在 T1–T8 并发完成后，由 `coordinator` **单点合入**以下共享文件：`venire-ptilo-native/src/lib.rs`（注册 `PtiloUgoiraFacade` + `PtiloBooruFacade`）、`detail/index.ts`、`venire-ui/src/index.ts`、`nsh/workbench/nsh.json`（接入 `venire-mpv-nshm`）、`nsh/migration/ledger/`。
- [ ] 本轮**未修改源码、未 `git commit`、未写 `done_queue.jsonl`**；`App.tsx` 保持 `437` 行。
