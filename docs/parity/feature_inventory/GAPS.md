# Ptilo 漏项清单（自动生成，勿手改）

由 `gaps/registry/*.json` 经 `python3 tools/ui_parity/feature_inventory/gaps_sync.py` 生成。改状态请改 JSON。
本表不影响迁移账本；账本以 `task verify:migration` 为准。

**总计 125 条**

| 判定 | 接错 | 缺失 | 部分 | 待证 | 已有 | 不适用 |
|---|---:|---:|---:|---:|---:|---:|
| 数量 | 20 | 55 | 43 | 3 | 4 | 0 |

| 进度 | open | in_progress | fixed | verified | wontfix |
|---|---:|---:|---:|---:|---:|
| 数量 | 54 | 0 | 71 | 0 | 0 |

## 按域

| 域 | 条数 | 未关闭 |
|---|---:|---:|
| 发现推荐与关注 | 10 | 5 |
| 同步与备份 | 5 | 1 |
| 回顾 | 9 | 2 |
| 导航与输入 | 7 | 3 |
| 工作区与气泡 | 6 | 3 |
| 我的与个人库 | 12 | 6 |
| 搜索与榜单 | 15 | 6 |
| 标签与屏蔽 | 12 | 3 |
| 网络与诊断 | 7 | 2 |
| 设置 | 8 | 2 |
| 详情与媒体 | 20 | 13 |
| 阅读与小说 | 14 | 8 |

## 清单（优先级 → 判定）

