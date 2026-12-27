## ADDED Requirements

### Requirement: 跨站标签映射层派生与双向解析
系统 SHALL 在两份独立公共词典（如 `pixiv` 与 `danbooru`）之上派生出独立的 `cross_links` 映射发布版，并 SHALL 通过 `tags.correspond` 返回源词卡与全部对应词卡；映射过程 SHALL NOT 改写任一源词典或用户第 3 层数据。

#### Scenario: 从名称、别名与 Wiki Other names 派生映射
- **WHEN** 源、目标词典均已导入且执行 `dictionary.crosslink.build`
- **THEN** 系统 SHALL 按证据分层生成对应关系（名称 0.95 / 别名 0.85 / Wiki other names 0.80），同一 `(source, target)` 仅保留最高置信度证据，并在报告中返回各证据计数与总链接数

#### Scenario: 中文标签经 Wiki Other names 反查 Danbooru
- **WHEN** 用户解析 Pixiv 标签 `黒タイツ`，其 Danbooru 对应词条仅通过 Wiki `Other names` 命中 `pantyhose`
- **THEN** `tags.correspond` SHALL 返回 `targetCanonical = pantyhose`、`matchedVia = danbooru_other_name`、置信度 0.8，并携带 Danbooru 分类、投稿数与译名

#### Scenario: 双向解析与缺失词条
- **WHEN** 用户以 Danbooru 标签 `pantyhose` 解析，或解析一个两侧都不存在/无映射的标签
- **THEN** 反向查询 SHALL 返回对应 Pixiv 词条；无映射时 SHALL 返回空 `links` 而非报错或伪造对应关系

### Requirement: 词典增强元数据导入与 Other names 隔离
系统 SHALL 支持以 `tag_metadata_jsonl` 输入格式把外部别名与 Wiki `Other names` 合并进目标站点活跃版本，并 SHALL 将 `other_names` 与召回别名（`dict_aliases`）物理隔离存储。

#### Scenario: 直接导入完整 Wiki other_names 镜像
- **WHEN** 用户同步预设 `deepghs_danbooru_wiki` 或以 `danbooru_wiki_pages_csv` 导入 `wiki_pages.csv`
- **THEN** 系统 SHALL 解析 `title` 与 JSON 数组形式的 `other_names`，跳过 `is_deleted = True` 的页面，仅增强已存在的规范标签，并 SHALL 不要求任何实时 Danbooru API 请求

#### Scenario: 导入 Danbooru 别名表
- **WHEN** 用户同步预设 `deepghs_danbooru_alias` 或以 `danbooru_tag_aliases_csv` 导入别名表
- **THEN** 系统 SHALL 仅合并 `status = active` 的别名，跳过同名与目标词典中不存在的规范标签，并让该别名同时可用于站内召回与跨站映射证据（`danbooru_alias`，置信度 0.85）

#### Scenario: 合并元数据但不制造占位词条
- **WHEN** 导入 `{"name":"pantyhose","aliases":["tights"],"otherNames":["黒タイツ"]}` 且词典中不存在 `ghost_tag`
- **THEN** 系统 SHALL 为已存在的规范标签写入别名与 other names，SHALL NOT 为未知规范标签创建占位行，并 SHALL 在词卡中分别返回 `aliases` 与 `otherNames`

### Requirement: 跨站映射的 CLI 与 Flutter 展示
系统 SHALL 暴露 `ptilo dictionary crosslink build` 与 `ptilo tags correspond` 命令，并在 Flutter 标签百科卡中展示跨站对应词条（站点、规范标签、置信度、证据来源、分类与热度），所有文案 SHALL 经 slang `zh_CN` / `en_US` 管理。

#### Scenario: 设置面板同步 Wiki 与别名数据源
- **WHEN** 用户打开标签词典设置面板
- **THEN** 系统 SHALL 渲染后端 `dictionary.presets` 返回的全部预设（含 `deepghs_danbooru_wiki` 与 `deepghs_danbooru_alias`），允许一键同步；本地导入对话框 SHALL 提供 `danbooru_wiki_pages_csv` 与 `danbooru_tag_aliases_csv` 格式

#### Scenario: 详情标签按词典分类分组与默认换行
- **WHEN** 用户在作品详情查看标签卡
- **THEN** 标签文案 SHALL 默认换行完整展示（不省略翻译），标签卡 SHALL 默认按角色/作品/动画/游戏等词典分类分组展示（可在卡内关闭），未收录分类的标签归入「未分类」，分组标题已承载分类图标时标签 chip SHALL NOT 重复显示同一图标

#### Scenario: 详情页设置默认启用分类分组
- **WHEN** 用户在详情页「⋮ → 实时设置」打开「标签展示」查看「标签默认按分类分组」（默认开启）
- **THEN** 该偏好 SHALL 持久化到设置库并即时作用于已打开的详情标签卡；关闭后标签卡 SHALL 恢复原始标签流，卡内「按分类」按钮仍可临时覆盖当前卡片的选择

#### Scenario: 设置面板派生跨站映射
- **WHEN** 用户在标签词典设置面板点击「重建映射表」
- **THEN** 系统 SHALL 调用 `dictionary.crosslink.build`（默认 `source=pixiv`、`target=danbooru`）重建 `cross_links` 发布版，并在面板回显总映射数与名称/别名/Other names 三类证据计数，同时把 `cross_links` 作为独立发布版展示当前条数

#### Scenario: 百科卡展示跨站对应
- **WHEN** 用户打开某个已建立映射的标签百科卡
- **THEN** 卡片 SHALL 展示跨站对应区块（含对方分类/热度/置信度/证据来源），无映射时 SHALL 不显示该区块，且 SHALL NOT 因映射层缺失而报错
