# 发现 / 推荐 / 榜单 / 搜索与多源流：双端视觉对账

- **对账日期**：2026-12-06。范围：账本 `feeds.recommend_discover_ranking`、`feeds.search_v3_and_pools`、`ui.screen.ptilo_{discover,discover_shelf,recommend,ranking,search,novel_recommendation}_page`。
- **采样**：桌面 `1280×840`、手机 `400×890` 逻辑像素，中文；发现壳分别采浅色和深色，其余采浅色。桌面双方为 `1280×840` PNG；手机 CMP 是 `1200×2670 @3×` 实采，Flutter Golden 是 `400×890 @1×` 实采。**无旧图缩放或插值**。两端的字体、模拟数据和壳层不同，不做跨框架逐像素断言。
- **CMP 基线**：`PtiloVisualAuditMainScreensTest` / `PtiloMultiSourceVisualAuditTest`，视口见 `PtiloVisualAuditHarness.kt` 的 `DESKTOP_AND_MOBILE`。28 张 `baseline_*.png` 与原 Compose 测试导出逐字节相同。
- **Flutter 证据**：`ptilo_discover_search_golden_test.dart` / `ptilo_discover_search_slice_golden_test.dart`，28 张 `venire_*.png` 是改视口后重新渲染；所有 56 张 PNG 解码、尺寸核对通过。`390×844` 是独立布局测试，不当作 CMP 对照图。
- **状态**：截图覆盖齐全；内容状态、壳层和布局仍有差异。本组 8 条留在 `PARTIAL`，保留截图和测试证据，不把 Golden 重放通过当成视觉验收。

## 逐场景证据与留待复核项

下表每行有桌面、手机两组原图，路径为 [截图目录](../screenshots/discover_search_slice/) 的 `baseline_{desktop,mobile}_<场景>.png` / `venire_{desktop,mobile}_<场景>.png`。对照检查覆盖源码场景、PNG 尺寸和截图文字内容；尚未统一图像素材的图片比例、留白和色阶不判通过。

| 场景 | 桌面核对 | 手机核对 | 仍未验收的差异 |
| :--- | :--- | :--- | :--- |
| `01_shell_discover_light` | 发现标题、热度标签、当前最热可见 | 同一组核心区域可见 | 两端首卡素材、收藏元数据不同；桌面 Venire 侧栏多分区和气泡入口，CMP 有选中作品 fixture。 |
| `01b_shell_discover_dark` | 两边均重新取样深色发现 | 两边均重新取样深色发现 | 沿用发现壳差异，未确认同主题令牌的所有色阶。 |
| `01c_shell_floating_islands` | CMP 与 Venire 都设为推荐与浮岛壳 | Venire 手机和 `05` 当前渲染完全相同 | 不能用手机截图证明两个壳模式可区分；桌面导航入口集合也不完全相同。 |
| `02_workspace_bubbles_and_hub` | 推荐、两项工作区气泡、快捷中枢展开 | 推荐与快捷中枢同屏，工作区气泡仍可见 | 两边气泡种类与作品不同，浮岛／中枢相对几何仍需同 fixture 核对。 |
| `04_discover_channel` | 四个子频道、五榜期和媒体透镜可见 | 同样进入排行榜子频道 | 不同素材和首卡排序，CMP 与 Venire 顶部动作分配仍不同。 |
| `05_recommend_works` | 推荐内容、热门标签和今日排行榜 | 已显式切到推荐页，并断言「今日排行榜」可见 | 横条素材、作品顺序、收藏展示不同；不能据此判定卡片比例相同。 |
| `06_ranking_with_date` | 两边均固定 `2026-11-25` 并显示日期重置 | 同日期回溯 | CMP 与 Venire 的榜单控制分组不同；Venire 额外显示二次筛选区域，作品起始位置需对齐。 |
| `08_search_results` | 搜索、媒体模式、标签、存为预设可见 | 三个顶栏动作未被挤出；另有 `390×844` 测试 | CMP `オリジナル 海辺`／Venire `白面鸮`，结果数和匹配画师不同；Venire 源筛选与看板返回胶囊改变首屏密度。 |
| `09_search_dashboard` | 小组件看板、预设、标签、历史可见 | 看板与预设区可见 | CMP 默认「按最新」、无历史；Venire 默认「按热度降序」且带离线预设／历史和额外源条。 |
| `10_local_ranking_selector` | 上次浏览与两个预设可见 | 同角色卡可见 | CMP 单独采选择器；Venire 从搜索页切「本地」，还显示采集池，尚非同一宿主状态。 |
| `11_novel_recommendation` | CMP「暂无小说」，Venire 有离线小说卡 | 同样是空态对非空态 | 需要补同为空或同为有数据的一组截图，不能用现图验收小说推荐页。 |
| `70_multisource_feed` | fixture 混排 Pixiv 与 Danbooru | fixture 混排 Pixiv 与 Danbooru | Flutter 为独立组件 harness，Danbooru 卡片收藏显示 `0`，CMP 显示 `1420` / `960` / `790`；不能代表真实多源流入口已对账。 |
| `72_multisource_search_strip` | 源、标签工作台、订阅与两条警告可见 | 相同警告文本，窄屏发生正常换行 | 是 fixture 组件验收，不覆盖真实站点从故障到降级的完整过程。 |
| `73_booru_discover` | 最新／今日／本周／本月均有可见控制 | 四种模式条可见 | CMP 专页，Venire 置于完整搜索工作台，控制区多占数行；需要区分 Booru 专页与搜索宿主状态。 |