| ID | 优先级 | 判定 | 进度 | 域 | 入口 / 输入 | 原版 | 当前 | 修复层 | 修复思路 |
|---|---|---|---|---|---|---|---|---|---|
| GAP-DISC-001 | P0 | 接错 | fixed | 发现推荐与关注 | 信息流作品卡菜单 / 选择留存/下载 | 执行留存/下载 | 留存传 onOpenDetail；下载回退开详情 | `module_ptilo` | 接到与详情相同的 keep/下载动作 |
| GAP-NAV-001 | P0 | 接错 | fixed | 导航与输入 | 左侧主导航栏 / 长按/右键 | 打开 Dock 定制 | 轮换下个侧栏样式 | `module_ptilo` | 回调改为打开 Dock 定制页 |
| GAP-NET-001 | P0 | 接错 | fixed | 网络与诊断 | 直连 / 安全 DNS / 图床模式键名 / 网络页开关与单选 | network.directConnect / useSecureDns / imageHostMode | UI 与测试写 network.direct_connect / secure_dns / image_host_mode(下划线)。schema 是驼峰,Kotlin 只认全小写无下划线的 network.directconnect 这类,所以这三个键两侧都对不上 | `module_ptilo` | UI、store 预取清单、直连测试页统一改用 schema 键;旧键读取一次迁移 |
| GAP-NET-002 | P0 | 接错 | fixed | 网络与诊断 | 按目标的传输策略(App API / OAuth / Web / Image) / 连接方式抽屉 | 每个目标独立,键形状 network.{目标}Mode | Dart 写 network.pixivNetworkPolicy.{目标},Kotlin 只认 network.{目标}Mode;读取时无逐目标键就回落旧整体键,而选 App API 又同时写旧整体键,于是另外三个目标跟着变(静态读码) | `module_ptilo` | 逐目标键对齐原版键形状,删去写旧整体键的分支;旧值只读迁移一次 |
| GAP-NET-005 | P0 | 接错 | fixed | 网络与诊断 | 网络诊断 / 网络页「运行诊断」/ 直连测试页 | 四维连通与测速诊断 | 入口文案是「四维网络诊断」,实际调 system.diagnostics,Rust 返回的是引擎元数据(sqliteOk、schemaVersion、os 等);Rust 有真正的 network.diagnose,Dart 没有调用点 | `bridge` | PtiloCoreClient 增加 network.diagnose 方法,诊断入口改调它;system.diagnostics 只留给后端链路检查 |
| GAP-SET-002 | P0 | 接错 | fixed | 设置 | settings.export 扁平 KV 与 Dart 嵌套回读 / 启动 / 进入设置页 | Kotlin 导出 Shaft 嵌套 JSON,UI 读到的就是所存 | 默认路由 settings 先走 Rust;Rust export 是扁平 KV(值全是字符串),store 按点号逐级读嵌套 Map。除 hydrate 预取的 7 个键外,其余键重启后大概率回落默认值(静态读码,未实跑) | `rust_core` | Rust 提供类型化读取与分组导出,store 只读 FRB 契约;删掉 Dart 嵌套快照这第二份真源;读回走 FRB 异步通道 |
| GAP-SET-003 | P0 | 接错 | fixed | 设置 | 我的页小组件布局 / setValue 失败兜底 / 改小组件布局;写非白名单键 | 布局经快照回写并可恢复 | updateMePlacements 直接 persistSnapshot,Rust import 把嵌套对象 to_string 存成顶层 ptiloExtensions 字符串;export 回来是字符串,_readNested 遇字符串返回 null,布局恢复不到。setValue 的 catch 兜底在 Rust 对任意键都成功时永不触发(静态读码,未实跑) | `rust_core` | 小组件布局作为 Rust 一等数据(独立 RPC),不经整包快照;setValue 去掉死兜底并按错误码决定回滚 UI |
| GAP-SET-004 | P0 | 接错 | fixed | 设置 | UI 键与 schema 键双轨(非网络部分) / 设置页专用控件 | 一个设置一个键 | AIDivideSave、5 个 detail*(UI 写 appearance.*,schema 是 cards.*)、filterComment(UI 写 browsing.*,schema 是 bookmark.*)共 7 个字段两套键;appearance.thumbnail* 等另有 6 个疑似命名不一致的键。通用渲染器与专用控件各写各的,同一设置有两份状态 | `module_ptilo` | 专用控件统一写 schema 键并删别名;迁移期读旧键一次后写新键 |
| GAP-SYNC-001 | P0 | 接错 | fixed | 同步与备份 | sync.now 路由与三路合并名不符实 / 同步页「立即同步」 | Kotlin PtiloSyncCoordinator:三路合并、冲突策略、gzip、加密、前置条件 | sync 前缀默认先走 Rust,只在 Rust 报错时回退 Kotlin;Rust 推送成功即返回,cloud_and_oauth.rs 全文无 merge / conflict / etag / gzip / encrypt 关键字,所以 Kotlin 合并实现不会被触达。Dart 测试用 Loopback 返回「三路合并成功」字样,不能证明真合并 | `rust_core` | 把 PtiloSyncCoordinator 的合并、冲突、压缩、加密语义移植到 Rust;过渡期若想让 sync.* 暂回 Kotlin,须在 ADR-0018 评审里写理由与退役条件 |
| GAP-SYNC-003 | P0 | 接错 | fixed | 同步与备份 | 同步配置开关存了不生效 / 同步页的包含 / 冲突 / 自动开关 | 开关决定快照内容与合并方式 | includeDownloadsInZip、includeAccount、includeWidgetLayouts、conflictPolicy、autoEnabled、intervalMinutes 只存进 __sync_config__;local_extended.rs 只在默认值处出现(693-695),zip 无条件含 widget_boards,widgetBoardCount 写死 1(cloud_and_oauth.rs 与自动调度未逐行核) | `rust_core` | 由 Rust 读配置决定导出内容;自动同步调度放 Rust;widgetBoardCount 取真实值 |
| GAP-TAG-004 | P0 | 接错 | fixed | 标签与屏蔽 | 标签菜单→搜索 / 选择搜索 | 菜单搜索必开浮动气泡；直接点按遵循偏好 | 详情回调 unfocusToMain() | `module_ptilo` | 区分菜单来源与直点来源路由 |
| GAP-REV-001 | P0 | 缺失 | fixed | 回顾 | 快速回顾持久化 / 重启、重开 | 批次、已读、偏好跨重启恢复，主快照损坏回退上一份 | 批次、已读、撤销、偏好全在 Dart 内存；browsing.quickReview 无消费者；_batchSeq 不持久 | `rust_core` | 状态机与存储落 Rust，FRB 暴露，QuickReviewController 退化为薄适配 |
| GAP-REV-002 | P0 | 缺失 | fixed | 回顾 | 快速回顾账号隔离 / 切换账号或访客 | 访客与各账号不共享批次与已读 | 无 accountId，全局单实例，切号后沿用上一账号的批次与标记 | `rust_core` | 存储键含 accountId（访客为 0），切号后 Dart 重读 |
| GAP-TAG-001 | P0 | 缺失 | fixed | 标签与屏蔽 | 详情 Bento 标签 / 单击/长按/右键/Shift+F10/无障碍 | 单击开标签菜单，多选模式切换选择 | 只接 onTapTag 直转主搜索；多选/收起 pill 未接 onTap | `module_ptilo` | 标签包进上下文菜单区域，接入标签菜单与多选状态 |
| GAP-TAG-002 | P0 | 缺失 | fixed | 标签与屏蔽 | 信息流卡片覆层标签 / 长按/点按 | 标签自身可开标签菜单 | Container+Text，长按命中父卡作品菜单 | `module_ptilo` | 覆层标签改可交互组件并拦截父卡手势 |
| GAP-TAG-005 | P0 | 缺失 | fixed | 标签与屏蔽 | 详情球冠（spherical cap）标签 /  | 同 E1 | `mp/ptilo_detail_spherical_cap.dart:489`(PtiloCosmicPill onTap),`:32,52,102` | `module_ptilo` | 球冠详情的 PtiloCosmicPill 增 onOpenMenu 与触发壳 |
| GAP-TAG-006 | P0 | 缺失 | fixed | 标签与屏蔽 | 详情 Bento 标签（插画） /  | `oa/PtiloIllustInspectorParts.kt:376`(ptiloTagMenuClickable),`:447`(PtiloTagActionMenu)；`oj/PtiloTagMenuClickable.jvm.kt:34-60` | `mp/ptilo_detail_bento_sections.dart:32`(多选 pill 无回调),`:51`(onTap→onTapTag)；`mp/ptilo_detail_live_host.dart:272,323` | `module_ptilo` | PtiloTagPill 加 onOpenMenu 与多选选中态；先盘点 Venire 使用点 |
| GAP-SRCH-005 | P0 | 部分 | fixed | 搜索与榜单 | 12 维榜单 /  | `oc/PtiloDiscoverPage.kt:58-90`(14 插画+5 漫画) | `mp/ptilo_workspace_models.dart:18-36`；Rust `vr/ptilo-domain/src/models.rs:43`；视图注释称 12 维 `mp/ptilo_ranking_and_search_views.dart:12` | `rust_core（先子后主）+ module_ptilo` | 三方对不上：Dart 13 项（含 3 个漫画榜+localPopularity）；Rust 12 维（缺漫画，含 day_male_r18、day_female_r18、week_r18）；CMP 19 档（插画 14，含 day_male_r18、day_female_r18、week_r18、day_r18_ai、week_r18g；漫画 5，含 week_rookie_manga、day_r18_manga）。需先定产品口径，Rust 作唯一目录，Dart 只映射标签；改 Rust 要在 vendor/ptilo 的 venire 分支提交 |
| GAP-WS-001 | P0 | 部分 | fixed | 工作区与气泡 | 手机气泡摆位 / 设置三选一 | 顶栏/Dock/Dock 上方悬浮，不重复，Dock 隐藏规则，弹层避边 | 按嵌入/窗口态挂 overlay，未按三位置字段判定 | `package:venire_workspace_bubbles` | 摆位策略纯函数放公共包，宿主按设置挂载并接入生产路径 |
| GAP-DET-003 | P1 | 接错 | fixed | 详情与媒体 | 轮播相邻页 / 单击 | 首次聚焦，再点打开 | 首次即打开 | `module_ptilo` | 非当前页 onTap 只更新页号后返回 |
| GAP-DET-013 | P1 | 接错 | fixed | 详情与媒体 | 弹幕垃圾过滤开关 / 见场景 | `vt/danmaku/PtiloDanmakuFeaturesTest.kt` L65（垃圾与空文本过滤由两个独立开关控制） | `mp/ptilo_workspace_controller.dart:194` `danmakuSpamFilterEnabled = true`。叠层按 `(!filterSpam \\|\\| !e.isSpam)` 过滤（`bd/danmaku_overlay.dart:53`），但 `isSpam` 默认 false（:24），全库只有定义与这一处读取。`mp/ptilo_detail_and_workspace_views.dart:141-158` 构造的 `DanmakuEntry` 都没传 `isSpam`，开关打开也过滤不掉任何条目。叠层注释自称 1:1 复刻原版（`mp/ptilo_danmaku_overlay.dart:4`） | `rust_core` | 层：垃圾判定规则属框架无关逻辑，落 core，由 core 对每条文本返回 isSpam，Dart 只传入。测试：Rust 垃圾判定与空文本判定；桥接往返；UI 开关打开后垃圾条目不出现 |
| GAP-DET-015 | P1 | 接错 | fixed | 详情与媒体 | 无评论时的占位弹幕 / 见场景 | 场景清单里没有对应用例，未核原版是否有占位 | `mp/ptilo_detail_and_workspace_views.dart:≈147-151` 当 `comments` 与 `localComments` 都为空时，塞入 `t.ptilo.the_lighting_is_stunning` 文案的评论弹幕；:≈154-157 无条件塞一条「{画师}的作品」弹幕。演示数据混在生产路径，用户会把它当真实评论 | `module_ptilo` | 层：UI。空数据不出弹幕；画师作品条仅在有数据时出。测试：UI 无评论无标签时断言弹幕列表为空 |
| GAP-ME-002 | P1 | 接错 | fixed | 我的与个人库 | 统计概览 / 打开 | 按真实标签与来源归因 | 历史项写死 tags:[]、sourceId:pixiv；根因 PtiloBrowseHistoryItem 缺 tags/sourceId，Dart 回退另有一份统计 | `rust_core` | 历史由 Rust 直接取全字段，不在 Dart 拼 |
| GAP-READ-001 | P1 | 接错 | fixed | 阅读与小说 | 默认阅读模式解析与模式切换 / 见场景 | `ComicReaderStoreAndModeTest.kt` L44 `defaultViewerModeResolvesCorrectly`；`PtiloReaderTest.kt` L82 `modeSwitchRebuildsThePresentation` | 同一个键 `reader.mode` 有两个默认值：设置页阅读舞台默认 `adaptive`（`mp/ptilo_settings_reader_stage.dart:37`），Bento 磁贴与漫画阅读器默认 `paged`（`mp/ptilo_settings_bento_visual_tiles.dart:387`、`mp/ptilo_manga_reader_view.dart:63`）。另有第二个键 `ptiloExtensions.defaultImageViewerMode`（`mp/ptilo_settings_reader_stage.dart:40`、`mp/ptilo_settings_panes_visual_reading.dart:262,290`），除设置页外无读取方。结果：新用户设置页显示自适应，实际打开是分页 | `module_ptilo` | 层：默认模式解析只留一处（设置 schema 单点默认，或 core 里的解析函数）。两个键二选一，对应原版哪个键需核。测试：Rust 或桥接默认解析；UI 未设置时设置页与阅读器模式一致，切换后重建 |
| GAP-READ-006 | P1 | 接错 | fixed | 阅读与小说 | 合并工作室「按标题排序」按钮 / 见场景 | `NovelMergeSortEngineTest.kt` L46（自然序）、L9（序章、章节、尾声、番外）；Rust 对应 `rs/lib.rs` 里的 `novel.merge.sort` 用例 | `mp/ptilo_novel_reader_view.dart:≈378` `_ordered.sort((a, b) => a.title.compareTo(b.title))`，是 Dart 字符串码点比较，不是 Rust 自然序（`rs/novel_merge_engine.rs:109,214`）。结果：`第10章` 排在 `第2章` 前；`第三章`（U+4E09）排在 `第二章`（U+4E8C）前。同时是在 Dart 内存里重复实现业务排序 | `module_ptilo` | 层：去掉本地 sort，调桥接 `novel.merge.sort`（`bj/ptilo_core_client_rust_ext.dart:70-72`）。测试：UI 点「按标题排序」后断言第2章在第10章前；桥接往返 |
| GAP-READ-011 | P1 | 接错 | fixed | 阅读与小说 | 发现页媒体镜头「插画·漫画」 / 见场景 | `vt/novelfeed/PtiloMediaLensPresentationTest.kt` L7（选可容纳的最丰富呈现，图标始终保持在最小尺寸以上）、L25（保持子集与顺序，不带计数） | 发现页分段控件 3 项：全部、插画·漫画、小说（`mp/ptilo_discover_view.dart:596-607`，标签 ≈614-622）。选第 2 项调 `setMediaLens(PtiloMediaLens.illust)`，控制器按严格相等过滤 `art.mediaType != mediaLens`（`mp/ptilo_workspace_controller.dart:628`），而作品类型会解析为 `manga`、`ugoira`（`mp/ptilo_workspace_models.dart:163-165`）。结果：选「插画·漫画」后，漫画与动图被藏掉。反向：当 mediaLens 为 manga 或 ugoira 时，分段控件回显「全部」（:597-600 的 `_ => 0`）。三个标签是硬编码中文，违反 AGENTS §5 | `module_ptilo` | 层：UI。「插画·漫画」应对应 illust 加 manga（动图是否含入需对照原版定义）。过滤改为集合包含，不用严格相等。标签走 `t.ptilo.*`。测试：UI 选「插画·漫画」后漫画仍可见；mediaLens 为 manga 时控件回显不为「全部」 |
| GAP-REV-003 | P1 | 接错 | fixed | 回顾 | 重置已读 / 重置当前批次 / 账号 | 重置使撤销失效；单批重置保留其他批次；有墓碑、水位线，清 lastPage | resetRead 不清 _undoStack；任意作用域都清空全部批次历史；无墓碑与 lastPage | `rust_core` | 按作用域重置并使撤销栈失效，墓碑与水位线落 Rust |
| GAP-DET-002 | P1 | 缺失 | fixed | 详情与媒体 | 悬浮详情栏/空选择占位/画师工作区 / 拖动握把 | 空态也有握把；画师工作区有独立 updateSidebarWidth | 悬浮分支单独 clamp 320–480，不走握把；无独立宽度 | `module_ptilo` | 三处共用同一握把与按工作区键存储的宽度 |
| GAP-DET-004 | P1 | 缺失 | fixed | 详情与媒体 | 详情主媒体聚光（末端、底部、默认展开、边缘折叠、场景默认与覆盖、桌面手机隔离） / 见场景 | `vc/PtiloDetailMediaSpotlightTest.kt` L8、L26、L47、L63、L81（竖图横图在末端与底部的按比例适配）、L96（默认展开与边缘折叠）、L111（场景默认与覆盖持久化）、L130（桌面手机配置隔离与无缝退出） | 设置已声明：`cards.defaultSpotlight`（`mp/ptilo_settings_schema_part_a.dart:207`）、`cards.detailMediaSpotlightDefault`（:417）、ktType `DetailSpotlightToolbarDock`（:262）。在 flutter 与 bridges 全域 rg `detailMediaSpotlightDefault`、`defaultSpotlight`、`spotlightProfile`、`SpotlightState`、`endSpotlight`、`bottomSpotlight`，排除 schema 文件后零命中，即没有消费者。Venire 里叫 spotlight 的符号只有 Pixivision 专题 `PtiloSpotlightArticle`（`mp/ptilo_feed_cards.dart:821`、`mp/ptilo_discover_view.dart:269-285`），与详情聚光无关 | `module_ptilo` | 层：比例适配与状态机是纯数学，沿用 `bd/` 里已有的 1:1 移植求解器（零 Flutter 依赖）。设置读写走设置真源，不能只改 Dart 内存。设置项在落地前属 AGENTS §4 禁止的假开关。测试：Rust 无；桥接 settings 往返；UI 对应 8 个用例，另加重启后默认保持 |
| GAP-DET-016 | P1 | 缺失 | fixed | 详情与媒体 | 动图播放控制条 / 见场景 | `UgoiraFrameSchedulerTest.kt` L9、L19、L66；`PixivUgoiraMetadataLoaderTest.kt` L15、L45；`vt/ugoira/UgoiraSourceLoaderTest.kt` L23 | `mp/ptilo_context_menu_and_ugoira.dart:132` `PtiloUgoiraControlsOverlay`（注释称 1:1 对齐原版）。状态只是局部 `_frame`、`_speed`（≈151-152），滑块与倍速按钮只 setState，无 Timer、无帧源、无解包。详情页只在 `mediaType == ugoira` 时挂它（`mp/ptilo_detail_and_workspace_views.dart:268-274`）。Rust 已有 `rs/ugoira.rs`（解包 :59、GIF 编码 :91、zip 转 GIF :143）与路由 `illustration.ugoira_metadata`（`rs/service.rs:397`）、`illustration.ugoira_to_gif`（:624），但 Dart 桥 `bridges/ptilo_jvm/lib` 没有对应方法（rg ugoira 只命中 `ptilo_content_models.dart:145` 的 `isUgoira`），上一轮取证里 flutter 与 core_jvm 调用方也是空 | `module_ptilo` | 层：Rust 暴露「取元数据、解包、帧时间表」，桥接加方法，Dart 只按帧时间表渲染并驱动控制条。测试：Rust 解包与时间表；桥接往返；UI 点播放后帧号推进、暂停停住 |
| GAP-DISC-002 | P1 | 缺失 | fixed | 发现推荐与关注 | 信息流作品菜单项集合 / 长按/右键 | 回顶、详情、收藏、留存、稍后看、下载、画师、多选、复制链接、外部打开、屏蔽作品 | 仅收藏/留存/画师/下载 | `module_ptilo` | 按视图上下文生成完整菜单 |
| GAP-DISC-004 | P1 | 缺失 | fixed | 发现推荐与关注 | 发现货架排序 / 移动/置顶/完成 | 移动、置顶、保存 | _moduleOrder 只有初始值与重置 | `module_ptilo` | 实现移动/置顶并经 settings.set 保存 |
| GAP-DISC-005 | P1 | 缺失 | fixed | 发现推荐与关注 | 断点续刷 / 滚动/离开/返回 | 第4项后1.5s防抖、离开立即刷写、最多补取5页、锚点回退、高亮横幅 | 只见设置读写 | `rust_core` | 进度状态机落 Rust，Flutter 只喂滚动事件 |
| GAP-ME-003 | P1 | 缺失 | fixed | 我的与个人库 | 我的小组件编辑 / 抓手/标题拖动、角落缩放、隐藏 | 标题或抓手拖动重排且只保存一次，正文拖动不重排，角落只调大小，可隐藏 | 只有上下移按钮与跨度循环 chip，无拖动手势，无隐藏入口 | `module_ptilo` | 拖动结束只调一次 updateMePlacements，取消不写；补隐藏写 visible；角落缩放按档位吸附 |
| GAP-ME-006 | P1 | 缺失 | fixed | 我的与个人库 | 统计事件与会话 / 浏览、切号 | 行为事件持久化与裁剪、recallSessionId、积压统计按账号 | 桥接只有纯计算 computeStatsOverviewRust，无事件记录与会话 id，backlog 未见 | `rust_core` | 先读 stats.rs；补 Rust 事件仓库与会话 id，桥接 record/query |
| GAP-ME-007 | P1 | 缺失 | fixed | 我的与个人库 | 书签/小说/关注镜像筛选 / 多标签 AND/OR/排除、朝向、分面、长度排序 | 镜像查询与分面 | 桥接与 Rust 已有，module_ptilo 无调用方 | `module_ptilo` | 确认 Rust 覆盖面后接入资料库书签页筛选与分面 |
| GAP-NAV-004 | P1 | 缺失 | fixed | 导航与输入 | Flutter 侧手势宿主 / 手势 | 原版手势由 Compose 侧识别并绑定到页面动作 | flutter/ 与 bridges/ 里搜手势宿主零命中。Rust 有识别能力但没有 Flutter 宿主接；Radial / OperationBinding 只在 Rossi 侧有，module_ptilo 没复用 | `module_ptilo` | 在 module_ptilo 接手势宿主，消费 Rust gesture.recognize；Radial / OperationBinding 优先复用 Rossi 侧现有实现，不重写 |
| GAP-NET-003 | P1 | 缺失 | fixed | 网络与诊断 | 传输策略落地到传输层 / 连接方式抽屉 | 每个目标各自使用所选传输 | 只有 App API 的选择会调用 setDirectNetworkConfig;OAuth / Web / Image 只存键,没有传输效果,也未见该配置被持久化(待证) | `package:venire_network_direct` | 按目标建传输配置并持久化,复用 DirectTransportConfig |
| GAP-NET-006 | P1 | 缺失 | fixed | 网络与诊断 | 代理地址校验 / 代理输入框 | 输入时校验代理 URL | Rust 有 network.validate_proxy,Dart 无调用点;appApiProxy / githubProxy / 桌面代理字段不校验 | `bridge` | PtiloCoreClient 加 validateProxy;输入框失焦时校验并给错误文案(走 i18n) |
| GAP-READ-003 | P1 | 缺失 | fixed | 阅读与小说 | 阅读进度、书签、账号隔离与同步 / 见场景 | `ReaderStoreTest.kt` L14（换实例后恢复位置，账号隔离）、L43（只同步账号级 Pixiv 来源，文本来源留本地）；`ComicReaderStoreAndModeTest.kt` L57（进度、书签与同步往返） | Rust 全 crate rg `reader.` 路由，只有 `reader.wheel.step`（`rs/reader_and_mute.rs:170`、`rs/local_store.rs:55`）。`reader.add_bookmark` 只是手势绑定里的动作 id 字符串（`vendor/ptilo/rust/crates/ptilo-gesture/src/lib.rs:187`），不是路由，Dart 也无调用方。桥接没有进度读写方法。Ptilo 内嵌小说阅读器只在 widget 状态里算滚动比例 `_progress`（`mp/ptilo_novel_reader_view.dart:62,76-77`），有开关 `novelReader.autoRestoreProgress`（:123、:258）。Fushi 自带书签面板与进度恢复偏好（`fu/fushi_novel_reader_panels.dart:19,241`、`fu/fushi_novel_reader_preferences.dart:35,87`），其持久化与账号隔离没读 | `rust_core` | 层：进度与书签存储、账号隔离、同步落 Rust core（`vendor/ptilo/rust`），经桥接暴露保存、读取、清除。Dart 只发位置。先读 Fushi 的持久化，能复用就复用，不要两处各存一份。测试：Rust 迁移 L14、L43、L57；桥接账号隔离往返；UI 重进恢复位置、切账号不串 |
| GAP-READ-009 | P1 | 缺失 | fixed | 阅读与小说 | 小说推荐历史批次（快照、冷恢复、刷新失败重试、账号与类型隔离、写失败告警） / 见场景 | `vt/novelfeed/NovelRecommendationHistoryTest.kt` L63、L86、L95、L115、L137、L154、L165 | `PtiloRecommendationHistoryView`（`mp/ptilo_extra_pages_and_panes.dart:610-640`）注释声明 1:1 对齐原版页面，有批次数、定位批、保留策略、导入 Shaft。但数据源只是 `controller.recommendItems`，为空时回退 `knownArtworksPool`（≈631-633），没有批次、快照、游标续取，也没有按账号与类型分区。全库 rg `novelHistory`、`novel.*snapshot`、`saveNovelBatch`、`recommendationHistory`（排除 schema）只命中这个页面。`rs/pixiv_web_reads.rs`、`rs/service.rs` 里 rg `snapshot`、`restore`、`batch` 无命中（只查了这两个文件）。小说推荐流走 `novel.recommended` 游标（`bj/ptilo_core_client.dart:379`） | `rust_core` | 层：批次存储、冷恢复、失败重试不静默回放旧批、账号隔离、写失败只告警不影响展示，全部落 Rust core。Dart 只展示。存储就位前，该页面不应声称对齐。测试：Rust 迁移 7 个用例；桥接账号隔离；UI 刷新失败显示重试、不回放旧批 |
| GAP-REV-004 | P1 | 缺失 | fixed | 回顾 | 多设备同步 / 两设备合并 | 合并类型化访问、较新撤销，已关闭批次不复活，滚动位置合并幂等 | 无合并与同步 | `rust_core` | 复用 sync 路由与 LWW、墓碑风格 |
| GAP-REV-005 | P1 | 缺失 | fixed | 回顾 | 回顾取数 / 开始批次、翻页 | 去重、总预算、来源交错、游标分页、补取预览页 | startBatch 不去重，无预算、交错、游标、补页 | `rust_core` | recall pager 落 Rust，Dart 驱动加载 |
| GAP-REV-006 | P1 | 缺失 | fixed | 回顾 | 已读口径 / 部分已读组、同号异类型 | 页级已见、类型隔离、书签推断已读、积压与旧版导入 | 作品级状态，Map<String,…> 无类型维度，无积压与导入 | `rust_core` | 键含类型与来源，页级已见落 Rust |
| GAP-REV-007 | P1 | 缺失 | fixed | 回顾 | 回顾加载失败 / IO 错误、来源不可用、取消 | 结构化错误、清 busy 保留状态、取消继续传播、可重试 | _error 无法被置非空，无 busy 清理与取消传播 | `package:venire_quick_review` | Rust 返回结构化错误，适配层统一包装并在 finally 清 busy |
| GAP-SET-006 | P1 | 缺失 | fixed | 设置 | schema 字段无业务消费(假开关风险) / 通用渲染器 / 专用控件 | 改值后行为变化 | CSV 里 355 个字段的生产消费列为空;Rust 业务代码里没有按键读取设置的地方;5 个特殊面板气泡开关(recommendedArtistsInBubble 等)全 lib 只被 schema、气泡设置页与 bento 文案引用,无控制器消费(AGENTS 第 4 节禁止只改设置字段假装生效) | `rust_core` | 按模块逐批接消费方:设置语义在 Rust,Dart 适配层只翻译;先做气泡开关与下载并发这类高频项 |
| GAP-SET-007 | P1 | 缺失 | fixed | 设置 | 设置导入导出与 Shaft 兼容往返 / 备份页导出 / 导入 JSON | Shaft 兼容嵌套 JSON,敏感键剥离,账号导出 opt-in,未知字段保留 | Rust import 逐键写 KV,restoredAccounts 恒 0,无分组往返、无范围 clamp、无账号 opt-in;扁平 JSON 导入后 _rawSnapshot 仍是扁平,回读同 GAP-SET-002 | `rust_core` | Rust 实现 Shaft 兼容导出 / 导入与 clamp,Dart 只调 FRB |
| GAP-SRCH-001 | P1 | 缺失 | fixed | 搜索与榜单 | 多搜索气泡 / 分页/休眠 | PtiloSearchSessionsTest.kt:33,46,52,69,130,136-142：会话互不覆盖，休眠释放只恢复自身 | 全局单结果表加单游标：remoteSearchItems 与 searchNextCursor 只有一份（ptilo_workspace_controller.dart:111-112），读写也是单游标（:484,487-488）。所有搜索气泡共用同一个 controller（ptilo_bubble_workspace_host.dart:70-71）。module_ptilo 全 lib 搜 SearchSession、dormant 零命中，没有休眠释放与恢复自身的能力。多气泡分页会互相覆盖 | `rust_core` | 按会话 id 维护游标与结果集，气泡休眠时只释放自身会话；恢复时只恢复自身 |
| GAP-SRCH-002 | P1 | 缺失 | fixed | 搜索与榜单 | 休眠释放与只恢复自身 /  | `oa/PtiloSearchSession.kt:296-304,306-318`；`PtiloSearchSessions.reconcile :343-355` | `flutter/packages/venire_workspace_bubbles/lib/src/workspace_retention_policy.dart:87-159` | `venire_workspace_bubbles + module_ptilo` | retention policy 已能算出休眠集合（`workspace_retention_policy.dart:87-159`），需把结果接到搜索会话：休眠清结果、唤醒只重载自己 |
| GAP-SRCH-009 | P1 | 缺失 | fixed | 搜索与榜单 | 预设检查器（快照/未读/重置/记忆上次） /  | `PtiloLocalRankingPresetSelector.kt:60` | 有文案与条带 `mp/ptilo_search_local_and_trending_widgets.dart:214-217`；设置键 `:137-141`；阻塞加载逻辑未见 | `rust_core + module_ptilo` | 预设检查器（快照、未读、重置、记忆上次预设）落 Rust；UI 做选择器与未读徽标；360/400dp 不重叠 |
| GAP-SYNC-002 | P1 | 缺失 | fixed | 同步与备份 | 同步快照范围与 6 个包含开关 / 同步 / 备份 | 设置、预设、收藏集、历史、稍后看、屏蔽、阅读进度、统计、手势命令、小组件都可同步并有各自开关 | 快照只有 settings 与 widgetBoards;schema 的 6 个 syncInclude*(Settings、SearchPresets、History、WatchLater、Mutes、Collections)在同步页与 Rust 配置里都没有开关;ZIP 同样只含 settings.json 与 widget_boards.json | `rust_core` | 按数据域扩展快照与 ZIP,每域一个开关,开关由 Rust 读取;UI 在同步页加开关组 |
| GAP-TAG-009 | P1 | 缺失 | fixed | 标签与屏蔽 | 用户/作品屏蔽 /  | `PtiloMuteStore.kt:65-66,83,95` | 控制器只有 mutedTags；模块内无 mutedUsers；桥接的用户集合只在 Dart 传输层内存里 `bj/ptilo_core_transport.dart:175,410` | `rust_core + module_ptilo` | 用户/作品屏蔽在控制器和 UI 层没有；先查 66_dialog_mute（`mp/ptilo_feature_dialogs.dart:136-137`）覆盖了什么 |
| GAP-TAG-010 | P1 | 缺失 | fixed | 标签与屏蔽 | 标签浏览器与官方标签区 /  | `oa/PtiloSearchOfficialTags.kt:30-52` | 只有「热门标签」小组件 `mp/ptilo_search_local_and_trending_widgets.dart:14`；无官方分类区 | `module_ptilo + rust_core` | 补标签浏览器与官方标签区；分组、重叠优先级、代表作等逻辑落 Rust，UI 只做适配 |
| GAP-WS-004 | P1 | 缺失 | fixed | 工作区与气泡 | 回顾会话与账号快照检查点 / 回顾 | QuickReviewWorkspaceSession 带 accountId/request/persistContext/pager/legacyUndoToken/artistBatches/artistBatchIndex/artistViewports/checkpointRequest；persistContext=true 时 restore() 从账号快照 account.recallWorkspaces 找同 request 的检查点，恢复 pager、批次历史（最多 MAX_BATCH_HISTORY 条）、当前批次与视口；accountChanges() 保证主批次与上下文工作区互不干扰 | Venire 侧搜回顾会话相关关键词一条都没命中。不只是内存会话缺失，落到账号快照的检查点也没有 | `rust_core` | 回顾会话状态与检查点落 Rust，随账号快照持久化；restore 按 request 匹配，批次历史上限 MAX_BATCH_HISTORY |
| GAP-WS-006 | P1 | 缺失 | fixed | 工作区与气泡 | 通知中枢的认领与释放 / 通知 | PtiloNotificationCenter 用 claims = mutableStateMapOf<String, Set<PtiloNotificationChannel>>() 以 hostId 为键存认领；claim(hostId, channels) 传空集合等于删除该 host 认领，否则覆盖；release(hostId) 直接删除；isClaimed(channel) 任一 host 认领即 true，用来压掉重复弹窗。activeResumeNotification() 出通知前过三道门：inAppNotificationsEnabled / inAppNotifyResumeProgress 两个开关、本次会话免打扰（PtiloNotificationDndStore.mutedForSession）、当前有无挂着进度控制器。全部在内存，无落盘 | 15 个 navigation.pulseHub* 设置项都在，但没有 claim/release，也没有防重复弹窗的逻辑；4 条路由测试也都没覆盖。pulseHubSuppressDuplicatePopupWhenVisible 只是一个开关，背后没有对应逻辑，不能当已实现的证据 | `rust_core` | 补以 hostId 为键的认领表与 isClaimed 查询，再加出通知前的三道门（两个开关、会话免打扰、进度控制器在挂） |
| GAP-DET-001 | P1 | 部分 | fixed | 详情与媒体 | 桌面详情固定侧栏握把 / 拖动后松手 | onResizeFinished 写设置，宽度 280–820dp 持久 | 只改局部 _sidebarWidth，未写回；HEAD 仍传固定 420 | `module_ptilo` | 握把 onResizeEnd 经 settings.set 写宽度，启动读回；clamp 280–820 |
| GAP-DISC-003 | P1 | 部分 | fixed | 发现推荐与关注 | 动态布局开关 / 切换 | 只改当前目的地 | 写全局 layoutMode | `rust_core` | 布局按目的地键存储 |
| GAP-ME-004 | P1 | 部分 | fixed | 我的与个人库 | Keep 多源 / 留存 Booru 作品 | Pixiv 与 Booru 多源 Keep，兼容旧数据 | keptIds 为 Set<int>，toggleKeep(int)，keep_repo 无来源与账号维度 | `rust_core` | 键 = 账号 + 来源 + 原生 id，迁移旧数据；桥接带 sourceId；Dart 用复合键集合，与 GAP-DISC-001 一并改 |
| GAP-ME-005 | P1 | 部分 | fixed | 我的与个人库 | 个人库账号隔离 / 切换账号 | SqliteBookmarkStateTest.kt:29-52：Keep / 稍后再看 / 书签 三者按账号隔离 | 只有书签在 Rust 侧按账号隔离：ptilo_bookmark_states 建表含 accountId（desktop_storage_ext.rs:31-37），并有 clear_account（:275-277）。Keep 与稍后再看都没有账号列：ptilo_keeps 只有 artworkId 与 createdAt（V014__room_v14_baseline.sql:8-12）；ptilo_watch_later 只有 workId、workType、title、authorName、coverUrl、addedAt（local_store.rs:19-27）。Dart 侧切号只清 keptIds，bookmarkedIds 全程不清，watchLater 拉取失败会回退旧值，也没有调用 clear_account（ptilo_workspace_controller.dart:124,249-263,862-869） | `rust_core` | 给 ptilo_keeps 与 ptilo_watch_later 补 accountId 列并迁移；切号时 Dart 侧清空三个列表的本地缓存并调用 clear_account，watchLater 拉取失败不再回退旧值 |
| GAP-NAV-003 | P1 | 部分 | fixed | 导航与输入 | 手势识别走 Rust FRB 的实际切流 / 手势 | ptilo-gesture 有 15 条 parity 夹具与单测；原版手势识别在 Kotlin | Rust 侧 ptilo-gesture 实现与 15 条夹具齐备（lib.rs:81/135/157、migration/contracts/gesture/parity_cases.json，cases 数组 15 条，sourceBaseline 指向 gesture-engine 的 HybridGestureRecognizerTest.kt），FRB 通道 gesture.recognize 存在；但没有测试走真 FRB。macOS 激活后默认走 Kotlin daemon（bridges/ptilo_jvm/lib/src/ptilo_daemon_locator.dart:70 的 createDefaultTransport）。recognizeGesture 不传 activeScopes，Rust 默认用 ["global"]，Flutter 用不到 scope 覆盖。ptilo_jvm_bridge_test.dart:55-75 测的是 Kotlin 契约，不能当 Rust 手势证据 | `rust_core` | 补一条真 FRB 端到端测试证明切流命中生成绑定；recognizeGesture 补 activeScopes 参数让 Flutter 能覆盖 scope |
| GAP-READ-005 | P1 | 部分 | fixed | 阅读与小说 | 小说合并工作室：排序模式、导出格式、建议书名与作者摘要 / 见场景 | `NovelMergeSortEngineTest.kt` L9、L30、L46、L72；`MergedNovelExportTest.kt` L22；`MediaAndNovelExportTest.kt` L297、L347 | Rust 已完整：排序模式 smart_auto、custom、author_group_then_series、title_natural_asc/desc、word_count_asc/desc（`rs/novel_merge_engine.rs:92-128`），`suggest_book_title`（:133）、`summarize_authors`（:167），路由 `novel.merge.sort`、`novel.merge`（含 epub，见 `rs/lib.rs` 里 `rust_wheel_inertia_context_mute_novel_merge_and_source_features_work` 测试）。桥接 `bj/ptilo_core_client_rust_ext.dart:70-72` 有 sortMode，但 `mergeNovels`（`bj/ptilo_core_client.dart:424-430`）只有 `smartSort` 布尔和 `format`（默认 txt），文档写「TXT/Markdown」。UI `mp/ptilo_novel_reader_view.dart:285-425` 合并工作室（≈340-440 范围）只见拖拽排序列表与确认键，未见排序模式选择、格式选择、建议书名与作者摘要。`smartSort: true` 时手动拖拽的顺序是否被覆盖，没读 Rust 处理。设置 `novelReader.defaultNovelExportFormat`（`mp/ptilo_settings_schema_part_d.dart:527`）无读取方 | `module_ptilo` | 层：UI 加排序模式与格式选择，书名与作者摘要用 Rust 建议。`mergeNovels` 改传 sortMode，custom 顺序要能传入。默认格式读设置。测试：Rust 4 个排序用例加 epub 与 txt 导出；桥接 sortMode 往返；UI 选模式后列表顺序变化 |
| GAP-SET-001 | P1 | 部分 | fixed | 设置 | dockTabOrder / dockHiddenTabs / 设置 | 有列表默认值 | Dock 定制弹窗以 JSON 字符串读写两个键（ptilo_dock_customization_dialog.dart:44 读排序、:69 读隐藏、:88 回写），长按左侧栏可打开（ptilo_gap_fixes_test.dart:263）；schema 未声明这两个键，Rust 与 bridges 无列表默认值，默认值只写死在弹窗里；Dock 渲染侧不读这两个键，排序和隐藏写得进去但界面不变 | `rust_core` | 补 schema 声明和 Rust 列表默认值；Dock 渲染改为读取 order/hidden；弹窗读写已有。读排序时按 PtiloTab.name 解析并去重、缺的 tab 补末尾、解析失败退回 PtiloTab.values；读隐藏项时空值或解析失败都当空集合 |
| GAP-SRCH-004 | P1 | 部分 | fixed | 搜索与榜单 | 分页游标（按会话、同游标防环、结果去重） /  | `oa/PtiloSearchSession.kt:190-192,228,231`(distinctBy canonicalKey、cursor!=上一游标) | `mp/ptilo_workspace_controller.dart:471-472` | `module_ptilo` | 加载更多按 canonicalKey 去重；游标等于上一游标则置空，防止无限翻页 |
| GAP-SRCH-006 | P1 | 部分 | fixed | 搜索与榜单 | Search V3 过滤字段贯通到请求 /  | `core/domain` ShaftSearchFilterV3.kt:75-105；`ShaftSearchFilterV3Test.kt:33-110` | `bj/ptilo_core_client.dart:625-650`；`mp/ptilo_workspace_controller.dart:462-471`；`mp/ptilo_search_view.dart:580-586` | `rust_core + bridges + module_ptilo` | Search V3 过滤字段（时长、日期、比例、searchTarget、users入り）需进入请求；客户端兜底过滤放 Rust |
| GAP-SRCH-007 | P1 | 部分 | fixed | 搜索与榜单 | Search V3 是否走 Rust FRB /  | SearchIllustRepo.kt:135-138,176 与 ShaftIllustSearchTest.kt:37,82：免费账号预览与官方排序的请求构造 | FRB 绑定链真实存在（ptilo_rust_frb_transport.dart:77-80 与 vendor/ptilo/rust/bindings/ptilo-frb/src/api.rs:22-23），但切流只在 createSingleRustTransport 路径命中（ptilo_daemon_locator.dart:108）。macOS 上若 ptilo.active 标记为 room-v1 且 ptilo_room.db 存在，就走 Kotlin NDJSON daemon（:71,80-81,97），绕过 FRB。非 Android 平台默认走 DaemonLocator（flutter/modules/module_ptilo/lib/src/ptilo_android_channel_transport.dart:145-161）。免费账号预览与官方排序的请求构造在克隆侧完全缺失（ptilo_core_client.dart:192-217 只有通用参数）。按 AGENTS.md「切流须证明实际命中生成绑定」，当前不满足 | `bridges` | 先实测目标机走的是 FRB 还是 Kotlin daemon（看 ptilo.active 标记与 dylib 能否解析），再决定是否切流；免费账号预览与官方排序的请求构造要补 |
| GAP-SRCH-008 | P1 | 部分 | fixed | 搜索与榜单 | 按 provider 分存的搜索历史与置顶 /  | `SearchSettings.kt` | 设置键已声明 `mp/ptilo_settings_schema_part_e.dart:67,87`；迁移默认值未核 | `module_ptilo + 设置真源` | 搜索历史/置顶按 provider 存取，读写 search.searchHistoryByProvider 等已声明键；加上限、去重、角标；可见性对话框与历史列表接通 |
| GAP-SRCH-012 | P1 | 部分 | fixed | 搜索与榜单 | 智能路由解析（Pixivision/标签/小说系列/外链） /  | `PtiloSearchType.kt:121` | Rust search.parse_smart_route + Dart 兜底 `mp/ptilo_search_view.dart:545,557`；URL 变体覆盖未核 | `rust_core + module_ptilo` | parse_smart_route 补 Pixivision/标签/小说系列/外部网页目标；去掉 Dart 兜底的重复逻辑；补剪贴板建议 |
| GAP-SYNC-004 | P1 | 部分 | fixed | 同步与备份 | ZIP 备份导出 / 导入往返 / 备份页 | 完整备份并可无损恢复 | export_zip 只含 settings 与 widget_boards;import_zip 对解析失败静默忽略(if let Ok),无回滚与校验,敏感键一律丢弃,includeAccount opt-in 不存在 | `rust_core` | 导入先校验再事务写入,返回成功 / 失败计数;账号导出 opt-in |
| GAP-TAG-003 | P1 | 部分 | fixed | 标签与屏蔽 | 标签菜单项 / 菜单选择 | PtiloExpressiveTagActionMenu.kt:99-221 共 8 项：收藏、屏蔽、搜索、多选、复制原名、复制译名、Pixiv 页、复制链接；PtiloTagBatchActions.kt（shared/src/androidJvmMain）:65-74 批量剔除无需项并换行连接 | 菜单可从被点标签打开（ptilo_feed_cards.dart:458-462 标签 openMenuOnTap:true；ptilo_detail_bento_sections.dart:194-210 同样可达）。ptilo_tag_action_menu.dart:81-131 只有 6 项：收藏、屏蔽、搜索、选中、复制标签原名、复制 Pixiv 标签链接；缺「复制译名」和「在 Pixiv 网页查看」两项，全 lib grep 无命中。批量剔除与换行已在 Rust（ptilo-domain/src/filter.rs:266-312，seen 去重、:311 join "\n"），Dart 侧 ptilo_detail_bento_sections.dart:78 仅兜底 | `module_ptilo` | 补「复制译名」与「在 Pixiv 网页查看」两个菜单项；批量剔除已在 Rust，Dart 兜底可收敛 |
| GAP-TAG-008 | P1 | 部分 | fixed | 标签与屏蔽 | 屏蔽过滤下沉 Rust（含大小写不敏感匹配） /  | `PtiloMuteOverlay.kt:140-144`；`PtiloMuteStore.kt:202-207` | 只有标签精确匹配 `mp/ptilo_workspace_controller.dart:627,673`；`mp/ptilo_workspace_models.dart:141,209`；无译名、用户、作品 | `rust_core + bridges` | 屏蔽过滤目前在 Dart 内存里做，且只有区分大小写的精确匹配；Rust 已有 mute.filter_works 与 mute.context.get/set（`reader_and_mute.rs:221`、`local_store.rs:51`），但桥接客户端没有对应方法 |
| GAP-DET-008 | P2 | 缺失 | open | 详情与媒体 | 检视器设置项：隐藏单标签、固定侧栏、侧栏宽度 / 见场景 | `vc/PtiloInspectorDensityTest.kt` L9（只在单标签时隐藏）、L17（窄宽度下缩略图列连间距都放得下）、L26（短侧栏单页多页都排得下） | `appearance.hideSingleArtworkTab`（默认 true）、`appearance.detailSidebarPinned`、`appearance.detailSidebarWidthDp` 只出现在 `mp/ptilo_settings_panes_visual_theme.dart:487-495,586,613,643`。在 flutter 与 bridges 范围内排除 schema 后，没有别的读取方。设置页能改，详情页不听，属 AGENTS §4 禁止的假开关。宽度部分见 GAP-DET-001 | `module_ptilo` | 层：详情宿主读设置；单标签隐藏与缩略图列计算放包内纯函数。测试：桥接 settings 往返；UI 单标签隐藏、多标签不隐藏、窄宽度缩略图列不溢出 |
| GAP-DET-010 | P2 | 缺失 | open | 详情与媒体 | 详情标签组合搜索（多选标签、保序、去空白、空格拼接） / 见场景 | `vt/PtiloDetailComboTagSearchTest.kt` L8（添加移除保序）、L20（忽略空白）、L26（去重拼接） | module_ptilo、packages、bridges 里 rg `comboSearch`、`toggleCombo`、`comboTag`、`buildCombo`、`multiTag` 零命中。详情宿主把标签点击接到 `widget.onOpenTagSearch`，是单标签 | `rust_core` | 层：标签切换与拼接是框架无关逻辑，按本仓惯例落 core，Dart 只调用。若评估后认为过轻，可放纯 Dart 包内，并在 ADR 里记录。测试：Rust 三个用例迁移；UI 多选标签态与搜索词显示 |
| GAP-DET-011 | P2 | 缺失 | open | 详情与媒体 | 进入详情后的高亮标记 / 见场景 | `vt/PtiloDetailHighlightTest.kt` L19（初始为空）、L25、L34（非法 id 忽略）、L45（换作品更新）、L56（清除） | `mp/` 内 rg `markDetailEntered`、`detailHighlight`、`highlightedId`、`highlightedDetail` 零命中，控制器没有相应状态 | `module_ptilo` | 层：UI 状态，不持久化。控制器加 `highlightedId`、`markDetailEntered`、`clear`，非法 id 忽略。卡片高亮样式复用 `venire_design_system`。测试：UI 5 个用例对应 |
| GAP-DET-014 | P2 | 缺失 | open | 详情与媒体 | 弹幕自定义多区域调度、空文本独立开关、外语翻译 / 见场景 | `vt/danmaku/PtiloDanmakuFeaturesTest.kt` L25（自定义多区域调度到绘制边界）、L65、L91（语种检测：中文跳过、外语翻译） | 区域只有 3 个固定枚举 `topHalf`、`full`、`bottomStrip`（`bd/danmaku_overlay.dart:14,61-64`），没有自定义多块区域。控制器只有 spam 一个布尔，没有空文本开关。弹幕相关文件里 rg `language`、`translate` 零命中（controller :682 的 translate 是作品标题搜索，无关） | `rust_core` | 层：区域调度是纯数学，放包内。语种检测与翻译不能放 Dart UI，走 Rust core 或既有翻译服务。是否属当前产品要求待确认。测试：UI 自定义区域；Rust 语种检测 |
| GAP-DET-018 | P2 | 缺失 | open | 详情与媒体 | 动图 RIFE 插帧、源加载缓存与损坏缓存清理 / 见场景 | `vt/ugoira/UgoiraRifePipelineTest.kt` L50（插帧并缓存）、L120（不值得时回退）；`vt/ugoira/UgoiraSourceLoaderTest.kt` L23（本地缓存命中）、L75（清除损坏缓存目录并使引擎失效） | 在 flutter、bridges、`vendor/ptilo/rust` 里 rg `rife`、`interpolat`、`purgeBroken`、`ugoira.*cache` 无相关命中（命中的 interpolate 是手势 protractor 与 rossi 超分脚本，无关） | `rust_core` | 层：缓存与失效属 Rust core。插帧依赖原版 RIFE 模型，是否纳入 Venire 需要产品决策，先登记为缺失待决策。测试：Rust 缓存命中、损坏清理；插帧用例待决策后再定 |
| GAP-DET-019 | P2 | 缺失 | open | 详情与媒体 | 动图保存格式设置 / 见场景 | `MediaAndNovelExportTest.kt` L414（格式解析）、L504（目录路由）、L243（命名） | `download.ugoiraSaveFormat`（默认 GIF）只在设置页读写（`mp/ptilo_settings_panes_system_about.dart:11,159-162`、`mp/ptilo_settings_bento_home.dart:78-79`、schema_part_c.dart:617）。Rust 只见 GIF 编码（`rs/ugoira.rs:91`），未见其他格式分支（未通读）。下载入口 `enqueueDownload` 的格式选择未读 | `rust_core` | 层：格式解析与目录路由落 Rust，`download.plan_path` 已在 `bridges/ptilo_jvm/lib/src/ptilo_core_client.dart:455` 暴露。下载调度属 Rust（ADR-0018）。与 GAP-READ-014 同批处理。测试：Rust 格式解析与路径；桥接设置传入；UI 改设置后任务带新格式 |
| GAP-DISC-006 | P2 | 缺失 | open | 发现推荐与关注 | 动态横条末尾推荐画师 / 点按 | 有入口 | 回调只声明未渲染 | `module_ptilo` | 恢复 5cce954^ 末尾 chip 并由宿主传回调 |
| GAP-DISC-008 | P2 | 缺失 | open | 发现推荐与关注 | 推荐画师缓存/账号隔离/预览数 / 刷新、切号、改预览数 | RecommendedArtistsStore 复用缓存、按账号隔离、丢弃旧账号迟到响应、按预览数增长取作品 | 无 store；cards.recommendedArtistPreviewCount 无消费者 | `rust_core` | 缓存、账号隔离、迟到丢弃落 Rust，经 FRB 暴露，Dart 只展示 |
| GAP-READ-007 | P2 | 缺失 | open | 阅读与小说 | 小说内嵌图与上传图 / 见场景 | `WebNovelImagesTest.kt` L16（按标记与页解析内嵌图）、L37（缺失、非对象、非法 URL 安全）、L45（上传图走直连客户端并带 Pixiv Referer） | Fushi 解析器识别 `[newpage]`、`[chapter:标题]` 与内嵌插图标记（`fu/fushi_novel_reader_view.dart:10-30`）。但移交请求 `OpenNovelRequest` 只带 sourceId、uri、title、contentText、authorName、seriesId、seriesTitle、initialPage（`mp/ptilo_reader_handoff.dart:≈186-195`），没有图片映射，也没有 Referer。该类是否另有带默认值的字段未核。Rust `rs/pixiv_web_reads.rs:199` 只有一处 `uploadedimage` 命中，未见按标记与页解析、非对象映射与非法 URL 的安全处理。Fushi 是否自行取图没读 | `module_ptilo` | 层：Rust 的 `novel.read` 返回按标记解析好的图片地址和取图所需请求头，移交请求带上，Dart 只渲染。测试：Rust 3 个用例；桥接字段往返；UI 带图小说显示插图 |
| GAP-READ-014 | P2 | 缺失 | open | 阅读与小说 | 小说与动图导出格式、下载命名与目录路由设置 / 见场景 | `MediaAndNovelExportTest.kt` L190（小说命名）、L243（动图命名）、L297（小说导出路由）、L347（小说格式解析）、L414（动图格式）、L504（动图目录路由） | `novelReader.defaultNovelExportFormat`（`mp/ptilo_settings_schema_part_d.dart:527`）、`download.ugoiraSaveFormat`、目录命名模板：除设置页外，flutter 与 bridges 排除 schema 与设置面板后，只剩 `bj/ptilo_core_client.dart:455` 的 `download.plan_path` 定义，没有调用方。下载入口 `enqueueDownload` 的命名与格式选择没读 | `rust_core` | 层：命名、路由、格式解析落 Rust（`download.plan_path` 已存在，下载调度属 Rust，ADR-0018）。桥接传设置，UI 不再自行拼路径。与 GAP-DET-019 同批处理。测试：Rust 6 个用例迁移；桥接设置传入；UI 改设置后任务路径与格式变化 |
| GAP-REV-008 | P2 | 缺失 | open | 回顾 | 召回引擎与来源 / 资料库/推荐批次/货架/搜索/排行回顾 | 分页器保留页尾与类型化身份，新来源可注册并恢复会话 | 无召回引擎；Rust 只有导航状态命中 | `rust_core` | 召回引擎落 Rust，评估复用 ContentSourceRegistry |
| GAP-SRCH-003 | P2 | 缺失 | open | 搜索与榜单 | 弹出气泡时复制结果但不共享游标 /  | `oa/PtiloSearchSession.kt:254-277`(copyFrom)；`PtiloPixivPanel.kt:545` | — | `module_ptilo` | 弹出气泡 = 复制结果快照而不共享游标和排序（copyFrom） |
| GAP-SRCH-010 | P2 | 缺失 | open | 搜索与榜单 | 搜索栏独占一行的滞回断点 /  | `PtiloAdaptiveSearchToolbar.kt:28,53` | 只有固定断点 width<600 `mp/ptilo_search_view.dart:206-207`；无 promote/hysteresis 命中 | `module_ptilo` | 把固定 600dp 断点换成带滞回的纯函数 shouldPromoteSearchBarToOwnRow |
| GAP-SRCH-011 | P2 | 缺失 | open | 搜索与榜单 | 联想命中高亮 /  | `PtiloSearchAutocompleteDropdown.kt:79` | 命中项无高亮函数；highlight 命中均为胶囊高亮 | `module_ptilo` | 联想命中高亮纯函数；弹层定位是否需要等价待确认 |
| GAP-SRCH-013 | P2 | 缺失 | open | 搜索与榜单 | 采集榜与预设 CLI /  | 原版 CLI 有 preset collect（incremental / refresh / backfill 加日期窗口）与 preset rank（本地榜加临时二次筛选），调度含冷却；见 Main.kt:122-124,187、PresetCommands.kt:150-157,312、PresetCollectionModels.kt:31、PresetCollectionScheduler.kt:38-46 | vendor/ptilo/rust 全量 *.rs 搜 backfill、leaderboard、SNAPSHOT_REFRESH、PresetCollection 零命中。parity_and_domain.rs:315,318 只是 MCP 描述文本；reader_and_mute.rs:20,38-39,135 的 cooldown 属阅读器手势；cloud_and_oauth.rs:380-382 的 snapshot 属同步；service.rs 的 pool.collect 只有分页搜索加入库。采集榜的回填、冷却、热度快照在 Rust core 里都没有对应实现。是否需要 CLI 入口属产品决策 | `rust_core` | 采集榜的增量/刷新/回填、冷却与热度快照落 Rust core；CLI 入口是否需要待产品确认 |
| GAP-TAG-012 | P2 | 缺失 | open | 标签与屏蔽 | Prime 标签解析等杂项 /  | PrimeTags.kt:31-37 有 primeTags 字段，:39-51 PrimeTagsParser.parse 做 JSON 解析 | 弹窗 showPtiloPrimeTagsDialog（ptilo_settings_feature_dialog_parts.dart:259-307）的 defaultItems 是硬编码 4 条常量，没有 jsonDecode、没有 settings 键、没有 Rust 调用。vendor/ptilo/rust 全量搜 prime 零命中；pixiv_extras.rs:49 是自动补全的 translated_name，与 Prime 解析无关。全仓只有 golden 测试调用（ptilo_settings_dialogs_golden_test.dart:416），没有生产调用方 | `rust_core` | Prime 标签 JSON 解析落 Rust，弹窗改为读 settings 真源，不再用硬编码常量 |
| GAP-DET-007 | P2 | 部分 | open | 详情与媒体 | 空间手势：残余命中测试、紧凑屏对称吸附、下拉锁翻折、底栏左滑开查看器、悬停预览 / 见场景 | `vc/SpatialAdaptiveEngineTest.kt` L14、L69、L95（flipFold，已有）、L219、L250 | 有 `mp/ptilo_detail_spatial_engine.dart`：flipFold 轴锁（:17、:50-51、:82-89），调用处 `mp/ptilo_detail_illust_modes.dart:147`，用例 `flutter/modules/module_ptilo/test/ptilo_detail_gestures_test.dart:63`。符号搜索 `residualHit`、`hoverPeek` 没有命中（输出受 `head -20` 限制，可能被截断）。底栏左滑开查看器、紧凑屏对称吸附未检到 | `module_ptilo` | 先不截断重跑 rg 确认。缺的部分放进 `mp/ptilo_detail_spatial_engine.dart` 或包内。测试：UI 对应 L14、L69、L219、L250 各一条，L95 沿用现有用例 |
| GAP-DET-017 | P2 | 部分 | open | 详情与媒体 | 动图元数据解析、帧调度、GIF 时序量化 / 见场景 | `UgoiraFrameSchedulerTest.kt` L9、L19、L66、L97；`PixivUgoiraMetadataLoaderTest.kt` L15、L45 | Rust 有帧提取、带 `delays_ms` 的 GIF 编码（`rs/ugoira.rs:53-59,91`）、`map_ugoira_metadata`（`rs/mapper.rs:307`）、路由 `rs/service.rs:397-403`。没检到：按累计延时二分查帧（L19）、步进与进度（L66）、GIF 时序量化（L97）、原图 zip 回退（L45）。rg `frame_scheduler`、`quantiz` 只命中无关的手势量化 | `rust_core` | 层：帧调度器落 Rust core，放在 `ugoira.rs` 旁，用例 1:1 迁移。桥接暴露调度结果。测试：Rust 4 个调度用例加 2 个元数据用例；桥接往返 |
| GAP-DISC-007 | P2 | 部分 | open | 发现推荐与关注 | 发现货架模块集合 / 打开发现页 | 9 个模块：HERO_ENTRY、PIXIVISION、PRIME_TAGS、LATEST、RECENT_HOT、SITE_RECOMMEND、CATEGORIES、SHAFT_RANKS、PLAZA | 只有 5 个（hot_tags、hottest、monthly、latest、pixivision） | `module_ptilo` | 先确认 HERO_ENTRY/CATEGORIES/SHAFT_RANKS/PLAZA 是否另有入口，再补模块，键名对齐原版 entries.name |
| GAP-DISC-009 | P2 | 部分 | open | 发现推荐与关注 | 切换账号后货架状态清理 / 切号 | PtiloDiscoverShelfLifecycleTest.kt:29-49,51-74：切 tab 保留状态，切账号清空并取消旧请求 | 切 tab 靠 VenireRetainedTabSwitcher 保留状态（ptilo_interactive_workspace.dart:290-293）。切账号没有取消令牌也没有请求代号：module_ptilo 搜 cancelToken、requestGeneration、abortController 零命中，_loadDiscoverShelves（ptilo_workspace_controller.dart:314）的 Future.wait 结果直接写 controller 字段，旧响应会覆盖新账号的货架。本地子频道态（ptilo_discover_view.dart:81,95）切号时也不清 | `module_ptilo` | 给 _loadDiscoverShelves 加请求代号或取消令牌，切号时丢弃过期响应；切号清空发现货架与本地子频道态 |
| GAP-DISC-010 | P2 | 部分 | open | 发现推荐与关注 | 发现/关注页文案 / 切换语言 | 全部走 i18n | 「编辑模块排序」「模块排序模式…」「重置默认」「完成」「推荐画师」「留存 · 稍后」硬编码中文 | `module_ptilo` | 走 t.ptilo.* 并补 zh_CN、en_US（AGENTS §5） |
| GAP-ME-001 | P2 | 部分 | open | 我的与个人库 | 我的顶栏订阅按钮 / 点按 | 基线为 Venire 历史 9601a2d^ 的 me_header_subscription_btn；CMP PtiloMePage.kt 未证实有顶栏订阅入口 | 按钮消失，搜索/设置仍可进 | `module_ptilo` | 对照 CMP 决定是否恢复 me_header_subscription_btn |
| GAP-ME-008 | P2 | 部分 | open | 我的与个人库 | 本地合集池 / 排名、跨源去重、多标签索引 | 字符串原生 id、倒排索引、分数增长排名、跨源 md5 去重 | 有 score、md5 字段与 score DESC 查询，无增长排名与跨源去重，倒排索引未读 | `rust_core` | Rust 补增长排名与跨源去重并经桥接暴露 |
| GAP-ME-009 | P2 | 部分 | open | 我的与个人库 | 我的页文案 / 切换语言 | 走 i18n | 「我的工作台」「定制布局」硬编码中文 | `module_ptilo` | 走 t.ptilo.* 并补 zh_CN、en_US |
| GAP-ME-012 | P2 | 部分 | open | 我的与个人库 | 书签切换 / 点书签 | 乐观切换、服务端播种、无覆盖回退 DTO 值 | 有乐观切换，无播种与 DTO 回退，失败回滚未见 | `module_ptilo` | 播种与回退收敛到同一读取函数，失败回滚 |
| GAP-NAV-002 | P2 | 部分 | fixed | 导航与输入 | 左侧主导航栏宽度 / 展开 | 桌面展开 220dp | 228 | `module_ptilo` | 常量对齐 220 |
| GAP-NAV-005 | P2 | 部分 | open | 导航与输入 | 多源统一搜索的并发检索与合并排序 / 搜索 | UnifiedMultiSourceSearchEngine（infrastructure/booru-network）并发检索各源并合并排序 | Rust 侧有跨源分类与过滤翻译，但没有并发检索与合并排序。合并去重与故障隔离的具体缺口见 GAP-SRCH-014 | `rust_core` | 并发检索与合并排序落 Rust core；故障隔离与去重规则见 GAP-SRCH-014 |
| GAP-NET-007 | P2 | 部分 | open | 网络与诊断 | 网络设置测试锚点 / 测试 | Rust + 桥接 + UI 三层 | 网络页测试走 Loopback 并断言下划线键;Rust 只有 1 个 network_diag 辅助单测;原版 18 个网络测试类基本没有对应 | `rust_core` | 按 GAP-NET-001 到 006 各补一条三层锚点 |
| GAP-READ-002 | P2 | 部分 | open | 阅读与小说 | 滚轮惯性翻页 / 见场景 | `ComicReaderStoreAndModeTest.kt` L95（惯性爆发吸收为一次翻页）、L114（单格响应与快速反向） | Rust 有 `rs/reader_and_mute.rs:67` `step_wheel_inertia` 与 :170 路由 `reader.wheel.step`，Rust 测试 `rs/lib.rs:407-414`（转一格、惯性吸收、快速反向回退）。桥接有 `bj/ptilo_core_client_rust_ext.dart:29-34` `stepReaderWheelInertia`。但 rg `stepReaderWheelInertia` 在 flutter 与 bridges 里只有定义，没有调用方。`flutter/modules/module_rossi/lib` 与 `venire_reader_host.dart` 里 rg `wheel`、`PointerSignal` 零命中。Rossi 应用是否自带滚轮逻辑没搜 | `module_ptilo` | 层：Rust 与桥接已就绪，缺 UI 接线。先确认 Rossi 宿主是否已有自己的滚轮实现，再决定接入点，避免两套。测试：UI 滚轮事件序列断言翻页数 |
| GAP-READ-008 | P2 | 部分 | open | 阅读与小说 | 小说全文搜索、正则、书签偏移 / 见场景 | `ReaderDocumentTest.kt` L10、L26、L37、L45 | Fushi 有书签条目（`fu/fushi_novel_reader_panels.dart:19`）并解析 Pixiv 标记。Ptilo 自带小说阅读器没有搜索、书签、正则（`mp/ptilo_novel_reader_view.dart` rg `search`、`bookmark`、`RegExp` 无命中）。Fushi 的全文搜索、正则（非法正则报错且保留字面搜索）、标记剥离后偏移是否保持、图片标记偏移与进度分数，均未读 | `rust_core` | 层：文档模型（偏移、搜索、章节、图片标记）是框架无关逻辑，按本仓惯例落 core。先读 Fushi 现有实现，能复用就把这 4 个用例补到 Fushi 测试里。测试：Rust 或 Dart 单测 4 条；UI 搜索高亮与跳转 |
| GAP-REV-009 | P2 | 部分 | open | 回顾 | 堆叠回顾引擎与手机布局 / 甩动、滚动 | StackReviewEngineTest.kt:25-178 几何与状态机用例；QuickReviewLayoutTest.kt:33-159 紧凑顶栏随滚动收起 | stack_geometry_check.dart:17-94 确有 4 组测试，覆盖橡皮筋、阈值裁决、露边级数、24dp 圆角，但文件名不是 _test.dart，默认不被测试运行器收集。几何实现见 stack_review_geometry.dart:88-169,200-343，缺 computeMetrics 公式与状态机用例，Dart 侧也没见 StackReviewState 状态机实现。生产 stack 模式下顶栏恒显示，滚动收起只在非 stack 分支（ptilo_quick_review_page.dart:75,202-215,253-260），而 useStackMode 恒为 true（ptilo_workspace_controller.dart:75-77） | `package:venire_quick_review` | stack_geometry_check.dart 改名成 _test.dart 让测试可达；补 computeMetrics 公式与 StackReviewState 状态机用例；stack 模式下也要实现顶栏随滚动收起（当前 useStackMode 恒 true，非 stack 分支等于死代码） |
| GAP-SET-008 | P2 | 部分 | open | 设置 | 设置三层测试锚点不足 / 测试 | Rust 核心 + 桥接 + UI 三层 | Rust 只有 1 个 settings 往返单测(lib.rs:228);Dart 测试用 Loopback 替身;真 Kotlin 守护进程用例需 VENIRE_PTILO_TEST_DAEMON,默认 skip,且不是 Rust 后端;schema 完整性测试期望不少于 376,而按 key 字面量只数到 375(口径可能不同,待跑) | `rust_core` | 补 Rust 侧设置往返与分组测试;桥接测试走 FRB 真通道;UI 测试保留 Loopback |
| GAP-SRCH-015 | P2 | 部分 | open | 搜索与榜单 | 筛选摘要 chips 与逐项重置 /  | PtiloSearchFilterSummary.kt:18,37,54,67,98,114 共 5 处：14 维枚举、单维清空、单维激活判断、单维摘要文案、按维度可点击 chips | PtiloActiveFilterChipsBar 已存在（ptilo_search_board_widgets.dart:271-314），但只有 3 个标签（:285-289：隐藏 AI、全年龄、按热度降序），点击只开筛选面板（:309 的 onPressed: onOpenFilter）。ptilo_booru_and_filter_dialogs.dart:678-685 只有全局重置本地镜像过滤。module_ptilo 搜 FilterDimension、clearFilterDimension 零命中，没有逐维重置，也没有维度级操作 | `module_ptilo` | 补 14 维筛选枚举、逐维摘要文案与逐维清空；chips 改为按维度可点击，触发维度级操作而不是只开面板 |
| GAP-SYNC-005 | P2 | 部分 | open | 同步与备份 | 同步测试只测替身 / 测试 | Rust + 桥接 + UI 三层 | 同步页测试走 LoopbackPtiloTransport 的固定文案;Rust 侧没有同步单测 | `rust_core` | Rust 补同步合并单测;桥接用 FRB 真通道;UI 用 Loopback 只验交互 |
| GAP-TAG-011 | P2 | 部分 | open | 标签与屏蔽 | 搜索栏标签输入 chips /  | PtiloSearchTagInput.kt:47-77,85,140：分词、去重、chip 删除、draft 状态机 | 分词与去重已有（ptilo_search_smart_router.dart:259-268 chipsFromSearchQuery 按 \s+ 切分加 seen 去重；:270-277 commitDraftIntoChips 去重追加）；chip 删除已有（ptilo_search_view.dart:212,245-250,553-558；ptilo_search_bar_and_controls.dart:117,268-276 的 InputChip onDeleted）。粘贴没有专门分支，靠 TextField onChanged 写整串再按空格重切 chip 间接成立，也没有原版的 draft 状态机。纯函数在 Dart 模块层，不在 Rust | `module_ptilo` | 补粘贴专门分支与 draft 状态机；分词去重纯函数可迁 Rust |
| GAP-WS-005 | P2 | 部分 | open | 工作区与气泡 | 推荐画师取数与历史持久化 / 发现 | RecommendedArtistsUseCases 先调 getRecommendedUsers() 取一页，再调 recommendationHistory.saveArtistPage(accountId, batchId, cursor, items, nextCursor) 存成推荐历史批次，并把返回 id 写进 recommendationBatchId；途中切账号则该页不写入历史；写入失败只在结果上附带 persistenceWarning，列表照常返回 | 只有设置项（ptilo_settings_schema_part_d.dart:97-100）和弹窗（ptilo_settings_feature_dialog_parts.dart:752），没有 Store、取数和历史持久化。recommendedArtistsFeedLayout 与 refreshRecommendedArtistsOnFollowingEnter 两个键在 Dart 侧没找到。recommendationHistory 是仓库接口，背后具体哪张表未读到实现 | `rust_core` | 取数与推荐历史批次落 Rust；切账号在途页丢弃、写入失败只带 warning 不阻断列表。补 recommendedArtistsFeedLayout 与 refreshRecommendedArtistsOnFollowingEnter 两个键 |
| GAP-SRCH-014 | P2 | 待证 | open | 搜索与榜单 | 多源统一搜索的合并去重与故障隔离 /  | `UnifiedMultiSourceSearchEngine.kt:29,321,338` | 有 booru 搜索与标签映射 RPC `bj/ptilo_core_client.dart:469`,`bj/ptilo_core_client_rust_ext.dart:283`；search_view 有 all_prisma 项 `:592`；合并去重与故障隔离未核 | `bridges + module_ptilo` | 读 external_sources_mixin 与 all_prisma，核对合并去重、故障隔离 |
| GAP-TAG-007 | P2 | 待证 | open | 标签与屏蔽 | 收藏库标签筛选与卡片 /  | `oa/PtiloTagCollection.kt:65,72,132,215`(多选标签集合) | `mp/ptilo_library_and_following_views.dart:155,224,264` | `module_ptilo` | 初判部分；收藏库标签区、标签工作台、收藏标签小组件逐个读源码，确认与原版一致后再决定是否加菜单 |
| GAP-NET-004 | P3 | 接错 | open | 网络与诊断 | 网络模式枚举到后端的映射 / 连接方式抽屉 | DirectConnectTransportTest.kt:71-94：QUIC = 原生 QUIC、AUTO = 自适应；PixivDirectClientHelloTest.kt:24-47 验证 ECH 与 ClientHello 行为 | 选 QUIC 实际走 jvmConscryptFallback（ptilo_network_mode_settings.dart:149-156），没有 HTTP/3；AUTO 写死 rhttpSniBypass。DirectTransportMode 枚举（direct_transport_policy.dart:4-23）只有 rhttpEch、rhttpSniBypass、systemDirect、jvmConscryptFallback 四个成员，没有 QUIC。jvmConscryptFallback 在 pixez_direct_adapter.dart:185-196 只是代理通道，无代理时返回 null。venire_network_direct 与 module_ptilo 的 pubspec.yaml 都没有 rhttp 依赖（只在 description 里提到）。test/direct_network_policy_test.dart:32-49 只断言布尔值。全 flutter/bridges 搜 http3、quic、conscrypt 只有注释命中。UI 上选的模式和实际传输不一致，ECH 与 ClientHello 无实现也无验证 | `package:venire_network_direct` | QUIC 与 AUTO 当前是错标：要么补真实 QUIC / 自适应实现，要么在 UI 明示不支持并去掉这两个模式。ECH 与 ClientHello 需实测后再定映射；rhttp 依赖缺失也要一并核 |
| GAP-DET-009 | P3 | 缺失 | open | 详情与媒体 | 紧凑检视器：短横屏、超高图回收留白带、短侧栏紧凑行、评论预览兜底 / 见场景 | PtiloCompactIllustInspectorTest.kt L9/15/21/27/37/47/57/67/75/84 共 10 条 | 只有画幅分支（横/竖/超宽，ptilo_detail_illust_modes.dart:639-666,723,826,890）和评论预告兜底（ptilo_detail_bento_sections.dart:310-340）算部分覆盖。4 条留白带回收、短侧栏紧凑行、filmstrip 列数与下限求解器都没有实现。computeMainMediaSafeBounds 在 module_ptilo 零命中，留白带判断没有复用包内能力 | `module_ptilo` | 补 4 条留白带回收、短侧栏紧凑行、filmstrip 列数与下限求解；留白带判断复用包内 computeMainMediaSafeBounds |
| GAP-DET-012 | P3 | 缺失 | open | 详情与媒体 | 图片查看器翻页控件（首尾禁用、每个动作一个箭头方向） / 见场景 | PtiloImageViewerControlsTest.kt:21；PtiloImageViewerControls.kt:63-115 | module_ptilo、module_rossi、rossi_standalone、venire_shell_ui 全仓搜 viewer_prev_page、viewer_next_page 零命中，没有翻页箭头按钮，首尾禁用与每动作一个箭头方向都没有对应实现。mp 的 ptilo_manga_reader_view.dart 只有页码与滑杆（:92-107,132,251-287），rightToLeft 只作用于 PageView.reverse（:66）。查看器本体移交 Rossi ComicReadPage（module_rossi.dart:119-146，经 venire_reader_host.dart:188）。vendor/rossi 内 ComicReadPage 的翻页控件源码未逐行读完 | `module_rossi` | 先读完 vendor/rossi 的 ComicReadPage 翻页控件确认现状；在共享阅读器里补首末页禁用与每动作一个箭头方向。属共享能力，不在 module_ptilo 重写 |
| GAP-DET-020 | P3 | 缺失 | open | 详情与媒体 | 搜索气泡详情布局继承、固定面板不遮挡搜索结果 / 见场景 | PtiloSearchDetailLayoutTest.kt:34（气泡继承实时默认，直到自己改过布局）、:66（固定左右面板不遮挡且可点击）；PtiloVisualAuditDetailModesTest.kt:87 | 搜索气泡分支直接返回 PtiloSearchView（ptilo_bubble_workspace_host.dart:68-77），只压栈 workId（onOpenDetail 走 bubbles.openLocalDetail），没有 detailSettings 或 updatePresentation 的继承通道，宿主每次新建即取默认值（ptilo_detail_live_host.dart:64-84、ptilo_detail_presentation.dart:284-314）。固定面板 PtiloDockedDetailRow 用 Row 加 Expanded 且宽度留 160dp，组件级不遮挡（bubble_controller.dart:591-605），但搜索气泡走不到该宿主 | `module_ptilo` | 布局默认值落设置真源；气泡宿主持有「是否已覆盖」标志，未覆盖时继承实时默认、改过后独立。搜索气泡需走到 PtiloDockedDetailRow 才能保证固定面板不遮挡 |
| GAP-ME-010 | P3 | 缺失 | open | 我的与个人库 | 编辑头部窄屏 / 宽 360 / 280 | PtiloWidgetGridHeaderLayoutTest.kt:36-49：宽 360 / 280 下完成与重置始终可见，最长标题能放下 | ptilo_me_page.dart:365-420 是纯 Row 加 Container、Text、Spacer 与两个按钮，没有 Flexible、Expanded 或 Wrap，标题是硬编码字面量且没有省略。完成与重置在 360 / 280 宽度下没有防挤出机制。现有测试 ptilo_me_and_settings_parity_test.dart:58 只测点击，没有窄屏溢出断言。溢出为代码推断，未实际渲染验证 | `module_ptilo` | 标题加 Flexible 与省略，按钮区可收缩；补 360 / 280 宽度的 widget 测试 |
| GAP-READ-004 | P3 | 缺失 | open | 阅读与小说 | 阅读会话与访问记录（缓存与离线刷新记访问、历史写失败不阻断打开、旧缓存带图刷新） / 见场景 | ReaderSessionTest.kt:41,68,90,114,135：缓存与离线刷新记访问、历史写失败不阻断打开、旧缓存带图刷新 | 三处 ReaderSessionDelegate（ptilo_novel_reader_view.dart:103-105、ptilo_novel_workspace_view.dart:110-112、ptilo_manga_reader_view.dart:100-102）与 handoff（ptilo_reader_handoff.dart:19-45）都只传 persistInHostHistory: false 加收藏、Keep、稍后再看、下载、画师、标签回调，没有历史或进度回调。能力合约的委托字段里也没有访问与进度回调（venire_contracts/lib/src/capability_request.dart:20-60）。桥接只有 history.list 与 history.clear（ptilo_core_client.dart:523-535），Rust 侧 history.add 有路由（local_extended.rs:361）但 mp 与 bridges 里没有 Dart 调用方；onProgressChanged 在 mp 零命中。记访问、写失败不阻断、旧缓存带图刷新三条语义都没落到 Dart | `module_ptilo + bridges` | ReaderSessionDelegate 补访问与进度回调；桥接补 history.add；缓存与离线打开也要记访问，历史写失败不阻断打开 |
| GAP-DET-005 | P3 | 部分 | open | 详情与媒体 | 响应式详情布局求解器是否被详情宿主使用 / 见场景 | PtiloDetailResponsiveLayoutTest.kt L9/23/36/49/63/81；SpatialAdaptiveEngineTest.kt:114,132 | computeDetailResponsivePlan 在 mp 有真实调用且 plan 被消费（ptilo_detail_and_workspace_views.dart:7 导入、:162 调用、:656 用 plan.sideMetaWidthDp、:829 用 plan.mode）。但调用方 PtiloBentoDetailView 只被测试引用（ptilo_image_pipeline_test.dart:630），实际宿主 ptilo_detail_live_host.dart:314 走 PtiloIllustInspectorPane，没接求解器。ptilo_detail_spatial_engine.dart（:21,56,116）与包内 spatial_adaptive_engine.dart（:33,150,177）不是重复实现：mp 侧是方向锁与吸附引擎，包内是几何布局，只有 snap 常量与 stage 枚举重叠 | `module_ptilo` | 把详情宿主从 PtiloIllustInspectorPane 切到消费 computeDetailResponsivePlan 的路径，或把求解器接进现有宿主。PtiloBentoDetailView 当前只有测试入口，需确认有没有生产入口 |
| GAP-ME-011 | P3 | 部分 | open | 我的与个人库 | 控制器初值 / 离线或后端失败 | 无演示数据 | keptIds = {120002}、mutedTags = ['R-18G'] 硬编码，mutedTags 失败时不被覆盖 | `module_ptilo` | 初值改空，演示数据只留在 ptiloOfflineFallbackCatalog |
| GAP-READ-010 | P3 | 部分 | open | 阅读与小说 | 小说推荐响应：首页拆分排行与推荐、排行缺失与空游标容忍 / 见场景 | NovelRecommendationResponseTest.kt:17,37：首页拆分排行与推荐、排行缺失与空游标容忍 | 空游标与缺 items 的容忍已实现（_unwrapPagedNovels 用 as String? 与 ?? const []，ptilo_core_client.dart:375-385,950-962）。但首屏 ranking_novels → rankingPreview 的拆分在 Rust 响应（service.rs:527-537 只有 items 与 nextCursor）和 Dart 解包里都不存在；全仓搜 ranking_novels、rankingPreview 零命中，而上游模型是有的（pixiv-shaft Models.kt:835）。getRecommendedNovels 只有定义没有调用方，首页榜单走的是另一条插画榜 getRankingFeed | `rust_core` | Rust 响应转发上游 ranking_novels 并拆出 rankingPreview；Dart 解包补对应字段。getRecommendedNovels 需接上调用方 |
| GAP-READ-012 | P3 | 部分 | open | 阅读与小说 | 阅读器布局网格、预览页先聚焦再打开、模式切换重建 / 见场景 | ReaderLayoutTest.kt L21/28/40/54/61/75/88/95 共 8 条；PtiloReaderTest.kt L29/57/82 | mp 的 fallback 阅读器有分页与长条模式切换并 setState 重建（ptilo_manga_reader_view.dart:11-17,63-66,128-157,195-210），但没有列数、宽高比或占位网格。Rossi 侧有条漫与横翻 LTR/RTL 及槽位公式（read_layout.dart:6-17,50-61）。原版 ReaderLayout.arrange 的目标列宽、宽高比偏置、竖版占位在两侧都没找到；Flutter 全仓没有 media_carousel_page 的两段式聚焦，swipePreview 只显示预览画面（read_image_widget.dart:370-400）。移交也不传预览与网格参数（ptilo_reader_handoff.dart:84-109）。L29 预览页先聚焦再打开仍缺，修复跟随 GAP-DET-003 | `rust_core + module_rossi` | ReaderLayout.arrange 的目标列宽、宽高比偏置与竖版占位落 Rust core，Rossi 宿主消费；补预览页先聚焦再打开（跟随 GAP-DET-003） |
| GAP-READ-013 | P3 | 部分 | open | 阅读与小说 | 漫画文字检测、擦除、重排与 OCR / 见场景 | MangaPipelineTest.kt:13,49；ComicTextDetectorRealInferenceTest.kt（MediaAI/mediaai-runtime-onnx）:15,61（原版 MediaAI 的 CTD 与 MangaOCR ONNX 推理） | 能力链路通：ocrTranslate 已在合约声明（app_module.dart:10）并在 module_rossi 注册（module_rossi.dart:50），Rossi 阅读器自带检测、擦字、重排、翻译与在线轨芯片（translated_page_builder.dart:104-135、ocr_translator.dart:6-7、online_translated_page_surface.dart:23-95、reader_online_translated_page_chip.dart:40-65）。但原版 MediaAI 的 CTD 与 MangaOCR ONNX 没有迁到 Rust core 或桥接（vendor/ptilo/rust、core/ptilo_rust、bridges 全无命中），mp 移交也不显式传 OCR 能力（OpenMediaRequest 无 OCR 字段，capability_request.dart:64-93），完全依赖内嵌完整 Rossi。属替代实现，不是原样承接 | `rust_core` | 产品范围决策：当前靠内嵌 Rossi 的 OCR 翻译替代原版 MediaAI ONNX。若要原样承接，CTD 与 MangaOCR 推理需落 Rust core 并经桥接暴露；否则在账本里记为「以 Rossi 能力替代」并明确 mp 移交时的能力传递 |
| GAP-SET-005 | P3 | 部分 | open | 设置 | UI 孤儿键(无 schema、无 CSV 字段) / 各设置页与弹窗 | SettingsKeyAccess.kt:13-55 是原版键白名单，原版字段都在 PtiloSettings 分组里 | 抽样 15 个「不在 schema」的键，只有 1 个在原版白名单：search.sort（ptilo_booru_and_filter_dialogs.dart:233,330，对应 SettingsKeyAccess.kt:37）。另 14 个不在：quickReview.batchSize/filterRead/layout/mediaType/source（ptilo_settings_panes_visual_reading.dart:581-589、ptilo_settings_pulse_qr_stage.dart:259-261）、mirrorFilter.sort/workType（ptilo_booru_and_filter_dialogs.dart:622-624）、search.aspect/workType/aiMode（同文件 :243-246）、reader.mode/rightToLeft（ptilo_settings_reader_stage.dart:37-38）、novelReader.fontSizeSp（同文件 :397）。另可举 download.concurrent（:28）、download.dir（:27）、ui.theme（:41）在白名单内。抽样未覆盖全量 PtiloSettings 分组（如 NovelReaderSettings.kt），「不在白名单」不等于原版无此字段 | `module_ptilo` | 先逐键回查原版 PtiloSettings 全量分组（含 NovelReaderSettings.kt）并入账本：原版有的补 schema 声明，原版没有的删除。抽样 14/15 疑为 Venire 自造，但需全量核完再删 |
| GAP-NAV-006 | P3 | 待证 | open | 导航与输入 | 标签分组（collection / bucket 命名未搜） / 标签 | 原版有标签分组能力 | 按 group 命名搜索零命中，判缺失；但没搜 collection、bucket 等命名，可能是换名实现 | `rust_core` | 取证步骤：rg collection / bucket / tagGroup / 标签分组 在 vendor/ptilo/rust 与 module_ptilo，确认是否换名实现 |
| GAP-DET-006 | P3 | 已有 | open | 详情与媒体 | 相关作品聚焦时弹性借宽与滞回防抖 / 见场景 | `vc/SpatialAdaptiveEngineTest.kt` L300、L334 | `mp/ptilo_detail_and_workspace_views.dart:73` `_relatedFocusBoosted`，:89-104 调 `resolveScrollBorrowTarget(currentlyBoosted: ...)` 后 setState。判定函数 `bd/detail_responsive_layout.dart:381-385` 注明 1:1 移植原版。引擎入参 `relatedFocusBoost` 在 `bd/spatial_adaptive_engine.dart:187-195`（clamp 0–1）。布尔值如何传给 boost 本轮没读到 | `module_ptilo` | 无需修复。落地前确认 `_relatedFocusBoosted` 到 `relatedFocusBoost` 的传参，并确认包内有对应 L300、L334 的 Dart 用例 |
| GAP-NAV-007 | P3 | 已有 | open | 导航与输入 | 返回导航与顶栏折叠的测试覆盖 / 返回/滚动 | 原版有返回导航与紧凑顶栏收起用例 | Venire 实现已存在（navigateBackInWorkspace:612、popOneLevel:653、dismissWorkspace:656），测试覆盖：bubble_stack_test.dart:5/33、ptilo_behavioral_parity_test.dart:540/617、mobile_bubble_placement_policy_test.dart:58（顶栏折叠）、ptilo_floating_navigation_test.dart:74/119/148/169（dock） | `package:venire_workspace_bubbles` | 无需修复，实现与测试均已存在 |
| GAP-WS-002 | P3 | 已有 | open | 工作区与气泡 | 桌面/平板侧栏气泡 / 选择/关闭/溢出 | 上限 3，头像/带名，余数 | 已实现 | `package:venire_workspace_bubbles` | 不重做；补摆位组合测试 |
| GAP-WS-003 | P3 | 已有 | open | 工作区与气泡 | 气泡 LRU 休眠上限与可见数常量 / 工作区 | 原版有气泡活跃上限与可见数限制 | WorkspaceBubbleController（bubble_controller.dart:167）已有 maxVisibleExpanded=5（:194）、maxVisibleCollapsed=2（:195）、lruActiveLimit=6（:196）；liveWorkspaceCount（:751）、estimatedRetainedCacheBytes（:753）为公开成员；763 行后全是私有方法，公开成员清单完整。文件共 824 行 | `package:venire_workspace_bubbles` | 无需修复，常量与公开成员均已存在 |

