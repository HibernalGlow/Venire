# 跨站标签映射层（Pixiv ⇄ Danbooru）

## Why

Pixiv 词库的分类只覆盖「作品/角色/通用」等命名空间，动作、服装、姿势全部落在 `general`；Danbooru 词库虽然有分类、别名与 Wiki `Other names`（例如 `黒タイツ → pantyhose`），但两侧标签体系并不一致，不能把一份词典改成另一份。

因此需要一个独立的跨站映射层：两份原始词典保持只读独立，Rust 后端负责派生对应关系、缓存结果，并向 CLI / Agent / Flutter 暴露统一解析接口。后续接 Gelbooru、e621 等站点时复用同一层。

## What Changes

- **词典增强导入**：新增 `tag_metadata_jsonl` 输入格式，把外部别名（`tag_aliases`）与 Wiki `Other names` 合并进目标站点活跃版本；未知规范标签不生成占位行；`dict_other_names` 与召回别名物理分离。
- **Wiki 独立发布版**：完整 Wiki 镜像（`wiki_pages.csv`）写入独立 `<site>_wiki` 发布版（`wiki_other_names` + 索引），刷新 Wiki 不再重建 34 万行标签词典，版本/回滚互不干扰。
- **别名导入**：新增 `danbooru_tag_aliases_csv`，把 active 别名合并进目标词典（`dict_aliases`），补足旧名/拼写变体；与召回、词卡展示、跨站映射共用一份数据。
- **映射派生**：`dictionary.crosslink.build` 从两份已导入词典派生 `cross_links` 发布版，证据分层为名称（0.95）/ 别名（0.85）/ Wiki other names（0.8）。
- **统一解析**：`tags.correspond` 返回源词卡 + 全部对应词卡（对方分类、热度、别名、Other names），支持双向查询。
- **CLI**：`ptilo dictionary crosslink build`、`ptilo tags correspond`。
- **Flutter**：`PtiloCoreClient.correspondTag` 与标签百科卡中的「跨站对应」区块，展示对方分类/热度/置信度/证据来源。
- **批量 other_names 来源**：优先使用现成完整镜像 `deepghs/danbooru_wikis_full` 的 `wiki_pages.csv`（约 68 MB，含全部 Wiki `other_names`），新增 `danbooru_wiki_pages_csv` 导入格式与预设，落独立 `danbooru_wiki` 发布版；`tag_metadata_jsonl` 保留给自定义导出。
- **不做**：不合并两份词典、不改写 Pixiv 原生标签、不自动上传反向映射、不内置 Danbooru API 翻页爬虫。

## Impact

- Affected specs: `ptilo-cross-site-tag-mapping`（新增）
- Affected code: `vendor/ptilo/rust/crates/ptilo-dictionary`、`ptilo-engine`（RPC）、`ptilo-cli`、`bridges/ptilo_bridge`、`vendor/ptilo/flutter`
- 数据：新增 `dict_other_names` 表；`cross_links` 复用既有发布/回滚机制。
