# Tasks

## 1. Reader 会话资源生命周期

- [x] 1.1 在 `ReaderSessionDelegate` 增加可选的 Reader 关闭回调，由 module_rossi 转交给 Rossi 外部媒体会话，并在 `openspec/ids.yaml` 登记稳定 ID；contracts 与 module_rossi 回调透传定向测试通过。完整 module_rossi 套件另有一条既有视频请求 ID 查找断言失败。
- [ ] 1.2 Rossi Reader 页面捕获当前外部媒体会话的关闭回调，并在页面卸载时通知来源；添加针对性生命周期测试，验证关闭和替换均释放对应会话资源。真实 Telegram 账号场景标记 Needs Verification。

## 2. Telegram 图片 Reader 移交

- [x] 2.1 Telegram 详情大图轻点触发既有 Reader 移交回调，同时保留 InteractiveViewer 缩放；针对性 Widget 测试验证点击回调只触发一次，双指缩放矩阵发生变化。
- [ ] 2.2 将 Telegram 临时图片清理绑定 Reader 关闭回调，handoff 失败时立即清理；在 Ptilo 测试中验证成功会话期间解析器返回有效文件，关闭后文件删除，失败路径无残留。
- [x] 2.3 气泡图片点击通过 `onHandoffWorks` 进入宿主 Reader collection；定向 Widget 测试确认单项媒体和评论媒体进入 collection，图片可解析且 Reader 关闭后临时文件被删除。
- [ ] 2.4 支持按频道原帖发现关联讨论串媒体，并增加默认关闭、可持久化的评论媒体收录设置；Reader 媒体缩略图按原帖与评论消息分组，切换分组后收起前组。

## 3. 集成验证

- [ ] 3.1 运行相关 Flutter 测试、`openspec validate fix-telegram-reader-image-handoff --strict` 与 `git diff --check`；记录受并行工作区编译错误影响的验证和未运行的真实账号场景。OpenSpec strict 已通过，静态分析已通过，定向 Flutter 测试被并行改动中的 `telegram_work.dart` 两处 `IconButton.tonal` 编译错误阻塞。

## Out of Scope

- 不做视觉截图对比、真实 Telegram 登录或账号媒体检查。
- 不更新 Ptilo 迁移账本，不归档其他 OpenSpec 变更。
