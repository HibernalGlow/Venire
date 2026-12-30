# R173 HEL-SET-MISC-C 设置弹窗与引导闭环包回执

- **批次**：`V29-R173-HEL-SET-MISC-C`
- **目录**：`nsh/packages/venire-ui/src/components/settings/`
- **状态**：5/5 文件已实改；零编译/构建/测试，交由宿主机 AGY 兜底；未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。

## 文件改动摘要

1. **`FreyaAndroidAuthGuideDialog.tsx`**
   - 语义色/规范：保持 `useVenireExpressiveTheme()` + `withAlpha()`，0 硬编码 Hex、0 `numberOfLines`、0 `accessibilityRole`、0 箭头函数 `style`/`accessibilityLabel`/`accessibilityState`。
   - 无障碍：为模式切换 `Chip`（目录授权/导入/导出）、存储模式 `Chip`、格式选择 `Chip`（自动识别/JSON/Base64）、过期状态 `Chip`、导入输入框 `TextField` 及所有弹窗操作 `Button` 补齐中文 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - 窄宽防裁切：头部行与脱敏摘要/导出预览行增加 `flex-wrap`、`minWidth: 0`、`flexShrink: 1`，长路径 `freya-files-dir-text` 与提示文本补充 `flexShrink: 1`。

2. **`PtiloSettingsMobileAuthCard.tsx`**
   - 语义色/规范：复用动态语义 token，无硬编码色值与非法属性。
   - 无障碍：状态 `Chip` 补齐 `accessibilityLabel`（`账号状态：...`）与 `accessibilityState={{ selected: meta().status === "authenticated" }}`；主操作与“导入 Freya 凭证”按钮补齐 `accessibilityLabel`。
   - 窄宽防裁切：卡片头部行补充 `flexWrap: "wrap"` / `rowGap: 6`，左侧容器补 `minWidth: 0` / `flexShrink: 1`，标题与描述文本补 `flexShrink: 1`。

3. **`VenireSyncStatusCard.tsx`**
   - 语义色/规范：复用动态语义 token 与 `tr()` i18n 文案，无硬编码色值与非法属性。
   - 无障碍：同步状态 `Chip`、数据根路径 `Chip`、未知字段保留 `Chip` 补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`；冲突策略按钮补 `accessibilityState={{ selected }}`；自动同步 `Switch` 补 `accessibilityState={{ checked }}`；手动同步 `Button` 补 `accessibilityState={{ disabled, busy }}`。
   - 窄宽防裁切：头部、冲突策略说明、端点/账号、自动同步及合并摘要各文本与容器统一补齐 `flexWrap: "wrap"`、`minWidth: 0`、`flexShrink: 1`。

4. **`ptilo_settings_topic_dialogs.tsx`**
   - 消除英文枚举泄漏：`Tree__TopicShapeColorSection_build` 中 `pill`/`squircle`/`arch`/`clover` 映射为中文 `胶囊`/`超椭圆`/`拱形`/`四叶草`（回调仍传递原 ID）。
   - 无障碍：语言选择按钮、形状按钮补齐中文 `accessibilityLabel` 与 `accessibilityState={{ selected }}`；色块视图补 `accessibilityState={{ selected }}`。
   - 视觉与防裁切：为其余 5 个弹窗容器统一补齐 `borderWidth: 1` 与 `outlineVariant` 动态边框；全部标题、说明与按钮行补充 `flexShrink: 1` 与 `flexWrap: "wrap"`。

5. **`PtiloMiniBadgePill.tsx`**
   - 移除硬编码 `fontFamily: "PingFang SC"`，回归跨平台默认字体栈。
   - 新增可选 `accessibilityLabel?: string` 属性（默认 `props.text()`，直接传字符串）。
   - 容器补充 `maxWidth: "100%"` / `flexShrink: 1`，文本补充 `flexShrink: 1` 防止窄宽裁切。

## 待宿主机 AGY 校验

- `tsc` 类型检查与 `nsh` 单元测试/构建。
- `FreyaAndroidAuthGuideDialog`、`VenireSyncStatusCard`、`ptilo_settings_topic_dialogs` 浅/深色及窄宽截图回归。
