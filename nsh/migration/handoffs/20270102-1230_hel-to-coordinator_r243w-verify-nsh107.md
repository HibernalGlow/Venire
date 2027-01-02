# Handoff: R243W — NSH-107 只读静态盘点（Rossi 绅士漫画实站详情、评论与站内搜索）

- **Marker**: `[V29-R243W-HEL-VERIFY-NSH107]`
- **From**: `hel`
- **To**: `coordinator`
- **Task**: `NSH-107` — Rossi 绅士漫画实站详情、评论与站内搜索（ordinal: `107000`, status: `In Progress`, dependencies: `[]`）
- **Mode**: **纯只读静态盘点**（本机 `/System/Volumes/Data` 仅余 **5.4Gi / 99%**；严格执行禁令：**未运行 Cargo/nsh 构建、未运行截图采样、未修改任何源码或共享热点文件**）
- **Date**: `2027-01-02`
- **Hotspots & Source Files Touched**: **None**（仅追加本独立交接文件）

## 1. 环境与磁盘门禁实测

- `df -h /Users/glow/Base/Code/Freya/Venire`（exit `0`）：`/dev/disk3s5 460Gi 427Gi 5.4Gi 99% /System/Volumes/Data`。
- `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`。
- `wc -l nsh/workbench/App.tsx`：**711 行**（较 R239K 时 694 行继续增长，超 `AGENTS.md` `<= 600` 行红线；本次未修改，仅登记风险）。
- 截图目录核查：
  - `nsh/migration/screenshots/flutter_latest/rossi/`：**0 文件**（无真实 Flutter 基线）。
  - `nsh/migration/screenshots/r239a_hel_nsh107_wnacg/nsh/`：**0 文件**。
  - `nsh/migration/screenshots/r239a_hel_nsh107_wnacg/compare/`：**0 文件**。
  - 结论：`MAE` / `Match(<=12)` = **N/A（缺双端原图，本轮按磁盘 99% 禁令未采样）**，**不得标为 `VERIFIED`**。

## 2. 最新 OpenSpec / Backlog 规范核对

- 原 `openspec/` 已迁移至 `backlog/docs/specs/`（13 份长效 spec，`doc-1`..`doc-13`）。全量检索 `wnacg` 返回 **0 条**；无单独针对绅士漫画站点的 spec。
- 相关通用约束：
  - `backlog/docs/specs/backend-contracts.md`（`doc-1`）：定义 Rust 优先路由、Rust-only 失败不静默回退、站点适配器集中注册。
  - `backlog/tasks/nsh-107 - Rossi-绅士漫画实站详情评论与站内搜索.md`（AC #1–#6）：
    - #1 发现页绅士漫画最新列表、真实封面、详情、章节、作者和标签核对。
    - #2 评论区区分空结果/错误/真实内容；标签和搜此源仅调当前站，保留独立聚合入口。
    - #3 真实详情进入 Reader 首帧可见、可翻页并返回。
    - #4 发现、分区、单源/聚合搜索复用 `PtiloRecommendPage`，单一布局入口跟随同一份设置。
    - #5 喜欢画师与收藏标签高亮（别名、原词、译名、社团、禁用开关；收藏高亮不冒充关注）。
    - #6 支持预览的在线漫画自动加载首批预览图、末张续载去重、失败重试、切书忽略旧响应、离线/禁用不发请求。

## 3. Flutter 原版源码 vs NSH 现状逐项盘点