## 证据与测试锚点

### GAP-DISC-001 信息流作品卡菜单
- 原版：`PtiloSceneContextMenu.kt:245`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_feed_cards.dart:413`
- 复用：ptilo_detail_bento_cards.dart:619 的 keep 回调
- 锚点：Rust keep 写入 · 桥接 keep RPC 命中 · UI 菜单留存→状态改变且不开详情
- 更新：2026-12-06（_seed_readme.json）

### GAP-NAV-001 左侧主导航栏
- 原版：`PtiloSidebarCommon.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_interactive_workspace.dart:249`
- 复用：ptilo_navigation_shell.dart 已有手势识别
- 锚点：Rust — · 桥接 — · UI 长按/右键→定制页出现且侧栏样式不变
- 更新：2026-12-06（_seed_readme.json）

### GAP-NET-001 直连 / 安全 DNS / 图床模式键名
- 原版：`vendor/ptilo/infrastructure/config/src/commonMain/kotlin/org/ptilo/infrastructure/config/SettingsKeyAccess.kt:16`, `vendor/ptilo/infrastructure/config/src/commonMain/kotlin/org/ptilo/infrastructure/config/SettingsKeyAccess.kt:18`, `vendor/ptilo/infrastructure/pixiv-network/src/jvmTest/kotlin/org/ptilo/infrastructure/network/DoHDnsResolverSettingsTest.kt:18`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_network_settings_pane.dart:134`, `flutter/modules/module_ptilo/lib/src/ptilo_network_settings_pane.dart:282`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_schema_part_d.dart:607`, `flutter/modules/module_ptilo/test/ptilo_network_settings_parity_test.dart:85`
- 复用：PtiloNetworkSettingsPane 现有控件
- 锚点：Rust 键约定单测 · 桥接 settings.set 用 schema 键往返 · UI 点直连 → 断言 schema 键被写;测试不再断言下划线键
- 更新：2026-12-06（settings_sync_network.json）

### GAP-NET-002 按目标的传输策略(App API / OAuth / Web / Image)
- 原版：`vendor/ptilo/infrastructure/config/src/commonMain/kotlin/org/ptilo/infrastructure/config/PixivNetworkSettingsCompat.kt:35`, `vendor/ptilo/core/domain/src/commonTest/kotlin/org/ptilo/core/domain/PixivNetworkPolicyTest.kt:10`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_network_mode_settings.dart:123`, `flutter/modules/module_ptilo/lib/src/ptilo_network_mode_settings.dart:130`, `flutter/modules/module_ptilo/lib/src/ptilo_network_mode_settings.dart:141`, `flutter/modules/module_ptilo/lib/src/ptilo_network_mode_settings.dart:145`
- 复用：PtiloNetworkModeSection
- 锚点：Rust 默认值互相独立 · 桥接 settings.set 逐目标往返 · UI 改 App API 后其余三目标不变
- 更新：2026-12-06（settings_sync_network.json）

