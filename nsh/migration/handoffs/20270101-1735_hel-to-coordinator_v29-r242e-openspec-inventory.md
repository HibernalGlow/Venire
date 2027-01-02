# V29-R242E-HEL-VERIFY-OPENSPEC-INV · `vendor/rossi/openspec/changes/` 全量能力静态盘点（零构建）

- **From**: `hel`
- **To**: `coordinator`
- **Task**: `V29-R242E-HEL-VERIFY-OPENSPEC-INV`
- **Unique Marker**: `V29-R242E-HEL-VERIFY-OPENSPEC-INV`
- **Timestamp**: `2027-01-01T17:35:00-08:00`
- **Mode**: **纯静态只读盘点 · 零构建 · 零大截图采样**
- **Verdict**: **INVENTORY_COMPLETE / NOT_VERIFIED**（按任务约束未触发 Cargo/NSH 构建或截图采样，严禁伪造截图、MAE/Match 或 `VERIFIED`）

---

## 1. 环境与边界核查

| 检查项 | 命令 / 依据 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘空间 | `df -h /Users/glow/Base/Code/Freya/Venire` | `0` | `/System/Volumes/Data` `460Gi` 总量 / `427Gi` 已用 / **`4.0Gi` 可用**（`100%` Capacity） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| OpenSpec 清单 | `find vendor/rossi/openspec -maxdepth 5 -type f \| sort` | `0` | 仅 **4 个活跃 change** + `archive/` 空目录 + `config.yaml` |
| 变更时间序 | `git -C vendor/rossi log --format="%h %ci %s" -n 5 -- openspec` | `0` | `61396d71` (2026-12-26 13:16:31) → `0f7b6b09` (2026-12-27 13:06:00) → `d12f0c8b` (2026-12-27 13:06:11) → `66a5d644` (2026-12-27 13:06:24) |

> 覆盖口径说明：4 个 change 各自引入独立 capability（`rossi-reader-enhancements`、`reader-page-continuity`、`embedded-file-panel`、`settings-sync`），未见互相删除旧 spec；最新提交 `66a5d644`（2026-12-27 13:06:24 +0800）统一补齐阅读器与 Skwir 同步上游边界，盘点均以该最新提交后的文件为准。

---

## 2. 四项 OpenSpec 能力逐项盘点与 NSH 映射总表

