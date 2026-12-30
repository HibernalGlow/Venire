# 20261230-r160_hel-ui-disc-feed

- 任务ID: `V29-R160-HEL-UI-DISC-FEED`
- 目标文件: `nsh/packages/venire-ui/src/components/discover/ptilo_feed_cards.tsx`
- 状态: 已完成代码修改（待宿主机 AGY 执行类型检查/构建/提交）

## 变更摘要

1. **主题 token 与遮罩核查**:
   - 全文仅存在 1 处硬编码色值：`Tree__PtiloOverlayArtworkCardState__buildCard_buildImageArea` 内 `infoStyle === "overlay"` 底部信息栏 `backgroundColor: "rgba(0,0,0,0.52)"`。
   - 按要求保留该图片叠加必需的高对比遮罩，并补充简短注释说明用途；其余表面/文本/边框色值均已使用 `useVenireExpressiveTheme()` 动态 token。
2. **无障碍标签改进**:
   - `Tree__CornerBadge_build`: 为外层 `View` 增加 `accessibilityLabel={props.label}`。
   - `Tree__PreviewHiddenAnchorSlot_build`: 复用 `label` 局部变量并为外层 `View` 增加 `accessibilityLabel={label}`。
   - `Tree__PtiloOverlayArtworkCardState__buildCard_buildImageArea` & `Tree__PtiloOverlayArtworkCardState__buildCard`: 统一 `displayTitle = art.title?.trim() || "无标题作品"`，避免空标题朗读残缺；`minimal` 模式收藏按钮补充作品标题上下文（`取消收藏 ${displayTitle}` / `收藏作品 ${displayTitle}`）。
   - `Tree_PtiloDiscoverSectionCard_build`: 操作按钮 `accessibilityLabel` 优先复用自定义 `props.actionLabel`（`${props.actionLabel} ${props.title}`），否则保留 `查看全部 ${props.title}`。
3. **空态可读性改进**:
   - `art.thumbnailUrl` 缺失时，由 `null` 改为居中 `暂无预览` 占位文本（使用 `theme().colors.onSurfaceVariant`，承载在 `theme().colors.surfaceContainerHighest` 背景上）并附带 `accessibilityLabel={`${displayTitle} 暂无预览图`}`。
   - `props.subtitle.trim().length === 0` 时跳过渲染空副标题 `Text`，避免无效占位行。

## 契约与约束核查

- Props / Export 契约: 保持完全不变。
- 导入变更: 无新增导入。
- 约束遵守: 未调用 `run_command` / `grep_search` / `list_dir`；未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 验证状态: 本端仅执行静态修改，未运行构建与测试，请宿主机 AGY 兜底验证。
