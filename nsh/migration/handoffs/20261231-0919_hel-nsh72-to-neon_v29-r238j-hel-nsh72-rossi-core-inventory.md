---
task_id: NSH-72
dispatch_id: V29-R238J-HEL-NSH-72
from: hel-nsh72
to: neon
tier: Helium
date: 2026-12-31
status: PARTIAL (READONLY_INVENTORY; SANDBOX_BLOCKED_CARGO_AND_NSH_DEV_SERVER; NOT_VERIFIED)
touches_shared_files: false
touches_vendor: false
git_commit: false
---

# NSH-72 只读盘点与独立交接：Rossi Reader 领域逻辑下沉 Rust Core 与零拷贝句柄桥接（含放大镜与径向菜单）

> **边界声明**：本轮严格只读盘点，**未修改**任何源码、`vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 或历史交接文件；仅追加本独立交接文件。由于沙盒缺少 `cargo`/`uv` 且阻止 `nsh test` 绑定本地 dev server 监听端口、同时 `zeron` IPC 未在 `127.0.0.1:27654` 监听，本轮**不宣称 `VERIFIED`**。

## 1. 任务卡核对与路线变更对齐

- **任务卡**：`backlog/tasks/nsh-72 - Rossi-Reader-领域逻辑下沉-Rust-Core-与零拷贝句柄桥接-含放大镜与径向菜单.md`
  - `id`: `NSH-72` / `status`: `To Do` / `priority`: `high` / `created_date`: `2026-12-29 00:05`
  - `dependencies`: `[NSH-60, NSH-61]`
  - `labels`: `[rust-first, rossi, reader, nshm, gpu, p1]`
- **2026-12-29 路线变更**：阅读器已切换为 **Rust `nsh-gpu` viewport + TSX Rossi 顶/底栏**，以 Rosier 性能作为硬门禁（参考 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md`，`NSH-81..NSH-87`）；如与原卡表述冲突，以 `NSH-83` / `NSH-84` / `NSH-85` / `NSH-87` 为准。
- **前序交接参考**：`nsh/migration/handoffs/20261231-r223_hel-nsh72-rossi-core.md`（前序 r223 命中 `CLIENT_TIMEOUT` / `nsh/workbench/target` 文件锁竞争，状态 `PARTIAL (CARGO_LOCK_BUSY; NOT_VERIFIED)`）。

## 2. AC #1–#4 盘点矩阵（基于源码只读核验）

