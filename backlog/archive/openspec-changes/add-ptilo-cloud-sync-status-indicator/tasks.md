## 1. Rust 待上传计数

- [x] 1.1 `local_extended/sync_pending.rs` 对比当前快照与 `__sync_base_snapshot__`，按域与记录身份计数。
- [x] 1.2 `sync.status` 返回 `pendingChanges`，无基线时为 0。
- [x] 1.3 单元测试覆盖对象 / 数组 / 身份记录 / 时间戳忽略。

## 2. Flutter 状态与顶栏

- [x] 2.1 控制器维护 `syncPhase` 与 `pendingSyncCount`，手动同步成功 / 失败停留后自动复位。
- [x] 2.2 工作区外壳挂 `PtiloSyncStatusScope`；顶栏同步动作改用 `PtiloSyncActionGlyph`。
- [x] 2.3 角标显示待上传数（>99 收敛），0 条隐藏；减少动态效果时禁用旋转与抖动。
- [x] 2.4 中英文 i18n 文案并重新生成 slang。

## 3. 验证

- [x] 3.1 `cargo test -p ptilo-engine sync_pending`（2 passed）。
- [x] 3.2 `cargo test -p ptilo-engine sync_status_reports_pending_changes`（1 passed）。
- [x] 3.3 `flutter test test/ptilo_sync_action_test.dart`（4 passed）。
- [x] 3.4 `dart analyze` 改动文件无新增问题。
