# V29-R173-HEL-SET-STAGE-A 回执

- **日期**：2026-12-30
- **任务包**：设置动态舞台闭环包（5 文件）
- **目录**：`nsh/packages/venire-ui/src/components/settings/`

## 修改文件与实质改动

1. **`ptilo_settings_ai_translate_live_stage.tsx`**
   - `Tree__StagePresetQuickChip_build` 补齐 `accessibilityLabel`、`accessibilityState={{ selected, busy }}` 与 `flexShrink: 1`。
   - 标题栏、工作台弹窗与双语/开关/线路/词典按钮全部补齐 `accessibilityLabel` 与 `accessibilityState`（开关用 `checked`，弹窗按钮用 `expanded`，选项用 `selected`）。
   - 线路与词典操作行补齐 `flexWrap: "wrap"`，标题与文案补齐 `flex: 1, minWidth: 0, flexShrink: 1` 防窄宽裁切。
   - 词典标签文案统一为中文（`Alias 别名` -> `别名词典`）。

2. **`ptilo_settings_ai_translate_stage_canvas.tsx`**
   - 参照 `expressive_theme.tsx` 的 `VenireResolvedColors` 类型定义，消除未定义 token `errorContainer` / `onErrorContainer`，改为已定义的 `theme().colors.error` / `theme().colors.onError`。
   - 顶部引擎条、AI 标签行、标题区、画师行、离线模型区与下载线路行补齐 `flexShrink: 1` / `minWidth: 0` / `flexWrap: "wrap"`。

3. **`ptilo_settings_appearance_live_stage.tsx`**
   - 参照 `PtiloMiniBadgePill.tsx` 契约，修复错误传参 `label`/`tone` 为 `text={() => ...}` / `bg={() => ...}` / `fg={() => ...}`（绑定动态语义色）。
   - 语言、动效分级、标题栏样式按钮与 3 个 `Switch` 全部补齐 `accessibilityLabel` 与 `accessibilityState`。
   - 顶部状态栏、标题栏文案、弹幕预览胶囊及开关行补齐 `flex: 1, minWidth: 0, flexShrink: 1` 与 `maxWidth: "100%"`。

4. **`ptilo_settings_bookmark_novel_download_stage.tsx`**
   - 消除未定义 token `errorContainer`，过滤不通过的小说卡片改为 `surfaceContainerHighest` + `borderColor: theme().colors.error`。
   - 收藏演练卡片（`View role="button"`）、全部 `Button` 与 `Switch` 补齐 `accessibilityLabel` 与 `accessibilityState`。
   - 标题栏、小说卡片行、导出格式行、日期分组与管线按钮行补齐 `flexWrap: "wrap"` 与 `flexShrink: 1`；最小字数滑块值统一显示单位（`字`）。

5. **`ptilo_settings_download_live_stage.tsx`**
   - 参照 `PtiloMiniBadgePill.tsx` 契约，修复 5 处 `PtiloMiniBadgePill` 错误传参为 `text`/`bg`/`fg` 访问器。
   - 新增 `conflictStrategyLabel`，消除徽章中 `SKIP` / `OVERWRITE` / `RENAME` 英文枚举泄漏；默认目录摘要统一中文（`下载目录 / Ptilo`）。
   - 并发数、交付模式、同名策略、动图格式、R-18/AI 分流按钮补齐 `accessibilityLabel` 与 `accessibilityState`；分流行补齐 `flexWrap: "wrap"`。

## 规范与约束自检

- 色值：5 个文件均无硬编码 Hex / 固定黑白 / 橄榄绿 / 青色，仅使用 `VenireResolvedColors` 已定义 token。
- NSH TSX 类型：无 `style` / `accessibilityLabel` / `accessibilityState` 箭头函数，无 `numberOfLines`，无 `accessibilityRole`。
- 边界：未调用 `run_command` / `grep_search` / `list_dir`；未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。

## 后续交接

- 零本地编译/测试/提交，请宿主机 AGY 统一执行 `tsc` 检查、构建测试与提交。