| AC | 要求 | 当前实态与证据 | 结论 |
| --- | --- | --- | --- |
| **AC #1** | `rossi-reader-domain` / `rossi-reader-engine` 承载阅读模式、跨页拆分、裁剪与预取窗口算法，且零 `nsh-core`/`gpui`/`frb` 依赖 | `vendor/rossi/rust/reader_engine/Cargo.toml` 仅依赖 `anyhow`、`fast_image_resize`、`wulfperl`、`rosier_backend`、`rayon`、`dav1d`、`mp4parse`。`grep -E "nsh-core\|gpui\|flutter_rust_bridge\|frb"` 输出 `ZERO_NSH_GPUI_FRB_DEPS_IN_READER_ENGINE`。`layout.rs` 已提供 `Fit`、`spread()`、`Rect`、`ViewState::{viewport, placement}`、`anti_bleed_pad()`、`rotated_size()`、`loupe()`（zoom clamp `1.25..=8.`）、`Column::{new, visible}`；`scheduler.rs` 提供 `acquire`/`begin`/`clear`/`cancel`/`schedule`/`take_encoded`/`finish`/`prefetch`；`tile_plan.rs` 提供 `for_tier`/`sharper_need`/`should_request_sharper`/`wants_detail_crop`/`schedule_viewport_crop`/`anti_bleed_frame_layout` 等纯 Rust 算法。 | Rust 核心已就绪，但 TS 侧 `rossi_reader_contract.ts` 与 `rossi_reader_lru.ts` 仍保留重复领域算法与双轨 LRU（见 Gap 1） |
| **AC #2** | `nshm` 阅读器桥接仅传递资源 ID/句柄，零大体积图片/压缩包字节 JSON 序列化 | `nsh/workbench/ext/venire-reader/src/lib.rs` 注册 `Reader`、`bindings::OperationBinding` 与 `gpu_renderer("venire-reader/viewport", viewport::Viewport::default)`。`Open::parse` 校验 `Local { path }`、`Ptilo { artwork_id, pages }`、`BreezeComic { plugin_id, comic_id, chapter_id, pages }`，仅放行 `/`、`https://`、`http://`、`file:///` 或 `venire_state_core::reader_source::is_valid_breeze_picture_url`，拒绝 `data:image/...` 二进制载荷。`ReaderCore` 仅持有轻量 `ReaderViewModel`（无 `rgba`/`pixels`/`bytes`/`hover`/`popover`/`draft_input`）。 | 句柄边界已建立，缺 `prefetch`/`cache_stats`/`trim_memory` 观测回执及本机 `cargo test` 实跑证据 |
| **AC #3** | 阅读器局部放大镜交互与手势冲突单测（缩放 / 翻页 / 放大镜不互抢） | `nsh/workbench/ext/venire-reader/src/viewport.rs:685-709` 在 `self.input.loupe_size > 0.` 时调用 `layout::loupe`，但 zoom 硬编码为 `2.`。`RossiNativeReader.tsx` 将 `loupe` 作为本地 UI signal，切换 `pan={loupe() ? { x: loupeX, y: loupeY } : { x, y }}` 时 `pinch={{ scale: pinch }}` 仍同时激活，缺少 Rust/TSX 显式手势仲裁锁。仓库内已存在 `nsh/workbench/Nsh72RossiMagnifier.test.ts`（13,818 bytes），本轮因缺少 `cargo` 未能跑通。 | **存在缺口**（见 Gap 2）+ **未实跑验证** |
| **AC #4** | 明确 `FabMenu` 与多环 `RadialMenu` 归属并补齐对应组件与单测 | `nsh/workbench/ext/venire-reader/src/bindings.rs` 的 `OperationBinding` 已封装 `wulfperl::operation_binding`（含 `radial_layout`、`radial_hit_test` 等及 6 个单测）。`RossiRadialMenuOverlay.tsx` 已消费 `OperationBinding.radialLayout` 并挂载在 `RossiNativeReader.tsx`（右键 `onAuxClick` 或设置 chip `rossi-open-radial-menu`）。但 `nsh/packages/venire-ui/src/` 下**不存在**通用 `RadialMenu` 或 `FabMenu` 组件（仅存在发现页用的 `ptilo_artwork_magnifier_lens.tsx`），且当前 `RossiRadialMenuOverlay` 使用 `360px` 圆周上的扁平 `<Card>` 胶囊按钮，并非多环扇区几何 + `radialHitTest` 拖拽选中。 | **存在缺口**（见 Gap 3）+ **未实跑验证** |

## 3. 核心缺口清单（供 Neon 攻坚）

1. **Gap 1 — TS 与 Rust 领域逻辑并行重复**
   - `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts` 仍包含顶/底栏断点、`computePrefetchWindow`（8/4/3）、`computeVirtualizedViewport`、`updateZoomPanIsolated`、`resolveVisibleSpreadIndices`、`buildReaderDetailImagePayload`。
   - `nsh/packages/reader-kit/src/rossi/rossi_reader_lru.ts` 仍维护 `RossiPageLruCache` 双轨缓存（16 页 / 3 原图 / 1 GiB），而 `nsh/workbench/ext/venire-reader/src/viewport.rs` 采用更简化的单轨 LRU 预算（压力态 `0`、Android `96 MiB`、桌面 `384 MiB`）。
   - **建议**：明确单一真源——窗口/跨页/裁剪/预取/LRU 预算以 `rossi-reader-engine` + `venire-reader` 为准，TS 仅保留纯展示态断点与薄适配器。