### GAP-NET-005 网络诊断
- 原版：`vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/di/RustStorageRepositoriesExt.kt:530`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_store.dart:376`, `flutter/modules/module_ptilo/lib/src/ptilo_network_settings_pane.dart:722`, `flutter/modules/module_ptilo/lib/src/ptilo_direct_test_pane.dart:160`, `vendor/ptilo/rust/crates/ptilo-engine/src/parity_and_domain.rs:20`, `vendor/ptilo/rust/crates/ptilo-engine/src/service.rs:788`
- 复用：PtiloNetworkSettingsPane
- 锚点：Rust network.diagnose 结果结构 · 桥接 FRB 调用往返 · UI 点诊断 → 展示四维结果
- 更新：2026-12-06（settings_sync_network.json）

### GAP-SET-002 settings.export 扁平 KV 与 Dart 嵌套回读
- 原版：`vendor/ptilo/core/application/src/commonMain/kotlin/org/ptilo/core/application/DownloadAndSettingsUseCases.kt:689`, `vendor/ptilo/infrastructure/config/src/commonMain/kotlin/org/ptilo/infrastructure/config/SettingsKeyAccess.kt:13`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_store.dart:201`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_store.dart:237`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_store.dart:258`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:578`, `bridges/ptilo_jvm/lib/src/ptilo_backend_router.dart:17`
- 复用：PtiloSettingsStore(保留对外 API)
- 锚点：Rust 导出 → 重启 → 读回全部 schema 键 · 桥接 settings.set 后换新进程再 settings.get / export · UI 改值 → 重建 store → 控件值保持
- 更新：2026-12-06（settings_sync_network.json）

### GAP-SET-003 我的页小组件布局 / setValue 失败兜底
- 原版：`vendor/ptilo/infrastructure/config/src/commonMain/kotlin/org/ptilo/infrastructure/config/ShaftSettingsCompat.kt:828`, `vendor/ptilo/infrastructure/config/src/jvmTest/kotlin/org/ptilo/infrastructure/config/WidgetBoardSettingsCodecTest.kt:13`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_store.dart:274`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_store.dart:290`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_store.dart:343`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:294`
- 复用：venire_widget_board
- 锚点：Rust 小组件布局往返 · 桥接 widget 写入 → 换进程读回 · UI 拖动 → 重启 → 布局保持
- 更新：2026-12-06（settings_sync_network.json）

### GAP-SET-004 UI 键与 schema 键双轨(非网络部分)
- 原版：`vendor/ptilo/infrastructure/config/src/commonMain/kotlin/org/ptilo/infrastructure/config/SettingsKeyAccess.kt:13`, `vendor/ptilo/infrastructure/config/src/jvmTest/kotlin/org/ptilo/infrastructure/config/ShaftSettingsCompatTest.kt:106`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_visual_theme.dart`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_extra_dialog_parts.dart`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_schema_part_d.dart`
- 复用：PtiloSchemaSettingsSection
- 锚点：Rust Rust 不动;键约定单测 · 桥接 settings.set 命中 schema 键 · UI 改控件 → 断言写入键 = schema 键;通用渲染器与专用控件联动
- 更新：2026-12-06（settings_sync_network.json）

