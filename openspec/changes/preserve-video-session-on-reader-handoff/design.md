# Design

## Context

参见 [proposal.md](proposal.md) 与 [specs/module-integration/spec.md](specs/module-integration/spec.md)。当前 `OpenMediaRequest` 传递作品 URL 与来源会话委托，Rossi 将其转换为 `ExternalReaderMediaEntry`；播放器 surface 在 dispose 时会释放 controller 与 transport。`ReaderVideoController` 当前持有创建它的 host，因此会话接管时还需把播放事件回调切换至新 surface。

## Goals / Non-Goals

**Goals:**

- 由 `venire_contracts` 提供跨模块、单次消费的媒体会话移交契约，避免业务模块互相 import。
- 详情页视频及混合媒体作品的有效视频 URL 能随 `OpenMediaRequest` 到达 Rossi Reader。
- Telegram 详情页和气泡打开 Reader 时，当前视频会话句柄能沿工作区 collection 到达首个对应的视频页。
- 共享播放器校验稳定媒体身份后转移 controller 与 transport 所有权，保留真实播放/暂停状态、当前位置与活动后端。
- 接管失败时安全回退到常规初始化，保证源 surface 不再与 Reader 同时驱动同一视频。

**Non-Goals:**

- 不改变解码器、后端选择、视频来源鉴权或视频控制 UI。
- 不保证 Reader 关闭后详情页恢复原 transport；返回详情页的重新激活不属于本次验收范围。
- 不修改 `venire.DESIGN`，不实现跨进程或持久化会话迁移。

## Decisions

- **契约与实现分层**：在 `venire_contracts` 增加单次领取的 `ReaderPlaybackHandoff` 抽象和媒体身份字段；`venire_media_player` 提供具体会话句柄。契约层不依赖播放器、Flutter 或 Rossi 类型，消费者仅在共享播放器边界解释不透明会话载荷。
- **请求承载接力句柄**：`OpenMediaRequest` 和 Rossi `ExternalReaderMediaEntry` 沿现有转换链传递句柄。详情页只在触发打开操作时从活动共享播放器申请句柄，避免在普通渲染期间提前转移所有权。
- **Telegram 延迟解析**：Telegram 气泡通过 `PtiloReaderWorks` 保存单次句柄，在 Reader 实际解析首个章节时注入请求；评论区媒体仍由既有设置控制，句柄只绑定用户当前点击的原帖视频。
- **严格匹配后接管**：Reader 使用稳定媒体身份校验句柄。匹配时将既有 controller/transport 交给新 surface，重绑定 host 回调并避免再次调用 `open`；不匹配或领取失败则销毁未领取会话并执行原初始化流程。
- **保留 Reader 可识别的视频页**：详情页把当前作品的图片和视频 URL 合并为 Reader 媒体序列，并将当前播放视频映射到对应 Reader 页索引。附件视频须与现有 `isVideoName` 识别约定一致。
- **替代方案**：仅保存并恢复时间戳会重建 transport，不能满足连续播放；在详情页与 Reader 各留一个 transport 会产生双重解码与音频，因此均不采用。

## Risks / Trade-offs

- [移交过程中 Reader 未能领取句柄] → 句柄为单次且有明确释放路径，失败后由源 surface 释放旧会话再走普通初始化；测试覆盖领取成功与失败。
- [回调仍指向已退出的详情页状态] → controller 通过可替换 host/delegate 绑定 Reader surface，并在源 surface dispose 时检查所有权已移出。
- [同一 URL 参数或来源头变化导致误匹配] → 媒体身份同时纳入规范 URL、请求头身份和作品/视频键；不匹配时拒绝接管。
- [Telegram 详情流在 Reader 解析前被关闭] → 详情 surface 在句柄移出前保持挂载，Reader 关闭回调负责释放会话；失败路径显式释放未领取句柄。
- [Rossi 子模块工作树已有并行改动] → 仅在 `venire` 分支修改必需接入点，提交和主仓 gitlink 更新按子模块规则分开处理。

## Migration Plan

先扩展纯 Dart 请求契约及其单元测试，再实现共享播放器单次移交和重绑定测试，随后贯通 Prisma 详情页、Rossi 外部媒体条目与 Reader 视频页。失败回退保留现有重开路径。完整验证后分别处理 Rossi 子模块提交和 Venire gitlink。
