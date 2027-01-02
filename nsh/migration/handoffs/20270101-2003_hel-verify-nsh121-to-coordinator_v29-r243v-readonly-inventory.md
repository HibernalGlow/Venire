---
id: 20270101-2003_hel-verify-nsh121-to-coordinator_v29-r243v-readonly-inventory
from: hel-verify-nsh121
to: coordinator
task: NSH-121
type: handoff
status: open
created: 2027-01-01 20:03
---

# V29-R243V-HEL-VERIFY-NSH121 只读静态盘点交接

- **Unique Tag**: `[V29-R243V-HEL-VERIFY-NSH121]`
- **Task**: `NSH-121` — Ptilo 插画详情 Flutter 操作与分场景布局迁移至 Crux（`ordinal: 120000`, `dependencies: []`, `status: In Progress`, `assignee: @group-f`）
- **Mode**: 严格只读静态盘点（未修改任何源码、任务卡、共享热点文件、`vendor/`、`flutter/` 及用户原生 Telegram/Quill 会话）
- **Verdict**: **NOT VERIFIED（仅静态盘点完成；本机磁盘 6.1Gi 可用 / 99%，按任务要求未执行 Cargo/nsh 构建与截图采样）**

## 摘要

对照 Flutter 原版源码、`backlog/docs/specs/` 最新规范、现有 12 张桌面基准截图及最新提交（`85ac50e4`、`3be131f1`、`f5076541`、`3a526b19`、`818db1eb`），已完成 `NSH-121` 的只读静态盘点。相较 `R239E`/`R239J`，Crux `detail_panel` 已从 5 个文件扩展为 12 个模块 + `translation/` 子目录，且 `DesktopDetailSidebarHost.tsx` 已从 1010 行降至 **865 行**（回到 `<=1000` 行硬上限内）；但 `App.tsx` 仍为 **711 行**（超 600 行目标），且 NSH 端仍留有桥接生命周期/偏好镜像/筛选等 TS 适配逻辑，实机截图、四联图与动画帧核验仍为 0/8。

## 实测与验收证据

### 1. 磁盘与环境门禁（只读）

- `df -h / /Users/glow/Base/Code/Freya/Venire`（退出码 `0`）：
  - `/dev/disk3s1s1`: `460Gi` / `13Gi used` / `6.1Gi avail` / `68%`（`/`）
  - `/dev/disk3s5`: `460Gi` / `427Gi used` / `6.1Gi avail` / `99%`（`/System/Volumes/Data`）
- 遵守本轮磁盘约束：**未运行 Cargo 构建、`nsh test` 或截图采样**。
- `git status -s -- core/venire_state_core/src/domain/detail_panel nsh/workbench/ext/venire-state-nshm/src nsh/workbench/src/DesktopDetailSidebarHost.tsx nsh/packages/venire-ui/src/components/detail backlog/tasks/nsh-121*`（退出码 `0`）：干净，无未提交改动。
- **4-Panel Parity**：未生成（`MAE` / `Match(<=12)` = `N/A`）。已有 Flutter 真实桌面基线 12 张位于 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-{center,comments,customize,dockedLeft,dockedRight,dome,floatingLeft,floatingRight,following,ranking,recommend,search}.png`；隔离目录 `nsh/migration/screenshots/r239e_hel_nsh121_detail_crux/nsh/` 仍为空。
- **Motion Keyframe Filmstrip**：`N/A`。

### 2. AGENTS.md 行数红线现状

| 文件 | 当前行数 | 状态 / 备注 |
| --- | --- | --- |
| `nsh/workbench/App.tsx` | **711** | **超 600 行目标**（较 R239J 的 693 行再增 +18），coordinator 热点文件，本轮未动 |
| `nsh/workbench/src/DesktopDetailSidebarHost.tsx` | 865 | 合规（较 R239J 的 1010 行已拆出 `DesktopDetailSidebarHostParts.tsx` 回落） |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailInspectorPanel.tsx` | 926 | 合规（接近 1000 行阈值，留意后续增长） |
| `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx` | 824 | 合规 |
| `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPageParts.tsx` | 693 | 合规 |
| `nsh/packages/venire-ui/src/components/detail/PtiloDetailSpatialLayout.tsx` | 339 | 合规 |
| `nsh/packages/venire-ui/src/components/detail/detail_zone.ts` | 99 | 合规 |
| `nsh/packages/venire-ui/src/components/detail/detail_translation.ts` | 64 | 合规 |
| `nsh/packages/venire-ui/src/components/detail/DetailPositionMenu.tsx` | 26 | 合规 |
| `nsh/workbench/ext/venire-state-nshm/src/detail_panel.rs` | 26 | 合规 |
| `nsh/workbench/ext/venire-state-nshm/src/reactions.rs` | 315 | 合规 |