### GAP-SYNC-001 sync.now 路由与三路合并名不符实
- 原版：`vendor/ptilo/infrastructure/sync/src/jvmTest/kotlin/org/ptilo/infrastructure/sync/ReadingCloudSyncTest.kt:22`, `vendor/ptilo/infrastructure/sync/src/jvmTest/kotlin/org/ptilo/infrastructure/sync/PresetCollectionSyncAndCompressionTest.kt:29`, `core_jvm/ptilo_bridge/src/shared/kotlin/org/venire/ptilo/bridge/PtiloBridgeDispatcher.kt:506`
- Venire：`bridges/ptilo_jvm/lib/src/ptilo_backend_router.dart:17`, `vendor/ptilo/rust/crates/ptilo-engine/src/service.rs:207`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_store.rs:190`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_sync_actions.dart:25`, `bridges/ptilo_jvm/lib/src/ptilo_core_transport.dart:649`, `bridges/ptilo_jvm/lib/src/ptilo_core_transport.dart:658`
- 复用：—
- 锚点：Rust 合并 / 冲突 / 防重放 / 压缩 对应原版 L22-L63 用例 · 桥接 sync.now 经 FRB 命中 Rust 合并(不是回退) · UI 点立即同步,断言增量摘要而非固定文案
- 更新：2026-12-06（settings_sync_network.json）

### GAP-SYNC-003 同步配置开关存了不生效
- 原版：`vendor/ptilo/infrastructure/sync/src/jvmTest/kotlin/org/ptilo/infrastructure/sync/WidgetBoardSyncTest.kt:109`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:435`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:693`, `flutter/modules/module_ptilo/lib/src/ptilo_sync_settings_pane.dart:186`
- 复用：—
- 锚点：Rust 开关隔离、间隔 clamp(15-360) · 桥接 配置往返 · UI 改开关 → 导出内容变化
- 更新：2026-12-06（settings_sync_network.json）

### GAP-TAG-004 标签菜单→搜索
- 原版：`PtiloSpecialPanelRoutingTest.kt:165`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_detail_live_host.dart`
- 复用：venire_workspace_bubbles
- 锚点：Rust — · 桥接 — · UI 菜单搜索→浮动气泡；直点→按设置
- 更新：2026-12-06（_seed_readme.json）

### GAP-REV-001 快速回顾持久化
- 原版：`QuickReviewStoreTest.kt L28, L40, L96, L121, L157, L166`
- Venire：`flutter/packages/venire_quick_review/lib/src/quick_review_models.dart:206`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:60`
- 复用：local_store.rs 路由表
- 锚点：Rust 迁移 StoreTest 各用例 · 桥接 保存后重开读回 · UI 重启回到同一批次同一位置
- 更新：2026-12-06（回顾.json）

