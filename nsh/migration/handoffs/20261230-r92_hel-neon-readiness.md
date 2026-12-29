---
id: 20261230-r92_hel-neon-readiness
from: hel-r92
to: coordinator
task: NEON-READINESS
type: handoff
status: open
created: 2026-12-30 00:12
---

# V29-R92-HEL-NEON-READINESS · `00:57` Neon 重置前最终核验报告与一键派发边界清单

## 摘要

已承接 `20261229-r89_hel-neon-queue-prep.md`，完成 `2026-12-30 00:11:55 CST` 时刻的只读核验（距离 **`00:57`** 5h Neon 额度重置约 **45 分钟**，不足 50 分钟）。

**核心核验结论（3 项关键修正）**：
1. **`HEAD` 已前进 1 个纯文档提交**：指令锚定的 `70f722bd`（`feat(nsh-downloads): add downloadStorageAdapter view-model module`，仅新增 `nsh/workbench/src/downloadStorageAdapter.ts` `+531L`）仍是最新源码基线；当前实机 `HEAD` 为 **`c7292dac`**（`docs(nsh): archive completed R88-R89 handoffs`，仅归档 7 份 handoff `+731L`，**零源码变更**）。
2. **`T1 (NSH-44)` 与两张重号 `NSH-76` 任务卡存在写冲突，已从首批直发 4 项顺延替换为 `T5 (NSH-73)`**：
   - `backlog/tasks/nsh-76 - 视觉对照修复-我的页登录态未透传...md` 与 `backlog/tasks/nsh-76 - 修复站点切换联动...md`（`20261230-r91_hel-nsh76b-siteswitch-ac1.md`）均明确依赖并需修改 `nsh/workbench/src/appBackendController.ts`；该文件同时存在 1 行未提交改动（第 274 行 `art.sourceLabel !== "Pixiv"`）。
   - 因此，严格满足「**Top 8 前 4 项且不与 `NSH-76..80` 写冲突**」的可直接一键派发组合为：**`T2 (NSH-69A)`、`T3 (NSH-70A)`、`T4 (NSH-74)`、`T5 (NSH-73)`**。文末亦附 `T1 (NSH-44)` 剥离 `appBackendController.ts` 后的安全降级派发方案（可选）。
3. **检出 3 处实机前置事实需在派发 Prompt 中显式锁死**：
   - `T2`：`nsh/workbench/ext/venire-wulfperl-native/src/lib.rs` 已有未提交的 `pub mod thumb_pool;`（+2L），严禁覆盖或回退。
   - `T3`：`nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx` 已有未提交改动（+56/-19L，含 `createAnimatedValue` / `effect` / `originalPoints`），且新出现的 **`nsh-83-reader-original.md`** 规定默认 `Fit::Original`、`zoom=1`、超 8K 亦保留完整原像素缓冲区（覆盖早期先请求 Contain/裁剪建议），同时该目录已有 **5 个既有测试文件含 `node:fs`/`node:path` 导入**（新增单测严禁 `node:*`，仅用 `nsh/test`）。
   - `T4`：纯新建目录，零冲突；宿主机已确认存在 `/opt/homebrew/lib/libmpv.2.dylib`。

本轮**未修改任何源码、未执行 `git commit`、未写入 `done_queue.jsonl`**。

---

## 环境、规则与红线核验快照

