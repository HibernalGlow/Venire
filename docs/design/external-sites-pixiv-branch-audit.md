# 外部站点 Pixiv 同级适配：Pixiv 硬分支清点（T2）

- 日期：2026-12-10
- 关联：`docs/design/external-sites-pixiv-parity.md`（D1–D6）、ADR-0003、ADR-0020、ADR-0026
- 性质：只读审计（T2），不含任何代码改动；同日完成「待复核」复核轮，结论已写回各行、新增 K 节与文末「复核结论」
- 扫描范围：`vendor/ptilo/flutter/lib`、`flutter/packages/venire_quick_review`、`flutter/packages/venire_workspace_bubbles`、`flutter/packages/venire_shared_download`、`flutter/modules`（排除 `*.g.dart` 与 `test/`）
- 检索模式：`sourceId ==/!= 'pixiv'`、`'pixiv'` 字面量与默认值、`hasPixiv`、`numericId >/<=/== 0`、`pximg`
- 行号来自检索时的工作区快照；所有未读上下文、未检索、仅凭推断的条目都已列入文末「待复核清单」（共 16 项，编号沿用最初清单），落地 T3/T4/T5 前需再确认。标注「已复核」的条目已读取所述行的上下文，但未运行验证。
- 任务列含义：T3 = Flutter 能力注册表 + 搜索/详情/动作/阅读器交接；T4 = QuickReview / 气泡 / 收藏镜像 sourceId 贯通；T5 = 采集 / 下载；T6 = module_prisma 收敛（超出 T3–T5，仅登记）。

## A. 下载 / 采集（T5）

| 文件:行 | 当前代码片段 | 行为影响（外部作品会怎样） | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| flutter/packages/venire_shared_download/lib/src/freya_shared_download_store.dart:105 | `if (source.trim().toLowerCase() == 'pixiv') { p<N> / ugoira 命名 }` | 只有 Pixiv 得到 `{workId}_p{n}` / `ugoira_{id}` 文件名；外部来源落到通用 `asset` 命名，页序与附件无法稳定对应 | `download.layout`（D1 缺，见末尾）+ D2 规范键 | T5 |
| 同上:321 | `if (sourceClean == 'pixiv') { _findLegacyPixivPage }` | 旧版静态页索引兜底只服务 Pixiv；外部作品没有旧索引（应保持没有） | D2：`illust:<id>` 仅作 Pixiv 旧键只读兼容，其余走 `illust:<sourceId>:<id>` | T5 |
| 同上:424 | `SharedDownloadAsset(source: 'pixiv', …)` | 该路径产出的资产被硬标为 Pixiv | D2：由调用方传入 sourceId | T5 |
| flutter/packages/venire_shared_download（Dart 侧设头） | 已复核：对该包 `*.dart`（排除 `*.g.dart`）检索 `referer\|pximg\|headers`，0 命中 | Flutter 侧下载仓库不设置任何防盗链头，设计稿所称「Flutter 侧只为 pximg 设头」不在此包。实际设头点见 K 节；下载时的防盗链头由 Rust / Kotlin 侧决定（未读，属 D3 / T5 范围） | D3：Rust `DownloadHeaderPolicy::for_source` + `download.referer` / `needs_cookie` | T5 |

## B. QuickReview / 气泡 / 收藏镜像（T4）

| 文件:行 | 当前代码片段 | 行为影响（外部作品会怎样） | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| flutter/packages/venire_quick_review/lib/src/quick_review_models.dart:694 | `compositeWorkKey(…, String sourceId = 'pixiv', …)` | 调用方漏传 sourceId 时，外部作品被记成 Pixiv 已读键 | D2：去默认值，必传 | T4 |
| 同上:698 | `sourceId.trim().isEmpty ? 'pixiv' : sourceId.trim()` | 空 sourceId 静默归入 Pixiv | D2 | T4 |
| 同上:816 | `markPageSeen(…, String sourceId = 'pixiv', …)` | 同上，页级已见追踪混入 Pixiv 命名空间。已复核：`markPageSeen`（:812-823）在 `vendor/ptilo/flutter/lib`、`flutter`、`bridges` 内只有定义、没有调用点，这个默认值在检索范围内不会被触发；Ptilo 实际走 `recordArtworkPageSeen` → `recordSeenPage(art.id, …)`（:707，无 sourceId 参数，以裸 id 为键），数字 nativeId 的外部作品与同号 Pixiv 作品共用已见页集合（见复核结论第 6 条） | D2 | T4 |
| 同上:819 | `(sourceId == 'pixiv' && workType == 'illust') ? workId : compositeWorkKey(...)` | Pixiv 用裸 workId 作键，外部用复合键，两套键并存 | D2 统一复合键；Pixiv 旧裸键仅读兼容 | T4 |
| flutter/packages/venire_workspace_bubbles/lib/src/bubble_models.dart:50 | `WorkspaceBubbleItem` 无 `sourceId` 字段（整包 `sourceId` 检索 0 命中） | 气泡项无法区分来源，外部画师 / 标签池无法正确还原与加角标 | D4：新增 `sourceId` 字段 + 来源角标；打开走 `artist.resolve` | T4 |
| vendor/ptilo/flutter/lib/features/library/ptilo_bookmark_mirror_panel.dart:130 | `(row['sourceId'] ?? 'pixiv').toString()` | 镜像行缺 sourceId 时按 Pixiv 处理 | D2 | T4 |
| 同上:165 | `'mirror:${_tab == 0 ? 'pixiv' : 'cross_source'}'` | 镜像作用域键把 Pixiv 当作特例 tab | D2 / `bookmark.remote_sync` | T4 |
| vendor/ptilo/flutter/lib/features/dialogs/ptilo_stats_widgets.dart:1279 | `{'sourceId': 'pixiv', 'count': 1, 'sharePercent': 100}` | 空数据占位硬编码 Pixiv | 注册表默认来源 | T4 |
| 同上:1346 | `entries[i]['sourceId'] ?? 'pixiv'` | 缺 sourceId 的统计项显示为 Pixiv | `registry.of(id).displayName` | T4 |

## C. 模型 / 身份（T3）

