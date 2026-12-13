# Ptilo 外站调研与接入建议

2026-12-13，Venire 工作树。调研稿，供开发时逐项验证。下文将采集理解为把选中作品或一组查询的结果保存到本地采集池。下载、云端收藏、订阅更新各自独立。

**优先解决同一件作品在不同入口变了样的问题。** 用户在 Gelbooru 选择最高分、指定评级后，可以把这一页收入池，点开作品查看多位画师，下载原件，返回原排序和滚动位置。用户在 Pawchive 周榜打开混合帖子，可以直接关注创作者，挑选要保存的附件，回到同一期周榜。用这两条路径检验每一层设计。

## 工作树里能复用什么

以下链接对应检查时的工作树，含并行修改。静态接线和实际运行分开验收。

| 环节 | 本地证据 | 建议 |
| --- | --- | --- |
| 首页 | [PtiloSiteHome](../../vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart) 已按分区调用 [buildPtiloRecommendationFeed](../../vendor/ptilo/flutter/lib/features/discover/ptilo_recommend_view.dart) 和 [buildPtiloRankingFeed](../../vendor/ptilo/flutter/lib/features/discover/ptilo_ranking_and_search_views.dart) | 保留 Pixiv 的作品卡、瀑布流、信息流、长按和快捷下载。把布局按钮、加载更多、返回恢复一起复用。外站只提供分区、数据和可用操作。查窄屏和桌面是否走同一条路径。 |
| 插件 | [SDK](../../vendor/ptilo/flutter/sites/packages/ptilo-plugin-kit/index.d.ts) 的首页只有 latest 和日周月。[桥接](../../vendor/ptilo/flutter/lib/workspace/ptilo_qjs_site_bridge.dart) 负责调用。[注册表](../../vendor/ptilo/flutter/lib/workspace/ptilo_qjs_site_plugins.dart) 还内嵌 Danbooru 脚本 | 先给现有声明加可选排序、日期、分页与详情字段，再把 Danbooru 移到已有 pnpm workspace。沿用编译时清单、CommonJS、windcore 和 Rust 回退。保留无扩展的 Breeze 插件。 |
| 搜索与采集 | [搜索栏](../../vendor/ptilo/flutter/lib/features/search/ptilo_search_external_controls_bar.dart) → [readExternalPage](../../vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart) 能传排序。Rust [pool.collect](../../vendor/ptilo/rust/crates/ptilo-engine/src/service/media_and_tools.rs) 构造请求时固定 date_desc、空 query、空 ratings、无 creator_service，接收 tags，默认 3 页且上限 20 页 | “收本页”直接持久化屏幕上已有的有序 ID 和元数据。“持续采集”保存完整查询，明确页数、停止条件和增量策略。不能让采集悄悄换掉排序或筛选。 |
| 作品详情 | [Gelbooru TS](../../vendor/ptilo/flutter/sites/gelbooru/index.ts) 已返回 tagGroups 和 uploaderName。[外站映射](../../vendor/ptilo/flutter/lib/workspace/ptilo_external_work_mapper.dart) 与 [MediaWork](../../flutter/packages/venire_source_contracts/lib/src/source_models.dart) 主要传平铺 tags。[详情加载](../../vendor/ptilo/flutter/lib/workspace/ptilo_external_detail_loads.dart) 还会复用摘要的作者 ID | 从详情回填真实画师时同时更新名字、句柄和动作目标。保留平铺标签供搜索和屏蔽，另传分类和来源。保障重开本地下载详情也可查。 |
| 下载 | [enqueueDownload](../../vendor/ptilo/flutter/lib/workspace/ptilo_workspace_controller_actions.dart) 外站分支使用第一条媒体地址，缺失时取 previewUrl，再传单个 mediaUrl。另有 [媒体分类](../../vendor/ptilo/flutter/lib/workspace/ptilo_external_video_metadata.dart) | 优先堵住预览图当原图和多附件只存首件。统一在入队前解析资源，首页、搜索、详情、批量和采集池走同一入口。 |
| 账号 | [Pawchive 账号控制器](../../vendor/ptilo/flutter/lib/features/settings/ptilo_pawchive_account_controller.dart) 已区分本地与上次云端快照，有按对象合并请求和读回逻辑 | 沿用共享入口，验证切号、后台刷新和重启。需要离线队列时把持久化与冲突处理下沉 Rust。 |

## 16 个项目各取什么

