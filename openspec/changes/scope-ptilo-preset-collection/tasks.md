## 1. 按站采集

- [x] 1.1 绑定预设来源，隔离结果和断点。Rust 预设、采集、同步及 Booru 适配测试 42 项通过，Flutter Rust Bridge 测试 2 项通过。使用本地 HTTP 服务验证两种站点的请求、分页及改绑。
- [x] 1.2 通过 macOS 应用和 Rust 后端实采指定 Danbooru 标签，回读并核对数据库。公开接口在安全筛选下返回 7 页共 690 条，编号无重复，标签、预览和原图地址齐全。未加载到账户凭据，登录态采集仍未验证。

## 2. 局部切换

- [x] 2.1 接入搜索预设、本地榜、保存和编辑。Flutter 相关测试 31 项通过，覆盖窄屏、局部切换、综合列表返回、同名更新和改绑。静态分析及 macOS 调试构建通过。
- [x] 2.2 运行变更与全量规格严格校验。当前变更通过。全量规格 9 项通过，ptilo-reader-auto-save 的 Purpose 长度不足。未做设备截图对照。

## 3. 多标签与多站预设

- [x] 3.1 Rust 持久化、按站采集及混合分页，复用 JSON 桥接。修改边界：`vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/preset_sources.rs`（`sites`/`stored`/`select`/`scope`/`count`/`interleave`，`select` 规范化带前缀站点 ID 如 `booru.danbooru`）、`search_presets_and_ranking.rs`、`search_presets_and_ranking/collection_runs.rs`、`search_presets_and_ranking/list_query.rs`、`service/local_ranking_collect.rs`、`service/local_ranking_collect/external.rs`、`service/local_ranking_collect/site_tests.rs`；桥接层 `bridges/ptilo_bridge/lib/src/ptilo_core_client_ranking.dart`（`sourceId` 透传）及 `bridges/ptilo_bridge/test/ptilo_local_ranking_frb_test.dart`。
- [x] 3.2 选择器、编辑器、保存入口和局部切站。修改边界：`vendor/ptilo/flutter/lib/core/ptilo_workspace_models.dart`（`PtiloSearchPreset.providerIds`）、`workspace/ptilo_workspace_preset_actions.dart`（`saveSearchPreset` 显式 `hideAi`/`hideR18`、多标签离线分词、`clearLocalRankingForPreset` 按站清空、混合批次映射）、`workspace/ptilo_workspace_preset_gallery_actions.dart`、`workspace/ptilo_workspace_local_ranking_pages.dart`、`workspace/ptilo_workspace_local_ranking_run_actions.dart`、`shell/ptilo_local_site_picker.dart`（`PtiloSiteMenu` 复用及综合模式 `Icons.hub_outlined`）、`shell/site_i18n/{zh_CN,en_US}.i18n.json` 与生成物；Yoin 风格界面重构 `features/search/ptilo_search_preset_fields.dart`（`PresetNameField`/`PresetTagField`/`PresetSitesField`）、`features/search/ptilo_search_preset_edit_dialog.dart`、`features/search/ptilo_local_ranking_preset_gallery.dart`（`PtiloPresetCoverThumb`/`PtiloPresetSiteMetaRow`）、`features/search/ptilo_local_ranking_preset_selector.dart`（新建/筛选/快捷菜单）、`features/search/ptilo_search_board_widgets.dart`（看板预设编辑入口）及 `features/discover/ptilo_local_ranking_board.dart`（跨站同 ID `ValueKey` 与综合模式来源角标）。
- [x] 3.3 验证跨站同编号、断点、窄屏及规格，记录补丁边界。实测通过：`cargo test -p ptilo-engine -- search_presets_and_ranking local_ranking`（32/32）、`cargo build -p ptilo-frb`、真实 FRB 桥接测试 `ptilo_local_ranking_frb_test.dart`（2/2，覆盖跨站同 ID 混合分页、单站清空与筛选前分页）、`dart analyze`（0 issues）、Flutter 预设测试套件（30/30：`ptilo_local_ranking_{sites,preset_gallery,collection_ui,toolbar,pages,resume}_test.dart` 含窄屏 `zh_CN`/`en_US` 切换、多标签/多站保存重开与流式同 ID；连同临时渲染测试共 31/31）。临时渲染 5 张深浅色手机/桌面预览截图已完成人工视觉检查并修复 6 处打磨点后清理临时测试文件。遗留项：`ptilo_search_full_parity_test.dart` 存在与预设无关的既有搜索岛改动失败（缺少 `TranslationProvider` 包裹及 `VenireSelectablePill` 断言变化）；登录态外站采集与 golden 基线 `10_local_ranking_selector` 刷新未在本轮执行。
