# Tasks

## 1. 共享视频播放器控制条

- [x] 1.1 将播放器右上角下载、Fushi 工具、外部窗口与后端操作迁入自适应底部控制条；专测 `Embedded video actions remain in the lower control region` 通过。整份测试文件另有原有 shader 资源缺失失败，见验证记录。
- [x] 1.2 从活动 transport ID 显示 Rossi、Fushi、WebView 后端标识；Rossi↔Fushi 与 Rossi↔WebView 专测均通过。

## 2. Rossi Reader 集成与证据

- [x] 2.1 验证播放器操作已离开标题栏区域，底栏操作位置测试与 `venire_window_chrome_test.dart` 全部通过。Rossi 阅读器集成测试因子模块中既存生成文件缺失而无法编译。
- [ ] 2.2 生成并检查嵌入式视频全屏中英基线截图，确认拖动区、右上角操作可达性和后端标识布局；报告视觉对账结果与尚未实测的平台。
- [x] 2.3 运行播放器操作位置、Rossi/Fushi/WebView transport 切换测试与 `openspec validate --specs --strict`，并核对 `git diff --check`。
- [x] 2.4 为独立挂载的 Rossi Reader 增加 `EmbeddedRossiRiverpodScope`，Consumer widget 回归测试通过；全量 Reader 测试仍被书架参数编译错误阻断。

## 3. 子模块指针

- [ ] 3.1 在 Rossi `venire` 分支完成独立子模块提交后，单独更新 Venire 主仓 gitlink 并验证指针一致；本轮不提交，避免把已有并行改动并入提交。

## Out of scope

- 不改变全仓迁移账本状态，也不声称完成 Rossi/Fushi 播放器整体迁移或完整视觉 parity。
