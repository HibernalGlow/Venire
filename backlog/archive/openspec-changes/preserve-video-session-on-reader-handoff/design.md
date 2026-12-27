# Design

## Context

参见 [proposal.md](proposal.md) 与 [specs/module-integration/spec.md](specs/module-integration/spec.md)。`OpenMediaRequest` 通过不透明的 `ReaderPlaybackSurface` 传递来源详情拥有的播放器显示面，Rossi 将其转换为 `ExternalReaderMediaEntry`。共享播放器 portal 把同一个 keyed StatefulWidget 从详情区域重挂到匹配的视频 Reader 页，controller 与 transport 留在该 State 中。该路径不导出再导入播放器状态，也不构造第二个播放器。

## Goals / Non-Goals

**Goals:**

- 由 `venire_contracts` 提供跨模块的播放器 surface 契约，避免业务模块互相 import。
- 详情页视频及混合媒体作品的有效视频 URL 能随 `OpenMediaRequest` 到达 Rossi Reader。
- Telegram 详情页和气泡打开 Reader 时，当前视频会话句柄能沿工作区 collection 到达首个对应的视频页。
- 共享播放器校验稳定媒体身份后只在 Reader 对应视频页挂载同一个播放器 StatefulWidget，保留原有 State、controller、transport、播放/暂停状态、当前位置与活动后端。
- 接管失败时安全回退到常规初始化，保证源 surface 不再与 Reader 同时驱动同一视频。

**Non-Goals:**

- 不改变解码器、后端选择、视频来源鉴权或视频控制 UI。
- 不保证 Reader 关闭后详情页恢复原 transport；返回详情页的重新激活不属于本次验收范围。
- 不修改 `venire.DESIGN`，不实现跨进程或持久化会话迁移。

## Decisions

- **契约与实现分层**：`ReaderPlaybackSurface` 只暴露稳定媒体身份、可用状态与 Reader 所有权；`venire_media_player` 实现 `VideoSurfacePortalController`。契约层不依赖播放器、Flutter 或 Rossi 类型。
- **请求承载显示面**：`OpenMediaRequest` 和 Rossi `ExternalReaderMediaEntry` 沿现有转换链传递 surface。打开 Reader 时不导出状态快照；只有 Reader 出现匹配的视频页后才取得显示权。
- **唯一挂载点**：详情区域和 Reader 区域共用同一个 portal controller。Reader 匹配时，GlobalKey 将同一个播放器 StatefulWidget 重挂到 Reader 页，来源区域显示空位；不匹配时该 Reader 页按普通路径初始化。
- **Telegram 延迟解析**：Telegram 气泡通过 `PtiloReaderWorks` 保存 surface 和作品 ID，在 Reader 实际解析媒体请求时仅注入对应原帖作品；评论区媒体仍由既有设置控制，也不能领取该 surface。
- **资源释放**：来源详情卸载时请求关闭其 surface；若 Reader 正在使用，controller 与 Telegram 流延后至 Reader 释放后销毁。若 Reader 要把同一 StatefulWidget 归还详情区域，必须在 Reader 显示槽卸载前调用 `releaseFromReader()`；退出后的清理回调不保证恢复原播放 transport。
- **兼容接力句柄**：不支持 surface portal 的既有调用仍可使用 `ReaderPlaybackHandoff` 恢复 transport；本次目标详情路径以 surface 挂载为准。
- **保留 Reader 可识别的视频页**：详情页把当前作品的图片和视频 URL 合并为 Reader 媒体序列，并将当前播放视频映射到对应 Reader 页索引。附件视频须与现有 `isVideoName` 识别约定一致。
- **替代方案**：仅保存并恢复时间戳会重建 transport，不能满足连续播放；在详情页与 Reader 各留一个 transport 会产生双重解码与音频，因此均不采用。

## Risks / Trade-offs

- [Reader 页预取导致错误页面抢占 surface] → 只在与 surface 稳定媒体身份完全匹配的视频页挂载 portal slot，并由测试覆盖 Reader 页索引与媒体身份。
- [同一 URL 参数或来源头变化导致误匹配] → Reader 用规范媒体 URL 严格匹配；不匹配时保持普通 Reader 初始化，不抢占来源 surface。
- [Telegram 详情流在 Reader 解析期间被关闭] → 来源卸载和流关闭由 portal 所有权协调，Reader 关闭后释放已卸载来源的流；真实账号运行仍须验证。
- [Rossi 子模块工作树已有并行改动] → 仅在 `venire` 分支修改必需接入点，提交和主仓 gitlink 更新按子模块规则分开处理。

## Migration Plan

先扩展纯 Dart 请求契约及其映射测试，再以共享播放器 portal 验证同一 StatefulWidget 与 transport 在详情和 Reader 区域之间移动，随后贯通 Telegram、Prisma 创作者详情、Rossi 外部媒体条目与 Reader 视频页。失败时保留普通 Reader 初始化路径。子模块改动只有在获得提交授权后才按先子后主流程发布。