## 六维结论

| 维度 | 本轮结果 |
| :--- | :--- |
| 表面层级与容器 | 推荐横栏、看板与本地预设容器都有真实输出；导航宿主和首屏控件不同，悬浮层的同状态几何未验收。 |
| 异形徽章与比例 | 推荐排名徽章与连通分段可见；作品素材不同，未判徽章与卡片尺寸相同。 |
| 主视觉微件与预览 | 发现、榜单和搜索核心组件可见；小说空态、采集池宿主和多源分数仍不一致。 |
| 排版与信息密度 | 搜索顶栏窄屏无溢出／标签截断的行为门禁通过；搜索源条和榜单二次筛选增加了首屏行数。 |
| 交互与动效 | 聚焦用例覆盖搜索提交和返回看板、子频道、榜单日期、Booru 与 Prisma；静态截图不证明转场动效一致。 |
| 双端与明暗 | 28 对同逻辑视口取样通过，发现浅／深色有图；其余为浅色，未验收所有深色页面。 |

## 实测门禁

- Flutter 3.50.0 / Dart 3.14.0：两份 Group 2 Golden 加 `ptilo_prisma_inheritance_test.dart`，以 `flutter test --no-pub` **不更新基准**复跑，`+6` 全过，包含 `390×844` 搜索顶栏位置、文本和点击回归。
- Rust：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --locked --offline -p ptilo-domain -p ptilo-core -p ptilo-engine`，22 项通过。
- 桥接：路由测试及 Kotlin 能力／标签池契约通过；同批 Kotlin 手势透传断言失败（预期 `true`，实际 `false`）。两项路由加三项桥接合计 4 过 1 失败，未宣称桥接套件全绿。
- 扩大范围额外运行了 `ptilo_ui_parity_test.dart`：旧桌面气泡测试找不到「保活运行中」，独立的旧通用 Golden 存在差异；这些不是本报告 28 张截图矩阵的失败，未覆盖更新其他 Track 的基准。

---

## 追加：连通胶囊配色对齐与双端全量复拍闭环（2026-12-07）

- **主界面连通胶囊配色 1:1 对齐 CMP**：在 `ptilo_action_controls.dart` 的 `ptiloConnectedTabDecoration` 中将选中态由深绿 `primary` 对齐为浅绿 `primaryContainer` + `onPrimaryContainer`，未选中态对齐为 `surfaceContainerHigh` + `onSurfaceVariant`；覆盖发现子频道（`04`）、推荐内容/热门标签（`05`）、排行榜（`06`）、搜索与本地/媒体模式（`08` / `09`）。
- **无 `TranslationProvider` 宿主崩溃修复**：将 `ptilo_recommend_view.dart`、`ptilo_mobile_recommend_feed.dart`、`ptilo_following_view.dart`、`ptilo_extra_pages_and_panes.dart` 中的 `context.t.ptilo` 替换为顶层 `t.ptilo`。
- **测试隔离与扩展方法调用修复**：修复 `ptilo_discover_search_slice_golden_test.dart` 中动态接收者调用扩展方法 `setRankingDate` 的报错，并为不同场景的 `MaterialApp` 隔离键值与卸载前序树，消除 `m3_discover_dark` 状态串台。
- **双端验证结果**：`ptilo_discover_search_golden_test.dart --update-goldens`（1/1 通过）与 `ptilo_discover_search_slice_golden_test.dart --update-goldens`（2/2 通过，含 `390×844` 顶栏不溢出回归）均全绿通过，并已逐图复检桌面与移动端浅/深色更新截图。
- **移动端 `08_search_results` 顶栏挤压修复（2026-12-07 续）**：修复 `ptilo_search_compact_and_results.dart` 中 `PtiloSearchTopTabsRow` 因 `Flexible` + `Spacer()` 五五分宽导致 `400×890` 搜索结果态「搜索 | 本地」被挤成「搜 | 本」的缺陷（改用 `Expanded(child: Align(alignment: Alignment.centerLeft, ...))` + 紧凑结果态 `ptiloTightConnectedTabSize`），同时将 `ptilo_search_view.dart:761` 的 `context.t.ptilo` 替换为顶层 `t.ptilo`。重跑 `ptilo_discover_search_slice_golden_test.dart --update-goldens`（2/2 通过）并肉眼复检 `venire_mobile_08_search_results.png`，确认「搜索 | 本地」「小组件看板」与弹泡按钮三者完整展示、无截断无溢出。
