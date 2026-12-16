# Proposal

## Why

Telegram 作品详情中的图片没有接通阅读器点击回调，用户只能通过“阅读”操作进入 Rossi Reader。泳道模式下，图片临时文件又在阅读器异步读取前被详情侧清理，导致 Reader 报来源解析器错误。

## What Changes

- 变更分类为 `BUGFIX`、`BEHAVIOR` 与 `INTEGRATION`。
- Telegram 详情图片点击后直接打开 Rossi Reader，同时保留缩放手势和现有“阅读”入口。
- 将 Telegram 临时图片的清理时机绑定到 Reader 会话关闭。打开失败时立即清理，Reader 关闭后清理成功打开的临时文件。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `module-integration`：外部 Reader 媒体资源在会话关闭前保持可解析，并在会话结束时通知来源释放临时资源。

## Impact

- `vendor/ptilo/flutter`：Telegram 详情媒体点击、图片临时文件生命周期和针对性测试。
- `flutter/packages/venire_contracts`：增加 Reader 会话关闭回调。
- `flutter/modules/module_rossi` 与 `vendor/rossi`：传递会话关闭回调，并在 Reader 页面卸载时通知来源。
- `openspec/ids.yaml`：为外部 Reader 媒体会话生命周期登记稳定 ID。

## Out of Scope

- 不修改图片预览外观、阅读器布局、Telegram 网络协议或视频播放流程。
- 不修改正在进行的 Telegram 搜索气泡变更，也不批量更新其他 capability。