| 检查项 | 实测结果 | 状态 |
| --- | --- | --- |
| 当前本地时间 | `2026-12-30 00:11:55 CST`（距 `00:57` 重置约 **45 min**） | 已核对 |
| 技能与规范 | 已读 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 与 `AGENTS.md` | 已核对 |
| 目录关联 | `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` | 已关联 |
| Git 基线 | `HEAD=c7292dac`（领先 `70f722bd` 1 个纯 docs 提交，源码与 `70f722bd` 完全一致） | 已核对 |
| `App.tsx` 行数 | `nsh/workbench/App.tsx` = **`437` 行**（符合 `<= 600` 目标线与 `<= 1000` 硬上限） | 通过 |
| 共享热点状态 | `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx` 均干净；预存 `? vendor/ptilo`、`m vendor/rossi`（未触碰） | 通过 |
| 其它已改动热点（注意避让） | 工作区预存 `M nsh/workbench/nsh.json`、`M nsh/workbench/nsh.lock`、`M nsh/workbench/ext/venire-ptilo-native/src/lib.rs`、`M nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（派发任务均严禁触碰） | 已隔离 |
| Zeron CLI | `Mode: synced` / `Auth: signed in` / `Engine: running (pid 695)` / **`IPC: not listening on 127.0.0.1:27654`** | 需宿主留意 |
| `libmpv` 动态库 | `/opt/homebrew/lib/libmpv.2.dylib` 存在 | 通过（支撑 `T4`） |

---

## `NSH-76..80` 写冲突逐项排查矩阵

| 活跃/待办任务 | 引用/写入边界（来自 `backlog/tasks/nsh-76..80` 与 `r90-r91`） | 与 `T1–T5` 冲突判定 |
| --- | --- | --- |
| `NSH-76`（我的页登录态） | `appBackendController.ts:219-227`、`AppWorkspacePages.tsx`、`PtiloMePage.tsx`、`ptilo_me_page_*.tsx`、`PtiloMeAccountHeader.tsx` | **与 `T1` 冲突**（`appBackendController.ts`） |
| `NSH-76B`（站点切换联动 P0） | `VenireSidebar.tsx`、`AppWorkspacePages.tsx`、`freyaSharedStore*.ts`、`appNavHelpers.ts`、`appBackendController.ts`、`ptiloBackend.ts`、`PtiloSearchBoardView.tsx`、`searchBackend.ts` | **与 `T1` 冲突**（`appBackendController.ts`）；**与 `T2–T5` 零冲突** |
| `NSH-77`（跨页顶栏动作按钮） | `ptilo_recommend_page_sections.tsx`、`ptilo_following_page_header.tsx` | **与 `T1–T5` 零冲突** |
| `NSH-78`（搜索页动态主题色） | `PtiloSearchBoardView.tsx` | **与 `T1–T5` 零冲突** |
| `NSH-79`（关注动态页顶栏/筛选） | `ptilo_following_page_header.tsx`、`ptilo_following_page_sections.tsx` | **与 `T1–T5` 零冲突** |
| `NSH-80`（详情右停靠侧栏） | `PtiloDetailSidebarModes.tsx`、`DesktopDetailSidebarHost.tsx`、`App.tsx` | **与 `T1–T5` 零冲突**（`T5` 仅改 `ptilo_detail_ugoira_player.tsx` 与 `ptilo_ai_compare_viewer.tsx`） |

---

## 首批可直接一键派发的 4 项 `Neon` 任务（`T2 / T3 / T4 / T5`）

> **全局禁碰（4 任务均不得修改，由 `coordinator` 合入阶段单点处理）**：
> `vendor/`、`nsh/workbench/App.tsx`（`437L`）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/detail/index.ts`、`nsh/workbench/nsh.json`、`nsh/workbench/nsh.lock`、`nsh/migration/ledger/`、`nsh/workbench/ext/venire-ptilo-native/src/lib.rs`、`nsh/workbench/ext/venire-ptilo-native/src/facades.rs`、`nsh/workbench/src/appBackendController.ts`。
> **单测禁令**：新增/修改单测严禁任何 `node:*` 导入，只用 `nsh/test`（`test` / `expect`）。

### 派发 1/4：`T2 · NSH-69A` — Rosier 96MB `ThumbCache` 下沉纯 Rust Crate 与 `WulfperlBridge` 挂接

- **冲突判定**：与 `NSH-76..80` 零冲突；与 `T3 / T4 / T5` 零冲突。
- **实机文件与行数核验**：
  - `core/venire_thumb_core/`：**不存在**（新建纯 `std` crate）
  - `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/`：**存在**（`mod.rs` `112L`、`cache.rs` `572L`、`scheduler.rs` `556L`）
  - `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`：**存在**（`318L`；**注意**：工作区已有未提交 `pub mod thumb_pool;` +2L，必须保留）
  - `nsh/workbench/src/wulfperlBackend.ts`：**存在**（`210L`）