| 能力维度 | Flutter 原版源码依据 | NSH 现状（源码依据） | 盘点状态 / 缺口 |
| :--- | :--- | :--- | :--- |
| **预览能力门控 (`ComicPreviewCapability`)** | `vendor/rossi/lib/page/comic_info/models/comic_preview.dart:17-34`：按 `info.preview` → `info.extern['preview']` → `info.comicInfo.extern['preview']` 取首个非空 map，`enabled != true` 返回 disabled。 | `nsh/workbench/src/rossiDetail.ts:95-99`（`previewExtern`）完全对齐该优先级；`nsh/workbench/src/rossiBackend.ts:863` 对离线书置 `undefined`。 | **逻辑对齐**；缺真实画面与缩略条滚动截图验收。 |
| **评论加载、回复与发送 (`CommentsCubit`)** | `vendor/rossi/lib/page/comments/cubit/comments_cubit.dart:40-360`：`getCommentFeed` 分页 + `topItems` + `filterMaskedComments` + `replyMode` (`embedded`/`lazy`) + `loadCommentReplies` 懒加载回复 + `postComment` / `postCommentReply` 发评与 `insertHint` 增量插入。 | 运行态 `rossiBackend.ts:862,876-882` 仅接线 `breezeComments: !useLocal && normal.allowComments === true` 与 `fetchBreezeComments`（调 `getCommentFeed`）；`rossiDetail.ts:83-91` 仅解析 `topItems`、`items`、`replies`（单层嵌套）。 | **明显缺口**：(1) 运行态未接线 `loadCommentReplies`（懒加载更多回复）、`postComment` / `postCommentReply` 发评；(2) `commentFeed` 未调用 Rust 侧已有的 `filter_masked_comments`（`venire-state-nshm/src/rossi.rs` 已暴露）。 |
| **详情页与独立 WNACG 适配** | `vendor/rossi/lib/page/comic_info/`。 | 存在双轨：(a) 运行态主链路 `nsh/workbench/pages/rossi/RossiComicPage.tsx` → `PtiloDetailViewHost` → `PtiloDetailMediaModules`；(b) 独立目录 `nsh/packages/venire-ui/src/components/rossi/wnacg/`（`wnacg_contract.ts`、`WnacgCommentSection.tsx`、`WnacgDetailAndSearchView.tsx`）在 R239K 已确认运行态 **0 处引用**。 | **双轨未收敛**；需拍板收敛到主链路并归档/仅作展示对比组件（避免并行重复维护）。 |
| **单源标签搜索与聚合搜索隔离** | `onTap.payload` 驱动单源搜索，保留独立聚合入口。 | `rossiDetail.ts:76-81`（`rossiTagSearch`）强制以 `detail.breezePluginId` 覆盖插件返回的 `pluginId`；`RossiComicPage.tsx:57-61` 路由至 `kind: "search"`；`wnacg_contract.ts:305-327` 同样强制 `scope: "single-source"` 隔离。 | **逻辑对齐**；缺实站端到端搜索隔离截图与交互验收。 |
| **详情请求与持久缓存一致性** | 释放卡片或 LRU 逐出后应允许重拉。 | `rossiBackend.ts:770-798`（commit `4111147c`）在 `requestComicInfo` 外层包裹 `withPersistentCache({ scope: "rossi.detail", ... })`，导致 `releaseBreezeCard` / LRU 逐出后仍命中持久缓存。 | **已知回归（R239A/R239K 实测 2 fail）**：`rossiFeed.test.ts` 中 `card and detail share...` 与 `long feeds evict...` 失败。 |
| **作者/社团/标签高亮与噪声元组过滤** | Dart 双向翻译词典 + 喜欢画师/收藏标签匹配。 | `core/venire_state_core/src/domain/rossi_highlights.rs` 已在 Rust 实现；`rossiBackend.ts:965-979` 调 `cardHighlights` / `rossi.highlights`。`example-author` + `["example","placeholder"]` 元组过滤仍在 TS `rossiDetail.ts:62-68`。 | **基本下沉，仍有少量 TS 过滤残留**；无全量跨语言对照单测。 |

## 4. Rust Core / `nshm` 下沉边界盘点

### 已下沉至纯 Rust Core (`core/venire_state_core/src/domain/`) 与 `venire-state-nshm`
- `rossi_highlights.rs`（26.7KB）：喜欢画师/收藏标签匹配、双向翻译查询。
- `rossi_policy.rs`（27.5KB）：`filter_masked_comments`、`filter_search_history`、`normalize_masked_keywords`、`ComicCardBadgePolicy`、`is_restricted_source`。
- `image_detail.rs`（10.6KB）：预览分页与去重核心状态机（经 `BubblesFacade.imageDetail` 暴露）。
- `rossi_detail_layout.rs` / `rossi_pages.rs` / `rossi_plugins.rs` / `rossi_download.rs` / `rossi_shelf.rs` / `rossi_sync_config.rs` / `search_workspace.rs`：均已在 Rust 切片中。

