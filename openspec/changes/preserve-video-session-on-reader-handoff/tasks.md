# Tasks

## 1. 请求契约与稳定 ID

- [x] 1.1 在 `venire_contracts` 定义可单次领取的 Reader 视频会话交接契约，并由契约测试验证媒体身份匹配、重复领取拒绝与释放行为；运行 contracts 定向 Flutter 测试。
- [x] 1.2 在 `OpenMediaRequest` 加入可选交接句柄并沿 Rossi 外部媒体条目转换链传递；补 request/entry 映射测试，验证省略句柄的旧调用仍兼容。
- [x] 1.3 在 `openspec/ids.yaml` 登记 `feature.media.reader_session_handoff` 与 `feature.media.detail_video_in_reader`，并运行 `openspec validate --strict`。

## 2. 共享播放器会话所有权

- [x] 2.1 实现共享播放器活动会话的单次导出、匹配领取和 Reader host 重绑定；Widget/transport 测试断言接管后仍为同一 transport、`open` 调用计数不增加，且位置与播放状态保持。
- [x] 2.2 覆盖句柄失效、媒体身份不符、源 surface dispose 与 Reader 接管失败场景；验证旧 transport 被释放且不会与新 surface 双重播放，并运行 `flutter test flutter/packages/venire_media_player/test` 的相关定向测试。

## 3. 详情页至 Rossi Reader 集成

- [x] 3.1 在 Prisma 详情页打开 Reader 时附带活动视频会话句柄，并保证混合媒体作品的图片/视频 URL 与当前视频页索引正确传递；module_prisma 测试验证生成的 `OpenMediaRequest`。
- [x] 3.2 在 Rossi 外部媒体条目与视频页消费交接句柄，Reader 接管时不重新打开来源；运行 Rossi Reader 集成测试，验证同 transport 连续播放及图片请求回归。
- [ ] 3.3 在 Telegram 详情和气泡 Reader collection 中保存并传递活动视频句柄，覆盖单视频、图片视频混合媒体和评论区媒体；验证 Reader 领取后 Telegram 流只打开一次。
- [ ] 3.4 检查详情页到 Reader 的端到端交接、严格规格与格式验证；运行 `openspec validate --strict`、相关 Flutter 测试及 `git diff --check`，记录未验证的平台或阻塞项。

## Out of scope

- Reader 退出后回到详情页的反向 transport 接管。
- 视频解码与网络鉴权行为变化。
