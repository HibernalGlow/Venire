## Context

`ptilo_bookmark_states` 记录本机对 Pixiv 作品的收藏/取消收藏，`ptilo_kv_blob` 的 `venire_bookmark_states` 记录非数字作品状态。现有云同步域包含 `keeps`、`collections` 等，但没有收藏状态；`mirror.sync` 只写镜像表，不写状态表。详情页读取 `bookmarkedIds`，该集合主要来自状态表和收藏页的镜像映射。

## Goals / Non-Goals

- Goal：两台设备只做一次云同步即可交换收藏状态；取消收藏不会被旧设备复活。
- Goal：同步期间的新收藏/取消收藏不被云快照覆盖。
- Non-Goal：同步整张收藏镜像表；Non-Goal：替代 Pixiv 收藏接口或自动改远端收藏。

## Decisions

- 新增快照域 `bookmarkStates`，结构为 `{ states: [{accountId, illustId, bookmarked, updatedAt}], blobs: [{key, value, updatedAt}] }`，归属 `syncIncludeCollections` 开关。
- 三路合并使用现有 `item_key_merge_arrays`：states 以 `accountId:illustId` 为键，blobs 以 `key` 为键，`updatedAt` 为 LWW 分数；同分时遵循 `remote_preferred`。
- `bookmarked = false` 与 `value = "0"` 作为墓碑保留，不按远端缺失删除；旧客户端缺少该域时整域保留本地，避免清空。
- 落库使用 `ON CONFLICT ... WHERE excluded.updatedAt >= 现值`，防止云快照覆盖同步期间更新更晚的本地编辑。
- 云同步完成后由 Flutter 读取 `bookmark_state.list` 回灌 `bookmarkedIds`，并把结果 hydrate 回 Crux 影子状态；不回读整份运行时快照，避免丢掉列表 DTO 刚带来的临时已收藏项。
- 旧 CMP 快照、增量 delta 与 ZIP 导入导出沿用现有域注册点；ZIP 备份是否包含该域不在本次范围。

## Risks / Trade-offs

- 状态表会随用户操作增长；只存布尔与时间戳，数量级远小于镜像表，可接受。
- 设备时钟偏差会造成 LWW 误判；沿用现有云同步对时钟的假设，并在同步期间用 CAS 保护本地新编辑。
- 外部作品的 blob 状态与 Pixiv 数字状态分两条数组，键格式不同；合并函数分别处理，避免键冲突。

## Migration

- 旧快照没有 `bookmarkStates`：首次同步时本地域作为新增项推送，远端不会被清空。
- 已存在的本地状态无需迁移；下次同步自动进入快照。
