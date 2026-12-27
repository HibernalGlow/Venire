# Design

## Context

参见 proposal.md。Rossi 通过 `OpenMediaRequest` 接收 Ptilo 的解析器，并将它登记到外部媒体会话；Telegram 当前图片解析器返回临时文件路径。泳道分发会在 Reader 实际读取前返回，Reader 组件卸载则是单作品会话的可靠结束点。

## Goals / Non-Goals

**Goals:**

- 图片点击复用既有 Reader 移交入口，不改变预览外观，并保留图片缩放手势。
- 以来源会话回调跨过 Ptilo、公共契约和 Rossi 边界，在 Reader 关闭后释放临时文件。
- Reader 请求未成功时仍由 Telegram 调用方立即清理临时文件。

**Non-Goals:**

- 不改 `venire.DESIGN`，不新增视觉组件，也不调整其他 Telegram 图片预览入口。
- 不改视频播放句柄或持久化图片缓存。

## Decisions

- 在 `ReaderSessionDelegate` 增加可选 `onReaderClosed` 异步回调，并将其传入 Rossi 的外部媒体会话。Rossi 的单作品 Reader 页面在初始化时捕获当前会话回调，在卸载时调用。相较按作品 ID 在卸载时重新查注册表，初始化时捕获可避免同一作品被重新打开后旧页面释放新会话资源。
- Telegram 继续使用短期临时文件。成功进入泳道后由 Reader 卸载回调删除；原地打开时，导航返回后执行同一幂等清理；未成功移交时在 handoff 调用返回后清理。保留临时文件方案可以继续满足 Telegram 媒体不进入持久缓存的约束。
- 在 Telegram 大图 `InteractiveViewer` 外层绑定点击回调。轻点交给 Reader，缩放或拖动仍由现有查看器处理；以 Widget 测试验证两类手势。
- 只修改跨模块会话生命周期规格，不改 `venire.DESIGN`。界面保持现有组件、主题及可访问性要求。

## Risks / Trade-offs

- [Reader 页面未正常卸载会延长临时文件存留时间] → 文件仍保存在系统临时目录，关闭或替换 Reader 即调用清理；失败移交仍立即清理。
- [Reader 生命周期回调可能遇到文件已被其他路径清理] → 清理操作按文件存在性判断并保持幂等。
- [轻点与缩放手势识别产生冲突] → 保留 `InteractiveViewer`，新增回归测试覆盖轻点打开与缩放交互。

## Migration Plan

无需迁移持久化数据。契约字段为可选项，现有请求继续按原方式运行；回滚时移除回调接线并恢复原有 Telegram 清理路径。

## Out of Scope

不覆盖真实 Telegram 授权或账号数据，也不更改其他来源的媒体生命周期策略。