| 文件:行 | 当前代码片段 | 行为影响（外部作品会怎样） | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| vendor/ptilo/flutter/lib/core/ptilo_workspace_models.dart:181 | `this.sourceId = 'pixiv'`（构造默认） | 任何漏传 sourceId 的构造都被当作 Pixiv。已复核：外部作品映射 `externalWorkToArtworkItem`（`ptilo_external_sources_mixin.dart:928`）显式传 `sourceId: work.sourceId`，该路径不受默认值影响；其他构造点未逐一核对 | D2：去默认，构造时显式传入 | T3 |
| 同上:350-353 | `int get numericId { final raw = id.startsWith('novel:') ? … : id; return int.tryParse(raw) ?? 0; }` | 已复核：外部作品的 `PtiloArtworkItem.id` 是 `work.id`，即 Rust 返回的 `nativeId`（缺省取 `id`）原值，不加来源前缀（`_mapRustExternalItems`：`nativeId = '${m['nativeId'] ?? m['id'] ?? ''}'`，`MediaWork(id: nativeId, …)`；`externalWorkToArtworkItem`：`id: work.id`）。因此外部作品的 `numericId` 不是恒为 0：nativeId 能解析成整数就是真实数字，否则为 0。数字 nativeId 会通过所有 `numericId>0` 校验，影响口径见下方「numericId>0 分支影响口径」 | `nativeId` + 规范键 `{sourceId}:{workType}:{nativeId}`；id 形态进 capabilities（`id_format`） | T3 |
| user_actions.dart 的 `recordArtworkPageSeen` / `toggleBookmark`（约 :6-37）、`ptilo_external_sources_mixin.dart:638`、`ptilo_workspace_controller_actions.dart:147` | `bookmarkedIds.contains(art.id)`、`detailCache[art.id]`、`relatedCache[art.id]`、`quickReview.recordSeenPage(art.id, …)`；只有 `canonicalKeepKey` 是 `'${art.sourceId}:${art.id}'` | 已复核（仅据已读片段）：多数集合 / 缓存以裸 `art.id` 为键，外部 nativeId 无来源前缀，数字 nativeId 会与同号 Pixiv 作品在 `bookmarkedIds` / `detailCache` 里互相命中；规范键目前只用于「保留」 | D2 规范键全面替换裸 id | T3 / T4 |
| vendor/ptilo/flutter/lib/features/library/ptilo_library_filter_and_grid.dart:112 | `(a) => a.numericId == item.workId` | 仅按数字 id 匹配、不含 sourceId（据检索命中行，未读上下文）：数字 nativeId 的外部作品可能与同号 Pixiv 条目互相匹配 | D2 规范键 | T3 |

### numericId>0 分支影响口径（T2 复核后修正）

下文各表「行为影响」列中凡写「外部作品被挡 / 被跳过」的 `numericId>0` 分支，按下列口径读：

- 数字 nativeId 的外部作品：`numericId>0` 成立。若该分支没有 `sourceId == 'pixiv'` 守卫，外部作品会被当作同号 Pixiv 作品，触发 Pixiv RPC、写入 Pixiv 命名空间，属误操作而不是功能缺失。
- 非数字 nativeId 的外部作品（如 md5、复合 id，具体哪些来源见待复核清单第 1 项）：`numericId` 为 0，分支被静默跳过，属功能缺失。
- 已带 `sourceId == 'pixiv'` 守卫的分支（`ptilo_workspace_controller_actions.dart:10、:165、:170`、`ptilo_workspace_reader_sources.dart:128-129`、`ptilo_workspace_reader_presentation.dart:12-14`、`ptilo_reader_handoff.dart:181`）不受数字 id 影响，外部作品两种情况都被挡住。`ptilo_workspace_controller.dart:635` 位于 :631 的 `sourceId != 'pixiv'` 提前返回之后，同理。
- 已读确认无 `sourceId` 守卫：`ptilo_workspace_user_actions.dart:41`、`ptilo_workspace_controller_actions.dart:31`（见 D 节）。
- 部分核实：`ptilo_reader_handoff.dart:140`（`isUgoira && numericId>0 && …`）对经 `ptilo_external_sources_mixin.dart:500` 构造 detail 的外部作品不触发。`isUgoira` 由 `art.mediaType == ugoira` 或 `detail?.summary.isUgoira` 得出（:129-131）：前者对外部作品不成立（`externalWorkToArtworkItem` 只产出 manga / novel / illust 三种 lens）；后者是 `type.toLowerCase() == 'ugoira'`（`bridges/ptilo_bridge/lib/src/ptilo_content_models.dart:145`），`type` 默认 `'illust'`，而 :500 的 `PtiloIllustSummary(` 没有传 `type:`（该文件内检索 `type:` 无命中）。未核实：`PtiloIllustSummary.fromJson`（`ptilo_content_models.dart:95`，读 `json['type']`）这条路径能否对外部作品返回 `ugoira`（见待复核清单第 13 项）。
- 片段内未见 `sourceId` 守卫、未读完整函数，按双向口径处理：`ptilo_workspace_controller.dart:665`、`ptilo_workspace_recommend_actions.dart:82`、`ptilo_detail_and_workspace_views.dart:133`、`ptilo_detail_illust_modes.dart:634-636`、`ptilo_reader_handoff.dart:355-358 / 428-437`。

## D. 工作区控制器 / 动作（T3）