文件相对 Venire 根目录。版本为本地 HEAD 缩写，两个没有独立 Git 元数据的目录按快照记录。证据来自选定源码和测试，未运行这些第三方应用。

| 创作者归档与下载 | 可复查的源码 | 借鉴点和边界 |
| --- | --- | --- |
| Archive · e8a2de9b1669 | `ref/Archive/data/src/main/java/com/archive/data/work/FavoriteActionsSyncWorker.kt` | 区分作品与作者的增删，未登录时保留待办。Ptilo 须按账号隔离，过期请求不得写入另一账号。 |
| Pawchive · 295e003db43a | `ref/Pawchive/data/src/test/java/com/pawchive/data/repository/PendingFavoriteActionRepositoryTest.kt` | 从对象键测试入手。作者键有 service 和 user，作品键再加 post，两类动作不能相互覆盖。 |
| Pawstash · ee41a1b1841f | `ref/pawstash/src/lib/state/favoriteActions.svelte.ts`、`ref/pawstash/src-tauri/src/db/subscriptions.rs` | 按对象展示处理中，订阅单独保存检查时间。关注成功后可选开启更新通知，避免自动下载整个作者库。 |
| PawchiveDownloader · 30476f491fb7 | `ref/PawchiveDownloader/src-tauri/src/pawchive/normalize.rs`、`ref/PawchiveDownloader/src-tauri/src/jobs/plan.rs`、`ref/PawchiveDownloader/src-tauri/src/jobs/transfer.rs` | 归一化、计划、传输分开。保留 preview_only、文件角色、哈希和序号，续传验证 Content-Range。 |
| KToolBox · 666651809a2b | `ref/KToolBox/ktoolbox/sync.py` | 按作者选择同步窗口并汇总结果。采集应报告新增、变更、已存在、失败和中止位置。 |
| Better-Pawchive · 7446e12a216b | `ref/Better-Pawchive/src/kemono/assetsPawchive.ts` | 显示与下载分别选择资源，明确只有预览的情况。Ptilo 的“下载原件”在原件缺失时需明确失败。 |
| gallery-dl · ba971ee32512 | `ref/gallery-dl/gallery_dl/extractor/kemono.py` | 正文内嵌、附件、编号与重复资源都参与归档。沿用服务和用户维度，附件重排时优先稳定文件 ID 或哈希。Kemono 的接口须与 Pawchive 独立验证。 |
| coom-dl · 67033520c775 | `ref/coom-dl/lib/services/download_manager.dart` | 借鉴活跃任务查重和会话管理。签名 URL 会变化，Ptilo 以作品和资源身份去重。 |
| Kemono-Downloader · 9d2261c3aee7 | `ref/Kemono-Downloader/src/core/manager.py`、`ref/Kemono-Downloader/src/services/multipart_downloader.py` | 分开恢复批次与文件。一个附件失败时重试该件，保留同帖成功项。并发分块可等实测大文件瓶颈后再做。 |

| Booru 与跨站客户端 | 可复查的源码 | 借鉴点和边界 |
| --- | --- | --- |
| BooruFlow · 本地快照 | `ref/BooruFlow/rust/src/booru/adapters/gelbooru.rs` | 显式排序、随机种子随游标延续，空响应与坏响应分别测试。站点确实支持可重复随机时才开放连续翻页。 |
| Prisma · 652d924d526b | `vendor/Prisma/lib/sources/mappers/gelbooru_mapper.dart`、`vendor/Prisma/lib/sources/booru/gelbooru_provider.dart`、`vendor/Prisma/lib/features/artists/domain/pawchive_sync_service.dart` | 标签分组、不同清晰度、全时段得分排序和多账号导入／推送。复用现有宿主组件，避免跨模块导入。批量推送交给用户决定。 |
| Boorusama · 本地快照 | `ref/Boorusama/lib/boorus/gelbooru/tags/query_composer.dart`、`ref/Boorusama/lib/boorus/danbooru/saved_searches/feed/src/saved_search_feed_page.dart` | 组合评级和排除词，保存搜索可成为首页订阅流。按账号与站点实例保存原查询。 |
| LoliSnatcher_Droid · 4fe6475b3e89 | `ref/LoliSnatcher_Droid/lib/src/boorus/gelbooru_handler.dart` | 将 safe 翻译成该站 general，区分视频封面、播放源与图片样图。 |
| StreamBooru · 31a9444ecc48 | `ref/StreamBooru/src/adapters/gelbooru.js` | 按来源维护游标，适配多种预览字段。跨站结果需要保留各自下一页位置。 |
| Booru-Studio · ebd84eb3ad23 | `ref/Booru-Studio/src/js/booru-sources-manager.js` | 按站描述分页参数、字段映射、画师查询能力。通用声明只覆盖确定的共性，复杂解析保留在 TS。 |
| booruview · a7c0163c2a3d | `ref/booruview/api/gelbooru/client.go`、`ref/booruview/api/gelbooru/ratingtags.go` | 补全保留标签类别，四档评级独立。显示翻译名，重新搜索使用原词。 |

