## 1. 宿主接入
- [x] 1.1 共享浏览器、选区动作及双实例隔离，运行共享包 flutter test --no-pub。Unknown/Needs Verification：原生 WebView 焦点。
- [x] 1.2 接入 Rossi 泳道与 Reader，运行 Rossi 定向 flutter test --no-pub。Unknown/Needs Verification：真机播放。
- [x] 1.3 接入 Ptilo 气泡、搜索与详情，运行 Ptilo 定向 flutter test --no-pub。Unknown/Needs Verification：真机气泡保活。
## 2. 验收
- [ ] 2.1 双窗口实测导航、右键、发送、反向关闭与重复打开（已通过 `flutter/apps/unified/test/otoban_dual_host_browser_test.dart` 与 `openspec validate share-otoban-browser-workspaces --strict`；真机/真窗口原生 WebView 实测待执行）。Unknown/Needs Verification：桌面与移动平台差异。
## Out of Scope
不发布、不提交、不作迁移完成声明。