- **精确独占写边界**：
  - 新增：`core/venire_thumb_core/`（`Cargo.toml`、`src/{lib.rs,cache.rs,scheduler.rs}`）
  - 修改：`nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs`、`nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`（仅新增 `thumb_*` 命令，保留既有 `pub mod thumb_pool;`）、`nsh/workbench/src/wulfperlBackend.ts`（仅新增 `ThumbSessionClient` 薄封装）
- **验收命令（宿主 / 外置盘）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_thumb_core/Cargo.toml
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path nsh/workbench/ext/venire-wulfperl-native/Cargo.toml
  ```
- **一键派发 Prompt**：
  > 【V29-NEON-NSH69A-WAVE2】基于最新源码基线（`70f722bd` / `c7292dac`）将 `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/`（`mod.rs` 112L、`cache.rs` 572L、`scheduler.rs` 556L）下沉为纯 Rust `core/venire_thumb_core/`（保留 96MiB/24MiB 预算、`want_ahead` 防 thrashing、`set_side` stale 与 `ReadBudgetGate` 512MiB，零框架/FFI 依赖）；在 `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`（保留工作区预存 `pub mod thumb_pool;`）新增 `thumb_*` 桥接命令并在 `nsh/workbench/src/wulfperlBackend.ts` 接入 `ThumbSessionClient`。严禁触碰 `nsh/packages/reader-kit/src/rossi/`、`vendor/`、`App.tsx` 与共享热点。新增单测严禁 `node:*` 导入，只用 `nsh/test`。不要 git commit。

---

### 派发 2/4：`T3 · NSH-70A` — Rosier 8K `core/venire_reader_core` 与分层 `<Image>` 防串色合成

- **冲突判定**：与 `NSH-76..80` 零冲突；与 `T2 / T4 / T5` 零冲突。
- **实机文件与行数核验**：
  - `core/venire_reader_core/`：**不存在**（新建纯 Rust crate）
  - `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`：**存在**（`488L`）
  - `nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx`：**存在**（`360L`；**注意**：工作区已有未提交改动 +56/-19L，已引入 `createAnimatedValue` / `effect` / `originalPoints` / `fitRequest` / `onResetFit`，必须先 `git diff` 通读并保留对齐）
  - `nsh/packages/reader-kit/src/rossi/AntiBleedMediaFrame.tsx`：**不存在**（新建）
  - `nsh/packages/reader-kit/src/rossi/rossi_reader_session.ts`：**不存在**（新建）
- **前置注意（必读）**：
  1. **`nsh-83-reader-original.md` 契约更新**：`2026-12-30` 起，`ViewState::new` 默认 **`Fit::Original`、`zoom=1`**，超 8K 亦保留完整原尺寸 RGBA8，平移不触发局部裁剪，显式缩放/适配时才传入实际物理视口。实施前须与 `nsh-83` 对齐默认行为，避免与旧版 Contain/裁剪方案互相打架。
  2. **既有 `node:*` 债隔离**：`nsh/packages/reader-kit/src/rossi/` 下已有 5 个旧测试文件（`rossi_reader_r65_closed_loop.test.ts`、`rossi_reader_posture_gesture.test.ts`、`rossi_reader_bars_theme_contract.test.ts`、`rossi_reader_pipeline_integration.test.ts`、`rossi_native_session.test.ts`）含 `node:fs` / `node:path` 导入。本任务**不顺手大改旧测试**，新增单测严禁 `node:*`，仅用 `nsh/test`。
- **精确独占写边界**：
  - 新增：`core/venire_reader_core/`
  - 修改：`nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`、`nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx`
  - 新增：`nsh/packages/reader-kit/src/rossi/AntiBleedMediaFrame.tsx`、`nsh/packages/reader-kit/src/rossi/rossi_reader_session.ts`
- **禁碰**：`nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`（归 `T2`）、`vendor/`、`App.tsx`、共享热点。
- **验收命令（宿主 / 外置盘）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path core/venire_reader_core/Cargo.toml
  cd nsh/workbench && nsh check --offline
  ```