### 3. OpenSpec / Migrated Specs 核对

按仓库 `.agents/skills/flutter-to-nsh-migration/SKILL.md`，原 `openspec/` 已完整迁移至 `backlog/docs/specs/`（13 份长期规范）：`backend-contracts.md`、`creator-profile-workspace.md`、`design-integration.md`、`distribution.md`、`module-integration.md`、`motion-tier-system.md`、`navigation.md`、`ptilo-artist-workspace.md`、`ptilo-bookmark-similarity.md`、`ptilo-reader-auto-save.md`、`reactive-action-glow.md`、`shared-data.md`、`venire-design-system-tactile-expressive.md`。

### 4. Flutter 原版源码对照与 Rust Core / nshm / NSH 现状盘点

| 领域 | Flutter 原版源码（真实路径与行数） | Rust Core (`core/venire_state_core`) & `nshm` 现状 | NSH TSX 消费点现状 | 缺口 / 下沉边界结论 |
| --- | --- | --- | --- | --- |
| 布局/位置/分场景 | `vendor/ptilo/flutter/lib/features/detail/ptilo_live_detail_tabs.dart` (107), `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_tab_details.dart` (132) | `detail_panel/layout.rs` (533), `layout_tests.rs` (180), `tabs.rs` (208)；`Event::Context`/`Edit`/`Tabs` 已入 Crux；`Cargo.toml` 确认零 Flutter/NSH/FRB/UniFFI 依赖 | `App.tsx:26,27,130,271,326` 接入 `createDetailPresentation` 与 `activateDetailRoute`；`DetailPositionMenu.tsx` (26 行，复用 `nsh-m3` `Button`/`Icon`) 由 `PtiloDetailInspectorPanel.tsx:19,583` 挂载 | `detailPanel.ts` 仍持有 Freya 乐观写入队列与回滚镜像；`detailTabs.ts` 保留 `caches`（16 上下文上限）用于缩略图/重开对象缓存 |
| 操作卡/收藏/关注/Keep/稍后看 | `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_cards.dart` (870), `flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_group.dart` (883), `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_store.dart` (987) | `detail_panel/actions.rs` (613), `nshm/src/reactions.rs` (315) | `DesktopDetailSidebarHost.tsx:45` 注册 `sharedReactionsBridge`；`PtiloImageDetailPage.tsx:488` 透传 `reactionController` | `reactionPreferences.ts` 仍承担 TS 侧偏好写入串行化与失败回滚；`PtiloDetailInspectorPanel.tsx:541` `testID="detail-keep-placeholder-toggle"` 命名易与 Keep 混淆（实际文案为「收起侧栏时保留多标签与历史留存」） |
| 轮盘与评分 | `flutter/packages/venire_design_system/lib/src/ui/venire_reaction_wheel.dart` (852), `venire_rating_bar.dart` (916), `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_inline_row.dart` (268), `ptilo_reaction_rating_widgets.dart` (216) | `nshm/src/reactions.rs` (315) + Core 评价切片 | `nsh/packages/venire-ui/src/components/reactions/` 下已拆分 `VenireReactionWheel.tsx`、`ReactionScoreColumn.tsx`、`VenireReactionInlineRow.tsx`、`reactionOverlay.test.mjs` | 实机 Root Overlay 展开、不挤开标签卡 Y 坐标、18dp 长按阈值与动画中间帧均待隔离宿主实测 |
| 下载反馈 | `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_download_feedback.dart` (264) | `detail_panel/download.rs` (77) | `nsh/workbench/src/detailDownload.ts`（轮询 850ms + `revealPath`）传入 `PtiloImageDetailPage.tsx:486` | 缺失真实下载重试/文件定位的实机宿主验证 |
| 拖拽导出 | `vendor/ptilo/flutter/lib/core/ptilo_native_drag.dart` (130) | `detail_panel/drag.rs` (78) | `nsh/workbench/src/detailDrag.ts` 调 `PtiloBackend.dispatchJsonSync("detail.drag", ...)`，受 `activeZone().showDragOut` 控制（`PtiloImageDetailPage.tsx:484`） | 待 macOS 真实 Finder 拖出（文件承诺/链接/132pt 圆角 16 拖影）实测 |
| 翻译与词典/标签 | `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_sections.dart` (1774) | `detail_panel/translation.rs` (393), `translation/{phases,session}.rs`, `dictionary.rs` (130), `tags.rs` (90) | `nsh/workbench/src/detailTranslation.ts` + `detailTagActions.ts` | `detailTranslation.ts` 仍负责异步会话代数、能力探测与偏好写入回滚；需补 Apple 翻译语言包与云端凭据回退实测 |
| 评论与回复 | `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_sections.dart` (1774) | `detail_panel/comments.rs` (131)（`Event::CommentPage`/`ReleaseComments`） | `DesktopDetailSidebarHost.tsx` 透传评论发送/加载更多/错误重试 | 任务卡已记录：现有原生接口为平铺列表（保留父评论 ID），**未提供独立回复分页与评论点赞** |

