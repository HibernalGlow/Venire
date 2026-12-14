## ADDED Requirements

### Requirement: Emoji Reaction、自定义词表与保存视图云同步及墓碑隔离
系统 SHALL 将作品/画师 Emoji Reaction、显式留存标志、自定义 Emoji 词表与动态保存视图纳入 Ptilo 云同步 `emojiReactions` 域（受 `syncIncludeEmojiReactions` 控制，默认开启）与事务性 ZIP 备份，通过显式 `deletedAt` 墓碑执行三路 LWW 合并，并保持 `ptilo_rust.db` 的 `PRAGMA user_version = 14` 不变。

#### Scenario: 多设备墓碑 LWW 合并与增量同步
- **WHEN** 设备 A 移除某条作品/画师 Reaction、删除自定义 Emoji 或删除保存视图并执行云同步，设备 B 以更旧时间戳的本地状态执行全量或 `.delta` 增量同步，且待上传计数反映本地未同步变更
- **THEN** `deletedAt` 墓碑 SHALL 阻止已删记录在设备 B 复活；三路合并按最新时间戳收敛一致，且同步完成后待上传计数清零

#### Scenario: 同步开关关闭保护与轮盘设置同步
- **WHEN** 某设备关闭 `syncIncludeEmojiReactions` 同步域开关，或仅修改轮盘配置 `reactions.wheelConfig` 与自动收藏开关 `reactions.autoBookmarkOnReact`
- **THEN** 关闭该域开关的设备 SHALL 保留本机 `emojiReactions` 数据不被云端快照覆写；轮盘配置与自动收藏开关 SHALL 随既有设置同步域（`PtiloSettingsStore`）跨设备同步

#### Scenario: Room 基线版本兼容性与 ZIP 备份恢复
- **WHEN** 系统初始化 Reaction 相关表结构并执行事务性 ZIP 备份或恢复
- **THEN** `ptilo_rust.db` SHALL 保持 `PRAGMA user_version = 14` 不变，且 ZIP 恢复 SHALL 原子还原 Reaction、自定义 Emoji 与保存视图数据
