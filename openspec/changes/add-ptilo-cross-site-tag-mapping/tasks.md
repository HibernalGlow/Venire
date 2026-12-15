# 1. Rust 映射层与元数据导入

- [x] `ptilo-dictionary` 新增 `dict_other_names` 表与 `tag_metadata_jsonl` 导入格式（别名 + Other names 合并，未知规范标签跳过）。
- [x] 新增 `cross_site.rs`：拉丁/CJK 键归一化、名称/别名/Other names 三级匹配、`build_cross_site_links` 写入独立 `cross_links` 发布版。
- [x] 新增 `resolve_cross_site`：双向查询、按置信度排序、缺失目标词条优雅降级。
- [x] 单测覆盖元数据合并、三类证据、双向解析与未知标签。
- [x] 新增 `danbooru_wiki_pages_csv` 导入格式：直接消费 `deepghs/danbooru_wikis_full` 的 `wiki_pages.csv`（title + other_names JSON 数组，跳过 is_deleted），写入独立 `danbooru_wiki` 发布版（`wiki_other_names` + LOWER 索引），标签词典零改动。
- [x] 新增预设 `deepghs_danbooru_wiki`（HuggingFace 直链，约 68 MB）。
- [x] 新增 `danbooru_tag_aliases_csv` 导入格式与预设 `deepghs_danbooru_alias`（约 3.7 MB）：只合并 active 别名、跳过同名与未知规范标签，落目标词典 `dict_aliases` 供召回与映射复用。

# 2. RPC / CLI

- [x] `ptilo-engine` 新增 `tags.correspond` 与 `dictionary.crosslink.build` 同步 RPC，并登记到 local dispatch。
- [x] `ptilo-cli` 新增 `dictionary crosslink build` 与 `tags correspond`（不改动既有远端守卫 `tags resolve`）。

# 3. 桥接与 Flutter

- [x] `ptilo_bridge` 新增 `PtiloCrossSiteResolution` / `PtiloCrossSiteLinkCard` 模型与 `correspondTag`，回环传输同步实现。
- [x] 标签百科卡新增「跨站对应」区块（分类 Chip、热度、置信度、证据来源），i18n 补齐 `zh_CN` / `en_US`。
- [x] 详情标签卡默认按词典分类分组（按角色/作品/动画/游戏…，未分类单列），卡内「按分类」可临时关闭；标签文案默认换行完整展示译文，分组时 chip 不重复分类图标。
- [x] 详情页实时设置新增「标签默认按分类分组」开关（`appearance.detailTagsGroupByCategory`，默认开启），标签卡初始化与运行时跟随该偏好，手动切换优先。
- [x] 设置面板预设列表由 `dictionary.presets` 驱动，`deepghs_danbooru_wiki` / `deepghs_danbooru_alias` 自动出现并可一键同步；本地导入对话框补齐 `danbooru_wiki_pages_csv` / `danbooru_tag_aliases_csv` / `tag_metadata_jsonl` 格式选项。
- [x] 设置面板接入跨站映射派生：按钮调用 `dictionary.crosslink.build`（bridge `dictionaryBuildCrossLinks`），展示当前 `cross_links` 条数并回显派生报告（名称/别名/Other names 计数）。

# 4. 验证

- [x] `cargo test -p ptilo-dictionary`：10/10（新增跨站映射用例通过）。
- [x] `flutter test bridges/ptilo_bridge/test/ptilo_dictionary_client_test.dart`：4/4（含 wiki 预设落入 `danbooru_wiki`、别名预设落入 `danbooru` 的断言）。
- [x] `flutter test vendor/ptilo/flutter/test/ui-platform-quality/ptilo_tag_dictionary_and_organize_ui_test.dart`：13/13（新增导入格式下拉、预设按钮、分类分组与默认换行断言）。
- [x] 真实数据（ffdkj Pixiv 169,441 行 + Danbooru 342,361 行 + `danbooru_wiki` 157,255 条 other_names + 22,395 条 active 别名）：派生 **70,276 条映射**（名称 10,722 / 别名 2,167 / other names 57,387），派生耗时 4s；`黒タイツ` 返回一对多 `black_pantyhose` + `pantyhose`；别名独占示例 `しかのこのこのここしたんたん → shikanoko_nokonoko_koshitantan`（copyright，0.85）。

