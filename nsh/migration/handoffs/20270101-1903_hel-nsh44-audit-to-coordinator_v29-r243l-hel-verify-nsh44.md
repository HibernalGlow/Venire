---
id: 20270101-1903_hel-nsh44-audit-to-coordinator_v29-r243l-hel-verify-nsh44
from: hel-nsh44-audit
to: coordinator
task: NSH-44
type: audit-handoff
status: open
created: 2027-01-01 19:03
---

## 摘要

`[V29-R243L-HEL-VERIFY-NSH44]` 完成 `NSH-44`（Crux `venire_state_core` 统一业务状态运行时接入 NSH 嵌入式同进程运行时）的**只读静态盘点**。

- **严格只读与磁盘门禁**：未修改任何源码、未触碰共享热点文件、未执行任何 `cargo`/`nsh` 构建或新截图采样（实测本机 `/` 与 `/System/Volumes/Data` 可用空间均为 **`4.8Gi`**，低于 `5Gi` 禁建阈值）。
- **状态结论**：**不标 `VERIFIED`**。核心代码与契约生成（`core/venire_state_core`、`venire-state-nshm`、`tools/state-contracts`、`venireStateClient.ts`、`venireStateDomainAdapters.ts`）静态核验齐全且 `ArtistWorkspaceView` 已确认零漂移；但存在真实 `HostEffectHandler` 未接线、主流程残留部分 TS 平行状态、`venireStateDomainAdapters.ts` 尚未合入 `appBackendController.ts`、Flutter 端尚未直连 `venire_state_core`、以及 `build/nsh/nsh-latest` 版本落后（`0.11.1` vs `0.12.0`）等可派发缺口。
- **规范核对备注**：仓库内不存在 `/Users/glow/Base/Code/Freya/Venire/openspec` 目录；架构契约以 `docs/adr/0028-crux-framework-agnostic-rust-state-core.md`、`backlog/tasks/nsh-44 - Crux-venire_state_core-统一业务状态运行时接入-NSH-嵌入式同进程运行时.md`（`status: Done`, `priority: high`, `dependencies: [NSH-43]`, AC #1–#4 全 `[x]`）与最新源码为准。

## 环境与实测基线（只读命令）

| 命令 | 退出码 | 实测结果 |
| --- | --- | --- |
| `df -h / /Users/glow` | `0` | `/` 可用 `4.8Gi`（73%）；`/System/Volumes/Data` 可用 `4.8Gi`（99%） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654`；`Mode: synced` |
| `wc -l nsh/workbench/App.tsx` | `0` | **`711` 行**（超出 `<= 600` 行目标线，本轮未改动） |
| `build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（低于 `venire-state-nshm` 要求的 `nsh-core = "0.12.0"`） |
| `/Users/glow/.nsh/bin/nsh --version` | `126` | 沙盒返回 `Operation not permitted`（历史 `r240z2` 记录该路径为 `0.12.0`，宿主链接阶段曾因 `ort-sys` 缺 `_OrtGetApiBase` 失败） |
| `ls -la nsh/migration/screenshots/nsh44_r234/nsh44_state_bridge_desktop.png` | `0` | 存在，`111958` bytes（Dec 31 07:29） |
| `ls -la nsh/migration/screenshots/nsh44_r237n` | `1` | `No such file or directory`（`nsh44_domain_adapters_desktop.png` 未生成） |

## 逐项静态盘点（Rust Core / `nshm` / TS 桥接 / Flutter 边界）

### 1. 纯 Rust Crux 核心：`core/venire_state_core`
- **依赖边界**：`core/venire_state_core/Cargo.toml` 仅依赖 `crux_core = "0.20"`、`venire_bubbles_core`、`serde`、`serde_json`、`thiserror`、`tokio = "1.44"` 及可选 `schemars = "=1.2.3"`，零 Flutter / FRB / UniFFI / JNI / GUI 依赖。
- **架构装配**：`src/app.rs` 通过 `compose!` 宏注册 **20 个独立领域切片**：`Bubbles`、`AccountSync`、`LibraryGuard`、`Download`、`NovelProgress`、`ReaderProgress`、`ArtistWorkspace`、`ImageDetail`、`WidgetBoard`、`Reactions`、`FeedDensity`、`RpcCache`、`RossiPolicy`、`RossiShelf`、`RossiPages`、`RossiPlugins`、`RossiDownload`、`RossiReaderSession`、`RossiReaderEngine`、`RossiSyncConfig`。
- **运行时路由**：`src/runtime.rs` 实现三路 `EffectRouter`（`Buffer` / `Parked` / `Serialized`）并定义 `HostEffectHandler` trait 与默认 `NoopHostHandler`。
- **测试覆盖**：`core/venire_state_core/tests/` 共 13 个测试文件（本轮因 `<5Gi` 禁建门禁未重跑；最近实测绿灯见 `20270101-1402_hel-nsh44-to-coordinator_v29-r240z2-hel-feat-nsh44.md`）。

