# Tasks

## 1. 旧同步基线计数

- [ ] 1.1 更新 Rust 待同步比较逻辑，让远端基线缺失且基线前已存在的设置键不计入待同步数，同时保留基线后新增设置的计数；用 `cargo test -p ptilo-engine sync_status_reports_pending_changes_against_last_sync_base` 与新增回归测试验证。Needs Verification
- [ ] 1.2 覆盖无更新时间与重复 `presetWorks` 域，确认未知更新时间按待同步处理且重复域只计一次；用 `cargo test -p ptilo-engine` 的聚焦测试验证。Needs Verification

## 2. 顶栏动效回归

- [ ] 2.1 将测试改为检查旧云朵旋转包装不存在，并保留图片加载样式映射、角标及失败动效断言；用 `flutter test test/state-bridges/ptilo_sync_action_test.dart` 验证。Needs Verification
- [ ] 2.2 核对设置页成功同步后的角标刷新接线并补足必要测试；用对应 Flutter 测试验证。Needs Verification

## 3. 集成校验

- [ ] 3.1 运行 `openspec validate --specs --strict`、子模块 `git diff --check` 与聚焦 Rust / Flutter 测试，记录任何既有失败或未做的实机验证。Needs Verification

## Out of Scope

- 不执行 WebDAV / GitHub 同步，不写入本地数据库，也不制作未经授权的真机截图证据。
