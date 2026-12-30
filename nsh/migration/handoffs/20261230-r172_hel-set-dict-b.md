# R172 HEL-SET-DICT-B 标签词典设置闭环回执

- **批次**：`V29-R172-HEL-SET-DICT-B`
- **日期**：2026-12-30
- **执行方式**：仅使用 `view_file` / `write_to_file`（零编译、零测试、未写 `done_queue.jsonl`）

## 已修改文件（4/4）

1. `nsh/packages/venire-ui/src/components/settings/ptilo_tag_dictionary_dialogs.tsx`
   - 新增 `formatDictSiteLabel` 消除站点英文枚举泄漏（`all`/`global`/`local`/`user` 等中文化）
   - 全量补齐按钮 `accessibilityLabel` 与输入为空时的 `disabled` / `accessibilityState` 校验（提交前 `trim()`）
   - 弹窗操作栏补充 `flexWrap: "wrap"`，文本补充 `flexShrink: 1` 与 `minWidth: 0` 窄宽防裁切
   - 统一 `versions.length === 0` 空态卡片样式与中文文案；补充导入格式提示文案
2. `nsh/packages/venire-ui/src/components/settings/ptilo_tag_dictionary_preset_card.tsx`
   - 修复 `Tree_PtiloDictStatusPill_build` 中 `warning` 语义色缺失（接入 `tertiaryContainer`/`onTertiaryContainer`），`success` 区分接入 `secondaryContainer`/`onSecondaryContainer`
   - `hasUpdate` 正确切换为 `warning` 色调；`probeFailed` 增加 `error` 边框与 `errorContainer` 中文错误提示条
   - 同步按钮增加 `disabled` 与 `accessibilityState={{ busy, disabled }}` 及描述性 `accessibilityLabel`
   - 进度条容器补充 `accessibilityLabel`，卡片头部/进度行补充 `flexWrap: "wrap"` 与 `flexShrink: 1` / `minWidth: 0`
3. `nsh/packages/venire-ui/src/components/settings/ptilo_tag_dictionary_settings_section.tsx`
   - 头部、操作栏、标签页切换栏统一补充 `flexWrap: "wrap"`，标题与状态文案补充 `flexShrink: 1` / `minWidth: 0`
   - 「检查上游更新」补齐 `disabled` 与 `accessibilityState={{ busy, disabled }}`
   - Tab 按钮（查询/用户层/观测）补齐 `accessibilityState={{ selected }}`
   - `totalPresets === 0` 统一显示「暂无词典预设」中文空态文案
4. `nsh/packages/venire-ui/src/components/settings/ptilo_tag_dictionary_workbench_tabs.tsx`
   - 新增 `formatDictSiteLabel` 与 `formatDictCategoryLabel` 消除站点与标签分类英文枚举泄漏（`general`/`artist`/`character`/`copyright`/`meta` 等）
   - 查询/用户层/已观测三个标签页统一空态卡片容器（`surfaceContainerLow` + `outlineVariant` 边框）
   - 全量列表行、搜索栏与操作栏补充 `flexWrap: "wrap"`、`flexShrink: 1` 与 `minWidth: 0`
   - 补齐删除规则的完整语义 `accessibilityLabel`（包含规则类型与标签名），查询输入提交前 `trim()`

## 约束核对

- 原有 `export` 与 `props` 契约完全保持兼容，无新增未核实导入
- 全部颜色仅使用 `useVenireExpressiveTheme().colors` 动态明暗语义色（零硬编码 Hex/固定黑白/橄榄绿/青色）
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`
- 后续构建、类型检查、单测与提交交由宿主机 AGY 兜底