| 文件:行 | 当前代码片段 | 行为影响（外部作品会怎样） | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| vendor/ptilo/flutter/lib/workspace/ptilo_workspace_controller.dart:631 | `if (art.sourceId != 'pixiv') { loadExternalArtworkDetailExtras(art); return; }` | 外部走另一条详情通道，评论 / 注释 / 相关等能力与 Pixiv 不对等 | `detail` / `comments` / `notes` / `related` / `wiki` 能力驱动统一加载 | T3 |
| 同上:635 | `if (!isLiveBackend \|\| art.numericId <= 0) return;` | Pixiv 路径专属校验 | 收进 Pixiv 能力实现（D1） | T3 |
| 同上:665 | `loadMoreRelatedArtworks: if (!isLiveBackend \|\| art.numericId <= 0 \|\| loadingMoreRelated) return;` | 片段内无 sourceId 守卫（未读函数全文）：数字 nativeId 的外部作品不会被挡，可能按 Pixiv 作品号翻相关推荐；非数字被挡，无法翻页 | `related` + `pagination: page\|cursor` | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_workspace_controller_actions.dart:10 | `isLiveBackend && art.sourceId == 'pixiv' && art.numericId > 0 ? getIllustrationDetail(art.numericId)` | 外部作品详情只读缓存，不主动拉取 | `detail` | T3 |
| 同上:31 | `if (isLiveBackend && art.numericId > 0) downloadIllustration(art.numericId)` | 已复核：无 sourceId 守卫（同函数 :10 有，:31 没有）。`enqueueDownload` 先走 `dispatcher`；dispatcher 为空，或派发失败且 `handledByModuleId == null` 时才落到 :31。此时数字 nativeId 的外部作品会按 Pixiv 作品号调用 `client.downloadIllustration(numericId)`，下错作品。非数字 id 落到 :36 的本地占位任务：`downloadTasks.any((t) => t.workId == art.numericId)` 对所有 `numericId == 0` 的作品相等，第二个非数字外部作品会被去重跳过（据代码推断，未运行验证） | `download` + D3 / T5 采集通道 | T3 / T5 |
| 同上:151-153 | `keptKeys.contains(canonicalKeepKey(art)) \|\| (art.sourceId == 'pixiv' && art.numericId > 0 && keptIds.contains(art.numericId))` | 已有规范键；Pixiv 旧 id 集合仅为兼容 | D2：保留为旧数据只读兼容，新写入只用规范键 | T3 |
| 同上:165 / 170 | `if (art.sourceId == 'pixiv' && art.numericId > 0) keptIds.add/remove(art.numericId)` | 仅 Pixiv 维护旧 `keptIds`（合理的兼容分支） | D2 兼容层，随旧键退役删除 | T3 |
| 同上:707 | `art.numericId > 0 && mutedWorkIds.contains(art.numericId)`（及 `numericArtistId` / `mutedUserIds`） | 屏蔽仅按 Pixiv 数字 id 生效：非数字外部作品 / 画师不被屏蔽；数字 id 的外部作品可能被同号 Pixiv 屏蔽项误伤（未读守卫） | `blacklist` + 规范键集合（D1 缺 `mute`） | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_workspace_user_actions.dart:41 | `if (art.numericId > 0) { add/removeBookmark(art.numericId) }` | 已复核：`toggleBookmark`（:22 起）开头只有 `bookmarkAllowUnbookmark` 检查，无 sourceId 守卫；本地 `bookmarkedIds` 以 `art.id` 为键。:41 的 `numericId>0` 是远端调用的唯一守卫，`client.addBookmark(numericId, restrict)` / `removeBookmark(numericId)` 签名不含 sourceId，只能走 Pixiv 通道（据签名推断，未读 client 实现）。数字 nativeId 的外部作品收藏 / 取消收藏会作用到同号 Pixiv 作品的远端收藏，属误操作；非数字 id 只改本地 | `bookmark { local, remote_sync }` | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_workspace_recommend_actions.dart:82 | `!routesRecommendationHistory \|\| art.numericId <= 0 \|\| bookmarkedIds.contains(art.id)` | 非数字外部作品不进推荐历史；数字 id 的外部作品可能进入（片段内无 sourceId 守卫，未读全文） | `bookmark` / 推荐历史能力（D1 缺） | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_workspace_reader_sources.dart:65 | `!isLiveBackend \|\| query.isEmpty \|\| activeSearchSourceId != 'pixiv'` → 返回 | 外部来源下阅读器无搜索来源 | `search` | T3 |
| 同上:128-129 | `artwork.sourceId != 'pixiv' \|\| artwork.numericId <= 0` → null | 外部作品阅读器无「相关页」 | `related` | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_workspace_reader_presentation.dart:12-14 | `work.sourceId != 'pixiv' \|\| !_controller.isLiveBackend \|\| work.numericId <= 0` → 只返回缓存 | 外部作品阅读器详情不刷新 | `detail` | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart:38 | `String activeSearchSourceId = 'pixiv';` | 默认搜索源写死 | 注册表默认源（provider/instance 种子，D1 缺） | T3 |
| 同上:161 | `if (sourceId == 'pixiv' \|\| !refresh) { 清空外部结果 }` | Pixiv 被当作「非外部」特例 | 去特例：全部来源同一状态机 | T3 |
| 同上:180 | `if (activeSearchSourceId == 'pixiv' \|\| activeSearchSourceId == 'all_prisma' \|\| trimmed.isEmpty) return const [];` | 已复核完整条件，位于 `autocompleteExternalTags`：Pixiv 与 `all_prisma` 不走此自动补全，Pixiv 的补全走 search_actions 另一套（见下方 :596）。其后外部路径已由能力数据驱动（`autocompleteMinChars`、`resolveRustEngineForSource`、`sourceRegistry.credentialsFor`、`customBaseUrl`），是现有代码里最接近 D1 的实现，可作为能力驱动的参照 | 去特例，统一走 `autocomplete` 能力 | T3 |
| 同上:245 | `if (activeSearchSourceId == 'pixiv') return;` | Pixiv 下跳过外部加载 / 刷新（本轮未重读该行上下文） | 同上 | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_workspace_search_actions.dart:122 / 596 / 745 | `activeSearchSourceId != 'pixiv'` 才走外部搜索 | 搜索 / 自动补全 / 热门对 Pixiv 与外部分两套；外部缺能力即无功能 | `search` / `autocomplete` / `popular` | T3 |

## E. 搜索 UI（T3）

| 文件:行 | 当前代码片段 | 行为影响（外部作品会怎样） | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| vendor/ptilo/flutter/lib/features/search/ptilo_search_bar_and_controls.dart:552,559 | `if (controller.activeSearchSourceId == 'pixiv') return 'Pixiv'; … return 'Pixiv';` | 未知来源的标签回落为「Pixiv」 | `registry.of(id).displayName` | T3 |
| 同上:582 | `controller.activeSearchSourceId != 'pixiv' \|\| …` | 外部来源下改变控件显隐 | 对应能力位（`rating_filter` 等） | T3 |
| 同上:610-612 | 硬写 `label: 'Pixiv'` 选项 + `selectSearchSource('pixiv')` | 来源菜单手写，新增站点不会自动出现 | 来源列表由 registry 生成 | T3 |
| vendor/ptilo/flutter/lib/features/search/ptilo_search_compact_and_results.dart:150,157,174,251-254,594-596 | 同上模式（标签回落、`isExternal = != 'pixiv'`、硬写 Pixiv 芯片） | 同上 | 同上 | T3 |
| vendor/ptilo/flutter/lib/features/search/ptilo_search_source_scope_sheet.dart:60-63 | `label: 'Pixiv', selected: controller.activeSearchSourceId == 'pixiv'` | 同上 | 同上 | T3 |
| vendor/ptilo/flutter/lib/features/search/ptilo_search_view.dart:167-168 | `artistName: 'Pixiv', translatedArtistName: 'Pixiv'` | 占位作品署名写死 | 占位不带来源，或取 registry | T3 |
| 同上:319 | `showSearchProviderVisibilityDialog(context, store, ['pixiv', 'all_prisma', for (final s in c.inheritedExternalSources) s.descriptor.id])`（`_openVisibilityDialog` 内） | 已复核：不是分支，是硬编码的来源 id 列表。Pixiv 与 `all_prisma` 恒在列表头，外部来源取自 `c.inheritedExternalSources`，新增站点会自动出现。对话框内标签与排序由 `ptilo_extra_dialogs.dart:586` 决定（未读） | 列表由 registry 生成，Pixiv 作为普通来源 | T3 |
| 同上:411 | `final isExternalSource = c.activeSearchSourceId != 'pixiv';` | Pixiv / 外部分叉渲染 | 去 `isExternal`，改用能力位 | T3 |

## F. 详情 / 画师页（T3）