### GAP-REV-002 快速回顾账号隔离
- 原版：`QuickReviewStoreTest.kt L76`, `RecallEngineTest.kt L235, L262`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:862-869`
- 复用：—
- 锚点：Rust L76/L235/L262 · 桥接 切号往返 · UI 切号后批次不串
- 更新：2026-12-06（回顾.json）

### GAP-TAG-001 详情 Bento 标签
- 原版：`PtiloTagMenuClickable.kt`, `PtiloTagMultiSelectTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_detail_bento_sections.dart:29`
- 复用：PtiloSceneContextMenuRegion（泛化到标签）
- 锚点：Rust 标签收藏/屏蔽用例 · 桥接 tag 操作 RPC 命中 · UI 五种输入各一条；多选切换
- 更新：2026-12-06（_seed_readme.json）

### GAP-TAG-002 信息流卡片覆层标签
- 原版：`PtiloTagMenuClickable.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_feed_cards.dart:442`
- 复用：同 GAP-TAG-001 标签菜单
- 锚点：Rust — · 桥接 — · UI 长按标签只出标签菜单
- 更新：2026-12-06（_seed_readme.json）

### GAP-TAG-005 详情球冠（spherical cap）标签
- 原版：`同 E1`
- Venire：``mp/ptilo_detail_spherical_cap.dart:489`(PtiloCosmicPill onTap),`:32,52,102``
- 复用：—
- 锚点：Rust 同 TAG-001 · 桥接 同 TAG-001 · UI 五种输入各一条
- 更新：2026-12-06（标签与屏蔽.json）

### GAP-TAG-006 详情 Bento 标签（插画）
- 原版：``oa/PtiloIllustInspectorParts.kt:376`(ptiloTagMenuClickable),`:447`(PtiloTagActionMenu)；`oj/PtiloTagMenuClickable.jvm.kt:34-60``
- Venire：``mp/ptilo_detail_bento_sections.dart:32`(多选 pill 无回调),`:51`(onTap→onTapTag)；`mp/ptilo_detail_live_host.dart:272,323``
- 复用：—
- 锚点：Rust — · 桥接 — · UI 胶囊三态+菜单触发的 widget 测试
- 更新：2026-12-06（标签与屏蔽.json）

### GAP-SRCH-005 12 维榜单
- 原版：``oc/PtiloDiscoverPage.kt:58-90`(14 插画+5 漫画)`
- Venire：``mp/ptilo_workspace_models.dart:18-36`；Rust `vr/ptilo-domain/src/models.rs:43`；视图注释称 12 维 `mp/ptilo_ranking_and_search_views.dart:12``
- 复用：—
- 锚点：Rust `twelve_ranking_dimensions_cover_all_shaft_modes`(lib.rs:85) 扩展 · 桥接 getRankingFeed 各 mode 往返 · UI 每个维度一次加载；R-18 开关联动 `forCategory(includeR18)`
- 更新：2026-12-06（搜索与榜单.json）

### GAP-WS-001 手机气泡摆位
- 原版：`PtiloWorkspacePlacement.kt`, `PtiloTopBarWorkspaceBubbleTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_interactive_workspace.dart:435`, `flutter/modules/module_ptilo/lib/src/ptilo_top_bar_policy.dart`
- 复用：ptilo_top_bar_policy.dart
- 锚点：Rust — · 桥接 — · UI 三位置×展开态矩阵、去重、避边
- 更新：2026-12-06（_seed_readme.json）

### GAP-DET-003 轮播相邻页
- 原版：`PtiloExpressiveMediaCarouselTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_feed_cards.dart:160`
- 复用：现有按页传递
- 锚点：Rust — · 桥接 — · UI 相邻页一点聚焦二点打开
- 更新：2026-12-06（_seed_readme.json）

### GAP-DET-013 弹幕垃圾过滤开关
- 原版：`vt/danmaku/PtiloDanmakuFeaturesTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:194`, `flutter/packages/venire_bento_detail/lib/src/danmaku_overlay.dart:53`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_and_workspace_views.dart:141-158`, `flutter/modules/module_ptilo/lib/src/ptilo_danmaku_overlay.dart:4`
- 复用：—
- 锚点：Rust Rust 垃圾判定与空文本判定 · 桥接 桥接往返 · UI UI 开关打开后垃圾条目不出现
- 更新：2026-12-06（detail_media.json）

### GAP-DET-015 无评论时的占位弹幕
- 原版：—
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_detail_and_workspace_views.dart:147-151`
- 复用：—
- 锚点：Rust — · 桥接 — · UI UI 无评论无标签时断言弹幕列表为空
- 更新：2026-12-06（detail_media.json）

### GAP-ME-002 统计概览
- 原版：`StatisticsUseCasesTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_utility_views.dart:48`
- 复用：computeStatsOverviewRust
- 锚点：Rust 多源归因 · 桥接 FRB 实际命中 · UI 多源计数
- 更新：2026-12-06（_seed_readme.json）

### GAP-READ-001 默认阅读模式解析与模式切换
- 原版：`ComicReaderStoreAndModeTest.kt`, `PtiloReaderTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_reader_stage.dart:37`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_bento_visual_tiles.dart:387`, `flutter/modules/module_ptilo/lib/src/ptilo_manga_reader_view.dart:63`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_reader_stage.dart:40`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_visual_reading.dart:262,290`
- 复用：—
- 锚点：Rust Rust 或桥接默认解析 · 桥接 — · UI UI 未设置时设置页与阅读器模式一致，切换后重建
- 更新：2026-12-06（reader_novel.json）

### GAP-READ-006 合并工作室「按标题排序」按钮
- 原版：`NovelMergeSortEngineTest.kt`, `vendor/ptilo/rust/crates/ptilo-engine/src/lib.rs`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_novel_reader_view.dart:378`, `vendor/ptilo/rust/crates/ptilo-engine/src/novel_merge_engine.rs:109,214`
- 复用：—
- 锚点：Rust — · 桥接 桥接往返 · UI UI 点「按标题排序」后断言第2章在第10章前
- 更新：2026-12-06（reader_novel.json）

### GAP-READ-011 发现页媒体镜头「插画·漫画」
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/novelfeed/PtiloMediaLensPresentationTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_discover_view.dart:596-607`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:628`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_models.dart:163-165`
- 复用：—
- 锚点：Rust — · 桥接 — · UI UI 选「插画·漫画」后漫画仍可见；mediaLens 为 manga 时控件回显不为「全部」
- 更新：2026-12-06（reader_novel.json）

### GAP-REV-003 重置已读
- 原版：`QuickReviewResetTest.kt L18, L43, L72, L104, L143`, `QuickReviewBatchHistoryResetTest.kt L15, L55`
- Venire：`flutter/packages/venire_quick_review/lib/src/quick_review_models.dart:380-395`
- 复用：desktop_storage_ext.rs 的 feed_progress 墓碑实现
- 锚点：Rust ResetTest 各用例 · 桥接 墓碑往返 · UI 重置后撤销不可用，单批重置后上一批仍可回看
- 更新：2026-12-06（回顾.json）

### GAP-DET-002 悬浮详情栏/空选择占位/画师工作区
- 原版：`PtiloIllustInspectorPane.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_detail_presentation.dart`
- 复用：PtiloSidebarResizeHandle
- 锚点：Rust — · 桥接 — · UI 悬浮/空态/画师各一条拖宽用例
- 更新：2026-12-06（_seed_readme.json）

### GAP-DET-004 详情主媒体聚光（末端、底部、默认展开、边缘折叠、场景默认与覆盖、桌面手机隔离）
- 原版：`vendor/ptilo/shared/src/commonTest/kotlin/org/nsh07/pomodoro/ui/PtiloDetailMediaSpotlightTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_schema_part_a.dart:207`, `flutter/modules/module_ptilo/lib/src/ptilo_feed_cards.dart:821`, `flutter/modules/module_ptilo/lib/src/ptilo_discover_view.dart:269-285`
- 复用：—
- 锚点：Rust Rust 无 · 桥接 桥接 settings 往返 · UI UI 对应 8 个用例，另加重启后默认保持
- 更新：2026-12-06（detail_media.json）

### GAP-DET-016 动图播放控制条
- 原版：`UgoiraFrameSchedulerTest.kt`, `PixivUgoiraMetadataLoaderTest.kt`, `vt/ugoira/UgoiraSourceLoaderTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_context_menu_and_ugoira.dart:132`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_and_workspace_views.dart:268-274`, `vendor/ptilo/rust/crates/ptilo-engine/src/ugoira.rs`, `vendor/ptilo/rust/crates/ptilo-engine/src/service.rs:397`, `ptilo_content_models.dart:145`
- 复用：—
- 锚点：Rust Rust 解包与时间表 · 桥接 桥接往返 · UI UI 点播放后帧号推进、暂停停住
- 更新：2026-12-06（detail_media.json）

### GAP-DISC-002 信息流作品菜单项集合
- 原版：`PtiloSceneContextMenu.kt:215`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_context_menu_and_ugoira.dart:47`
- 复用：PtiloSceneContextMenuRegion
- 锚点：Rust — · 桥接 — · UI 每视图菜单项快照
- 更新：2026-12-06（_seed_readme.json）

### GAP-DISC-004 发现货架排序
- 原版：`PtiloDiscoverShelfModuleOrderTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_discover_view.dart:84`
- 复用：可排序列表现成组件
- 锚点：Rust 顺序持久化 · 桥接 settings.set · UI 移动→完成→重进顺序保持
- 更新：2026-12-06（_seed_readme.json）

### GAP-DISC-005 断点续刷
- 原版：`PtiloFeedProgressControllerTest.kt:82`, `PtiloFeedProgressResumeUiTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_visual_reading.dart:374`
- 复用：—
- 锚点：Rust 防抖/补页/锚点回退 · 桥接 FRB 异步 · UI 横幅与高亮
- 更新：2026-12-06（_seed_readme.json）

### GAP-ME-003 我的小组件编辑
- 原版：`PtiloWidgetTitleDragTest.kt L74, L92, L120, L133, L150`, `PtiloWidgetGrid.kt:484,490`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_me_page.dart:116-127,≈250-281`
- 复用：venire_widget_board WorkspaceBoardLayout / resizeCard
- 锚点：Rust packWidgetSlotsRust 重排 · 桥接 — · UI 拖动后顺序正确且保存 1 次，取消恢复
- 更新：2026-12-06（我的与个人库.json）

### GAP-ME-006 统计事件与会话
- 原版：`StatisticsUseCasesTest.kt L76, L161, L200`, `SqliteStatisticsRepositoryTest.kt L19`
- Venire：`bridges/ptilo_jvm/lib/src/ptilo_core_client_rust_ext.dart:413-428`
- 复用：—
- 锚点：Rust L19/L76/L161/L200 · 桥接 事件往返 · UI 切号后统计不串
- 更新：2026-12-06（我的与个人库.json）

### GAP-ME-007 书签/小说/关注镜像筛选
- 原版：`BookmarkMirrorStorageTest.kt L30, L127`
- Venire：`bridges/ptilo_jvm/lib/src/ptilo_core_client_rust_ext.dart:203-226`, `vendor/ptilo/rust/crates/ptilo-engine/src/bookmark_mirror.rs`
- 复用：PtiloLibTabPill
- 锚点：Rust L30/L127 · 桥接 query 往返 · UI 多标签筛选
- 更新：2026-12-06（我的与个人库.json）

### GAP-NAV-004 Flutter 侧手势宿主
- 原版：—
- Venire：—
- 复用：vendor/rossi 手势实现
- 锚点：Rust — · 桥接 宿主 → gesture.recognize 往返 · UI 手势触发页面动作的 widget 测试
- 更新：2026-12-06（导航与输入.json）

### GAP-NET-003 传输策略落地到传输层
- 原版：`vendor/ptilo/infrastructure/pixiv-network/src/jvmTest/kotlin/org/ptilo/infrastructure/network/PixivNetworkDispatcherTest.kt:19`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_network_mode_settings.dart:145`
- 复用：venire_network_direct
- 锚点：Rust 按目标独立应用 · 桥接 设置读回后传输配置一致 · UI 切换目标后各自生效
- 更新：2026-12-06（settings_sync_network.json）

### GAP-NET-006 代理地址校验
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloDirectTestPresentationTest.kt:22`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/service.rs:782`, `flutter/modules/module_ptilo/lib/src/ptilo_network_settings_pane.dart`
- 复用：现有设置输入控件
- 锚点：Rust URL 校验用例 · 桥接 validate_proxy 往返 · UI 输错 → 提示
- 更新：2026-12-06（settings_sync_network.json）

### GAP-READ-003 阅读进度、书签、账号隔离与同步
- 原版：`ReaderStoreTest.kt`, `ComicReaderStoreAndModeTest.kt`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/reader_and_mute.rs:170`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_store.rs:55`, `vendor/ptilo/rust/crates/ptilo-gesture/src/lib.rs:187`, `flutter/modules/module_ptilo/lib/src/ptilo_novel_reader_view.dart:62,76-77`, `flutter/modules/module_fushi/lib/src/fushi_novel_reader_panels.dart:19,241`, `flutter/modules/module_fushi/lib/src/fushi_novel_reader_preferences.dart:35,87`
- 复用：—
- 锚点：Rust Rust 迁移 L14、L43、L57 · 桥接 桥接账号隔离往返 · UI UI 重进恢复位置、切账号不串
- 更新：2026-12-06（reader_novel.json）

### GAP-READ-009 小说推荐历史批次（快照、冷恢复、刷新失败重试、账号与类型隔离、写失败告警）
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/novelfeed/NovelRecommendationHistoryTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_extra_pages_and_panes.dart:610-640`, `vendor/ptilo/rust/crates/ptilo-engine/src/pixiv_web_reads.rs`, `vendor/ptilo/rust/crates/ptilo-engine/src/service.rs`, `bridges/ptilo_jvm/lib/src/ptilo_core_client.dart:379`
- 复用：—
- 锚点：Rust Rust 迁移 7 个用例 · 桥接 桥接账号隔离 · UI UI 刷新失败显示重试、不回放旧批
- 更新：2026-12-06（reader_novel.json）

### GAP-REV-004 多设备同步
- 原版：`QuickReviewStoreTest.kt L313, L378, L406`
- Venire：—
- 复用：sync.*
- 锚点：Rust L313/L378/L406 · 桥接 合并往返 · UI —
- 更新：2026-12-06（回顾.json）

### GAP-REV-005 回顾取数
- 原版：`QuickReviewStoreTest.kt L181, L192, L212-L252`, `QuickReviewBatchSizeTest.kt L90`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_quick_review_page.dart:82,135,225`
- 复用：—
- 锚点：Rust 迁移上述用例 · 桥接 分页往返 · UI 重复 id 只占一个名额
- 更新：2026-12-06（回顾.json）

### GAP-REV-006 已读口径
- 原版：`QuickReviewReadFilterTest.kt L18, L31, L57`, `QuickReviewStoreTest.kt L275, L296`, `QuickReviewResetTest.kt L85, L128`
- Venire：`flutter/packages/venire_quick_review/lib/src/quick_review_models.dart`
- 复用：—
- 锚点：Rust L18/L31/L57/L246 · 桥接 — · UI 恢复到首个未见页
- 更新：2026-12-06（回顾.json）

### GAP-REV-007 回顾加载失败
- 原版：`QuickReviewRecoveryTest.kt L16-L54`, `QuickReviewEditRecoveryTest.kt L14-L30`
- Venire：`flutter/packages/venire_quick_review/lib/src/quick_review_models.dart`
- 复用：—
- 锚点：Rust 错误分类 · 桥接 错误往返 · UI 错误后可重试
- 更新：2026-12-06（回顾.json）

### GAP-SET-006 schema 字段无业务消费(假开关风险)
- 原版：`vendor/ptilo/infrastructure/config/src/jvmTest/kotlin/org/ptilo/infrastructure/config/SpecialPanelSettingsCompatTest.kt:14`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_visual_nav.dart:491`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_bento_home.dart:69`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_schema_part_d.dart:97`
- 复用：PtiloSchemaSettingsSection
- 锚点：Rust 每个字段的默认值与读取 · 桥接 settings.set → 业务调用行为变化 · UI 改值 → 对应页面行为变化
- 更新：2026-12-06（settings_sync_network.json）

### GAP-SET-007 设置导入导出与 Shaft 兼容往返
- 原版：`vendor/ptilo/infrastructure/config/src/jvmTest/kotlin/org/ptilo/infrastructure/config/ShaftSettingsCompatTest.kt:18`, `vendor/ptilo/infrastructure/config/src/jvmTest/kotlin/org/ptilo/infrastructure/config/GroupedSettingsCompatTest.kt:12`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:288`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:294`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_store.dart:303`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_store.dart:340`
- 复用：—
- 锚点：Rust L18 / L41 / L52 / L204 对应用例 · 桥接 settings.export → import 往返 · UI 备份页导出再导入,控件值一致
- 更新：2026-12-06（settings_sync_network.json）

### GAP-SRCH-001 多搜索气泡
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloSearchSessionsTest.kt:33`, `vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloSearchSessionsTest.kt:130`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:111`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:484`, `flutter/modules/module_ptilo/lib/src/ptilo_bubble_workspace_host.dart:70`
- 复用：—
- 锚点：Rust 三会话隔离 · 桥接 FRB 会话往返 · UI 两气泡分页互不影响
- 更新：2026-12-06（_seed_readme.json）

### GAP-SRCH-002 休眠释放与只恢复自身
- 原版：``oa/PtiloSearchSession.kt:296-304,306-318`；`PtiloSearchSessions.reconcile :343-355``
- Venire：``flutter/packages/venire_workspace_bubbles/lib/src/workspace_retention_policy.dart:87-159``
- 复用：—
- 锚点：Rust — · 桥接 — · UI 休眠释放、唤醒恢复；PtiloSearchSessionsTest.kt:129
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SRCH-009 预设检查器（快照/未读/重置/记忆上次）
- 原版：``PtiloLocalRankingPresetSelector.kt:60``
- Venire：`有文案与条带 `mp/ptilo_search_local_and_trending_widgets.dart:214-217`；设置键 `:137-141`；阻塞加载逻辑未见`
- 复用：—
- 锚点：Rust PresetChecker 17 例迁移 · 桥接 桥接保存/读取快照 · UI 选择器门闩；未读徽标
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SYNC-002 同步快照范围与 6 个包含开关
- 原版：`vendor/ptilo/infrastructure/sync/src/jvmTest/kotlin/org/ptilo/infrastructure/sync/WidgetBoardSyncTest.kt:109`, `vendor/ptilo/infrastructure/sync/src/jvmTest/kotlin/org/ptilo/infrastructure/sync/GestureCommandsSyncTest.kt:60`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:435`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:660`, `flutter/modules/module_ptilo/lib/src/ptilo_sync_settings_pane.dart:156`
- 复用：venire_design_system 设置列表与开关
- 锚点：Rust 各域快照 / 开关隔离 · 桥接 sync.config.save 往返 · UI 开关改动后快照内容变化
- 更新：2026-12-06（settings_sync_network.json）

### GAP-TAG-009 用户/作品屏蔽
- 原版：``PtiloMuteStore.kt:65-66,83,95``
- Venire：`控制器只有 mutedTags；模块内无 mutedUsers；桥接的用户集合只在 Dart 传输层内存里 `bj/ptilo_core_transport.dart:175,410``
- 复用：—
- 锚点：Rust 用户/作品屏蔽 CRUD · 桥接 桥接 mute 用户/作品方法 · UI 屏蔽用户后作品隐藏
- 更新：2026-12-06（标签与屏蔽.json）

### GAP-TAG-010 标签浏览器与官方标签区
- 原版：``oa/PtiloSearchOfficialTags.kt:30-52``
- Venire：`只有「热门标签」小组件 `mp/ptilo_search_local_and_trending_widgets.dart:14`；无官方分类区`
- 复用：—
- 锚点：Rust 分组/优先级/代表作 · 桥接 FRB 调用 · UI 360dp 选中不丢状态与位置
- 更新：2026-12-06（标签与屏蔽.json）

### GAP-WS-004 回顾会话与账号快照检查点
- 原版：`vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/quickreview/QuickReviewWorkspaceSession.kt:11`, `vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/workspace/ArtistWorkspaceState.kt:171`
- Venire：—
- 复用：—
- 锚点：Rust 检查点恢复与批次历史上限 · 桥接 账号快照往返 · UI 切账号后回顾工作区不串
- 更新：2026-12-06（_seed_readme.json）

