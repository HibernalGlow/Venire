# 20261230-r172_hel-set-stage-f 回执

任务：`【V29-R172-HEL-SET-STAGE-F】` 阅读与主题预览舞台闭环包 F（5 文件）
目录：`nsh/packages/venire-ui/src/components/settings/`

## 完成文件与核心改动

1. `ptilo_settings_reader_live_stage.tsx`
   - 修正激活态文字语义色配对：`onPrimaryContainer` / `onSecondaryContainer` / `onTertiaryContainer`，与对应容器色对齐，保障明暗主题对比度。
   - 补齐 `accessibilityLabel`、`accessibilityState={{ selected }}` 与空白字符串兜底（`label?.trim() || ...`）。
   - 为微缩徽标、文本及左右预览页补齐 `flexShrink: 1` 与横向内边距防裁切。

2. `ptilo_settings_reader_stage.tsx`
   - 为分页、半页、条漫、方向与小说排版预览补齐 `accessibilityLabel` 与空白文案兜底。
   - 为容器、文本与方向徽标补齐 `flexShrink: 1` 与内边距，适配窄宽屏。

3. `ptilo_settings_refresh_stage.tsx`
   - 将按钮文案 `M3E 形状` 改为纯中文 `动效形状`，消除英文枚举/缩写泄漏（保留 `PtiloRefreshStyleMode` 类型契约）。
   - 补齐三枚 `Button` 的 `accessibilityLabel` 与 `accessibilityState={{ selected }}`，按钮行新增 `flexWrap: "wrap"`。
   - 新增基于当前模式的中文预览说明 `REFRESH_MODE_SUMMARY`。

4. `ptilo_settings_search_ai_stage.tsx`
   - 搜索策略按钮行新增 `flexWrap: "wrap"`，补齐 `accessibilityLabel` / `accessibilityState={{ selected }}` 及中文预览说明 `SEARCH_MODE_SUMMARY`。
   - AI 作品盾 `Switch` 补齐 `accessibilityState={{ checked }}`，左侧文案列补齐 `flex: 1, flexShrink: 1` 防窄宽挤压。

5. `ptilo_settings_theme_live_stage.tsx`
   - `activeSwatches` 改为函数响应式求值，明暗切换或空数组入参时均动态回退到当前 `theme().colors`。
   - 补齐容器、色板圆点与切换按钮的 `accessibilityLabel` / `accessibilityState={{ selected }}`。
   - 头部与色板行新增 `flexWrap: "wrap"` 与 `flexShrink: 1`，消除长预设名窄宽裁切风险。

## 约束核对

- 原有 `export` 与 `props` 契约完全保留，未新增任何导入。
- 5 文件均无硬编码 Hex / 固定黑白 / 橄榄绿 / 青色，全部使用 `theme().colors.*` 动态语义色。
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
- 未执行 `run_command` / `grep_search` / `list_dir`；编译、测试与提交由宿主机 AGY 兜底。