### 仍滞留 TS/TSX、建议下沉的业务逻辑
1. **评论屏蔽过滤与状态机**（`rossiDetail.ts:83-91`、`wnacg_contract.ts:242-301`）：`rossi_policy.rs` 已有 `filter_masked_comments`，但 `commentFeed` 尚未接入；评论分页去重、置顶合并、回复懒加载状态机应下沉到 `core/venire_state_core`（新切片或扩展 `rossi_policy` / `image_detail`），TSX 仅做绘制。
2. **漫画元数据规范化与 SDK 示例元组过滤**（`rossiDetail.ts:27-74`）：`artistKeys`/`circleKeys` 分类识别、JSON 列解析及 `example-author` 示例元组过滤属纯数据规整逻辑，可下沉 Rust Core，避免 `rossiDetail.ts` 与 `wnacg_contract.ts` 双份维护。
3. **详情 `requestComicInfo` 会话内存缓存 vs 持久缓存策略**（`rossiBackend.ts:760-803`）：需明确两层缓存失效契约，或在 `rossi_detail` 释放时同步清理持久缓存键。

## 5. 可派发任务清单（按优先级与并发边界）

| 编号 | 任务 | 建议修改范围（互不冲突） | 源码依据 | 阻塞/前置 |
| :--- | :--- | :--- | :--- | :--- |
| **T1** | 修复 `requestComicInfo` 持久缓存与 `releaseBreezeCard`/LRU 逐出不一致回归，恢复 `rossiFeed.test.ts` 全绿 | `nsh/workbench/src/rossiBackend.ts`（或拆分 `rpcCache.ts` 失效接口）、`nsh/workbench/src/rossiFeed.test.ts` | `rossiBackend.ts:770-803`（commit `4111147c`） | 无（纯 TS/Bun 单测，不需 Cargo 构建；但需磁盘/运行许可） |
| **T2** | 收敛双轨 UI：拍板 `wnacg/` 独立目录归宿，并将 `wnacg_contract.ts` 边界规则去重对齐到主链路 `rossiDetail.ts` | `nsh/packages/venire-ui/src/components/rossi/wnacg/` + `nsh/workbench/src/rossiDetail.ts` | R239K 确认 `Wnacg*` 运行态 0 引用 | 需 `coordinator` 决策（路径 A 收敛主链路 / 路径 B 挂载） |
| **T3** | 下沉 `commentFeed` 屏蔽词过滤与评论状态机（接入已有 `filter_masked_comments`），补齐 `loadCommentReplies` / `postComment` / `postCommentReply` 对等能力 | `core/venire_state_core/src/domain/rossi_policy.rs`、`nsh/workbench/ext/venire-state-nshm/src/rossi.rs`、`rossiDetail.ts` | `vendor/rossi/lib/page/comments/cubit/comments_cubit.dart:117-360` | **需先清理磁盘空间（当前 5.4Gi / 99%）** 后再做 Cargo 构建验证 |
| **T4** | 将 `comicMetadata`（含 `example-author` 示例元组过滤与 `rossiTagSearch` 源隔离）下沉 Rust Core，补全量跨语言高亮对照单测 | `core/venire_state_core/src/domain/rossi_highlights.rs` | `rossiDetail.ts:27-81`、`NSH-107` 实现备注 | **需先清理磁盘空间** |
| **T5** | 补齐真实 Flutter Rossi 基线 + NSH 图形宿主截图（桌面 `1920×1209` / 移动 `585×1209`）+ `compare_parity.py` 四联图与 `MAE`/`Match(<=12)`，并验证实站 Reader 首帧/翻页/返回 | `nsh/migration/screenshots/flutter_latest/rossi/`、`nsh/migration/screenshots/r239a_hel_nsh107_wnacg/` | `NSH-107` AC #1–#6 | **需先清理磁盘空间 + 具备 macOS GUI / `com.apple.hiservices-xpcservice` 宿主权限** |
| **T6** | 独立治理 `nsh/workbench/App.tsx` 行数（当前 **711 行** > `<= 600` 行） | `nsh/workbench/App.tsx`（单开任务，勿混入 NSH-107） | `AGENTS.md` | `coordinator` 单独排期 |

## 6. 本轮只读验证边界与结论

- **已执行命令**：`df -h`（exit `0`）、`zeron status`（exit `0`）、`ls`/`wc -l`/`git log`/`view_file`/`grep_search` 只读检查。
- **未执行项（严格遵守指令）**：因本机 `/System/Volumes/Data` 仅剩 **5.4Gi（99%）** 且本轮为只读静态盘点，**未执行** Cargo 构建、`nsh test`、截图采样、`compare_parity.py` 与任何源码修改。
- **最终判定**：`NSH-107` 维持 **`In Progress`（NOT VERIFIED）**。
