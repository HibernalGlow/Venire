# Proposal

## Why

现有同步动效测试把进度环内部的旋转也判成云朵旋转，导致回归测试失败，无法确认实际需求。旧数据库仍使用远端合并快照作为计数基线时，较早写入且后来未包含在远端快照中的旧设置键会一直贡献待同步数量，角标因此停在 `99+`。

## What Changes

- **BUGFIX / BEHAVIOR**：比较待同步设置时，结合基线快照时间和设置更新时间识别基线前已存在、但远端快照未记录的旧键。基线之后新增或修改的设置仍计入待同步数。
- **BUGFIX / BEHAVIOR**：保留规范化本地基线优先、去除重复收藏域和忽略旧版 `settingsJson` 的现有规则，并补充旧数据库无本地基线时的回归测试。
- **VISUAL / BEHAVIOR**：顶栏同步中指示器继续读取详情页图片加载样式，云朵保持静止；测试只检查旧云朵旋转包装不存在，不把进度环自身的旋转判为失败。
- **BEHAVIOR**：同步成功后刷新角标计数，失败时保留真实待同步状态。

## Capabilities

### New Capabilities

- `ptilo-cloud-sync`：顶栏同步状态、动效与待同步计数。本 capability 尚未出现在主规格目录，本变更建立其主规格。

### Modified Capabilities

无。

## Impact

- 涉及 `vendor/ptilo/rust/crates/ptilo-engine` 的待同步快照比较及测试。
- 涉及 `vendor/ptilo/flutter` 的同步图标测试与同步设置完成后的计数刷新。
- 关联稳定 ID `feature.ptilo.cloud_sync_status_indicator` 与 `feature.ptilo.cloud_sync_pending_count`。
- 变更分类为 **BUGFIX、BEHAVIOR、VISUAL**。

## Out of Scope

- 不更改 WebDAV / GitHub 同步协议、凭据、冲突策略或远端数据。
- 不直接对用户的真实远端执行同步，也不修改本地数据库内容。
- 不批量创建或迁移其他 capability 规格。
