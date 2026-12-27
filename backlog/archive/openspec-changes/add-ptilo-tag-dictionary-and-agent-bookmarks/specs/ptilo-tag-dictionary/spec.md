# ptilo-tag-dictionary Specification

## ADDED Requirements

### Requirement: 多站点词典三层物理隔离存储
系统 SHALL 将标签词典按“公共只读词典（`.freya/shared/dictionaries/ptilo/`）”、“跨站显式概念桥接（`cross_links`）”与“用户自定义及在线缓存库（`ptilo_tag_user.db`）”三层物理隔离落盘，且 SHALL NOT 修改 `ptilo_rust.db` 的 `PRAGMA user_version = 14`。公共词典更新或回滚期间 SHALL NOT 写入或覆盖用户修订记录。

#### Scenario: 公共词典升级保留用户修订
- **WHEN** 用户已为某个标签写入锁定态人工中文译名，随后公共词典完成新版导入与切换
- **THEN** 查询该标签时系统 SHALL 继续返回用户人工译名，且公共词典升级事务 SHALL NOT 打开或修改 `ptilo_tag_user.db`

#### Scenario: 跨站标签命名空间隔离
- **WHEN** `danbooru`、`e621`、`pixiv` 与 `pawchive`（按 `service` 细分）分别查询或写入同名标签
- **THEN** 系统 SHALL 按 `(site_namespace, sub_scope)` 独立存储与解析，SHALL NOT 将不同站点的标签体系强制合并，也 SHALL NOT 将 Booru 词典条目标为 Pawchive 原生标签

### Requirement: 五概念分离与确定性译名解析
系统 SHALL 严格区分 `raw_tag`（站内原始参数）、`canonical_tag`（站内 alias 归约标准标签）、`aliases`（检索别名）、`translations`（带 `source`/`revision`/`confidence`/`is_locked` 溯源的展示译名）与 `description`（释义与分类）。展示译名裁决 SHALL 遵循 `UserManualLocked > UserManual > SiteNative > CuratedCommunity > OnlineCache > CrossSiteInherited > LlmFallback` 顺序，检索别名 SHALL NOT 污染正式展示译名。

#### Scenario: 多语别名召回但展示正式译名
- **WHEN** 用户使用别名或中文关键词在某站点词典检索标签
- **THEN** 系统 SHALL 通过 `aliases` 与 FTS5 索引召回对应的合法 `canonical_tag` 与 `raw_tag`，并展示 `translations` 中最高优先级的正式译名

#### Scenario: 被动沉淀与按需在线补充
- **WHEN** 业务流程收到 Pixiv App API 返回的 `translated_name`、Booru Wiki/Tag 元数据或 Pawchive 帖子标签
- **THEN** 系统 SHALL 被动沉淀至本地缓存或按 `(site_namespace, service)` 隔离的观察表；Pixiv Web `/ajax/tag/info` 与 LLM 兜底 SHALL 仅在调用方显式启用时触发，不阻塞默认离线查询

### Requirement: 零信任安全导入与原子版本回滚
系统 SHALL 通过只读防御模式（拒绝触发器与可疑结构、校验必需表列与最小行数阈值）从第三方 SQLite 或 JSONL/PO 补丁中抽取纯数据行，重建受控运行时库并执行 `PRAGMA integrity_check` 后再原子更新 `manifest.json`，同时保留上一可用版本以支持一键回滚。

#### Scenario: 拒绝恶意或损坏的上游 SQLite 包
- **WHEN** 导入的第三方 SQLite 包含触发器、缺少必需列、为空库或未通过完整性校验
- **THEN** 系统 SHALL 中止导入、保留现有活跃版本与用户库零变更，并返回结构化错误

#### Scenario: 回滚到上一稳定版本
- **WHEN** 调用词典回滚操作指向先前的已校验版本
- **THEN** 系统 SHALL 校验目标版本文件完整性与 SHA-256 后原子切换 `manifest.json`，后续查询立即命中旧版公共词典
