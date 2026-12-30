# V29-R210-HEL-CLEAN-SETTINGS-LEAF Handoff

- **日期**: 2026-12-30
- **任务**: 【P0 API 清零·settings 叶子区 Each/If/Pressable】仅修 `nsh/packages/venire-ui/src/components/settings/` 下 3 个文件，将 `<Each>`/`<If>`/`Pressable`/`ScrollView` 改为合法 NSH 渲染，保持设置项持久化与动态色不变，仅静态自检。

## 修改文件与行数
- `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafSections.tsx` (594 lines, <=1000)
  - 14 处 `<If>` / `<If else={...}>` 全部替换为标准 JSX 三元表达式 `{cond ? (...) : null}` / `{cond ? (...) : (...)}`。
  - 多兄弟节点分支使用 `<>...</>` fragment；移除旧 `<If>` 内不必要的 `{() => ...}` render thunk。
- `nsh/packages/venire-ui/src/components/settings/PtiloCardsSettingControls.tsx` (511 lines, <=1000)
  - 9 处 `<If>` 全部替换为标准 JSX 三元表达式；动态色 `sc.outline` 与所有回调/clamp/disabled 逻辑保持原样。
- `nsh/packages/venire-ui/src/components/settings/PtiloSettingsBoundLeavesParts.tsx` (385 lines, <=1000)
  - 5 处 `<If>` 全部替换为标准 JSX 三元表达式；`PTILO_PERFORMANCE_SETTING_KEY` 非乐观持久化与失败态逻辑保持不变。

## 静态自检
- `grep -nE '<If|<Each|Pressable|ScrollView|onCleanup|numberOfLines|accessibilityRole|errorContainer|fit='` 对以上 3 文件输出 `CLEAN_PASS`。
- 未碰禁改文件/目录（`ptilo_settings_bento_*`、`PtiloSettingsDynamicStages.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 等）。
- 未运行 `cargo`，未碰 `nsh/workbench/target`。

## 验证边界
- 仅静态自检通过；未执行 TypeScript/NSH 编译或真截图测试。