| 文件:行 | 当前代码片段 | 行为影响（外部作品会怎样） | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_layout.dart:134 | `art.sourceId != 'pixiv' && externalExtras != null` | 外部作品使用独立 extras 布局 | `detail` 能力 + 统一 extras 模型 | T3 |
| vendor/ptilo/flutter/lib/features/detail/ptilo_detail_and_workspace_views.dart:133 | `… art.numericId <= 0 \|\| …` | 外部作品相关区 / 操作被隐藏（数字 id 口径见 C 节） | `related` / `detail` | T3 |
| 同上:665 | `onTap: art.sourceId == 'pixiv' && cm.userId > 0 …` | 外部评论者不可点开用户 | `comments`（D1 缺 `comments.author_link`） | T3 |
| 同上:775 | `onOpenUser: art.sourceId == 'pixiv' ? … : null` | 外部作品无法点开作者 | `artist_page` | T3 |
| vendor/ptilo/flutter/lib/features/detail/ptilo_detail_live_host.dart:168 | `artwork.sourceId == 'pixiv' && …` | 外部作品不走实时详情 | `detail` | T3 |
| 同上:444 / 527 / 620 | `onOpenCommentUser / onOpenUser: art.sourceId == 'pixiv' ? … : null` | 同上，评论者 / 作者入口缺失 | `comments` / `artist_page` | T3 |
| vendor/ptilo/flutter/lib/features/detail/ptilo_detail_bento_sections.dart:1198 | `booruMeta ?? (artwork.sourceId == 'pixiv' ? null : PtiloBooruExtensionMeta(sourceDisplayName: _sourceDisplayFor(artwork.sourceId), nativeId: artwork.id, ratingLabel: artwork.isR18 ? 'R-18' : '全年龄', score: artwork.bookmarkCount))`；`if (meta == null) return const SizedBox.shrink();` | 已复核：Pixiv 作品没有 `booruMeta` 时整个 booru 扩展分区不渲染；外部作品缺 `booruMeta` 时用 `Artwork` 字段合成一份。合成的评级只有「R-18 / 全年龄」二值，`score` 取 `bookmarkCount`，不是来源自己的评级与分数。分区本身是外部专属，没有 Pixiv 对应内容；同一函数内 `meta.resolvedPixivOriginId` 与 `sourceUrl` 的 `pixiv.net` 子串判断是来源溯源逻辑，不属硬分支 | 评级 / 分数由来源能力声明（`rating` / `score`），去掉 `sourceId == 'pixiv'` 判断 | T3 |
| 同上:约 1180-1190（switch 头部未读） | `_sourceDisplayFor`：`'e621' => 'e621'`、`'pawchive' => 'Pawchive'`、其余 `sourceId.isEmpty ? 'External' : 首字母大写` | 新发现：来源显示名在此处另写一份手写表，未取注册表；新增站点只会显示首字母大写的 id | `registry.of(id).displayName` | T3 |
| vendor/ptilo/flutter/lib/features/detail/ptilo_detail_illust_modes.dart:634-636 | `art.numericId > 0 && … onToggleWatchLater: art.numericId > 0 ? …` | 外部作品无「稍后再看」（数字 id 口径见 C 节） | D1 缺 `watch_later` | T3 |
| vendor/ptilo/flutter/lib/features/detail/ptilo_artist_workspace.dart:99 | `.where((work) => work.sourceId != 'pixiv')` | 画师页「外部作品」分区靠此过滤，Pixiv 与外部二分 | `artist_page.works` | T3 |
| 同上:243 | `if (c.activeSearchSourceId != 'pixiv') c.selectSearchSource('pixiv');` | 打开画师页强制切回 Pixiv 搜索，外部画师页上下文丢失 | 按画师 sourceId 选源 | T3 |

## G. 阅读器交接（T3 / T4）

| 文件:行 | 当前代码片段 | 行为影响（外部作品会怎样） | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| vendor/ptilo/flutter/lib/features/reader/ptilo_reader_handoff.dart:140 / 181 | `isUgoira && art.numericId > 0 && …` / `!isUgoira && art.sourceId == 'pixiv' && art.numericId > 0` | 已下载页本地解析、动图解析仅 Pixiv；:140 对经 mixin:500 构造 detail 的外部作品不触发，`fromJson` 路径未核实（见 C 节与待复核清单第 13 项） | `download` / 阅读器类型能力（D1 缺 `work_types` / `ugoira`） | T3 |
| 同上:355-358 / 428-437 | `initialKept / initialWatchLater: numericId > 0 …`、`onToggleKeep / onToggleWatchLater: numericId > 0 ? … : null` | 外部作品阅读器内收藏 / 稍后再看 / 保留的可用性取决于 nativeId 是否为数字（口径见 C 节） | D2 规范键 + `bookmark` / `keep` / `watch_later` | T3 / T4 |
| 同上:530 | `sourceId: 'pixiv'`（字面量构造） | 阅读器交接构造的作品被标为 Pixiv | 显式传入真实 sourceId | T3 |
| vendor/ptilo/flutter/lib/features/reader/ptilo_manga_reader_view.dart:157；ptilo_novel_reader_view.dart:161；ptilo_novel_workspace_view.dart:292 | `sourceId: 'pixiv'` 字面量 | 同上；小说目前仅 Pixiv，可保留但应改为显式参数 | 显式 sourceId | T3 |
| vendor/ptilo/flutter/lib/features/reader/ptilo_novel_series_workspace_host.dart:18 | `String authorName = 'Pixiv'` | 默认作者名写死 | 去默认 | T3 |

## H. 工作区切换 / 提供方实例（T3）

| 文件:行 | 当前代码片段 | 行为影响（外部作品会怎样） | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher_state.dart:124 | `bool get hasPixiv => hasProviderInstance('pixiv');` | 以「是否有 Pixiv 实例」决定壳层状态 | registry 是否有任一可用来源 | T3 |
| 同上:142 | `if (providers.isNotEmpty && !hasPixiv) {…}` | 没有 Pixiv 实例时走特殊回补 | 同上 | T3 |
| 同上:305 / 321 / 366 / 382 | 默认种子 `{'providerId': 'pixiv', 'instanceId': 'pixiv', 'enabled': true}`、`defaultSearchInstanceId: 'pixiv'` | 初始提供方与默认搜索实例写死 | 注册表默认源 + provider/instance 映射（D1 缺） | T3 |
| vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher.dart:624-630 / 814 | 同上种子 + `(providerId: 'pixiv', instanceId: 'pixiv', label: 'Pixiv')` | 同上 | 同上 | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_workspace_surfaces.dart:205 | `!active.hasPixiv && …` | 界面分支依赖 Pixiv 实例 | 同上 | T3 |

## I. Pixiv 图床 / 镜像设置（保留，仅登记）

`vendor/ptilo/flutter/lib/features/me/ptilo_me_control_widgets.dart:483,494`、`features/settings/ptilo_network_settings_pane.dart:64,255-256`、`ptilo_direct_test_pane.dart:321-323,382-385,496,629,639,666-669`、`ptilo_settings_schema_part_d.dart:654`、`ptilo_settings_outline_catalog.dart:343`：`network.image_host_mode` 默认 `'PIXIV'`、`i.pximg.net` 直连测试。

属 Pixiv 图床设置，本身合理，不是外部站点缺陷；风险只在设置项命名容易被理解为全局。建议保留，在 D1 加 `image_host { modes[] }` 由各来源声明；T3 不必改，D3 仅需校验外部下载不受该设置影响。

## J. module_prisma（T6，仅登记）