### 2. NSH 嵌入式原生模块：`nsh/workbench/ext/venire-state-nshm`
- **依赖版本**：`nsh-core = "0.12.0"` + `venire_state_core`（`edition = "2024"`，无 FRB/UniFFI/QuickJS）。
- **门面导出（`src/lib.rs` 共 27 个导出方法）**：核心状态运行时接口包括 `dispatch`、`subscribe_delta`、`get_domain`、`subscribe(since_revision: u32)`、`get_view_model`、`execute`；领域直连接口包括 `system_material`、`detail_panel`、`detail_gesture*`（4）、`titlebar_gesture*`（3）、`scroll_chrome*`（5）、`image_detail`、`widget_board`、`search_workspace`、`settings_core`、`reactions`、`rossi_pages`、`rossi_query`。
- **单进程运行时**：通过 `static RUNTIME: OnceLock<Mutex<VenireStateRuntime>>` 持有 `VenireStateRuntime::buffered()`，`GENERATION: AtomicU64` 用于 `subscribe_delta` 游标世代隔离（`reset_for_test` 后递增）。

### 3. TS 契约与薄桥接：`nsh/workbench/src/`
- **生成契约**：`tools/state-contracts/` 维护 `nsh/workbench/src/stateContracts/{initial.ts, inputs.d.ts, outputs.d.ts}`。
- **`ArtistWorkspaceView` 零漂移核实**：
  - Rust `core/venire_state_core/src/domain/artist_workspace.rs:54-58`：`{ active: Option<ActiveArtistSummary>, followed_artist_keys: Vec<String>, recent_artist_keys: Vec<String> }`
  - TS `nsh/workbench/src/stateContracts/outputs.d.ts:125-129`：`{ readonly active: (ActiveArtistSummary | null); readonly followed_artist_keys: readonly string[]; readonly recent_artist_keys: readonly string[] }`
- **桥接分层**：
  - `venireStateBridge.ts`（薄入口，注册 `Rossi`/`FeedDensity`/`RpcCache` 门面并导出 `createVenireStateBridge`）
  - `venireStateClient.ts`（无业务状态，基于 `subscribeDelta` 游标与全量回退、`batch()` + 分域细粒度 signal selector 更新）
  - `venireStateDomainAdapters.ts`（五域强类型适配器，零本地可变状态，全部透传 `bridge.dispatch`）
- **主流程实际接入（`appBackendController.ts`）**：
  - 已接入 `createVenireStateBridge()`（L71）并将 `bookmarkedIds`（L83）、`keptIds`（L84）、`mutedTags`（L85）及 `isArtistFollowed` / `applyAction` 投影自 Rust Core。

### 4. 截图与四联图核验
- **已复核基线截图**：`nsh/migration/screenshots/nsh44_r234/nsh44_state_bridge_desktop.png`（111,958 bytes，本轮已直接视觉查看确认画面）：显示 `NSH-44 Crux Embedded State Runtime`、`rev:9 updates:10`、`account:acct_a sync:syncing`、`bookmarks:1 keeps:1 muted:0`、`downloads:1 novel:novel_88 follows:1`、`projection:clean popover:open action:toggle_popover`、`error:none`。
- **缺失截图**：`nsh/migration/screenshots/nsh44_r237n/nsh44_domain_adapters_desktop.png` 不存在。
- **四联图 / `MAE` / `Match(<=12)`**：`N/A`（NSH-44 为状态核心与同进程运行时桥接，无对应 Flutter 单页视觉基线）；且本轮受 `4.8Gi < 5Gi` 禁建门禁约束未执行新截图采样。

