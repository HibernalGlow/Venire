# V29-R160-HEL-UI-DL-THMB Handoff

- **日期**: 2026-12-30
- **任务**: 优化 `PtiloDownloadThumbnailAdapter.tsx` 语义色、加载/失败兜底视觉对比度与无障碍标签
- **改动文件**: `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter.tsx`
- **构建/测试**: 未在本地运行（按指令交由宿主机 AGY 兜底）

## 变更摘要

1. **消除硬编码 overlay 色值**
   - 移除 `Canvas` 合成预览中硬编码的 `"rgba(255,255,255,0.16)"`。
   - 改用 `getDownloadScheme(props.isDark()).onPrimaryContainer` 配合 `cx.save()` / `cx.globalAlpha = 0.22` / `cx.restore()`，避免 alpha 状态泄漏并随亮/暗色语义同步。
2. **区分加载中 / 失败兜底 / 空占位视觉与对比度**
   - 容器统一增加 `borderWidth: 1`，边框色按状态取 `scheme().outlineVariant`（失败态为 `scheme().error`）。
   - 新增独立 `loading` 分支：使用 `scheme().surfaceContainerHigh` 底色 + `downloading` 图标（`scheme().onPrimaryContainer`），`w >= 72` 时显示「加载中」（`scheme().onSurface`）。
   - 新增独立失败兜底分支（`localFailed() || networkFailed()`）：使用 `scheme().errorContainer` 底色 + `error` 图标与文案（`scheme().onErrorContainer`，`fontWeight: "600"`）。
   - 普通空占位分支图标与文案由 `onSurfaceVariant` 提升为更高对比度的 `scheme().onSurface`。
3. **无障碍标签**
   - 根节点补充 `accessibilityRole="image"` 与按状态/任务标题动态生成的 `accessibilityLabel`（加载中 / 本地缩略图 / 网络预览缩略图 / 缩略图加载失败 / 占位文案）。

## 契约与约束核查

- 保持 `PtiloThumbnailSize`、`PtiloResolvedLocalImage`、`PtiloDownloadThumbnailProps` 与 `PtiloDownloadThumbnailAdapter` 导出及 props 契约完全不变。
- 未新增任何未核实导入；未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 与 `done_queue.jsonl`。

## 宿主机 AGY 待核查

- 确认当前 `nsh` 版本中 `View` 是否接受 `accessibilityRole="image"` 与 `accessibilityLabel`（如类型检查报错，请按 `nsh` 对应属性名调整）。
- 补跑 `venire-ui` 类型检查与下载缩略图相关测试/截图验收。