| 文件:行 | 当前代码片段 | 行为影响（外部作品会怎样） | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| flutter/modules/module_prisma/lib/src/prisma_port/shim/post.dart:154 | `(childrenIds.isNotEmpty && providerId != 'pixiv')` | 子作品 / 多页判定对 Pixiv 特判 | `detail` / D2 | T6 |
| flutter/modules/module_prisma/lib/src/prisma_port/shim/content_provider_config.dart:96 | `'pixiv' => const {…}` | 来源配置表含 Pixiv 项 | 由 `source.capabilities` 取代 | T6 |
| flutter/modules/module_prisma/lib/src/prisma_port/artists/models/creator_link.dart:50,283 | Pixiv 链接类型与标签 | 合理的链接识别，保留 | 无需替换 | — |
| flutter/modules/module_prisma/lib/src/pawchive_source_adapter.dart:296,564-566；prisma_port/shim/app_headers.dart:27-50 | Dart 侧自拼 Referer / Cookie | 与 Rust 重复（ADR-0026 / D3 反模式） | D3 `DownloadHeaderPolicy`；T6 随 `DartIoPrismaHttpTransport` 一并删除 | T6 |

## K. Referer / 请求头设置点（T2 复核新增）

检索范围：`vendor/ptilo/flutter/lib` 与 `flutter/packages`，只含 `*.dart`，排除 `*.g.dart`、`*.freezed.dart`、文件名含 `i18n` / `l10n` 的文件及 `i18n/`、`l10n/`、`.dart_tool/`、`build/` 目录。检索词：`referer|mediaHeaders`，以及 `pixivHeaders|pawchiveHeaders|isPawchiveUrl|pximg`。`flutter/modules` 不在本轮范围。

| 文件:行 | 作用 | 对外部来源的影响 | 应替换为 | 任务 |
| --- | --- | --- | --- | --- |
| vendor/ptilo/flutter/lib/core/ptilo_async_image.dart:148-151 / 153-156 | 常量 `pixivHeaders`（`Referer: https://app-api.pixiv.net/` + `PixivAndroidApp` UA）与 `pawchiveHeaders`（`Referer: https://pawchive.pw/`） | 图床头在 Flutter 图片组件内硬编码，Pawchive 靠域名特判 | D1 `download.referer` / 来源声明 `mediaHeaders` | T3 / T5 |
| 同上:158-161、约 :165-174 | `isPawchiveUrl`（host 为 `pawchive.pw` 或其子域）；`shouldUseKotlinImageCache`：非 http(s) 为 false，调用方传了非空 headers 为 false，否则 `!isPawchiveUrl(url)` | 无 mediaHeaders 且非 Pawchive 域的外部图片，会先走 Pixiv Kotlin `media.fetch_image` 缓存代理（据函数注释与返回值读出，代理实现未读） | 缓存路径由来源能力决定，不按域名特判 | T3 |
| 同上:约 :176-184 | `effectiveNetworkHeadersFor`：显式非空 headers 直接返回，Pawchive 域返回 `pawchiveHeaders`，其余一律返回 `pixivHeaders` | 外部来源若 Rust 没返回 `mediaHeaders`，Flutter 直连 / 失败回退时会带上 Pixiv Referer 与 Pixiv UA，可能被站点拒绝或识别 | 无头时不回落 Pixiv，缺头报错 | T3 / T5 |
| 调用点：`features/discover/ptilo_feed_cards.dart:227-229,244`、`ptilo_recommend_view.dart:788-790`、`ptilo_discover_shelf_list.dart:559-561`、`ptilo_social_post_card.dart:491-493,800`、`features/library/ptilo_following_user_rail.dart:221-223`、`features/quick_review/ptilo_quick_review_stage.dart:341-343,642`、`features/detail/ptilo_detail_and_workspace_views.dart:287-289,438-440`、`ptilo_action_controls.dart:281`、`features/me/ptilo_me_content_widgets.dart:292`、`features/dialogs/ptilo_stats_widgets.dart:1179-1181` | 统一写法 `headers: art.mediaHeaders.isEmpty ? null : art.mediaHeaders`；`ptilo_detail_illust_modes.dart:523` 直接传 `art.mediaHeaders`；`ptilo_reader_handoff.dart:149` 同写法 | Pixiv 作品 `mediaHeaders` 恒空 → 传 null → 落到 Pixiv 默认头；外部作品有头则走直连。已复核（依据是写入点检索，而非逐个读构造点）：`vendor/ptilo/flutter/lib` 与 `flutter` 内 `mediaHeaders:` 的写入只有 `ptilo_external_sources_mixin.dart:802 / 965`、`source_models.dart:456`（copyWith）、`pawchive_post_mapper.dart:200`；`PtiloArtworkItem(` 的 12 处构造点中只有 `mixin:938` 传入，其余落到构造默认 `const {}`（`ptilo_workspace_models.dart:182`） | 同上 | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart:762-763 / 802 / 965 | 读取 Rust 返回的 `mediaHeaders`（仅保留 String→String），写入 `MediaWork.mediaHeaders`，再由 `externalWorkToArtworkItem` 传入 `PtiloArtworkItem.mediaHeaders` | 外部站点防盗链头的来源是 Rust 返回值，Flutter 不自行拼写（Pawchive 域名特判除外）；Rust 不返回则为空 map，落到上两行的 Pixiv 回落 | 保持：头由来源声明，Flutter 透传 | T3 |
| vendor/ptilo/flutter/lib/features/reader/ptilo_reader_handoff.dart:540；ptilo_novel_workspace_view.dart:302 | 小说阅读请求固定 `headers: const {'Referer': 'https://www.pixiv.net/'}`，且 `sourceId: 'pixiv'` 字面量（:530） | 小说目前仅 Pixiv，与 G 节同一条硬编码；外部小说来源出现时会带错 Referer | 显式 sourceId + 来源声明头 | T3 |
| vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart:900-908；features/dialogs/ptilo_web_challenge_dialog.dart:14,19,219 | `syncWebViewSessionForSource(sourceId, cookie, userAgent, referer)`：WebView 过盾后把 Cookie / UA / Referer 按 sourceId 存入 Rust 会话；对话框传 `'$challengeUrl/'` | 与 pximg 无关，按 sourceId 工作，不含 Pixiv 特判，保留 | 无需替换 | — |
| flutter/packages/venire_network_direct/lib/src/pixez_direct_adapter.dart:12-13 / 143-146；direct_transport_policy.dart:118-119 | `imageHost = 'i.pximg.net'`、`imageStaticHost`；`imageHeaders()` 返回 `referer: https://app-api.pixiv.net/` + `PixivIOSApp` UA；pximg IP 兜底表 | Pixiv 图床专用，包内只做 pximg 直连；`imageHeaders()` 在 `flutter/` 与 `vendor/ptilo/flutter/lib` 的 `*.dart` 中只命中定义（:144），无任何调用点（2026-12-10 检索；`venire_design_system` 的 `venire_creator_ui.dart` 里的 `imageHeaders` 是同名的另一个字段，与它无关） | 保留为 Pixiv 来源实现；检索范围内没有调用方，不会作用于外部来源；若后续有人接入，需限定 sourceId 为 Pixiv | T3 / T5 |
| flutter/packages/venire_source_contracts/lib/src/content_source.dart:26-28；source_models.dart:342,377,421,456 | 可选能力 `mediaHeadersForWork(…)`；`MediaWork.mediaHeaders` 字段与 `copyWith` | 契约层已有「来源提供防盗链头」的可选能力，可作为 D1 `download.referer` 的落点；`mediaHeadersForWork` 声明在可选接口 `MediaHeaderProvider`（:27-32），不在 `ContentSource` 上；实现方只有 `flutter/modules/module_prisma/lib/src/pawchive_source_adapter.dart:291`（返回 `PrismaHttpHeaders.pawchiveMediaHeaders(referer: '$effectiveBase/')`），调用点只有测试 `module_prisma/test/pawchive_adapter_test.dart:274`，运行时代码中没有调用方（2026-12-10 检索，范围为 `flutter/` 与 `vendor/ptilo/flutter/lib`） | 并入 D1 / D3：能力已定义但未接线，D3 需把它接到 `MediaWork.mediaHeaders` 的填充处，其余来源需各自实现 | T5 |
| flutter/packages/venire_shared_download | 对该包检索 `referer\|pximg\|headers`，0 命中 | 不设置任何防盗链头 | 见 A 节 | T5 |

