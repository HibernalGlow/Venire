# Handoff: V29-R159-HEL-UI-SET-TOPIC

- **Task**: `ptilo_settings_topic_dialogs.tsx` 残留硬编码 hex 迁移为动态明暗语义主题 token，并补齐弹窗关闭/确认按钮无障碍标签。
- **Date**: 2026-12-30
- **Scope**: 仅修改 `nsh/packages/venire-ui/src/components/settings/ptilo_settings_topic_dialogs.tsx` 与本回执。

## Changes

1. **动态语义主题 token 迁移（零硬编码 hex）**
   - `Tree__TopicShapeColorSection_build` 中原硬编码 `["#5B8DEF", "#6C9A76", "#D98A4E", "#B66DA8"]` 替换为 `theme().colors` 动态语义色：`primary`、`secondary`、`tertiary`、`error`。
   - 为 4 个色块 `View` 补充 `accessibilityLabel`（`主题主色` / `辅助色` / `强调色` / `警示色`），并保持 `props.selectedColor === item.hex` 比较逻辑不变。

2. **弹窗关闭/取消/确认按钮无障碍标签补齐**
   - `Tree_showPtiloResetDataDialog`: `取消重置本地数据` / `确认重置本地数据`
   - `Tree_showPtiloLicenseBottomSheet`: `关闭开源许可`
   - `Tree_showPtiloCreateTopicBottomSheet`: `取消新建专题` / `确认创建专题`
   - `Tree_showPtiloTopicShapeColorBottomSheet`: `取消编辑专题外观` / `保存专题外观`
   - `Tree_showPtiloDeleteTopicDialog`: `取消删除专题` / `确认删除专题`

## Verification & Constraints

- 未新增任何未核实导入；所有原有 `props` 与 `export` 契约保持不变。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
- 严格遵循工具约束（仅使用 `view_file` / `replace_file_content` / `write_to_file`），类型检查/构建/测试/提交由宿主机 AGY 兜底。
