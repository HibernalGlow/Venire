# Tasks

## 1. 共享视频播放器控制条

- [ ] 1.1 将播放器右上角下载、Fushi 工具、外部窗口与后端操作迁入自适应底部控制条，运行 `flutter test packages/venire_media_player/test/media_player_ui_test.dart` 验证原有控制与可达性。
- [ ] 1.2 从活动 transport ID 显示 Rossi、Fushi、WebView 后端标识，并为三类后端和切换状态添加 Widget 测试，运行同一播放器测试文件。

## 2. Rossi Reader 集成与证据

- [ ] 2.1 验证嵌入标题栏拖动区域不覆盖底部播放器动作，添加覆盖层命中测试并运行 Rossi `reader_video_bottom_bar_test.dart` 与标题栏相关测试。
- [ ] 2.2 生成并检查嵌入式视频全屏中英基线截图，确认拖动区、右上角操作可达性和后端标识布局；报告视觉对账结果与尚未实测的平台。
- [ ] 2.3 在主仓单独更新 Rossi gitlink，并运行受影响的 Flutter 分析与 `openspec validate --specs --strict`。

## Out of scope

- 不改变全仓迁移账本状态，也不声称完成 Rossi/Fushi 播放器整体迁移或完整视觉 parity。
