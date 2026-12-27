## ADDED Requirements

### Requirement: 第 3 层用户标签数据云同步与墓碑隔离
系统 SHALL 仅将第 3 层用户持久化标签资产（`user_tag_overrides`、`user_tag_aliases`、`bookmark_local_tags`）经由显式 `user_sync_tombstones` 删除墓碑以 `tagDictionaryUser` 域接入 Ptilo 云同步（全量 / `.delta` 增量 / 待上传计数）与事务性 ZIP 备份，受 `syncIncludeTagDictionary` 开关控制；第 1/2 层大型公共词典文件与瞬时缓存（`online_tag_cache`、`observed_archive_tags`）SHALL NOT 进入云端同步快照，且 `ptilo_rust.db` SHALL 保持 `PRAGMA user_version = 14`。

#### Scenario: 跨设备删除传播与同步禁用保护
- **WHEN** 设备 A 删除某条用户标签覆盖或作品本地标签并同步至云端，设备 B 以时间戳较旧的本地状态执行三路合并；或某设备关闭 `syncIncludeTagDictionary`
- **THEN** 删除墓碑 SHALL 阻止被删记录在设备 B 复活；关闭该域开关的设备 SHALL 保留本机第 3 层数据不被覆写，且公共词典表与 `online_tag_cache` 不出现在云端快照中