### GAP-WS-006 通知中枢的认领与释放
- 原版：`vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/notification/PtiloNotificationCenter.kt:71`, `vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/notification/PtiloNotificationCenter.kt:76`, `vendor/ptilo/shared/src/commonTest/kotlin/org/nsh07/pomodoro/ui/PtiloPulseHubNotificationRoutingTest.kt:96`
- Venire：—
- 复用：—
- 锚点：Rust claim/release/isClaimed 与三道门 · 桥接 FRB 认领往返 · UI 重复弹窗被压掉
- 更新：2026-12-06（_seed_readme.json）

### GAP-DET-001 桌面详情固定侧栏握把
- 原版：`PtiloIllustSidebarFrame.kt:44`, `PtiloInspectorHost.kt:58`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_detail_live_host.dart`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_presentation.dart:250`
- 复用：PtiloSidebarResizeHandle
- 锚点：Rust settings 宽度字段往返 · 桥接 settings.set 命中 FRB · UI 拖动→松手→重建后宽度保持
- 更新：2026-12-06（_seed_readme.json）

### GAP-DISC-003 动态布局开关
- 原版：`PtiloFeedLayoutDestinationTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_following_view.dart:125`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:753`
- 复用：—
- 锚点：Rust 按目的地读写 · 桥接 settings 往返 · UI 切动态不影响发现
- 更新：2026-12-06（_seed_readme.json）

### GAP-ME-004 Keep 多源
- 原版：`MultiSourceKeepStorageTest.kt L16`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:125`, `bridges/ptilo_jvm/lib/src/ptilo_core_client.dart:594`, `vendor/ptilo/rust/crates/ptilo-storage/src/keep_repo.rs`
- 复用：—
- 锚点：Rust L16 · 桥接 toggleKeep 往返 · UI Booru 作品留存
- 更新：2026-12-06（我的与个人库.json）

### GAP-ME-005 个人库账号隔离
- 原版：`vendor/ptilo/infrastructure/storage/src/jvmTest/kotlin/org/ptilo/infrastructure/storage/SqliteBookmarkStateTest.kt:29`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/desktop_storage_ext.rs:31`, `vendor/ptilo/rust/crates/ptilo-engine/src/desktop_storage_ext.rs:275`, `vendor/ptilo/rust/crates/ptilo-storage/migrations/V014__room_v14_baseline.sql:8`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_store.rs:19`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:249`
- 复用：desktop_storage_ext.rs 的 clear_account
- 锚点：Rust 三表账号隔离 · 桥接 切号往返 · UI 切号后三个列表不串
- 更新：2026-12-06（我的与个人库.json）

### GAP-NAV-003 手势识别走 Rust FRB 的实际切流
- 原版：`vendor/ptilo/rust/crates/ptilo-gesture/src/lib.rs:81`, `vendor/ptilo/rust/crates/ptilo-gesture/src/lib.rs:135`, `vendor/ptilo/rust/crates/ptilo-gesture/src/lib.rs:157`
- Venire：`vendor/ptilo/rust/crates/ptilo-gesture/src/lib.rs:81`, `vendor/ptilo/rust/crates/ptilo-gesture/src/lib.rs:135`, `vendor/ptilo/rust/crates/ptilo-gesture/src/lib.rs:157`, `vendor/ptilo/migration/contracts/gesture/parity_cases.json`, `bridges/ptilo_jvm/lib/src/ptilo_daemon_locator.dart:70`
- 复用：ptilo-gesture
- 锚点：Rust 已有 15 条 parity 夹具 · 桥接 真 FRB 往返断言（不是 Kotlin 契约测试） · UI —
- 更新：2026-12-06（导航与输入.json）

### GAP-READ-005 小说合并工作室：排序模式、导出格式、建议书名与作者摘要
- 原版：`NovelMergeSortEngineTest.kt`, `MergedNovelExportTest.kt`, `MediaAndNovelExportTest.kt`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/novel_merge_engine.rs:92-128`, `vendor/ptilo/rust/crates/ptilo-engine/src/lib.rs`, `bridges/ptilo_jvm/lib/src/ptilo_core_client_rust_ext.dart:70-72`, `bridges/ptilo_jvm/lib/src/ptilo_core_client.dart:424-430`, `flutter/modules/module_ptilo/lib/src/ptilo_novel_reader_view.dart:285-425`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_schema_part_d.dart:527`
- 复用：—
- 锚点：Rust Rust 4 个排序用例加 epub 与 txt 导出 · 桥接 桥接 sortMode 往返 · UI UI 选模式后列表顺序变化
- 更新：2026-12-06（reader_novel.json）

### GAP-SET-001 dockTabOrder / dockHiddenTabs
- 原版：`vendor/ptilo/core/domain/src/commonMain/kotlin/org/ptilo/core/domain/NavigationSettings.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_dock_customization_dialog.dart:44`, `flutter/modules/module_ptilo/lib/src/ptilo_dock_customization_dialog.dart:69`, `flutter/modules/module_ptilo/lib/src/ptilo_dock_customization_dialog.dart:88`, `flutter/modules/module_ptilo/test/ptilo_gap_fixes_test.dart:263`
- 复用：—
- 锚点：Rust 默认值 · 桥接 settings 往返 · UI 隐藏/排序生效
- 更新：2026-12-06（_seed_readme.json）

### GAP-SRCH-004 分页游标（按会话、同游标防环、结果去重）
- 原版：``oa/PtiloSearchSession.kt:190-192,228,231`(distinctBy canonicalKey、cursor!=上一游标)`
- Venire：``mp/ptilo_workspace_controller.dart:471-472``
- 复用：—
- 锚点：Rust 去重纯函数 · 桥接 — · UI 重复页、同游标两个用例
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SRCH-006 Search V3 过滤字段贯通到请求
- 原版：``core/domain` ShaftSearchFilterV3.kt:75-105；`ShaftSearchFilterV3Test.kt:33-110``
- Venire：``bj/ptilo_core_client.dart:625-650`；`mp/ptilo_workspace_controller.dart:462-471`；`mp/ptilo_search_view.dart:580-586``
- 复用：—
- 锚点：Rust ShaftSearchFilterV3Test 6 例迁移 · 桥接 searchIllustrations 增字段往返 · UI 筛选面板应用后请求体包含新字段
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SRCH-007 Search V3 是否走 Rust FRB
- 原版：`vendor/ptilo/upstream/pixiv-shaft/app/src/main/java/ceui/lisa/repo/SearchIllustRepo.kt:135`, `vendor/ptilo/upstream/pixiv-shaft/app/src/main/java/ceui/lisa/repo/SearchIllustRepo.kt:176`
- Venire：`bridges/ptilo_jvm/lib/src/ptilo_daemon_locator.dart:71`, `bridges/ptilo_jvm/lib/src/ptilo_daemon_locator.dart:108`, `flutter/modules/module_ptilo/lib/src/ptilo_android_channel_transport.dart:145`, `vendor/ptilo/rust/bindings/ptilo-frb/src/api.rs:22`, `bridges/ptilo_jvm/lib/src/ptilo_core_client.dart:192`
- 复用：—
- 锚点：Rust ShaftIllustSearchTest 4 例 · 桥接 传输选择断言（实际命中 FRB） · UI —
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SRCH-008 按 provider 分存的搜索历史与置顶
- 原版：``SearchSettings.kt``
- Venire：`设置键已声明 `mp/ptilo_settings_schema_part_e.dart:67,87`；迁移默认值未核`
- 复用：—
- 锚点：Rust SearchProviderScope 与 Codec 例 · 桥接 settings 往返 · UI 可见性切换后历史列表变化
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SRCH-012 智能路由解析（Pixivision/标签/小说系列/外链）
- 原版：``PtiloSearchType.kt:121``
- Venire：`Rust search.parse_smart_route + Dart 兜底 `mp/ptilo_search_view.dart:545,557`；URL 变体覆盖未核`
- 复用：—
- 锚点：Rust URL 变体用例 · 桥接 parseSmartSearchRoute 往返 · UI 默认分支不再当作 artwork
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SYNC-004 ZIP 备份导出 / 导入往返
- 原版：`vendor/ptilo/infrastructure/sync/src/jvmTest/kotlin/org/ptilo/infrastructure/sync/WidgetBoardSyncTest.kt:147`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:435`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:464`
- 复用：—
- 锚点：Rust zip 往返与坏包 · 桥接 sync.export_zip → import_zip · UI 备份页导出再导入
- 更新：2026-12-06（settings_sync_network.json）

### GAP-TAG-003 标签菜单项
- 原版：`vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/PtiloExpressiveTagActionMenu.kt:99`, `vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui/PtiloTagBatchActions.kt:65`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_feed_cards.dart:458`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_bento_sections.dart:194`, `flutter/modules/module_ptilo/lib/src/ptilo_tag_action_menu.dart:81`, `vendor/ptilo/rust/crates/ptilo-domain/src/filter.rs:266`, `vendor/ptilo/rust/crates/ptilo-domain/src/filter.rs:311`
- 复用：ptilo-domain/src/filter.rs 批量剔除
- 锚点：Rust 已有 seen 去重与 join("\n") · 桥接 — · UI 8 个菜单项各一条
- 更新：2026-12-06（_seed_readme.json）

### GAP-TAG-008 屏蔽过滤下沉 Rust（含大小写不敏感匹配）
- 原版：``PtiloMuteOverlay.kt:140-144`；`PtiloMuteStore.kt:202-207``
- Venire：`只有标签精确匹配 `mp/ptilo_workspace_controller.dart:627,673`；`mp/ptilo_workspace_models.dart:141,209`；无译名、用户、作品`
- 复用：—
- 锚点：Rust mute.filter_works 含译名、用户、作品、分场景开关 · 桥接 桥接 filterWorks / context 往返 · UI 各 feed 屏蔽后不可见；关闭分场景开关后可见
- 更新：2026-12-06（标签与屏蔽.json）

### GAP-DET-008 检视器设置项：隐藏单标签、固定侧栏、侧栏宽度
- 原版：`vendor/ptilo/shared/src/commonTest/kotlin/org/nsh07/pomodoro/ui/PtiloInspectorDensityTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_visual_theme.dart:487-495,586,613,643`
- 复用：—
- 锚点：Rust — · 桥接 桥接 settings 往返 · UI UI 单标签隐藏、多标签不隐藏、窄宽度缩略图列不溢出
- 更新：2026-12-06（detail_media.json）

### GAP-DET-010 详情标签组合搜索（多选标签、保序、去空白、空格拼接）
- 原版：`vt/PtiloDetailComboTagSearchTest.kt`
- Venire：—
- 复用：—
- 锚点：Rust Rust 三个用例迁移 · 桥接 — · UI UI 多选标签态与搜索词显示
- 更新：2026-12-06（detail_media.json）

### GAP-DET-011 进入详情后的高亮标记
- 原版：`vt/PtiloDetailHighlightTest.kt`
- Venire：—
- 复用：—
- 锚点：Rust — · 桥接 — · UI UI 5 个用例对应
- 更新：2026-12-06（detail_media.json）

### GAP-DET-014 弹幕自定义多区域调度、空文本独立开关、外语翻译
- 原版：`vt/danmaku/PtiloDanmakuFeaturesTest.kt`
- Venire：`flutter/packages/venire_bento_detail/lib/src/danmaku_overlay.dart:14,61-64`
- 复用：—
- 锚点：Rust Rust 语种检测 · 桥接 — · UI UI 自定义区域
- 更新：2026-12-06（detail_media.json）

### GAP-DET-018 动图 RIFE 插帧、源加载缓存与损坏缓存清理
- 原版：`vt/ugoira/UgoiraRifePipelineTest.kt`, `vt/ugoira/UgoiraSourceLoaderTest.kt`
- Venire：—
- 复用：—
- 锚点：Rust Rust 缓存命中、损坏清理 · 桥接 — · UI 插帧用例待决策后再定
- 更新：2026-12-06（detail_media.json）

### GAP-DET-019 动图保存格式设置
- 原版：`MediaAndNovelExportTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_system_about.dart:11,159-162`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_bento_home.dart:78-79`, `vendor/ptilo/rust/crates/ptilo-engine/src/ugoira.rs:91`
- 复用：—
- 锚点：Rust Rust 格式解析与路径 · 桥接 桥接设置传入 · UI UI 改设置后任务带新格式
- 更新：2026-12-06（detail_media.json）

### GAP-DISC-006 动态横条末尾推荐画师
- 原版：—
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_following_view.dart:25`
- 复用：—
- 锚点：Rust — · 桥接 — · UI chip 可见且可点
- 更新：2026-12-06（_seed_readme.json）

### GAP-DISC-008 推荐画师缓存/账号隔离/预览数
- 原版：`RecommendedArtistsStoreTest.kt L74-L191`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_visual.dart:312,532`
- 复用：showPtiloRecommendedArtistsDialog
- 锚点：Rust 迁移 L74-L191 · 桥接 账号隔离往返 · UI 预览数变更后重新取作品
- 更新：2026-12-06（发现推荐与关注.json）

### GAP-READ-007 小说内嵌图与上传图
- 原版：`WebNovelImagesTest.kt`
- Venire：`flutter/modules/module_fushi/lib/src/fushi_novel_reader_view.dart:10-30`, `flutter/modules/module_ptilo/lib/src/ptilo_reader_handoff.dart:186-195`, `vendor/ptilo/rust/crates/ptilo-engine/src/pixiv_web_reads.rs:199`
- 复用：—
- 锚点：Rust Rust 3 个用例 · 桥接 桥接字段往返 · UI UI 带图小说显示插图
- 更新：2026-12-06（reader_novel.json）

### GAP-READ-014 小说与动图导出格式、下载命名与目录路由设置
- 原版：`MediaAndNovelExportTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_schema_part_d.dart:527`, `bridges/ptilo_jvm/lib/src/ptilo_core_client.dart:455`
- 复用：—
- 锚点：Rust Rust 6 个用例迁移 · 桥接 桥接设置传入 · UI UI 改设置后任务路径与格式变化
- 更新：2026-12-06（reader_novel.json）

### GAP-REV-008 召回引擎与来源
- 原版：`RecallEngineTest.kt L210, L275`, `RecallSourcesTest.kt L140-L272`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/lib.rs:515-519`
- 复用：sourceRegistry
- 锚点：Rust L210/L275 · 桥接 分页往返 · UI —
- 更新：2026-12-06（回顾.json）

### GAP-SRCH-003 弹出气泡时复制结果但不共享游标
- 原版：``oa/PtiloSearchSession.kt:254-277`(copyFrom)；`PtiloPixivPanel.kt:545``
- Venire：—
- 复用：—
- 锚点：Rust — · 桥接 — · UI PtiloSearchSessionsTest.kt:109
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SRCH-010 搜索栏独占一行的滞回断点
- 原版：``PtiloAdaptiveSearchToolbar.kt:28,53``
- Venire：`只有固定断点 width<600 `mp/ptilo_search_view.dart:206-207`；无 promote/hysteresis 命中`
- 复用：—
- 锚点：Rust 4 例 Dart 纯函数单测 · 桥接 — · UI 临界宽度不闪烁
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SRCH-011 联想命中高亮
- 原版：``PtiloSearchAutocompleteDropdown.kt:79``
- Venire：`命中项无高亮函数；highlight 命中均为胶囊高亮`
- 复用：—
- 锚点：Rust — · 桥接 — · UI 3 例高亮单测
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SRCH-013 采集榜与预设 CLI
- 原版：`vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/Main.kt:122`, `vendor/ptilo/cli/src/main/kotlin/org/ptilo/cli/PresetCommands.kt:150`, `vendor/ptilo/core/domain/src/commonMain/kotlin/org/ptilo/core/domain/PresetCollectionModels.kt:31`, `vendor/ptilo/core/application/src/commonMain/kotlin/org/ptilo/core/application/PresetCollectionScheduler.kt:38`
- Venire：—
- 复用：—
- 锚点：Rust 回填与冷却用例 · 桥接 — · UI —
- 更新：2026-12-06（搜索与榜单.json）

### GAP-TAG-012 Prime 标签解析等杂项
- 原版：`vendor/ptilo/core/contracts/src/commonMain/kotlin/org/ptilo/core/contracts/PrimeTags.kt:31`, `vendor/ptilo/core/contracts/src/commonMain/kotlin/org/ptilo/core/contracts/PrimeTags.kt:39`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_feature_dialog_parts.dart:259`, `flutter/modules/module_ptilo/test/ptilo_settings_dialogs_golden_test.dart:416`
- 复用：—
- 锚点：Rust PrimeTagsParser.parse 用例迁移 · 桥接 FRB 往返 · UI 弹窗显示解析后的标签
- 更新：2026-12-06（标签与屏蔽.json）

### GAP-DET-007 空间手势：残余命中测试、紧凑屏对称吸附、下拉锁翻折、底栏左滑开查看器、悬停预览
- 原版：`vendor/ptilo/shared/src/commonTest/kotlin/org/nsh07/pomodoro/ui/SpatialAdaptiveEngineTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_detail_spatial_engine.dart`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_illust_modes.dart:147`, `flutter/modules/module_ptilo/test/ptilo_detail_gestures_test.dart:63`
- 复用：—
- 锚点：Rust — · 桥接 — · UI UI 对应 L14、L69、L219、L250 各一条，L95 沿用现有用例
- 更新：2026-12-06（detail_media.json）

### GAP-DET-017 动图元数据解析、帧调度、GIF 时序量化
- 原版：`UgoiraFrameSchedulerTest.kt`, `PixivUgoiraMetadataLoaderTest.kt`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/ugoira.rs:53-59,91`, `vendor/ptilo/rust/crates/ptilo-engine/src/mapper.rs:307`, `vendor/ptilo/rust/crates/ptilo-engine/src/service.rs:397-403`
- 复用：—
- 锚点：Rust Rust 4 个调度用例加 2 个元数据用例 · 桥接 桥接往返 · UI —
- 更新：2026-12-06（detail_media.json）

### GAP-DISC-007 发现货架模块集合
- 原版：`vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/PtiloDiscoverShelfModels.kt:5-18`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_discover_view.dart:84-90`
- 复用：—
- 锚点：Rust — · 桥接 — · UI 默认顺序等于枚举声明顺序（ModuleOrderTest L10）
- 更新：2026-12-06（发现推荐与关注.json）

### GAP-DISC-009 切换账号后货架状态清理
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloDiscoverShelfLifecycleTest.kt:29`, `vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloDiscoverShelfLifecycleTest.kt:51`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_interactive_workspace.dart:290`, `flutter/modules/module_ptilo/lib/src/ptilo_discover_view.dart:81`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:314`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:862`
- 复用：VenireRetainedTabSwitcher
- 锚点：Rust — · 桥接 — · UI 切号后货架清空且旧响应不落地
- 更新：2026-12-06（发现推荐与关注.json）

### GAP-DISC-010 发现/关注页文案
- 原版：—
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_discover_view.dart:≈352,≈427,≈442,≈447`, `flutter/modules/module_ptilo/lib/src/ptilo_following_view.dart`, `flutter/modules/module_ptilo/lib/src/ptilo_utility_views.dart:277`
- 复用：—
- 锚点：Rust — · 桥接 — · UI en_US 下无中文残留
- 更新：2026-12-06（发现推荐与关注.json）

### GAP-ME-001 我的顶栏订阅按钮
- 原版：—
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_search_view.dart:382`
- 复用：showPtiloSubscriptionCenter
- 锚点：Rust — · 桥接 — · UI 按钮开订阅中心
- 更新：2026-12-06（_seed_readme.json）

### GAP-ME-008 本地合集池
- 原版：`LocalCollectionPoolStorageTest.kt L29, L148`
- Venire：`vendor/ptilo/rust/crates/ptilo-storage/src/local_pool_repo.rs:32,36,154-159`
- 复用：local_pool_repo
- 锚点：Rust L29/L148 · 桥接 — · UI —
- 更新：2026-12-06（我的与个人库.json）

### GAP-ME-009 我的页文案
- 原版：—
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_me_page.dart:≈372,≈412`
- 复用：—
- 锚点：Rust — · 桥接 — · UI en_US 无中文残留
- 更新：2026-12-06（我的与个人库.json）

