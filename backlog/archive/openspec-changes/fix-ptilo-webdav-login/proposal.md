## Why
每次打开 WebDAV 设置都像丢失了密码，测试连接和实际同步的失败也难以区分。
## What Changes
BUGFIX / BEHAVIOR / VISUAL。复用 FlClash 登录表单交互，明确显示保存状态，校验目标并验证实际传输。
## Capabilities
### Modified Capabilities
- ptilo-cloud-sync（关联 feature.ptilo.cloud_sync_status_indicator）
## Impact
影响共享设置组件、Ptilo 同步和验证。范围外为切换到其他服务商、修改用户备份及批量生成其他 capability。