- **一键派发 Prompt**：
  > 【V29-NEON-NSH70A-WAVE1】先只读 `nsh/migration/handoffs/nsh-83-reader-original.md` 与 `git diff nsh/packages/reader-kit/src/rossi/RossiReaderSurface.tsx`（保留预存的 `createAnimatedValue`/`effect`/`originalPoints` 改动）。新建纯 Rust `core/venire_reader_core/` 实现 Rosier 分级解码、250MP/64MP 上限、`detail_busy`/`detail_again` 单槽合并与 `roomy` 预放大（默认对齐 `nsh-83` 的 `Fit::Original`/`zoom=1` 原像素规则）；重构 `RossiReaderSurface.tsx` 为声明式多层 `<Image>` + 新建 `AntiBleedMediaFrame.tsx` 与 `rossi_reader_session.ts`，确保 `effect(syncRestoredViewport)` 生效且不吞掉 `onToggleChrome`。暂不改 `venire-wulfperl-native/src/lib.rs`。新增单测严禁 `node:*` 导入，只用 `nsh/test`。不要 git commit。

---

### 派发 3/4：`T4 · NSH-74` — `core/venire_media_core` 与 `venire-mpv-nshm` 零拷贝原生渲染表面 PoC

- **冲突判定**：与 `NSH-76..80` 零冲突；与 `T2 / T3 / T5` 零冲突（100% 纯新建目录）。
- **实机环境核验**：
  - `core/venire_media_core/`：**不存在**（新建）
  - `nsh/workbench/ext/venire-mpv-nshm/`：**不存在**（新建）
  - `/opt/homebrew/lib/libmpv.2.dylib`：**存在**
- **精确独占写边界**：
  - 新增：`core/venire_media_core/`（`contracts.rs`、`state_machine.rs`、`mpv_commands.rs`、`mpv_ffi.rs` 动态 `dlopen`、`mpv_engine.rs` 100ms 位置节流、`MockMpvDriver`、`waveform.rs`、`frame_preview.rs`）
  - 新增：`nsh/workbench/ext/venire-mpv-nshm/`（`MpvPlayerFacade` + macOS `#[native_components(macos)] dev.venire/mpv-surface` 最小 `NSView`/`CAMetalLayer` PoC）
- **禁碰**：`nsh/workbench/nsh.json`（工作区已脏，留 `shared-file-request` 给 `coordinator`）、`nsh/workbench/nsh.lock`、`nsh/packages/venire-ui/src/index.ts`、`vendor/`、`App.tsx`。
- **验收命令（宿主 / 外置盘）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_media_core/Cargo.toml
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path nsh/workbench/ext/venire-mpv-nshm/Cargo.toml
  ```
- **一键派发 Prompt**：
  > 【V29-NEON-NSH74-MPV-POC】新建纯 Rust `core/venire_media_core/`（`dlopen` 动态加载 `libmpv`、100ms 位置节流、A-B 循环、字幕/音轨命令与路由判定 + `MockMpvDriver` 单测）及 `nsh/workbench/ext/venire-mpv-nshm/`（`MpvPlayerFacade` + macOS `dev.venire/mpv-surface` 零拷贝渲染表面 PoC，缺 `libmpv` 时优雅返回 `available: false`）。严禁硬链接 `libmpv` 或向 JS 桥传像素帧；严禁修改 `nsh/workbench/nsh.json`、`nsh.lock`、`vendor/`、`App.tsx` 与共享热点。不要 git commit。

---

### 派发 4/4：`T5 · NSH-73` — `PtiloUgoiraFacade` 极薄 `nshm` 与 AI Compare Viewer 60 FPS 手势分屏

- **冲突判定**：与 `NSH-76..80` 零冲突（`NSH-80` 仅涉及 `PtiloDetailSidebarModes.tsx` / `DesktopDetailSidebarHost.tsx` / `App.tsx`）；与 `T2 / T3 / T4` 零冲突。
- **实机文件与行数核验**：
  - `nsh/workbench/ext/venire-ptilo-native/src/facades_ugoira.rs`：**不存在**（新建）
  - `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx`：**存在**（`174L`）
  - `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx`：**存在**（`222L`）
  - `node:*` 导入扫描：上述 T5 文件 **0 命中**。
- **精确独占写边界**：
  - 新增：`nsh/workbench/ext/venire-ptilo-native/src/facades_ugoira.rs`（`PtiloUgoiraFacade` 5 个零像素 JSON 方法，复用 `validate_positive_int` / `validate_non_empty_str` / `dispatch_facade_async`）
  - 修改：`nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx`（复用 `PtiloUgoiraControlsOverlay`、不可见自动暂停、`dispose` 清理、失败重试）
  - 修改：`nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx`（真实双图叠加裁切、UI 线程零逐帧 RPC 水平拖拽、3px 分割线 + 36px 手柄、动态色令牌零硬编码 hex）
- **禁碰**：`nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（工作区预存改动且归后续 `T8`）、`nsh/workbench/ext/venire-ptilo-native/src/lib.rs`（工作区预存改动，`registry.module` 注册行留 `coordinator` 单点合入）、`detail/index.ts`、`vendor/`、`App.tsx`。
- **验收命令（宿主 / 外置盘）**：
  ```bash
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml
  cd nsh/workbench && nsh check --offline
  ```
