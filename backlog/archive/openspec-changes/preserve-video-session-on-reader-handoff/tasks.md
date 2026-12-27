# Tasks

## 1. 请求契约与稳定 ID

- [x] 1.1 在 `venire_contracts` 定义可单次领取的 Reader 视频会话交接契约，并由契约测试验证媒体身份匹配、重复领取拒绝与释放行为；运行 contracts 定向 Flutter 测试。
- [x] 1.2 在 `OpenMediaRequest` 加入可选交接句柄并沿 Rossi 外部媒体条目转换链传递；补 request/entry 映射测试，验证省略句柄的旧调用仍兼容。
- [x] 1.3 在 `openspec/ids.yaml` 登记 `feature.media.reader_session_handoff` 与 `feature.media.detail_video_in_reader`，并运行 `openspec validate --strict`。

## 2. 共享播放器会话所有权

- [x] 2.1 在共享播放器包实现详情与 Reader 显示区域 portal；Widget 测试断言同一个 `VideoPageSurface` StatefulWidget、controller 与 transport 被重挂，且 `open` 次数、位置和播放状态保持。
- [x] 2.2 覆盖原有 handoff 兼容路径与媒体身份不符场景；运行播放器定向测试，确认 portal 不增加第二个 transport 且普通视频回退仍可工作。

## 3. 详情页至 Rossi Reader 集成

- [x] 3.1 在 Prisma 创作者作品详情 Reader 请求中附带当前可用的视频 surface，并保证混合媒体作品的图片/视频 URL 与初始页正确传递；module_prisma 测试验证生成的 `OpenMediaRequest`。
- [x] 3.2 在 Rossi 外部媒体条目与视频页传递并匹配播放器 surface；验证请求映射保留 surface 身份、共享播放器 portal 使用原 transport，普通图片请求仍不受影响。
- [ ] 3.3 在 Telegram 详情和气泡 Reader collection 中保存并传递当前视频 surface，覆盖单视频、图片视频混合媒体和评论区媒体；验证只有匹配视频页移动同一控件且 Telegram 流只打开一次。
- [ ] 3.4 检查详情页到 Reader 的端到端接线、严格规格与格式验证；运行 `openspec validate --changes --strict`、`openspec validate --specs --strict`、相关 Flutter 测试及 `git diff --check`，记录未验证的平台或阻塞项。

## Out of scope

- Reader 退出后回到详情页的反向 transport 接管。
- 视频解码与网络鉴权行为变化。