盘点还覆盖了 vendor 的 Ptilo、Rossi、Fushi、FlClash、Night-Reader。Ptilo 是实现目标，Rossi 提供 windcore，其余项目按现有阅读、网络等公共契约接入。其他 ref 目录仅做目录和文件名筛查。两个 Tauri 工程、Android 应用、浏览器扩展和 Python 工具都先保留在 ref。当前没有足够理由为单个能力引入一套应用依赖。构建与测试不得依赖 ref 存在。

## 每个站如何呈现

站点声明可用分区和参数，Ptilo 复用 Pixiv 的导航、推荐、排行、筛选与详情组件。用户仍可调整顺序或隐藏入口。无个性化数据时保留“最新”标题。站点若只提供按得分排序，就放在搜索排序中。跨站聚合按来源保留排名与原始分数，避免把热度、点赞和收藏数混成同一个值。

| 站点与原站依据 | 建议入口 | 取数语义与返回路径 |
| --- | --- | --- |
| Pawchive，别名 pawarchive。[入口清单](../../.agents/skills/ptilo-site-parity/references/pawchive.md) | 首页显示最新和榜单，帖子下保留搜索、DMs、标签、哈希查询、随机。创作者下保留目录、最近更新、Missing、随机。收藏分作品与作者，账户、导入和社区进入站点菜单。 | 本次匿名读取英文 `https://pawchive.pw/posts/popular?period=week`，二页链接包含 `o=50&date=2026-12-08&period=week`。保存原站返回的日期和分页参数，不用设备当天重新计算。详情返回恢复榜期。热门与全站搜索分别缓存。 |
| Gelbooru，别名 booru.gelbooru。[公开页与 DAPI 记录](../../.agents/skills/ptilo-site-parity/references/gelbooru.md) | 首页最新，搜索支持最新、最早、最高分、最近更新。补全展示类别。详情下钻画师、角色、原作、来源、评论。独立周期榜待核。 | 按既有英文公开页样本，列表第二页偏移 42，评论第二页偏移 10，DAPI 第二页 pid=1。优先消费实际下一页链接。切换接口要重开查询。认证路径本轮未测。 |
| Danbooru，按上游 [PostQuery](https://github.com/danbooru/danbooru/blob/master/app/logical/post_query.rb) 和 [User](https://github.com/danbooru/danbooru/blob/master/app/models/user.rb) | 搜索编辑器显示有效项数与账号上限，排序变化实时更新。热门使用独立榜单语义。超限时保留输入，标明哪些条件占额度。 | 上游 master 本次读取值为匿名 2，普通账号通常 3，Gold 及以上或符合活动条件时不限。去重后的标签、通配符和非豁免元标签计数。rating 在豁免表，order 不在。以实际部署和服务端拒绝为准。 |
| Kemono、Coomer、Moebooru 系、e621、Wallhaven 等后续站点 | 复用组件选择与验证流程。各站单独确认导航、评级、查询规则、账号操作和分页。 | 本轮未实测这些站点。不得直接复用 Pawchive 或 Gelbooru 的菜单和请求假设。 |

例如匿名 Danbooru 查询 `sky cloud rating:g`，按上述源码计两项，点最高分后若生成 `order:score` 则变为三项。此时可移除一个条件或恢复默认排序。手输排序优先，界面同步反映，遇到冲突让用户选择。拒绝静默删词、拆分请求改变交集，或把当前页重排冒充全站排序。

## 三个需要贯通的数据对象

以下是接口建议，字段名可在实现时调整。站点脚本翻译站点参数和响应，Rust 维护持久化、合并、采集及下载规则，经现有生成绑定接入。Flutter 管显示和生命周期，避免维护平行版业务规则。

1. **查询和续页**。保存站点实例、账号引用、视图、原词与规范查询、排序、评级、服务、作者、日期和周期。续页另存 page、offset、cursor 或随机种子，和查询绑定。凭据从当前账号解析，禁止写入采集规则。切站、换号、改排序时清掉旧游标，丢弃晚到响应。对明确的无权限、超限、无结果和临时失败分别呈现。回退须保持查询语义，失败不能变成另一种排序的成功。
2. **作品和贡献者**。同一作品保留站点实例和原生 ID，Pawchive 用 service、user、post 组合。Booru 保留多个 artist 标签，上传者单列，未知作者不提供错误的关注动作。按 artist、copyright、character、general、meta 分组，未知类别留原值。详情补充分级、评分、收藏数、尺寸、文件类型／大小、哈希、发布／修改时间、来源、父子作品、池与注释，有证据的字段才显示。Pawchive 另保留正文、正文内嵌、附件、修订和公告。缺值不伪造为零。列表先展示摘要，打开详情或下载时合并同一作品的并发补全请求。
3. **资源和下载计划**。为每件资源保存角色、稳定标识、原文件名、类型、预览、样图、原件可用性及可选校验值。读图只收图片，视频使用现有播放器，其他附件单列。选择“原图”“整帖”“仅图片”或勾选附件时先预览件数、已存在和不可用项。原件缺失先补详情，仍缺就标记受限。父任务汇总，子任务按来源、作品、文件 ID 或哈希去重。重启时校验已写长度、响应区间和资源版本。服务端忽略 Range 时从头重写，不能追加损坏文件。

### 两个容易混淆的操作

**收本页和订阅查询**。前者直接写入当前筛选后可见的有序作品，不重新请求。后者使用同一份查询逐页更新，保留首次顺序和每次发现时间。优先让 Rust 接收已规范化的页和下一页状态，在同一事务里写作品、池成员及检查点。QJS 由现有宿主驱动，Rust 负责应用规则。没有宿主时只使用能表达同等条件的 Rust 适配器，否则暂停并显示原因。避免让 Dart 和 Rust 各自推算下一页。试运行支持只查看新增、更新和跳过数量。

**关注和订阅**。Pawchive 详情关注、作者页星标、目录收藏共享目标状态。登录后发送明确的收藏或取消，超时先读回。刷新时只有同账号的完整快照可以判定云端删除，未完成的分页和旧响应不可清空本地。未登录的记录默认仅在本机，批量上传前展示差异。作品收藏独立同步，订阅通知和自动下载另行选择。Booru 若只有画师标签，提供“订阅此标签”，避免声称已远程关注。

## 实施次序与验收样例

| 次序 | 复现实例 | 通过条件 |
| --- | --- | --- |
| P0 原件下载 | Gelbooru 匿名列表只带缩略图，从首页快捷下载，再从详情点同件 | 只补一次详情，校验原生 ID，原图与预览内容不同，目标文件匹配原件。无原件时零原件任务。视频不保存 poster 冒充播放源。 |
| P0 查询一致 | Gelbooru 选择最高分、指定评级，收本页，再采两页。Danbooru 用上述超限样例 | 固定样本下对比两页 ID 和顺序、请求排序词和评级。手输排序只出现一次，切换时从第一页开始。超限输入可编辑。采集重启不重收。 |
| P0 详情身份 | 同帖两个 artist，另有 uploader，列表没有分类。另测无画师作品 | 详情返回后标签分类仍在。两位画师分别可点且目的地正确，上传者独立，未知画师不会产生错误关注。 |
| P0 Pawchive | 周榜第二页，帖子含正文、两张图、一段视频、一个 ZIP。关注后从作者页取消，再模拟网页删除 | 返回保持日期、页与位置。画廊两张，整帖四件，正文保留。三个关注入口一致，超时只读回，切号隔离。同号不同服务互不影响。 |
| P1 离线与增量 | 已有池插入新帖，旧帖追加附件，翻页重复，进程在部分下载后退出 | 区分新帖和旧帖新增资源，单件失败可重试。输入相同再次执行不新增重复项。检查点与已持久化作品一致。 |
| P1 组件复用 | 聚合壳、独立版分别冷启动，360 dp 与桌面切换瀑布流、信息流、榜期和工作区 | 没打开 Rossi 也能加载。记录 QJS 实际调用，单测无宿主回退。检查快捷动作、滚动恢复、键盘和隐藏入口，留原站与应用同条件截图。 |

验证分 Rust 固定样本与持久化测试、QJS／桥接契约测试、Flutter 交互与两种应用实测。复验命令见 [QJS 开发与实测](../../.agents/skills/ptilo-site-parity/references/qjs.md)。此文未执行应用验收、账号写入或截图对账，不改变迁移账本。