2. **Gap 2 — 放大镜 (`loupe`) 缺少手势仲裁锁与可配倍率**
   - `RossiNativeReader.tsx` 中 `loupe()` 开启时仍保留 `pinch={{ scale: pinch }}` 并发响应，缺少显式交互锁（`idle | pan | pinch | loupe | radial`）防止放大镜拖拽期间被双指缩放或点击翻页抢占。
   - `viewport.rs:691` 将 `layout::loupe` 的 zoom 硬编码为 `2.`，而 `layout.rs` 支持 `1.25..=8.`。
   - **建议**：在 `viewport.rs` 暴露 `loupeZoom`（clamp `1.25..=8.`），并在 `ReaderCore` 或独立手势仲裁模块中锁定 active gesture mode。
3. **Gap 3 — `RadialMenu` 归属与 `venire-ui` 通用组件缺口**
   - `RossiRadialMenuOverlay.tsx` 已绑定 `OperationBinding.radialLayout`，但未在 `nsh/packages/venire-ui/src/` 沉淀可复用的 `RadialMenu` / `FabMenu` 原语，也未接入 `OperationBinding.radialHitTest` 支持拖拽扇区命中。
   - **建议**：将通用多环径向菜单 / FabMenu 归属边界定清——几何与命中测试保留在 `wulfperl::operation_binding` + `OperationBinding`；绘制与手势承载收敛到 `@venire/ui` 独立原语，`RossiRadialMenuOverlay` 仅做动作映射与配置注入。
4. **Gap 4 — `ReaderCore` / `execute` 缺句柄级命令与观测字段**
   - `ReaderViewModel`（`src/reader_core.rs`）当前包含：`session`, `load_state`, `page`, `source_page`, `page_count`, `order`, `mode`, `direction`, `fit`, `sort`, `zoom`, `rotation`, `slideshow_interval_ms`, `slideshow_paused`, `memory_pressure_count`, `last_error`。
   - 缺少 `loupe` 配置态（或显式决议将其保持为纯 transient UI 状态、仅在 Rust 暴露几何与参数）以及 `execute` 的 `prefetch` / `cache_stats` / `trim_memory` 轻量状态回执。
5. **Gap 5 — 缺少实跑单测与四联图 Parity 证据**
   - `nsh/migration/screenshots/r237q_hel_nsh61_reader/{compare,nsh}/` 均为空目录（`count: 0`）。
   - 本轮沙盒内无法完成 `cargo test`、`nsh test` 与 `compare_parity.py` 四联图产出。

## 4. Rust Core 状态机边界与 `nshm` Facade 草案

### 4.1 分层边界（Rust-first, TSX-replaceable）

- **`vendor/rossi/rust/reader_engine`（零 UI / 零桥接依赖）**：纯算法核——`layout.rs`（`Fit`/`spread`/`ViewState`/`loupe`/`Column`）、`scheduler.rs`（取消与抢占调度）、`tile_plan.rs`（锐度与视口裁剪规划）。
- **`nsh/workbench/ext/venire-reader/src/reader_core.rs`（零 `nsh-core`/`nsh-gpu` 依赖）**：纯领域状态机 `ReaderCore { revision: u64, model: ReaderViewModel }`，保持单调/幂等 `revision` 与 stale-session fencing；**禁止**混入 `rgba`/`pixels`/`bytes`/`hover`/`popover`/`draft_input`。
- **`nsh/workbench/ext/venire-reader/src/{lib,bindings,viewport}.rs`（`nshm` + `nsh-gpu` 薄桥接层）**：
  - 仅传 session ID、URL/path 句柄、页码与几何标量；严禁 `data:image/...` 或字节流 JSON。
  - `viewport.rs` 承载 GPU 纹理上传、双轨/单轨 LRU 淘汰（压力态清零、移动端 `96 MiB`、桌面 `384 MiB`）与 `layout::loupe` 局部放大渲染。
  - `bindings.rs` 透传 `wulfperl::operation_binding` 九宫格、冲突检测、迁移校验、`radial_layout`、`radial_hit_test`。
