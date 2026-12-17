# Proposal

## Why

作品详情页的视频由共享播放器启动后，用户通过“在阅读器中打开”进入 Rossi Reader 时，Reader 会重新创建 transport 并重新打开视频，造成播放中断和等待。跨模块交接应把当前播放会话交给 Reader，让视频从原播放状态连续显示。

## What Changes

- 变更分类为 `FEATURE`、`BEHAVIOR`、`INTEGRATION`。
- 定义详情页至 Reader 的播放会话接管契约，保持同一视频 transport 与当前播放位置。
- 在共享播放器、`OpenMediaRequest` 和 Rossi Reader 的宿主接线中贯通会话交接与所有权转移。
- 增加兼容性行为测试，覆盖会话成功接管、交接失败时的安全恢复，以及普通图片阅读请求不受影响。

## Capabilities

### New Capabilities

- 无。

### Modified Capabilities

- `module-integration`：新增跨模块视频会话接管要求（`feature.media.reader_session_handoff`）与详情页视频进入 Reader 的媒体请求要求（`feature.media.detail_video_in_reader`）。

## Impact

- `flutter/packages/venire_media_player` 的播放器会话所有权与 Reader surface 生命周期。
- `flutter/packages/venire_contracts` 的 `OpenMediaRequest` 播放会话交接契约。
- `flutter/modules/module_prisma` 的作品详情页移交入口。
- `vendor/ptilo/flutter` 的 Telegram 详情、气泡和混合媒体 Reader 入口。
- `flutter/modules/module_rossi` 与 Rossi Reader 的会话接管宿主接线。
- `openspec/specs/module-integration` 与 `openspec/ids.yaml`。

## Out of scope

- 不改变视频来源、后端选择、解码策略或阅读器页面布局。
- 不对非视频媒体引入跨模块播放会话。
- 不把评论区媒体并入默认媒体集合；评论区收录仍由 Telegram 的独立设置控制。
- 不批量生成或修改其他 capability。