| # | OpenSpec Change (`vendor/rossi/openspec/changes/`) | Capability | 最新口径摘要 | NSH 对应卡片 | NSH / Rust Core 当前实现依据 | 静态判定 |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `add-reader-force-upscale-and-quick-settings` | `rossi-reader-enhancements` | (a) 会话级内存态 `force_upscale`（退出/换书复位、不持久化、绕过阈值/条件/1.1× 增益/48 MP 上限、保留 `<=0` 保护、不影响后台下载）；(b) 超分浮层实时调节 + 拓展面板（`>=600dp` 非模态右侧抽屉、`<600dp` 自适应弹层）；(c) 顶栏超分与翻译入口均融合为单颗 `VenireSwipeToggleCapsule`（宽屏 `>=520` 横滑、窄屏 `<520` 竖滑、右键启停、长按对比/编辑、`VenireMotionTier.off` 零 Canvas/Ticker、`VenireActionGlowLayer`）；(d) 两浮层顶部头卡均提供实时主 `M3ESwitch` 且切换不强行关闭浮层 | `NSH-99`、`NSH-85`、`NSH-113`、`NSH-36` | `core/venire_state_core/src/domain/rossi_reader_session.rs` (713L)；`core/venire_state_core/src/reader_enhancement.rs` (289L)；`nsh/workbench/ext/venire-reader/src/enhance.rs` (172L) & `reader_core.rs` (807L)；`nsh/packages/venire-ui/src/components/expressive/VenireSwipeToggleCapsule.tsx` (492L) & `VenireActionGlowLayer.tsx` (473L)；`nsh/packages/reader-kit/src/rossi/RossiReaderTopBar.tsx` (827L)、`RossiUpscalePopover.tsx` (517L)、`RossiTranslatePopover.tsx`、`RossiNativeReader.tsx` (968L) | **部分落地（核心与 UI 齐备，宿主抽屉接线与验证缺口）** |
| 2 | `fix-reader-sharp-turn-and-history` | `reader-page-continuity` | (a) 翻页预览开启时本地静态邻页按正式显示物理宽度准备，仅当前页驱动共享纹理，目标变化隔离在途预取；(b) 同一会话只启动一次周期保存，退出等待最后一次写库完成，条漫切布局忽略旧视口通知；(c) 默认开启且持久化的「复制到内置盘后读取」本机开关（归档整拷、目录按页表复制、原路径保留作历史/书级设置/译图归属、退出清理副本、失败回退原路径） | `NSH-83`、`NSH-84`、`NSH-113`、`NSH-106` | `core/venire_state_core/src/domain/rossi_reader_engine.rs` (1406L, 含 `LocalCopyPhase` / `LocalReadCopyState` / `neighbor_prefetch_continuity_and_stale_fencing` / `local_copy_lifecycle_and_stale_cleanup`)；`nsh/workbench/ext/venire-reader/src/local_read_copy.rs` (286L, 含 `LocalReadCopy::create` & `Drop` 清理) | **核心与本地副本 crate 已落地（未接 `venire-state-nshm`/UI 开关与历史串行 flush 验证）** |
| 3 | `retain-embedded-file-panel` | `embedded-file-panel` | 首次可见挂载原生会话；暂时离屏停止展示与接收输入（`Offstage` + `ExcludeFocus` + 解绑跨卡片新建标签回调）并沿用原会话；权限关闭（`!fileOperations`）或生命周期结束释放原生会话并注销回调 | `NSH-32`、`NSH-120`、`NSH-50` | `core/venire_state_core/src/domain/skwir_session.rs` (925L)；`nsh/workbench/ext/venire-skwir-native/src/lib.rs` (570L, `suspended=true` 调用 `blur()`)；`nsh/workbench/WulfperlSkwirTabView.tsx` (懒挂载 `mounted` + `suspended` 传递)；`nsh/workbench/src/skwirEmbeddedFilePanelContract.test.ts` (2961B) | **切片与原生 blur 已落地（未接 `app.rs`/`effect.rs`/`rossi.rs`，且 `ResolveSkwirPauseCache` 存在未合并回归风险）** |
| 4 | `sync-skwir-via-rossi` | `settings-sync` | 区分独立版/内嵌版/共享偏好；旧数据首次同步按条 LWW 合并（缺失块/默认值不清空手工数据）；分开恢复并保留本地窗口/凭据/缓存/文件旁注；取消收藏以 `Null` tombstone 传播；移动端/无桌面宿主/关闭同步原样透传远端块；首次替换前备份 `.before-rossi-sync`，解析失败/超 16 MiB/并发改写中止覆盖 | `NSH-114`、`NSH-58` | `vendor/rossi/rust/skwir_sync`（原版 `FreyaSyncLease.sync_skwir`）；`core/venire_state_core/src/domain/skwir_settings_sync.rs` (1479L, 纯 Rust 零外部 crate/fs IO)；`nsh/workbench/src/skwirSettingsSyncContract.test.ts` (3736B) | **独立 Rust 切片已完成（未接 `app.rs`/`effect.rs`/`rossi.rs` 与桌面文件 IO 适配层）** |

---

## 3. 逐项缺口与架构/卫生问题清单（静态实测）

1. **`add-reader-force-upscale-and-quick-settings`**
   - **已有**：
     - `RossiUpscalePopover.tsx` 已包含 `testID="reader-force-upscale-card"`（L273）与 `testID="reader-upscale-open-drawer-button"`（L502），顶部头卡含主 `Switch`。
     - `RossiTranslatePopover.tsx` 顶部头卡含主 `Switch`（L191–236）及 `onTogglePageTranslation`。
     - `RossiReaderTopBar.tsx` 已透传 `onOpenUpscaleDrawer`（L110, L728）并接入 `RossiUpscalePopover` / `RossiTranslatePopover`。
     - `core/venire_state_core/src/domain/rossi_reader_session.rs` 与 `nsh/workbench/ext/venire-reader/src/enhance.rs` 已实现 `force_upscale` 绕过 48 MP 与 1.1× 增益门控、保留 `<=0` 保护及切书/关闭复位。
   - **缺口**：
     - `nsh/packages/reader-kit/src/rossi/` 内尚未检索到独立的 `RossiReaderSuperResolutionDrawer` / `VenireNonModalSideDrawer` 宿主接线（`onOpenUpscaleDrawer` 仅回退 `props.onOpenSettings`），需在后续任务补齐 `>=600dp` 非模态右侧抽屉与 `<600dp` 自适应弹层。
     - `RossiUpscalePopover.tsx` / `RossiTranslatePopover.tsx` 的主开关尚未统一显式绑定原版对照 `testID`（`reader-upscale-popover-master-switch` / `reader-translate-popover-master-switch`）。
     - 缺 `nsh 0.12.0` 环境下的 `nsh test` 与真实截图四联图验收（受磁盘 `4.0Gi` 与 `build/nsh/nsh-latest/bin/nsh` 0.11.1 版本约束未执行）。

