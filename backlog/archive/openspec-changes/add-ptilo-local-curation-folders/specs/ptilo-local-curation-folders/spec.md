# ptilo-local-curation-folders Specification

## Purpose
定义 Ptilo 跨站本地画单分组、画单元数据与自定义封面、批量条目管理、排序以及向后兼容云同步契约。

## ADDED Requirements

### Requirement: 自定义画单分组与无损解散
系统 SHALL 支持通过 `curation.groups.*` 创建、重命名、排序和删除画单分组；删除分组时 SHALL NOT 删除其下画单，而是将其 `groupKey` 置空归入未分组。

#### Scenario: 删除分组保留其下画单
- **WHEN** 调用方删除一个包含若干画单的分组
- **THEN** 该分组 SHALL 被移除，且原属于该分组的画单全部保留并更新为 `groupKey = ""`

### Requirement: 跨站画单元数据、置顶排序与封面回退
系统 SHALL 支持画单的创建、编辑（名称、简介、分组、置顶、自定义封面）、删除与重排；封面解析 SHALL 依次回退：自定义本地封面路径、显式指定作品封面、画单内首条作品封面。

#### Scenario: 查询画单列表按置顶与排序输出
- **WHEN** 调用 `curation.folders.list`
- **THEN** 系统 SHALL 先返回 `isPinned = true` 的画单，再按 `sortOrder ASC, updatedAt DESC` 排序，并附带准确的 `itemCount`

#### Scenario: 删除画单同步清理条目
- **WHEN** 调用 `curation.folders.delete` 删除画单
- **THEN** 系统 SHALL 同步删除该画单下的所有条目记录，不影响其他画单或原始收藏镜像

### Requirement: 跨站作品批量管理、去重与归属查询
画单条目 SHALL 以 `(folderId, sourceId, workId)` 作为唯一复合主键以支持跨站混排；`curation.items.batch_add`、`batch_remove`、`move` 与 `reorder` SHALL 在单事务内执行并保持幂等。

#### Scenario: 批量添加重复作品保持幂等
- **WHEN** 向同一画单批量添加包含已存在 `(sourceId, workId)` 的作品列表
- **THEN** 系统 SHALL 跳过已存在条目、仅插入新条目，并返回准确的 `added`、`skipped` 与 `total` 计数

#### Scenario: 跨画单移动并去重
- **WHEN** 将作品从画单 A 移动至已包含该作品的画单 B
- **THEN** 系统 SHALL 移除画单 A 中的记录且不在画单 B 中产生重复记录

#### Scenario: 查询单作品所属画单
- **WHEN** 调用 `curation.work.memberships` 传入 `(sourceId, workId)`
- **THEN** 系统 SHALL 返回包含该作品的全部 `folderIds` 列表

### Requirement: 画单域独立字段向后兼容同步
云同步导出与恢复 SHALL 使用独立顶层字段 `curationFolders` 保存分组、画单与条目，空数据时 SHALL 省略该字段，避免破坏旧客户端与既有备份格式。

#### Scenario: 同步导出隔离画单数据
- **WHEN** 用户未创建任何画单或分组并执行云同步导出
- **THEN** 同步信封 SHALL 省略 `curationFolders` 字段且不影响既有同步域
