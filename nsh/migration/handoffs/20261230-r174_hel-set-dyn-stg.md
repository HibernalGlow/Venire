# V29-R174-HEL-SET-DYN-STG 汇总回执

- **日期**：2026-12-30
- **任务包**：设置动态舞台分片闭环包（3 文件，第二轮深度打磨）
- **改动范围**：仅修改以下 3 个文件 + 本回执；未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。

## 实改清单

1. **`PtiloSettingsDynamicStages.tsx`**
   - **动态语义色**：清除文案中硬编码 `#000000` 及「苔青绿」回退词，改为「纯黑表面」与「默认主题色」。
   - **无障碍补全**：为 `ButtonGroupItem`（明暗/设计语言/翻译引擎/日志级别）、8 个色板预设 `Button`、自定义种子色输入/应用/重置按钮补齐静态 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - **窄宽防裁切**：`SettingsDynamicStageFrame` 双栏补 `minWidth: 0`；各舞台头行、色板预览徽标行、输入行补 `columnGap: 8` / `flexShrink: 1` / `flexShrink: 0` / `minWidth: 0` / `flexWrap: "wrap"`。
   - **英文枚举与调试泄漏清理**：诊断日志级别显示中文化（`常规`/`警告`/`调试`）；`PtiloSettingsStageFallbackCard` 移除暴露内部文件名的 `spec.referenceStageFile` 调试文案，改为启停中文状态提示。
   - **错误恢复提示**：`applyCustomSeed` 增加 `seedError` signal，非法 Hex 输入时给出中文校验提示并支持编辑/重置自动清除（复用 `c().tertiary`）。

2. **`PtiloSettingsDynamicStagesPart2.tsx`**
   - **无障碍补全**：为阅读器、快评、叠卡、脉冲中枢、手势命令 5 个舞台的全部 `ButtonGroupItem` 补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - **窄宽防裁切**：各舞台头行、滑块标题行、微胶囊与双页预览容器补 `minWidth: 0` / `flexShrink: 0` / `flexShrink: 1` / `maxWidth: "100%"` / `flexWrap: "wrap"`；Canvas 容器补 `overflow: "hidden"`。
   - **英文枚举与状态提示**：阅读方向展示 `LTR`/`RTL` 改为「从左到右」/「从右到左」；脉冲中枢关闭时增加中文恢复提示。

3. **`PtiloSettingsDynamicStagesPart3.tsx`**
   - **无障碍补全**：为浏览、屏蔽、图源、备份、关于 5 个舞台的全部 `ButtonGroupItem`、规则输入/添加按钮、快照导出/导入按钮补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - **窄宽防裁切**：头行、滑块标题行、规则输入行、图源列表行补 `columnGap: 8` / `minWidth: 0` / `flexShrink: 0` / `flexShrink: 1`。
   - **英文枚举清理**：备份目标 `LOCAL` 等改为 `本地归档`/`WebDAV`/`GitHub`；关于页更新通道 `stable`/`beta`/`nightly` 改为 `稳定版`/`测试版`/`每夜构建`；`UI 底座` 改为 `界面底座`。
   - **空态与错误恢复提示**：`mute` 新增无规则中文空态，以及空输入/重复规则中文反馈 `ruleFeedback`；`booruSources` 在双图源均关闭时提示至少开启一个图源恢复浏览与搜索（均使用 `c().tertiary`）。

## 合规核对
- 未在 `style`、`accessibilityLabel`、`accessibilityState` 使用箭头函数。
- 未使用 `numberOfLines` 或 `accessibilityRole`。
- 未引入未定义色值 token（全部复用已验证的 `primary` / `secondary` / `tertiary` / `surface*` / `onSurface*` / `outlineVariant`）。
- 零编译、零测试、零构建、零提交，交由宿主机 AGY 兜底校验。