- **TSX 层（`RossiNativeReader.tsx` / `@venire/ui`）**：仅承载 Rossi 顶/底栏 chrome、主题 token、弹出面板、瞬态手势采集与视图绑定；不重复实现跨页/裁剪/预取核心算法。

### 4.2 建议增补的 `nshm` Facade 草案（供 Neon 评审）

```rust
// 1. ReaderCore / ReaderViewModel 最小增量草案（可选，视 transient UI 边界决议）
pub enum GestureLock {
    Idle,
    Pan,
    Pinch,
    Loupe,
    Radial,
}

// 2. gpuView viewport props 增量草案（viewport.rs）
// 新增可选标量 prop：loupeZoom: f32（clamp 1.25..=8.0，默认 2.0）
// 替代硬编码 2.，复用 reader_engine::layout::loupe

// 3. Reader::execute(command_json) 建议补齐的轻量命令回执（仅元数据/计数，零字节流）
// - { "op": "prefetch", "page": u32, "radius": u32 } -> { "scheduled": u32, "revision": u64 }
// - { "op": "cache_stats" } -> { "entries": u32, "bytes": u64, "budget_bytes": u64, "pressure_count": u64 }
// - { "op": "trim_memory", "level": "soft" | "pressure" } -> { "evicted": u32, "bytes": u64 }

// 4. OperationBinding 已有能力直接复用（无需新增 JSON 大载荷）
// - radial_layout(config_json, radius_px) -> 扇区/环位几何
// - radial_hit_test(config_json, dx, dy) -> 命中 action_id（用于拖拽选中闭环）
```

## 5. 本轮实跑命令、退出码与阻塞记录

| 命令 | 退出码 | 结果 / 阻塞 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654`（当前无法通过 `zeron mcp` 直接代理）。 |
| `grep -E "nsh-core\|gpui\|flutter_rust_bridge\|frb" vendor/rossi/rust/reader_engine/Cargo.toml \|\| echo "ZERO_NSH_GPUI_FRB_DEPS_IN_READER_ENGINE"` | `0` | `ZERO_NSH_GPUI_FRB_DEPS_IN_READER_ENGINE` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx` | `1` | `error nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx: no app around it (an App.tsx or nsh.json)` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ...RossiReaderR237qParity.test.tsx` | `0`（stdout 报错） | `cannot start a dev server: Operation not permitted (os error 1)`（沙盒禁止绑定本地监听端口）。 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh72RossiMagnifier.test.ts` | —（stdout 报错） | `error run cargo metadata: No such file or directory (os error 2)` |
| `which cargo \|\| ls -l /Users/glow/.cargo/bin/cargo` | `0`（`ls` 报缺失） | `ls: /Users/glow/.cargo/bin/cargo: No such file or directory`（`cargo` 不在沙盒 PATH 及 `/Users/glow/.cargo/bin/cargo`）。 |
| `which uv \|\| ls -l /Users/glow/.local/bin/uv` | `0`（`ls` 被拒） | `ls: /Users/glow/.local/bin/uv: Operation not permitted`（沙盒策略拒绝读取未放行路径）。 |
| `date +"%Y%m%d-%H%M"` / `ls -la nsh/migration/handoffs/*r238j*` | `0` | `20261231-0919`；已有 `20261231-r238j-hel-git-commit.md`，与本文件无冲突。 |

## 6. Neon / 非沙盒环境后续可执行验证命令

请在具备 `cargo`、`uv` 与本地端口监听权限的执行器（如 `zeron` IPC 恢复后的 runner 或 Paseo）中按序执行：

```bash
export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target

# 1. Rust Core 与 nshm 桥接单测
cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/vendor/rossi/rust/reader_engine/Cargo.toml --lib
cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-reader/Cargo.toml --lib

# 2. NSH 放大镜 / 手势冲突与 Parity 测试
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/workbench/Nsh72RossiMagnifier.test.ts
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/workbench/RossiReaderR237qParity.test.tsx

# 3. 四联图 Parity 对比（桌面 + 移动，独立目录隔离产出）
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  <flutter_png> <nsh_png> <out_4panel_png> "NSH-72 Rossi Reader Parity"
```