## 设计稿 D1 能力字段缺失 / 需补充

1. **作品标识**：`numericId` 无对应物，补 `id_format`（numeric / composite / md5）、`nativeId`、`artist_id` 形态；否则 `numericId>0` 无法替换。复核确认外部作品 id 为不带来源前缀的 nativeId，数字 nativeId 会与同号 Pixiv 作品冲突，`id_format` 与规范键因此必需。
2. **保留 / 稍后再看 / 屏蔽**：Flutter 有 `toggleKeep`、`toggleWatchLater`、`mutedWorkIds` / `mutedUserIds` 分支，D1 只有 `bookmark` 与 `blacklist`，补 `keep`、`watch_later`、`mute { work, user }`。
3. **评论作者链接**：`onOpenCommentUser` 仅 Pixiv，`comments` 补 `author_link`。
4. **作品类型与阅读器**：补 `work_types[]`（illust / manga / ugoira / novel / post）、`ugoira`、`reader.related_pages`、`series`。
5. **相关推荐翻页与推荐历史**：`related` 补 `paged` / `cursor`；补 `recommend_history`。
6. **画师页**：补 `follow`、`artist_id_kind`；`artist_page` 子项已覆盖 works / tags / links / announcements。
7. **提供方实例映射与默认源**：壳层种子用 `providerId` / `instanceId` / `defaultSearchInstanceId`，补 `provider_id`、`instance_id`、`is_default_search`。
8. **下载布局**：补 `download.layout`（页序命名 `p{n}`、ugoira、附件 zip 不解包）与 `download.image_host { modes[] }`。
9. **镜像 / 统计**：收藏镜像 `cross_source` 作用域、来源占比统计需 `bookmark.mirror_scope` 与 `stats.source_share`（或确认由 D2 规范键推导即可）。
10. **Pixiv 旧键兼容**：D2 需写明 `illust:<id>`、QuickReview 裸 `workId`、`keptIds` 的只读兼容期与退役条件。
11. **评级 / 分数 / 来源显示名**（复核新增）：`ptilo_detail_bento_sections.dart` 的合成 `PtiloBooruExtensionMeta` 只有 R-18 / 全年龄二值，`_sourceDisplayFor` 另写显示名表，D1 补 `rating`、`score` 声明，显示名统一取注册表。
12. **请求头回落策略**（复核新增）：`PtiloAsyncImage.effectiveNetworkHeadersFor` 无头时回落 Pixiv，D1 / D3 需明确来源未声明头时的行为（不回落 Pixiv）。

## 复核结论（2026-12-10）

1. **外部作品 id 构造**：`PtiloArtworkItem.id` = Rust 返回的 `nativeId` 原值，不加来源前缀，`sourceId` 显式传入。`numericId` 因此是「nativeId 可解析则为真实数字，否则 0」，不是恒为 0。受影响口径见 C 节「numericId>0 分支影响口径」。
2. **sourceId 守卫**：`ptilo_workspace_user_actions.dart:41` 与 `ptilo_workspace_controller_actions.dart:31` 都没有 sourceId 守卫。前者是远端收藏 / 取消收藏的唯一守卫，后者在 dispatcher 为空或未处理时落到 Pixiv 下载接口。
3. **三处完整条件**：`ptilo_search_view.dart:319` 是硬编码的来源 id 列表，不是分支；`ptilo_external_sources_mixin.dart:180` 是外部标签自动补全的入口条件；`ptilo_detail_bento_sections.dart:1198` 决定 booru 扩展分区的元数据（Pixiv 不渲染、外部合成）。
4. **Referer / mediaHeaders 设置点**：见 K 节。Flutter 侧的头选用逻辑集中在 `ptilo_async_image.dart`；`venire_shared_download` 包内不设头。
5. **阅读器交接的请求头选用**（原待复核第 2 项，已核实）：`headerProbeUrl`（`ptilo_reader_handoff.dart:150-152`）取 `fallbackCoverUrl`，为空则取 `pageUrls.first`，只用于 `PtiloAsyncImage.effectiveNetworkHeadersFor(headerProbeUrl, headers: customHeaders)` 一处（:153-156），结果写入 `OpenMediaRequest.headers`；该函数内没有其他按 URL 选头的逻辑。外部作品 `mediaHeaders` 为空且非 Pawchive 域时，按 K 节的 `effectiveNetworkHeadersFor` 行为会带上 `pixivHeaders`。阅读器（Rossi）收到请求头后如何使用不在本次范围。
6. **页级已见记录**（原待复核第 4 项，已核实）：`recordArtworkPageSeen`（`ptilo_workspace_user_actions.dart:6-19`）调用 `quickReview.recordSeenPage(art.id, pageIndex, pageCount: …)`，`recordSeenPage`（`quick_review_models.dart:707`）只接收 `workId`、`pageIndex`、`pageCount`，没有 sourceId，以 `workId` 为键写 `_seenPages`；`ptilo_quick_review_page.dart:436` 的 `ctrl.recordSeenPage(…)` 同形，且 `vendor/ptilo/flutter/lib`、`flutter`、`bridges` 内 `recordSeenPage` 只有这一处定义。`markPageSeen`（:812，默认 `'pixiv'`）在上述范围内没有调用点，所以 B 节 :816 的默认值不会经 Ptilo 路径落入。真正的问题是裸 `art.id`（外部作品为未加前缀的 nativeId）作键，与同号 Pixiv 作品冲突。
7. **动图分支**（原待复核第 13 项，部分核实）：见 C 节动图一条；经 `mixin:500` 构造的 detail 不触发，`fromJson` 路径仍在待复核清单第 13 项。
8. **Pixiv 作品 mediaHeaders**（原待复核第 14 项，已核实）：见 K 节调用点行；`mediaHeaders:` 写入点只有外部来源路径和 Pawchive，Pixiv 作品的构造点没有传入，恒为 `const {}`。
9. **nativeId 形态**（原待复核第 1 项，未能确认，已缩小范围）：见待复核清单第 1 项。

