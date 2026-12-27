# Proposal

## Why

作品详情页的视频由共享播放器启动后，用户通过“在阅读器中打开”进入 Rossi Reader 时，重新创建播放器会导致播放中断、状态不同步或重复解码。支持该能力的详情页与 Reader 应显示同一个播放器 StatefulWidget，只切换其显示区域并保留原有控制器、transport、播放进度与状态。

## What Changes

- 变更分类为 `FEATURE`、`BEHAVIOR`、`INTEGRATION`。
- 定义详情页至 Reader 的播放 surface 接管契约，按稳定媒体身份匹配目标视频页。
- 在共享播放器、`OpenMediaRequest` 和 Rossi Reader 的宿主接线中将同一个播放器 StatefulWidget 移至 Reader 显示区域，避免创建第二个活动 transport。
- 在 Telegram 详情/气泡与 Prisma 创作者作品详情中贯通 surface 引用，并保留来源流和 Reader 生命周期的正确释放。
- 增加行为测试，覆盖同一 StatefulWidget、controller 与 transport 的保留、目标视频页匹配，以及普通图片阅读请求不受影响。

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
