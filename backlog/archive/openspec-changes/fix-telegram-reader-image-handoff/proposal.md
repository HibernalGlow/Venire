# Proposal

## Why

Telegram 作品详情中的图片没有接通阅读器点击回调，用户只能通过“阅读”操作进入 Rossi Reader。泳道模式下，图片临时文件又在阅读器异步读取前被详情侧清理，导致 Reader 报来源解析器错误。

## What Changes

- 变更分类为 `BUGFIX`、`BEHAVIOR` 与 `INTEGRATION`。
- Telegram 详情图片点击后直接打开 Rossi Reader，同时保留缩放手势和现有“阅读”入口。
- Telegram 气泡内的图片点击通过工作区 Reader collection 回调打开，避免依赖气泡宿主未提供的独立 dispatcher。
- 将 Telegram 临时图片的清理时机绑定到 Reader 会话关闭。打开失败时立即清理，Reader 关闭后清理成功打开的临时文件。
- 为 Telegram 频道讨论区媒体纳入 Reader 预留明确的设置控制和按消息分组行为。默认不自动混入评论媒体，打开设置后按原帖及评论顺序连续阅读。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `module-integration`：外部 Reader 媒体资源在会话关闭前保持可解析，并在会话结束时通知来源释放临时资源。
- `ptilo-telegram-reader`：Telegram 单图 Reader 移交和讨论区媒体收录设置。

## Impact

- `vendor/ptilo/flutter`：Telegram 详情与气泡媒体点击、图片临时文件生命周期、讨论区媒体设置和针对性测试。
- `vendor/ptilo/rust` 及其 `tgcli` 接口：若当前 MTProto 契约尚未提供频道讨论串读取，则补齐评论媒体发现所需的读取接口与测试。
- `flutter/packages/venire_contracts`：增加 Reader 会话关闭回调。
- `flutter/modules/module_rossi` 与 `vendor/rossi`：传递会话关闭回调，并在 Reader 页面卸载时通知来源。
- `openspec/ids.yaml`：为外部 Reader 媒体会话生命周期登记稳定 ID。

## Out of Scope

- 不修改图片预览外观、阅读器布局、Telegram 网络协议或视频播放流程。
- 不修改正在进行的 Telegram 搜索气泡变更，也不批量更新其他 capability。
