# Ptilo 行为盘点：哪些早已有，哪些只剩外观，哪些确实接错

这是调查，不是修复或验收。**盘点单位是「在哪个入口、用什么输入、命中什么对象、在哪种状态下产生什么结果」**。同一个“留存”、同一枚标签，在两个入口可能有完全不同的结论。`已有`只指列出的局部路径，`差异`指读到可指认的相反分支或错误回调，`待证`不是“没有”。未改迁移账本。

**怎么查完整材料**：[证据索引与范围](INDEX.md) · [原版逐源文件目录，含没有测试的文件](surfaces/README.md) · [按产品域的中文行为清单](BEHAVIORS.md) · [原版逐条测试场景](INDEX.md#按域翻查原版测试场景) · [两个仓库提交历史](HISTORY.md) · [旧 Flutter 入口的回归线索](OLD_FLUTTER_KEYS.md) · [12 张可筛选 CSV](evidence.zip)。关注具体页面时，先看下面的人工对照，再去 CSV 按原版文件名或手势过滤，不要从 `VERIFIED` 数字倒推功能数量。

## 三个点，沿真实入口拆开

| 位置与动作 | 原版 | 当前 Venire 证据及判断 |
|---|---|---|
| 桌面作品详情，固定右侧栏向左拉／固定左侧栏向右拉 | `PtiloIllustSidebarFrame.kt:44–94`：14dp 热区、4×52dp 可见握把，超过系统 touch slop 才调宽；左右方向相反，宽度 280–820dp。不拖、只点则收起。空选择占位也有握把。 | **在当前工作树的固定详情栏有实现，不要重做。** `ptilo_interactive_workspace.dart` → `PtiloLiveDetailHost` → `PtiloDetailOverlayHost` → `PtiloSidebarResizeHandle`；`ptilo_detail_presentation.dart:250–280,312–339` 有鼠标光标、拖动与轻点回调。Flutter 还加了 6px 累积阈值，不应声称阈值完全相同。`ptilo_detail_gestures_test.dart` 右栏用例断言向左拉变宽、点握把调用收起；这是组件用例，不是重启测试。 |
| 松手记宽；换作品、退出再进；空态或浮动侧栏 | `PtiloIllustInspectorPane.kt` 的 `onResizeFinished` → `PtiloInspectorHost.kt:58–59` 写设置；画师工作区还有自己的 `updateSidebarWidth`。 | **当前只确认局部宽度变化**。读取时已提交 `95b7573` 的 `ptilo_detail_live_host.dart` 传固定 `420`，并行工作树才有 `_sidebarWidth` 与 `setState`；这条拖动链未看到结束写回。悬浮分支 `ptilo_detail_presentation.dart` 单独 clamp 到 320–480，不经过同一握把；不能把固定右栏用例算给悬浮、空态或工作区独立宽度。 |
| 左侧主导航栏（不是作品详情栏） | `PtiloSidebarCommon.kt` 定义收起 80、平板展开 200、桌面展开 220dp；二级点击侧栏开关应开 Dock 定制，不应同时展开。 | `PtiloSidebarMetrics` 对应 80／200／**228**；点击展开已有。`ptilo_navigation_shell.dart` 的长按与右键都能识别，生产宿主 `ptilo_interactive_workspace.dart:249–253` 却接到“轮换下个侧栏样式”，不是打开定制页。**有手势、动作不等价**。未把导航栏列为任意拖宽。 |
| 标签：点按／鼠标主键、Android 长按、桌面右键、Shift+F10、无障碍 | `PtiloTagMenuClickable.{kt,android.kt,jvm.kt}`、`PtiloTagMultiSelectTest.kt`：普通模式单击开标签菜单，多选模式单击切换选择，桌面右键不能误触主动作。另有显式关闭菜单的展示上下文，并非所有标签一律相同。 | **至少在两个高频入口有缺口**。`ptilo_detail_bento_sections.dart:29–52` 的标签只接 `onTapTag`，宿主 `_openTagSearch` 直接转主搜索；该卡的“多选”“收起”是未传 `onTap` 的 `PtiloDetailMiniPill`。`ptilo_feed_cards.dart:442–475` 的覆层标签是 `Container + Text`，长按父卡打开的是作品菜单。`PtiloSceneContextMenuRegion` 确实实现长按、右键、Shift+F10、无障碍动作，不能据此说**标签菜单**也有了。 |
| 标签菜单中能做什么 | `PtiloExpressiveTagActionMenu.kt`：收藏/撤销收藏、屏蔽/解除、搜索、多选、复制原名、可用时复制译名、打开 Pixiv 标签页、复制链接；`PtiloTagBatchActions.kt` 按当前选区剔除无需操作的项，批量复制以换行连接。 | 这些应逐个核对**从被点的标签**是否可达，不能拿收藏库、屏蔽设置或搜索栏有同名功能抵数。原版 `PtiloSpecialPanelRoutingTest.kt` 还区分“从菜单搜索必开浮动气泡”和“直接点按遵循偏好”；当前上述详情回调会 `unfocusToMain()`。 |
| 桌面／平板侧栏显示气泡 | `PtiloSidebarWorkspaceBubbles.kt`：无工作区隐藏，内联上限 3，窄栏头像、宽栏带名字，溢出显示余数，有选择和展开动作。 | **公共包和页面都有，不要重做。** `sidebar_workspace_bubbles.dart:16–38,67–137,177` 与导航三种形态的 `SidebarWorkspaceBubbles` 调用；`ptilo_interactive_workspace.dart` 有选择／关闭接线。共享 `bubble_controller.dart` 保存焦点、首选窗口模式和休眠状态。已有控制器测试不等于所有摆位通过。 |
| 手机气泡：顶栏、底部 Dock、Dock 上方悬浮三选一 | `PtiloWorkspacePlacement.kt` 与 `PtiloTopBarWorkspaceBubbleTest.kt`：不能出现两份；顶栏就地展开通常保留 Dock，其他位置展开可隐藏 Dock；顶栏收起后有例外。回顾底栏不得重复。失焦后点击唤醒首选窗口，空间不足时弹层要夹在屏内。 | **气泡可显示，摆位策略未找到等价的生产闭环。** `ptilo_interactive_workspace.dart:435–467` 按嵌入态／窗口态挂载 overlay，手机展开时加底部留白；并非按 CMP 三位置字段判定。`ptilo_top_bar_policy.dart` 有为气泡让宽的纯函数，发现的调用在测试。`02` 截图确实有气泡，不能证明全部组合、去重、弹层避边或回顾页规则。 |

## 还找到的具体差异和保留项

| 场景 | 判定 | 可复查的证据 |
|---|---|---|
| 信息流作品卡菜单点“留存” | **已接错**：菜单收到的是 `widget.onOpenDetail`；有同名菜单项，不会从此回调做留存。若没提供快速下载，下载动作也回退为开详情。不可推广为“所有留存都坏了”。 | `PtiloSceneContextMenu.kt:245–267`；`ptilo_feed_cards.dart:413–421`；对照详情的 `ptilo_detail_bento_cards.dart:619` 和收藏库的 `ptilo_library_and_following_views.dart:672`。 |
| 信息流作品菜单的其他动作 | **菜单集合不同**：原版按视图和上下文可提供回顶、详情、收藏、留存、稍后看、下载、画师、多选、复制链接、外部打开、屏蔽作品；当前通用作品菜单构造的是收藏、留存、画师、下载四项。 | `PtiloSceneContextMenu.kt:215–317`；`ptilo_context_menu_and_ugoira.dart:47–97`。此处不把其他页面上的按钮算回入口。 |
| 轮播相邻页第一次点是聚焦还是打开 | **行为差异**：CMP 要求先聚焦相邻页，第二次点才打开；Flutter 卡片 `onTap(idx)` 更新页号后同一回调继续调用 `onOpenPage` / `onOpenDetail`，无提前返回。**已有**按页传递，不要另造页码逻辑。 | `PtiloExpressiveMediaCarouselTest.kt` 的两个相邻预览测试；`ptilo_feed_cards.dart:160–176`。 |
| 动态流、其他目的地各自保持布局 | **部分**：动态的布局开关切换是真的；Flutter 此入口读写同一个工作区控制器 `layoutMode`。CMP 的契约是只改当前目的地，不改其他页的偏好。 | `PtiloFeedLayoutDestinationTest.kt`；`ptilo_following_view.dart:125–128,185`；`ptilo_workspace_controller.dart:117,753–758`。 |
| 发现货架排序 | **部分**：开关排序模式、恢复默认、完成、按顺序渲染均有；在当前 `_moduleOrder` 的赋值路径中，只找到初始值和重置常量，没找到实际移动、置顶与保存。 | `PtiloDiscoverShelfModuleOrderTest.kt`；`ptilo_discover_view.dart:84–90,354,418–465`。 |
| 断点续刷而不是“有一个设置开关” | **待证**：原版过第 4 项后 1.5s 防抖、离开立即刷写、最多补取 5 页，锚点失效则用邻居/近似下标；还要高亮与消除横幅。Flutter 找到设置读写，未沿该设置找到同等消费链。 | `PtiloFeedProgressControllerTest.kt:82–333`、`PtiloFeedProgressResumeUiTest.kt`；`ptilo_settings_panes_visual_reading.dart:374,547`。 |
| 气泡内独立搜索和分页 | **待证**：原版主 Tab＋两个搜索气泡互不覆盖，新建气泡复制小说结果但不共享游标，休眠释放结果、只恢复自己的搜索。Flutter 主控制器存在 `searchNextCursor`；单个分页成功不能证明三会话隔离。 | `PtiloSearchSessionsTest.kt`；`ptilo_workspace_controller.dart:97,468–472`。 |
| 收藏列表、源标签、状态指示 | **保留**：云收藏／留存／稍后看实际分区、留存移除、稍后看排序；窄卡有普通／收藏／屏蔽标签色。**未证**不同账号实际隔离、筛选跨页一致。 | `ptilo_library_and_following_views.dart:325–359,672,771–813`；`ptilo_feed_cards.dart:442–468`；`BookmarkMirrorStorageTest.kt`。 |
| 「我的」原来就有的订阅入口 | **旧入口消失，功能仍在**。`9601a2d^` 的 Me 顶栏由宿主传入回调，`me_header_subscription_btn` 点击开订阅中心。当前 Me 未再找到该按钮，但搜索和设置仍调用同一弹窗。 | `git show 9601a2d^:flutter/modules/module_ptilo/lib/src/ptilo_me_page.dart`（131、466–471）；当前 `ptilo_search_view.dart:382`、`ptilo_settings_panes_system_about.dart:494`。不据此断言一定要恢复旧位置。 |
| 动态横条末尾“推荐画师” | **旧组件有条件入口，现路径未找到**。`5cce954^` 的横条末尾仅在非空回调时渲染 chip；当前 Following 仍有回调参数，但在该文件只找到声明和构造参数。旧默认宿主是否曾传回调未证。 | `git show 5cce954^:flutter/modules/module_ptilo/lib/src/ptilo_following_view.dart`（128–146）；当前 `ptilo_following_view.dart:25,32`。 |
| Booru 站点导入验证 Cookie | **旧键换了，入口仍在**。以前按 `src.descriptor.id` 建 key，现在由 `sources[i].descriptor.id` 生成，仍调用 `showPtiloBooruWebVerifyDialog`。仅比较源码字符串会误报删除。 | `git show 2e04ac8^:flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_system.dart`；当前同文件 `booru_verify_` 和弹窗调用约 283–291 行。 |
| 网络设置与探测 | **保留**：四类目标、按目标禁用选项、图像不允许 QUIC、分项报告、可展开原始日志；**未证**视觉开关或传输枚举等于实际导向某个后端。 | `PtiloNetworkModeSettingsTest.kt`、`PtiloDirectTestPresentationTest.kt`；`ptilo_network_mode_settings.dart:95–105,215–258`、`ptilo_direct_test_pane.dart:182–217,494–531`。 |
| 阅读器入口 | **保留宿主契约**：页号、原图缺失保护、无正文保护、当前 Navigator 中内嵌和未装配时回退。按 ADR-0015 不把上游阅读器本体逐屏差异算成 Ptilo 应重写的 UI，也不据替身测试说 Fushi/Rossi 本体已相同。 | `ptilo_reader_handoff.dart:50–147,158–226`、`venire_reader_host_test.dart`，见 `../reports/detail_readers_slice_visual_parity.md`。 |
| 统计数据输入 | **已有计算入口，有失真风险**：概览向 `computeStatsOverviewRust` 传历史、收藏、下载和已知作品池；历史项这里固定 `tags: []`、`sourceId: 'pixiv'`，不能据入口名称推定多源历史归因正确，异常时另走 fallback。 | `ptilo_utility_views.dart:48–108`；`StatisticsUseCasesTest.kt`。本轮未测 FRB 实际命中。 |
| 语言更改 | **不要照旧报告误修**：当前语言抽屉限制中英，并在 `ptiloApplySettingsLocale` 先写 `ui.language` 后改 slang locale；不再是旧版“只存不切、显示日语”。设备启动回读、ICU4X、所有文案完整性要分开验。 | `ptilo_settings_topic_dialogs.dart:165–198`；`ptilo_settings_l10n.dart:23–29`；`ptilo_locale_host.dart`。 |

## 哪些结论不应从截图或搜索次数推出

- 搜索、小说、多源：既有截图报告明确区分 `08` 搜索样本/控件不同，`11` CMP 空态 vs Flutter 有卡，`70` 多源分数不同，`73` Booru 独立页 vs 搜索壳；这些是**场景与数据差异**，不是四个页面都没做。
- 377 个设置字段逐行附 schema 键、默认值、目标设置页、其他代码和测试的字面命中。`dockTabOrder`、`dockHiddenTabs` 在 CMP 有明确列表默认值，但未在读到的 Flutter schema 分片匹配对应声明。字段可能经别名、序列化、宿主或原生端生效；仅 schema 有定义或没搜到同名值，均不是验收结论。
- 原版路径范围为本地 Ptilo 工作树的 Git 已跟踪和非忽略文件；`shared` 的 Android、JVM、公共源集都纳入，另含 domain、存储、同步、媒体、插件、CLI/MCP、平台宿主等。嵌套 upstream、生成物、二进制、外部服务动态返回、未下载插件与未初始化子仓不作为已遍历的实现；模板、预览、实验页与测试不是可达性证明。Venire 源范围见 CSV，不含所有外部宿主本体。此处不作“所有端所有组合零遗漏”保证。
- 本轮按文件抽取声明、交互钩子、条件、菜单字面、资源、已命名 Kotlin 测试和 Flutter 测试/分组，再用历史和人审反查重点。正则不解析完整 AST、不展开动态构建/跨行所有 DSL；不同名入口不会自动配对。CSV 的范围表也保留未匹配源文件，供回查而不是静默抛弃。旧删除 key 表专门用于反查，不自动认定为缺陷。
- 没有更新 Golden。本次尝试 `flutter test --no-pub --reporter expanded test/bubble_stack_test.dart` 时 Flutter 工具链编译报 `Type 'ui.Hyphens' not found`，未进入测试；不能计作气泡测试失败或通过。文中其余用例若无说明，指找到了用例，而非本轮实机执行。

重新生成可检索索引：在仓库根运行 `python3 tools/ui_parity/feature_inventory/scan.py`。脚本默认只写本目录的机械附件，不覆盖本说明或人工清单。可用 `--out /tmp/ptilo-inventory` 单独生成对照快照。