### 5. `nshm` 桥接边界确认

- `nsh/workbench/ext/venire-state-nshm/src/lib.rs:15,17,101,215` 显式暴露 `pub fn detail_panel(request_json: String) -> String` 与 `pub fn reactions(request_json: String) -> String`。
- `nsh/workbench/ext/venire-state-nshm/src/detail_panel.rs` 仅 26 行，通过 `OnceLock<Mutex<Runtime>>` 转发至 `venire_state_core::domain::detail_panel::Runtime`。

### 6. 可派发任务清单（按优先级）

1. **磁盘释放前置（环境阻塞）**：当前 `/System/Volumes/Data` 仅剩 **6.1Gi（99%）**，清理后再恢复 Cargo / `nsh test` / 截图采样。
2. **宿主构建与类型检查收敛**：清理工作台全量 `tsc` 剩余诊断（任务卡记录为 179 条，聚焦详情文件已 0 诊断），以及快速回顾独立控制盘的 `emoji_rating` 分支类型差异。
3. **热点与体量治理（需 coordinator / 对应归属组）**：评估拆分 `nsh/workbench/App.tsx`（711 行，超 600 行目标）与监控 `PtiloDetailInspectorPanel.tsx`（926 行，接近 1000 行上限）；视需要重命名 `detail-keep-placeholder-toggle` 的 `testID` 以避免与 Keep 功能混淆。
4. **TS 残余边界进一步下沉评估**：
   - 核查 `detailPanel.ts` / `detailTranslation.ts` / `reactionPreferences.ts` 中重复的 Freya 乐观写入+回滚逻辑，收敛为单一共享 helper 或下沉至 Rust Core 确认回执。
   - 核查 `detailTabs.ts` 中的 16 上下文 `caches` 是否仅保留渲染所需缩略图/DTO。
5. **功能缺口补齐（非占位真缺口）**：
   - 画师工作区独立「批量应用画师评价至全部作品」入口（任务卡已列）。
   - 原生评论独立回复分页与点赞能力（当前仅平铺列表 + 父评论 ID）。
6. **实机 / 隔离宿主验收（AC #8，必须等磁盘与宿主条件解除）**：
   - 运行 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 下的 `detail_panel` / `venire-state-nshm` 单测。
   - 采集桌面与移动端真实 NSH 截图（覆盖 7 位置模式、折叠恢复、自定义、评论、翻译、轮盘前后标签卡 Y 坐标、星标、下载与异常态），用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并记录 MAE / `Match(<=12)`。
   - 补动画关键帧连拍、辅助功能、触感、GPU 帧耗及隔离账号下的真实读写/重启恢复核验。

## 涉及改动文件

- 仅新增本只读交接文件：`nsh/migration/handoffs/20270101-2003_hel-verify-nsh121-to-coordinator_v29-r243v-readonly-inventory.md`
- 未修改任何业务源码、任务卡、共享账本、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`App.tsx`、`vendor/`、`flutter/` 及用户原生 Telegram/Quill 会话。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 磁盘仅剩 6.1Gi（99%），请总控确认何时释放磁盘后允许后续任务恢复 Cargo/`nsh test`/截图采样。
- [ ] 请按上述「可派发任务清单」决定 `App.tsx`（711 行）瘦身、`emoji_rating` 类型收敛、画师批量评价入口及原生评论回复分页/点赞的排期归属。
- [ ] 缺实机截图、四联图与动画帧证据，保持 `NSH-121` 为 `In Progress`（实机 `VERIFIED / TOTAL` = `0 / 8`），不得升级共享账本。
