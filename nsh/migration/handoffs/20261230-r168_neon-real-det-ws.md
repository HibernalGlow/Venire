# V29-R168-NEON-REAL-DET-WS Handoff

- **日期**: 2026-12-30
- **任务**: 真实详情工作台闭环改进（`PtiloRealDetailWorkspace.tsx`）
- **改动文件**: `nsh/packages/venire-ui/src/components/detail_real/PtiloRealDetailWorkspace.tsx`
- **新增导入**: 仅从既有 `../detail/detail_tokens` 复用 `detailHexAlpha`（已核实导出，零新增外部依赖）
- **契约保持**: `PtiloRealDetailData`、`PtiloRealDetailWorkspaceProps`、`PtiloRealDetailWorkspace` 签名与导出完全不变

## 改动摘要

1. **动态明暗语义色**
   - 保持零硬编码 Hex/固定黑白，所有容器、边框与按钮均通过 `scheme()` 动态派生。
   - 使用 `detailHexAlpha(scheme().outlineVariant, isDark ? 0.48 : 0.34)` 为展开态底部悬浮「收起」胶囊与空态卡片补齐细描边；恢复主按钮边框使用 `detailHexAlpha(scheme().onPrimaryContainer, isDark ? 0.24 : 0.16)`。
2. **无障碍（a11y）补齐**
   - 工作台根容器、滚动区、移动端栈与桌面端左右 Bento 分栏补齐语义化 `accessibilityLabel`。
   - 底部「收起」胶囊与空态/无预览恢复按钮补齐 `role="button"`、`accessibilityLabel` 与 `accessibilityState`（含 `expanded` / `disabled` 状态）。
3. **空态/异常恢复引导**
   - 当 `id` 与 `title` 均为空时，渲染语义化空态恢复卡片（中文引导文案 + 可选「打开原站」与「收起/返回」按钮，复用既有回调，不新增 props）。
   - 非展开态且 `pageCount <= 0` 时，渲染「暂无可预览画页」占位卡片并提供可选「前往原站」入口。
4. **窄宽防裁切与遮挡保护**
   - 根容器、滚动区、内层栈与卡片统一补齐 `min-w-0` / `w-full` / `overflow-hidden` 与 `flex-wrap` 操作行。
   - 悬浮「收起」胶囊增加 `max-w-full`、水平安全边距 `px-[14px]` 与 `numberOfLines={1}`；展开态内容底部预留 `pb-[72px]` 防止胶囊遮挡卡片底部。

## 约束核对

- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码及 `done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`；编译、测试、构建与提交交由宿主机 AGY 兜底。