## 待复核清单（落地前确认）

> 编号沿用最初清单：已核实的第 2、4、14 项已移除，编号空缺、其余不顺延（正文引用仍按原编号）。

1. 各外部来源的 nativeId 实际形态（哪些来源是纯数字、哪些是 md5 / 复合 id）：已读到的部分（2026-12-10）：Rust 侧 `booru_client.rs:166` 令 `native_id: id.clone()`，:200-201 输出 `id`（`native_id.parse::<u64>().unwrap_or(0)`）与原值 `nativeId`（id 的来源未追溯）；Kemono 的复合 id `fanbox:1:2` 只见于测试夹具（`artist_works_rpc.rs:197-206`），生产代码的赋值点未读。`native_id|nativeId` 的检索输出带 `head -60`，可能被截断，其余来源的赋值点未确认。Dart 侧 `vendor/ptilo/flutter/lib` 内只有 `ptilo_external_sources_mixin.dart:773` 一处构造 `MediaWork`；`flutter/modules` 内构造点为 `pawchive_post_mapper.dart:172`、`prisma_site_catalog.dart`（14 处）、`pawchive_seed_fixtures.dart`（2 处），其 id 取值均未读。该项决定 C 节「数字 / 非数字」两种影响各落在哪些来源上。
3. （已核实，无需修复，2026-12-10）`PixezDirectAdapter.imageHeaders()` 无调用点（死代码）；`mediaHeadersForWork`（`MediaHeaderProvider`）仅 Pawchive 适配器实现，唯一调用方为 `module_prisma/test/pawchive_adapter_test.dart:274`，运行时无调用。外部作品实际请求头走 Rust 返回的 `mediaHeaders`：Rust 侧 pawchive / booruflow / boorusama / hybooru / longtail / fanout 等适配器产出，Flutter `ptilo_external_sources_mixin.dart:762`、`:965` 写入 `PtiloArtworkItem.mediaHeaders`，`ptilo_reader_handoff.dart:167`、`ptilo_recommend_view.dart:788`、`ptilo_feed_cards.dart:227/244`、`ptilo_discover_shelf_list.dart:559`、`ptilo_following_user_rail.dart:221` 等作为 `headers` 传入图片组件；配合第 17 项修复，带头图片不走 Kotlin 代理，无头外部图片不再借用 Pixiv Referer。建议后续删除 `imageHeaders()` 死代码。
5. （已核实，2026-12-10）`lib/workspace/ptilo_external_sources_mixin.dart:245` 位于 `refreshExternalSearch({loadMore})` 入口：Pixiv 时直接返回，不重置 `activeExternalError` / 黑名单计数 / fanout 统计，也不发起任何外部请求；外部来源与 `all_prisma` 照常执行。该早退不会误伤外部来源，属 D 节「Pixiv 被当作非外部特例」同类写法，待 T3 统一状态机时去特例。
6. （已核实并修复，2026-12-10，ptilo `b15a941dd`）`loadMoreRelatedArtworks`（`ptilo_workspace_controller.dart:669`）原先只有 `numericId <= 0` 守卫，无 sourceId 守卫，数字 nativeId 外部作品可借同号 Pixiv 作品的游标调用 `getRelatedIllustrations`；已补 `sourceCapabilities.isPixivBacked(art.sourceId)` 早退，与 `loadArtworkDetailExtras`（:636）一致。遗留：`relatedCache` / `relatedNextCursorCache` / `detailCache` / `commentsCache` 仍以裸 `art.id` 为键，同号外部与 Pixiv 作品共享缓存条目，待 D2 规范键落地时统一改键。
7. （已核实并加固，2026-12-10，ptilo `f5c625a57`）推荐流仅由 `_projectRecommendations` 经 `PtiloIllustSummary.fromJson` + `_mapSummaries` 从 Pixiv 推荐历史投影，唯一调用点为 `ptilo_recommendation_paging.dart:45`，实际只有 Pixiv 作品进入 `bookmarkFromRecommendation`。函数本身原无 sourceId 守卫，已补 `isPixivBacked(art.sourceId)` 条件：非 Pixiv 作品回落普通 `toggleBookmark`，不写入推荐历史、不调用 `insertRelated`。
8. （已核实并修复，2026-12-10，ptilo `76a2840c8`）:133 实为 `_resolveUgoiraIfNeeded`，不是相关区隐藏条件。原先只有 `numericId <= 0` 与 Kotlin daemon 守卫，`isUgoira` 还读裸 `art.id` 键的 `detailCache`，数字 nativeId 外部作品可借同号 Pixiv 动图详情触发 Pixiv 动图 GIF 解析；已补 `sourceCapabilities.isPixivBacked(art.sourceId)` 早退。相关区的隐藏范围另见 :748 的 `relatedNextCursorCache` 判断，后者已由 `b15a941dd` 在加载侧堵住。
9. （已核实并修复，2026-12-10，ptilo `e23d78802`）`buildIdentityCard` 的 `isWatchLater` / `onToggleWatchLater` 原先只判 `numericId > 0`，数字 nativeId 外部作品会被同号 Pixiv 稍后再看条目点亮，点击还会把外部 id 送进 `toggleWatchLater`；已补 `isPixivBacked(art.sourceId)` 条件，外部作品按钮置灰（`null`）。外部来源的稍后再看能力待 D1 `watch_later` 字段落地后再开放。
10. （已核实并修复，2026-12-10，ptilo `f89052e5c`）插画阅读器 `buildPtiloReaderSessionDelegate`（:87）原先对保留 / 稍后再看完全无守卫，直接按 `art.numericId` 匹配；小说阅读器 `buildPtiloNovelSessionDelegate`（:323）只判 `numericId > 0`。两者都会让数字 nativeId 外部作品匹配同号 Pixiv 条目。已补 `isPixivBacked(sourceId)` 守卫：外部作品初始态为未保留 / 未稍后再看，对应回调置 `null`。收藏仍走 `toggleBookmark`（以 `art.id` 为键，同号冲突待 D2 规范键）。
11. （已核实，无需修复，2026-12-10）`ptilo_library_filter_and_grid.dart:112` 位于 `_watchLaterAsArtworks`，匹配条件为 `a.numericId == item.workId && c.sourceCapabilities.isPixivBacked(a.sourceId)`，已有来源守卫，外部作品不会与同号 Pixiv 稍后再看条目互相匹配。
12. （已核实并修复，2026-12-10，ptilo `81862e24c`）`isArtworkMuted` 原先按裸数字匹配 `mutedWorkIds` / `mutedUserIds`，无来源守卫，屏蔽 Pixiv 作品 / 用户会误伤同号外部作品 / 画师；已补 `isPixivBacked(art.sourceId)` 守卫，标签屏蔽保持跨来源生效。遗留已修复（ptilo `f492ac3b9`）：`filterArtworksWithRustMute` 对非 Pixiv 来源向 Rust `mute.filter_works` 传 `id` / `authorId` 为 0（Rust `is_work_muted` 不会命中），仅标签屏蔽生效；保留项改按新增的 `idx` 字段回映，消除 `numericId` 为 0 的外部作品互相碰撞。Rust 侧仍不识别来源，D1 `mute { work, user }` 落地后可改为按规范键过滤。
13. （已核实并加固，2026-12-10，ptilo `a0e882c71`）`ptilo_reader_handoff.dart` `buildPtiloMediaRequest` 的 `canResolveUgoiraViaRust` 原先只看 isUgoira / `numericId > 0` / Kotlin 守护进程，不看来源；已补 `isPixivBacked(art.sourceId)` 守卫。现状下外部作品不会被判为动图：`externalWorkToArtworkItem`（mixin :929）的 lens 只映射 manga / novel / illust，mixin :499 构造的外部 detail 不设 `isUgoira`；`ptilo_workspace_models.dart:217` 的 `'ugoira'` 映射仅用于 Pixiv DTO。故本修复为防御性，防止日后外部来源声明动图后被改写为 Pixiv 动图地址。
15. （已核实，无需修复，2026-12-10）`lib/` 内共 16 处 `PtiloArtworkItem(...)` 构造未传 `sourceId`：`ptilo_workspace_models.dart` 8 处（Pixiv DTO 映射 :222 / :283 与离线样例目录 :415 起）；搜索智能路由 `ptilo_search_view.dart:162`（Pixiv 作品号直达，标题即 `Pixiv #id`）；「我的」页 `ptilo_me_profile_dialogs.dart:64`、`ptilo_me_content_widgets.dart:82`（Pixiv 账号数据合成）；小说 `ptilo_reader_handoff.dart:350`、`ptilo_novel_workspace_view.dart:83`、`ptilo_novel_series_workspace_host.dart:24 / :324`（Pixiv 小说）；稍后再看回落 `ptilo_library_filter_and_grid.dart:117`（Pixiv 稍后再看）。均为 Pixiv 语义，默认值不会把外部作品误标为 Pixiv；外部作品统一经 `externalWorkToArtworkItem` 显式传 `sourceId`。建议 D2 落地时将默认值改为必填以防新增调用点漏传。
16. （已核实，2026-12-10）`ptilo_detail_bento_sections.dart:1181` `_sourceDisplayFor` 为硬编码 switch：`danbooru`→Danbooru、`gelbooru`→Gelbooru、`moebooru`/`yandere`→Moebooru（yande.re 被显示为引擎名，丢失站点身份）、`e621`→e621、`pawchive`→Pawchive，其余首字母大写，空串→External；不读注册表。`ptilo_extra_dialogs.dart` `showSearchProviderVisibilityDialog` 直接以原始 `pid` 作标题，无任何显示名映射。同一来源存在三种命名口径（注册表 / 详情硬编码表 / 原始 id），支持第 11 项「显示名统一取注册表」的 D1 要求；修复留待 D1 落地后统一替换两处。
17. （已核实并修复，2026-12-10，ptilo `631fd8f44`：`shouldUseKotlinImageCache` 改为仅 `isPixivImageUrl` 返回 true，外部来源图片不再经 Kotlin 代理借用 Pixiv Referer；镜像改写在 Kotlin 侧完成，Flutter 侧 Pixiv URL 仍为 `pximg.net`，不影响镜像用户。遗留：`media.fetch_image` 仍只收 `url`、硬编码 Pixiv Referer，D3 落地后再按来源选头）`ptilo_async_image.dart` 实际行号：`pixivHeaders` :148-149、`pawchiveHeaders` Referer :154、`shouldUseKotlinImageCache` :169、`effectiveNetworkHeadersFor` :182（仅 `pximg.net` 回落 Pixiv 头 :190，其余返回空头，Flutter 直连回退正确）。但 `shouldUseKotlinImageCache` 对「远端 + 无自定义头 + 非 Pawchive」一律返回 true，外部来源未声明头的图片会先走 Kotlin `media.fetch_image`（`core_jvm/ptilo_bridge/.../PtiloBridgeDispatcher.kt:378`）；该入口只收 `url`，`PtiloBridgeImageCache.downloadToFile` 硬编码 `Referer: https://app-api.pixiv.net/` 并使用 `PixivNetworkFactory.createImageClient`（含 ImageHost 改写），即外部图片经代理时仍借用 Pixiv Referer 与 Pixiv 网络配置，与第 12 项「不回落 Pixiv」相悖。修复方向（待 D3）：`shouldUseKotlinImageCache` 仅对 `isPixivImageUrl` 返回 true，或 `media.fetch_image` 增加 `sourceId` / `headers` 参数并按来源选头与客户端。
18. （已核实，无需修复，2026-12-10）`ptilo_workspace_user_actions.dart` `toggleBookmark` 现已在 :49 以 `art.numericId > 0 && sourceCapabilities.isPixivBacked(art.sourceId)` 守卫 `client.addBookmark` / `removeBookmark`（Pixiv 通道），外部作品仅改本地 `bookmarkedIds`；`ptilo_workspace_controller_actions.dart` Pixiv 下载回落（约 :34）同样带 `isPixivBacked` 守卫，dispatcher 未处理的外部作品走本地占位任务。占位任务去重前缀为 `dl_${sourceId}_${id}_`，含来源，同号 Pixiv / 外部作品互不误判。复核结论第 2 条「无 sourceId 守卫」对这两处已过时（去重行为据代码推断，未运行验证）。
19. （已核实，无需修复，2026-12-10）Rust 下载头由 `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/download_headers.rs` `DownloadHeaderPolicy` 按来源推导：`for_source` 仅 `source_id == pixiv` 用 Pixiv Referer，已知外部引擎用 `engine.default_base_url`，未知引擎回落媒体 URL 自身 origin，空 `source_id` 不派生；`for_source_with_session` 叠加未过期会话的 Referer / UA / Cookie，Cookie 仅在媒体 URL 与来源或会话 Referer 同站时附加。`booru_download_and_diag.rs:249` `execute_range_download` 只在传入时设 Referer / Cookie；调用方 `bulk_and_challenge.rs:352`、`service/local_download_pages.rs:335` 均经 `DownloadHeaderPolicy::resolve`。其余硬编码 Pixiv Referer（`service.rs:539` 评论、`pixiv_*`、`network_diag`、`cloud_and_oauth`）均为 Pixiv 专用接口。补读（2026-12-10）：`resolve` = `for_source_with_session(...).merge_explicit(referer, cookie, ua)`，显式值覆盖派生值，无 Pixiv 回落；Kotlin 侧 `vendor/ptilo/infrastructure/booru-network/.../BooruDownloadManager.kt:217` 以 `site.normalizedBaseUrl()` 作 Referer，按站点取头。外部下载不回落 Pixiv 头；Pixiv 头残留仅见第 17 项图片代理。