### GAP-ME-012 书签切换
- 原版：`PtiloBookmarkStoreTest.kt L34, L43, L53, L69`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:≈783-800`
- 复用：—
- 锚点：Rust — · 桥接 toggleBookmark 失败往返 · UI 对应 4 条用例
- 更新：2026-12-06（我的与个人库.json）

### GAP-NAV-002 左侧主导航栏宽度
- 原版：`PtiloSidebarCommon.kt`
- Venire：`PtiloSidebarMetrics`
- 复用：PtiloSidebarMetrics
- 锚点：Rust — · 桥接 — · UI 桌面展开宽度断言
- 更新：2026-12-06（_seed_readme.json）

### GAP-NAV-005 多源统一搜索的并发检索与合并排序
- 原版：`vendor/ptilo/infrastructure/booru-network/src/androidJvmMain/kotlin/org/ptilo/infrastructure/booru/UnifiedMultiSourceSearchEngine.kt:29`
- Venire：—
- 复用：—
- 锚点：Rust 并发检索与合并排序用例 · 桥接 FRB 多源往返 · UI —
- 更新：2026-12-06（导航与输入.json）

### GAP-NET-007 网络设置测试锚点
- 原版：`vendor/ptilo/infrastructure/pixiv-network/src/jvmTest/kotlin/org/ptilo/infrastructure/network/PixivNetworkDispatcherTest.kt:19`
- Venire：`flutter/modules/module_ptilo/test/ptilo_network_settings_parity_test.dart:85`, `vendor/ptilo/rust/crates/ptilo-engine/src/lib.rs:600`
- 复用：—
- 锚点：Rust 逐目标策略、DoH、代理校验 · 桥接 FRB 往返 · UI 网络页逐项
- 更新：2026-12-06（settings_sync_network.json）

### GAP-READ-002 滚轮惯性翻页
- 原版：`ComicReaderStoreAndModeTest.kt`
- Venire：`vendor/ptilo/rust/crates/ptilo-engine/src/reader_and_mute.rs:67`, `vendor/ptilo/rust/crates/ptilo-engine/src/lib.rs:407-414`, `bridges/ptilo_jvm/lib/src/ptilo_core_client_rust_ext.dart:29-34`, `venire_reader_host.dart`
- 复用：—
- 锚点：Rust — · 桥接 — · UI UI 滚轮事件序列断言翻页数
- 更新：2026-12-06（reader_novel.json）

### GAP-READ-008 小说全文搜索、正则、书签偏移
- 原版：`ReaderDocumentTest.kt`
- Venire：`flutter/modules/module_fushi/lib/src/fushi_novel_reader_panels.dart:19`, `flutter/modules/module_ptilo/lib/src/ptilo_novel_reader_view.dart`
- 复用：—
- 锚点：Rust Rust 或 Dart 单测 4 条 · 桥接 — · UI UI 搜索高亮与跳转
- 更新：2026-12-06（reader_novel.json）

### GAP-REV-009 堆叠回顾引擎与手机布局
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/quickreview/stack/StackReviewEngineTest.kt:25`, `vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/quickreview/QuickReviewLayoutTest.kt:33`
- Venire：`flutter/packages/venire_quick_review/test/stack_geometry_check.dart:17`, `flutter/packages/venire_quick_review/lib/src/stack_review_geometry.dart:88`, `flutter/modules/module_ptilo/lib/src/ptilo_quick_review_page.dart:202`, `flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:75`
- 复用：—
- 锚点：Rust 迁移 6 条引擎用例 · 桥接 — · UI 手机宽度顶栏收起（stack 模式）
- 更新：2026-12-06（回顾.json）

### GAP-SET-008 设置三层测试锚点不足
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/SettingsPanesVerificationTest.kt:9`
- Venire：`flutter/modules/module_ptilo/test/ptilo_settings_track2_behavior_test.dart:294`, `flutter/modules/module_ptilo/test/ptilo_settings_schema_and_readers_test.dart:15`, `vendor/ptilo/rust/crates/ptilo-engine/src/lib.rs:228`
- 复用：—
- 锚点：Rust settings 往返、默认值、敏感键 · 桥接 FRB 往返 · UI Loopback + 真 FRB 各一条
- 更新：2026-12-06（settings_sync_network.json）

### GAP-SRCH-015 筛选摘要 chips 与逐项重置
- 原版：`vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui/PtiloSearchFilterSummary.kt:18`, `vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui/PtiloSearchFilterSummary.kt:98`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_search_board_widgets.dart:271`, `flutter/modules/module_ptilo/lib/src/ptilo_search_board_widgets.dart:285`, `flutter/modules/module_ptilo/lib/src/ptilo_search_board_widgets.dart:309`, `flutter/modules/module_ptilo/lib/src/ptilo_booru_and_filter_dialogs.dart:678`
- 复用：—
- 锚点：Rust — · 桥接 — · UI 对应原版 5 处
- 更新：2026-12-06（搜索与榜单.json）

### GAP-SYNC-005 同步测试只测替身
- 原版：`vendor/ptilo/infrastructure/sync/src/jvmTest/kotlin/org/ptilo/infrastructure/sync/PtiloSyncDeltaTest.kt:14`
- Venire：`flutter/modules/module_ptilo/test/ptilo_sync_and_bento_parity_test.dart:96`, `bridges/ptilo_jvm/lib/src/ptilo_core_transport.dart:649`
- 复用：—
- 锚点：Rust 合并 / 增量统计 · 桥接 sync.now 经 FRB · UI 按钮与文案
- 更新：2026-12-06（settings_sync_network.json）

### GAP-TAG-011 搜索栏标签输入 chips
- 原版：`vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui/PtiloSearchTagInput.kt:47`, `vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui/PtiloSearchTagInput.kt:85`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_search_smart_router.dart:259`, `flutter/modules/module_ptilo/lib/src/ptilo_search_smart_router.dart:270`, `flutter/modules/module_ptilo/lib/src/ptilo_search_view.dart:245`, `flutter/modules/module_ptilo/lib/src/ptilo_search_bar_and_controls.dart:268`
- 复用：—
- 锚点：Rust 纯函数单测可先放 Dart · 桥接 — · UI 对应原版 10 个用例，含粘贴
- 更新：2026-12-06（标签与屏蔽.json）

### GAP-WS-005 推荐画师取数与历史持久化
- 原版：`vendor/ptilo/core/application/src/commonMain/kotlin/org/ptilo/core/application/RecommendedArtistsUseCases.kt:12`, `vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/PtiloRecommendedArtistsStore.kt:41`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_settings_schema_part_d.dart:97`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_feature_dialog_parts.dart:752`
- 复用：—
- 锚点：Rust 批次写入与切账号丢弃 · 桥接 FRB 取数往返 · UI 弹窗读写生效
- 更新：2026-12-06（_seed_readme.json）

### GAP-SRCH-014 多源统一搜索的合并去重与故障隔离
- 原版：``UnifiedMultiSourceSearchEngine.kt:29,321,338``
- Venire：`有 booru 搜索与标签映射 RPC `bj/ptilo_core_client.dart:469`,`bj/ptilo_core_client_rust_ext.dart:283`；search_view 有 all_prisma 项 `:592`；合并去重与故障隔离未核`
- 复用：—
- 锚点：Rust — · 桥接 — · UI —
- 更新：2026-12-06（搜索与榜单.json）

### GAP-TAG-007 收藏库标签筛选与卡片
- 原版：``oa/PtiloTagCollection.kt:65,72,132,215`(多选标签集合)`
- Venire：``mp/ptilo_library_and_following_views.dart:155,224,264``
- 复用：—
- 锚点：Rust — · 桥接 — · UI 按读到的入口补
- 更新：2026-12-06（标签与屏蔽.json）

### GAP-NET-004 网络模式枚举到后端的映射
- 原版：`vendor/ptilo/infrastructure/pixiv-network/src/jvmTest/kotlin/org/ptilo/infrastructure/network/shaft/DirectConnectTransportTest.kt:71`, `vendor/ptilo/infrastructure/pipixiv-transport/src/test/kotlin/org/ptilo/infrastructure/network/pipixiv/PixivDirectClientHelloTest.kt:24`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_network_mode_settings.dart:149`, `flutter/packages/venire_network_direct/lib/src/direct_transport_policy.dart:4`, `flutter/packages/venire_network_direct/lib/src/pixez_direct_adapter.dart:185`, `flutter/packages/venire_network_direct/test/direct_network_policy_test.dart:32`
- 复用：venire_network_direct
- 锚点：Rust 模式 → 传输映射 · 桥接 — · UI 选择后抽屉说明与实际传输一致
- 更新：2026-12-06（settings_sync_network.json）

### GAP-DET-009 紧凑检视器：短横屏、超高图回收留白带、短侧栏紧凑行、评论预览兜底
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloCompactIllustInspectorTest.kt:9`, `vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloCompactIllustInspectorTest.kt:84`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_detail_illust_modes.dart:639`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_illust_modes.dart:826`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_bento_sections.dart:310`, `flutter/packages/venire_bento_detail/lib/src/detail_responsive_layout.dart:41`
- 复用：venire_bento_detail 的 computeMainMediaSafeBounds
- 锚点：Rust — · 桥接 — · UI UI 逐条对应原版 10 个用例
- 更新：2026-12-06（detail_media.json）

### GAP-DET-012 图片查看器翻页控件（首尾禁用、每个动作一个箭头方向）
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloImageViewerControlsTest.kt:21`, `vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/PtiloImageViewerControls.kt:63`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_manga_reader_view.dart:66`, `flutter/modules/module_ptilo/lib/src/ptilo_manga_reader_view.dart:92`, `flutter/modules/module_rossi/lib/module_rossi.dart:119`, `flutter/packages/venire_shell_ui/lib/src/venire_reader_host.dart:188`
- 复用：Rossi ComicReadPage
- 锚点：Rust — · 桥接 — · UI 首页末页禁用与箭头方向断言
- 更新：2026-12-06（detail_media.json）

### GAP-DET-020 搜索气泡详情布局继承、固定面板不遮挡搜索结果
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloSearchDetailLayoutTest.kt:34`, `vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloSearchDetailLayoutTest.kt:66`, `vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloVisualAuditDetailModesTest.kt:87`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_bubble_workspace_host.dart:68`, `flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:591`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_live_host.dart:64`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_presentation.dart:284`
- 复用：PtiloDockedDetailRow
- 锚点：Rust — · 桥接 — · UI 气泡继承默认、改后独立、固定面板下结果可点
- 更新：2026-12-06（detail_media.json）

### GAP-ME-010 编辑头部窄屏
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/widgets/PtiloWidgetGridHeaderLayoutTest.kt:36`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_me_page.dart:365`, `flutter/modules/module_ptilo/test/ptilo_me_and_settings_parity_test.dart:58`
- 复用：—
- 锚点：Rust — · 桥接 — · UI 360/280 宽无 overflow 且按钮在屏内
- 更新：2026-12-06（我的与个人库.json）

### GAP-READ-004 阅读会话与访问记录（缓存与离线刷新记访问、历史写失败不阻断打开、旧缓存带图刷新）
- 原版：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/reader/ReaderSessionTest.kt:41`, `vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/reader/ReaderSessionTest.kt:135`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_reader_handoff.dart:19`, `flutter/modules/module_ptilo/lib/src/ptilo_novel_reader_view.dart:103`, `flutter/modules/module_ptilo/lib/src/ptilo_manga_reader_view.dart:100`, `flutter/packages/venire_contracts/lib/src/capability_request.dart:20`, `bridges/ptilo_jvm/lib/src/ptilo_core_client.dart:523`, `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended.rs:361`
- 复用：Rust history.add 路由已存在
- 锚点：Rust 历史写失败仍返回内容 · 桥接 history.add 往返 · UI 打开缓存内容时记一次访问
- 更新：2026-12-06（reader_novel.json）

### GAP-DET-005 响应式详情布局求解器是否被详情宿主使用
- 原版：`vendor/ptilo/shared/src/commonTest/kotlin/org/nsh07/pomodoro/ui/SpatialAdaptiveEngineTest.kt:114`, `vendor/ptilo/shared/src/commonTest/kotlin/org/nsh07/pomodoro/ui/SpatialAdaptiveEngineTest.kt:132`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_detail_and_workspace_views.dart:162`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_and_workspace_views.dart:829`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_live_host.dart:314`, `flutter/modules/module_ptilo/lib/src/ptilo_detail_spatial_engine.dart:21`, `flutter/packages/venire_bento_detail/lib/src/spatial_adaptive_engine.dart:33`
- 复用：venire_bento_detail 的 detail_responsive_layout
- 锚点：Rust — · 桥接 — · UI 竖图多页选 spread、竖图单页选 L 分割、横图满宽、宽侧栏双轨、方图避免窄双轨
- 更新：2026-12-06（detail_media.json）

### GAP-ME-011 控制器初值
- 原版：—
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_workspace_controller.dart:125,≈127`
- 复用：—
- 锚点：Rust — · 桥接 — · UI 后端失败时无假数据
- 更新：2026-12-06（我的与个人库.json）

### GAP-READ-010 小说推荐响应：首页拆分排行与推荐、排行缺失与空游标容忍
- 原版：`vendor/ptilo/infrastructure/pixiv-network/src/jvmTest/kotlin/org/ptilo/infrastructure/network/NovelRecommendationResponseTest.kt:17`, `vendor/ptilo/infrastructure/pixiv-network/src/jvmTest/kotlin/org/ptilo/infrastructure/network/NovelRecommendationResponseTest.kt:37`
- Venire：`bridges/ptilo_jvm/lib/src/ptilo_core_client.dart:375`, `bridges/ptilo_jvm/lib/src/ptilo_core_client.dart:950`, `vendor/ptilo/rust/crates/ptilo-engine/src/service.rs:527`, `vendor/ptilo/upstream/pixiv-shaft/app/src/main/java/ceui/pixiv/api/model/Models.kt:835`
- 复用：—
- 锚点：Rust 两个原版用例迁移 · 桥接 空游标与缺排行往返 · UI —
- 更新：2026-12-06（reader_novel.json）

### GAP-READ-012 阅读器布局网格、预览页先聚焦再打开、模式切换重建
- 原版：`vendor/ptilo/reader/src/commonTest/kotlin/org/ptilo/reader/ReaderLayoutTest.kt:21`, `vendor/ptilo/reader/src/commonTest/kotlin/org/ptilo/reader/ReaderLayoutTest.kt:95`, `vendor/ptilo/reader/src/jvmTest/kotlin/org/ptilo/reader/PtiloReaderTest.kt:29`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_manga_reader_view.dart:128`, `flutter/apps/rossi_standalone/lib/page/comic_read/widgets/layout/read_layout.dart:6`, `flutter/apps/rossi_standalone/lib/page/comic_read/widgets/image/read_image_widget.dart:370`, `flutter/modules/module_ptilo/lib/src/ptilo_reader_handoff.dart:84`
- 复用：Rossi read_layout 槽位公式
- 锚点：Rust arrange 列宽与占位用例 · 桥接 — · UI UI 逐条对应原版 8 条
- 更新：2026-12-06（reader_novel.json）

### GAP-READ-013 漫画文字检测、擦除、重排与 OCR
- 原版：`vendor/ptilo/MediaAI/mediaai-comic/src/commonTest/kotlin/org/ptilo/mediaai/comic/MangaPipelineTest.kt:13`, `vendor/ptilo/MediaAI/mediaai-runtime-onnx/src/jvmTest/kotlin/org/ptilo/mediaai/runtime/onnx/ComicTextDetectorRealInferenceTest.kt:15`
- Venire：`flutter/packages/venire_contracts/lib/src/app_module.dart:10`, `flutter/modules/module_rossi/lib/module_rossi.dart:50`, `flutter/apps/rossi_standalone/lib/service/ocr/translated_page_builder.dart:104`, `flutter/apps/rossi_standalone/lib/service/ocr/ocr_translator.dart:6`, `flutter/packages/venire_contracts/lib/src/capability_request.dart:64`
- 复用：Rossi OCR 翻译链路
- 锚点：Rust — · 桥接 — · UI —
- 更新：2026-12-06（reader_novel.json）

### GAP-SET-005 UI 孤儿键(无 schema、无 CSV 字段)
- 原版：`vendor/ptilo/infrastructure/config/src/commonMain/kotlin/org/ptilo/infrastructure/config/SettingsKeyAccess.kt:13`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_booru_and_filter_dialogs.dart:233`, `flutter/modules/module_ptilo/lib/src/ptilo_booru_and_filter_dialogs.dart:622`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_visual_reading.dart:581`, `flutter/modules/module_ptilo/lib/src/ptilo_settings_reader_stage.dart:37`
- 复用：—
- 锚点：Rust 键清单与原版字段对账脚本 · 桥接 — · UI UI 键全部 ∈ schema
- 更新：2026-12-06（settings_sync_network.json）

### GAP-NAV-006 标签分组（collection / bucket 命名未搜）
- 原版：—
- Venire：—
- 复用：—
- 锚点：Rust — · 桥接 — · UI —
- 更新：2026-12-06（导航与输入.json）

### GAP-DET-006 相关作品聚焦时弹性借宽与滞回防抖
- 原版：`vendor/ptilo/shared/src/commonTest/kotlin/org/nsh07/pomodoro/ui/SpatialAdaptiveEngineTest.kt`
- Venire：`flutter/modules/module_ptilo/lib/src/ptilo_detail_and_workspace_views.dart:73`, `flutter/packages/venire_bento_detail/lib/src/detail_responsive_layout.dart:381-385`, `flutter/packages/venire_bento_detail/lib/src/spatial_adaptive_engine.dart:187-195`
- 复用：—
- 锚点：Rust — · 桥接 — · UI —
- 更新：2026-12-06（detail_media.json）

### GAP-NAV-007 返回导航与顶栏折叠的测试覆盖
- 原版：—
- Venire：`flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:612`, `flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:653`, `flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:656`, `flutter/packages/venire_workspace_bubbles/test/bubble_stack_test.dart:5`, `flutter/packages/venire_workspace_bubbles/test/bubble_stack_test.dart:33`, `flutter/modules/module_ptilo/test/ptilo_behavioral_parity_test.dart:540`, `flutter/modules/module_ptilo/test/ptilo_behavioral_parity_test.dart:617`, `flutter/packages/venire_workspace_bubbles/test/mobile_bubble_placement_policy_test.dart:58`, `flutter/modules/module_ptilo/test/ptilo_floating_navigation_test.dart:74`, `flutter/modules/module_ptilo/test/ptilo_floating_navigation_test.dart:119`, `flutter/modules/module_ptilo/test/ptilo_floating_navigation_test.dart:148`, `flutter/modules/module_ptilo/test/ptilo_floating_navigation_test.dart:169`
- 复用：—
- 锚点：Rust — · 桥接 — · UI —
- 更新：2026-12-06（导航与输入.json）

### GAP-WS-002 桌面/平板侧栏气泡
- 原版：`PtiloSidebarWorkspaceBubbles.kt`
- Venire：`flutter/packages/venire_workspace_bubbles/lib/src/sidebar_workspace_bubbles.dart:16`
- 复用：SidebarWorkspaceBubbles
- 锚点：Rust — · 桥接 — · UI bubble_stack_test 需先修 ui.Hyphens 编译
- 更新：2026-12-06（_seed_readme.json）

### GAP-WS-003 气泡 LRU 休眠上限与可见数常量
- 原版：—
- Venire：`flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:167`, `flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:194`, `flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:195`, `flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:196`, `flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:751`, `flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller.dart:753`
- 复用：—
- 锚点：Rust — · 桥接 — · UI —
- 更新：2026-12-06（_seed_readme.json）