## 缺口与可派发任务清单

| 编号 | 优先级 | 源码依据 | 缺口描述 | 建议派发任务 |
| --- | --- | --- | --- | --- |
| G1 | P0 | `nsh/workbench/ext/venire-state-nshm/src/lib.rs:59-74` | `dispatch_and_resolve` 调用 `runtime.drain_host_buffer()` 后统一以硬编码 `HostAck::Ok` 应答，未接入真实 `HostEffectHandler`（SQLite 持久化 / 下载引擎 / 网络同步）。 | 接入真实 Rust `HostEffectHandler` 实现，将 `HostOperation` 副作用落盘并如实回传 `HostAck::Failed`。 |
| G2 | P1 | `nsh/workbench/src/appBackendController.ts:86-90, 466-468` | `favoriteTags`、`followedArtists`、`watchLaterIds`、`translatedIds` 仍为 TS 独立 `signal`；`bindAuth` 仍在切号时手动逐个清除 `ArtistWorkspace` 下 `pixiv:` 关注键（注释 `ArtistWorkspace is global, unlike LibraryGuard`）。 | 评估将 `favoriteTags` / `watchLaterIds` 迁入 Rust Core，并将 `ArtistWorkspace` 账号隔离语义下沉至 `venire_state_core`（消除 TS 手工循环清理）。 |
| G3 | P1 | `nsh/workbench/src/venireStateDomainAdapters.ts`、`appBackendController.ts` | 强类型五域适配器 `createVenireDomainAdapters` 目前仅在 `Nsh44DomainAdaptersHarness.tsx` 被调用，主流程未统一消费。 | 在 `appBackendController.ts` 或对应页面控制器中逐步替换直调 `stateBridge`，统一经 `createVenireDomainAdapters` 派发。 |
| G4 | P2 | `flutter/`（全局检索无 `venire_state_core` 直连） | Flutter 端尚未直接消费 `core/venire_state_core`（仅存 Dart 侧模型如 `venire_workspace_bubbles`），目前为 NSH 先行。 | 按 ADR-0028 阶段规划单独开卡推进 Flutter/CMP 薄壳切流。 |
| G5 | P0 | `build/nsh/nsh-latest/bin/nsh` (`0.11.1`)、`venire-state-nshm/Cargo.toml` (`nsh-core = "0.12.0"`) | 统一验证命令 `build/nsh/nsh-latest/bin/nsh` 仍停留在 `0.11.1`；且历史 `r240z2` 记录 `~/.nsh/bin/nsh`（`0.12.0`）受 `ort-sys` 缺少 `libonnxruntime` 阻塞。 | 清理磁盘至 `>5Gi` 后升级 `build/nsh/nsh-latest` 至 `0.12.0`，解决 `ort-sys` 离线链接问题，补跑 `Nsh44DomainAdapters.test.tsx` / `Nsh44StateBridge.test.tsx` / `Nsh44CruxStateContract.test.ts` / `StateNshmPoc.test.tsx`。 |
| G6 | P2 | `nsh/workbench/ext/venire-state-nshm/src/lib.rs:323` | 旧接口 `subscribe(since_revision: u32)` 保留 `u32` 游标兼容（内部已扩宽为 `u64`）。 | 新旧调用方逐步统一收敛到 `subscribe_delta(cursor: String)`，消除 `u32::MAX` 游标上限。 |
| G7 | P2 | `nsh/workbench/App.tsx` (`711` 行) | 超过 `<= 600` 行目标线（本轮只读未修改）。 | 由共享热点责任组拆分 `App.tsx` 至 `<= 600` 行。 |
| G8 | P1 | `nsh/migration/screenshots/nsh44_r237n/` | 缺乏 `r237n` 域适配器宿主截图证据（目录不存在）。 | 待 G5 解除与磁盘恢复后补采 `nsh44_domain_adapters_desktop.png` 并复核状态文本。 |

## 本轮边界遵守确认

- 未修改任何源码文件，未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或任何共享热点文件。
- 因磁盘可用 `4.8Gi`（`<5Gi`），未执行任何 `cargo` 或 `nsh` 构建、测试或新截图采样。
- 未触碰用户原生 Telegram 对话及其远程浏览器/Quill 会话。