- **一键派发 Prompt**：
  > 【V29-NEON-NSH73-UGOIRA-COMPARE】在新建 `nsh/workbench/ext/venire-ptilo-native/src/facades_ugoira.rs` 中暴露 `PtiloUgoiraFacade` 5 个零像素 JSON 方法（严禁修改 `facades.rs` 与 `lib.rs`，模块注册留 `coordinator` 合入）；重构 `ptilo_detail_ugoira_player.tsx`（174L）接入 `PtiloUgoiraControlsOverlay` 与不可见暂停；重构 `ptilo_ai_compare_viewer.tsx`（222L）实现 60 FPS UI 线程双图裁切拖拽对比与动态主题色（零硬编码 hex）。单测严禁 `node:*` 导入，只用 `nsh/test`。不要 git commit。

---

## 顺延项说明：`T1 · NSH-44`（因 `appBackendController.ts` 与两张 `NSH-76` 冲突）

- **冲突根因**：`nsh/workbench/src/appBackendController.ts`（`358L`，工作区已含 1 行未提交改动）同时被：
  1. `NSH-76`（我的页登录态未透传：`fetchAuthStatus()` 丢失 `activeAccount`）引用；
  2. `NSH-76B`（站点切换联动 P0：`loadFeed()` / `triggerTabFeed()` 读取 `activeSiteContext()`）指定为必改文件。
- **推荐处置**：待 `NSH-76` 与 `NSH-76B` 收口后，再派发完整 `T1 (NSH-44)` 接线 `appBackendController.ts`。
- **可选无冲突拆解（`T1-A`，若 00:57 后想提前并行）**：仅放行 `nsh/workbench/ext/venire-state-nshm/src/{lib.rs,host_handler.rs}`、`nsh/workbench/src/venireStateClient.ts`（新建）与 `nsh/workbench/StateNshmPoc.test.tsx`（`385L`，已核验零 `node:*`），**严禁触碰 `appBackendController.ts`**。

---

## `00:57` 重置前 `coordinator` 最终 Checklist

- [ ] 如需通过 Zeron IPC 调度宿主命令，确认 `127.0.0.1:27654` 监听恢复（当前 `Engine: running (pid 695)`、`IPC: not listening`）。
- [ ] **首批一键派发 4 个并行窗口**：`T2 (NSH-69A)`、`T3 (NSH-70A)`、`T4 (NSH-74)`、`T5 (NSH-73)`；`T1 (NSH-44)` 暂缓或仅派 `T1-A`（不动 `appBackendController.ts`）。
- [ ] 并发回收后，由 `coordinator` **单点合入**共享热点：`venire-ptilo-native/src/lib.rs`（注册 `PtiloUgoiraFacade`）、`nsh/workbench/nsh.json`（接入 `venire-mpv-nshm`）、`detail/index.ts`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- [ ] 本轮验证报告已完成：**未改源码、未 `git commit`、未写 `done_queue.jsonl`**；`App.tsx` 保持 `437` 行。