2. **`fix-reader-sharp-turn-and-history`**
   - **已有**：
     - `core/venire_state_core/src/domain/rossi_reader_engine.rs` 已含 `LocalCopyPhase`、`LocalReadCopyState`、epoch 防过期与邻页预取连续性状态机单测。
     - `nsh/workbench/ext/venire-reader/src/local_read_copy.rs` 已实现 `LocalReadCopy::create`、目录页表复制与 `Drop` 自动清理。
   - **缺口**：
     - **`nsh/migration/handoffs/reader-feature-ledger.json` 中 `rossi-91`（`LocalReadCopy`）与 `rossi-92`（`NeighborPagePrefetch`）仍标为 `NOT_STARTED`**，与上述已落地 Rust 代码不一致，后续应由 `coordinator` 同步台账状态。
     - `core/venire_state_core/src/domain/rossi_reader_engine.rs` 行数已达 **1,406 行**（超过 `<= 1000` 行卫生门槛），建议后续按子切片拆分。
     - `nsh/workbench/ext/venire-state-nshm/src/` 与 NSH 设置页尚未检索到 `local_copy` / `LocalReadCopy` 开关与退出等待最后一次写库的端到端接线。

3. **`retain-embedded-file-panel`**
   - **已有**：
     - `core/venire_state_core/src/domain/skwir_session.rs` (925L) 与 `nsh/workbench/ext/venire-skwir-native/src/lib.rs` (570L) 已覆盖离屏 `suspended` + `blur()`、懒挂载保留与生命周期释放契约。
     - `nsh/workbench/WulfperlSkwirTabView.tsx` 已实现 `mounted` 懒挂载保留与 `suspended` 传递（L112, L171, L518, L582）。
     - `nsh/workbench/src/skwirEmbeddedFilePanelContract.test.ts` 已存在。
   - **缺口 / 风险**：
     - **回归告警（已在源码检索复核）**：`ResolveSkwirPauseCache` 目前**不在** `nsh/workbench/ext/venire-state-nshm/src/rossi.rs` 或 `core/` 的检索结果中（仅出现在历次未提交告警 handoff），与 `HEAD` 中 `skwir_session` 桥接存在冲突，合入前必须保留该分支。
     - `skwir_session.rs` 尚未接入 `core/venire_state_core/src/app.rs` 与 `effect.rs` 统一事件循环。
     - 缺真实工作区切换面板后的原生键盘焦点验收与四联图。

4. **`sync-skwir-via-rossi`**
   - **已有**：
     - `core/venire_state_core/src/domain/skwir_settings_sync.rs` (1,479L) 已作为纯 Rust 独立切片复刻 5 个 OpenSpec 场景，且无外部 crate / `std::fs` IO。
     - `nsh/workbench/src/skwirSettingsSyncContract.test.ts` 已存在。
   - **缺口 / 风险**：
     - **行数超标**：`skwir_settings_sync.rs` 为 **1,479 行**（超过 `<= 1000` 行门槛），建议按 schema / merge / validation 拆分。
     - **未接线**：`app.rs`、`effect.rs`、`nsh/workbench/ext/venire-state-nshm/src/` 尚未检索到 `skwir_settings_sync` / `SkwirSettingsSync` 接线，需与 `NSH-114` 协同接入桌面文件 IO 与 WebDAV/S3 租约。

---

## 4. 本轮改动与后续建议

- **本轮唯一新增文件**：`nsh/migration/handoffs/20270101-1735_hel-to-coordinator_v29-r242e-openspec-inventory.md`（未修改任何源码、卡片、`App.tsx`、`theme.json`、`ledger/`、系统设置或 Telegram/Quill 会话）。
- **本轮截图与测试**：按任务「本机磁盘仅约 4.3Gi，严禁触发 Cargo/nsh 构建或大截图采样，纯静态核对即可」执行，**未运行构建、未采集截图、未生成四联图、无实测 MAE/Match**。
- **后续建议（待磁盘释放与工具链统一后由 `coordinator` 派单）**：
  1. 优先修复 `nsh/workbench/ext/venire-state-nshm/src/rossi.rs` 保留 `ResolveSkwirPauseCache`；
  2. 为 `RossiReaderTopBar` 补齐 `>=600dp` `VenireNonModalSideDrawer` 宿主接线与主开关 `testID`；
  3. 同步 `reader-feature-ledger.json` 中 `rossi-91` / `rossi-92` 状态，并拆解超过 1,000 行的 `rossi_reader_engine.rs`（1,406L）与 `skwir_settings_sync.rs`（1,479L）；
  4. 与 `NSH-114` 协作将 `skwir_settings_sync` 和 `skwir_session` 正式接入 `app.rs` / `effect.rs` / `venire-state-nshm`。

**唯一标记**: `V29-R242E-HEL-VERIFY-OPENSPEC-INV`
