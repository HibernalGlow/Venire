# R167 HEL-UI-DET-ARTSEL — 画师多选操作栏 UI 改进回执

- **任务编号**: `V29-R167-HEL-UI-DET-ARTSEL`
- **目标文件**: `nsh/packages/venire-ui/src/components/detail/ptilo_artist_selection_bar.tsx`
- **回执时间**: `2026-12-29`（handoff 文件名按指令 `20261230-r167_hel-ui-det-artsel.md`）

## 主要改进
1. **动态明暗语义色**:
   - 外框边框在有选中项时切换为 `theme().scheme.outline`，未选中时为 `outlineVariant`。
   - 计数徽章改为语义胶囊（选中：`primaryContainer` / `onPrimaryContainer` + `primary` 描边；未选：`surfaceContainerHighest` / `onSurfaceVariant` + `outlineVariant` 描边）。
   - 全选按钮增加语义描边与填充（全选态 `primaryContainer` / `onPrimaryContainer`，常规态 `surfaceContainer` / `primary`）。
   - 批量操作按钮（收藏 / Keep / 下载）禁用态改用 `surfaceContainerHighest` + `onSurfaceVariant` + `opacity: 0.6`，提升明暗双模对比度。
   - 批量表态 / 移除表态按钮补齐 `outlineVariant` 描边与禁用态前景色切换。
   - `PtiloArtistArtworkTabStrip` 补齐返回按钮与标签页的语义描边（激活态 `primary` / 未激活 `outlineVariant`）。
2. **无障碍属性 (`accessibilityLabel` / `accessibilityState`)**:
   - 操作栏容器新增动态汇总 `accessibilityLabel`。
   - 全选、收藏、Keep、下载、批量表态、移除表态、取消及作品标签页均补充动态 `accessibilityLabel` 与对应 `accessibilityState`（`selected` / `disabled`）。
3. **计数与取消提示**:
   - 对 `selectedCount` / `totalCount` 做 `Math.max(0, ...)` 防御，分别呈现「`已选 X / Y`」「`已选 X 项`」「`未选择作品`」。
   - 退出按钮由纯图标升级为「关闭图标 + `取消`」文字胶囊（`errorContainer` / `onErrorContainer` + `error` 描边），并附带已选数量提示的无障碍标签。

## 约束核对
- 保持原有全部 `props` / `export` 契约不变（含 `Tree_*_build` 封装）。
- 零新增导入，未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
- 按工具铁律未调用 `run_command` / `grep_search` / `list_dir`，编译/测试/提交交由宿主机 AGY 兜底。
