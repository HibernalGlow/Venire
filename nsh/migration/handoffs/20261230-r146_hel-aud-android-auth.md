# V29-R146-HEL-AUD-ANDROID-AUTH: `FreyaAndroidAuthGuideShowcase.tsx` 只读审计

- **审计目标**：`nsh/workbench/FreyaAndroidAuthGuideShowcase.tsx`（共 179 行，已完整读取）
- **约束核对**：只读审计，未改动源码、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`
- **定位说明**：本文件为 `NSH-42` Android Freya 权限与登录态迁移指引的独立 Showcase 壳组件（含 `validateFreyaBundleInput` 校验适配与隐藏 e2e 切换按钮）。

## 1) 硬编码 hex/RGB 颜色与建议主题 token

- **结果**：**0 处**硬编码 hex / `rgb()` / `rgba()` / `hsl()` 颜色字面量。
- 根节点使用 `<VenireExpressiveThemeProvider appearanceOverride={appearance()}>`（L87），符合动态主题规范。
- 附带样式常量提示（非颜色）：
  - L90–L93：`paddingTop: Math.max(16, safeArea().top + 8)`、`paddingBottom: Math.max(16, safeArea().bottom + 8)`、`paddingHorizontal: 16`（可选收敛到主题 spacing token；safeArea 语义本身合理）。
  - L154：`gap-[4px]` 与 `opacity: 0.001`（用于隐藏测试触发按钮区）。

## 2) 硬编码中英文文案与建议 `nsh-i18n` key

| 行号 | 硬编码字面量 | 类型 | 建议 `nsh-i18n` key / 处理方式 |
| --- | --- | --- | --- |
| L65 | `"凭证包校验失败。"` | 中文错误兜底文案 | `auth.migration.validation.failed`（与 `formatFreyaAuthValidationErrorZh` 统一走 i18n） |
| L97 | `"FreyaTester (pixiv)"` | 演示账号标签 | `showcase.androidAuth.sampleAccountLabel`（或抽为 fixture 常量） |
| L157 | `"TOGGLE_THEME"` | 测试按钮 label | `showcase.androidAuth.toggleTheme`（或注释标明仅 e2e 钩子） |
| L162 | `"TOGGLE_MAIN_PROMPT"` | 测试按钮 label | `showcase.androidAuth.toggleMainPrompt` |
| L167 | `"REOPEN_DIALOG"` | 测试按钮 label | `showcase.androidAuth.reopenDialog` |

> 非 UI 文案提示：L24–L26 含 Showcase mock 凭证字面量，L139–L143 手工写死脱敏预览字符串（`"px***66 (len:34)"` 等，建议复用脱敏函数生成避免与 mock 常量漂移）；L104–L105、L124–L125 写死 Android 示例路径 `"/storage/emulated/0/.freya"` 与 `"/data/user/0/io.github.hibernalglow.venire/files"`。

## 3) 平行手搓 M3 组件风险 / `nsh-m3 0.3.3` 复用审计

- **本文件结论**：**无平行手搓 M3 基础组件风险**。
  - 直接复用 `nsh-m3` 的 `Button`（L7、L155、L160、L165）。
  - 基础布局与响应式原语来自 `nsh`：`mount`、`safeArea`、`signal`、`View`（L6）。
  - 复合业务组件复用既有模块：`VenireExpressiveThemeProvider`（L8）、`FreyaAndroidAuthGuideDialog`（L10）、`PtiloSettingsMobileAuthCard`（L13）、`Tree__FreyaAndroidPermissionPromptState__checkPermission`（L14）。
- **低风险 / 待延伸核查项**：
  - L154–L173 通过 `opacity: 0.001` 挂载 3 个真实 `Button` 作为 testID 触发器，可能进入无障碍焦点树或占右下角点击热区。
  - 需另行审计下游 3 个复合组件（`FreyaAndroidAuthGuideDialog`、`PtiloSettingsMobileAuthCard`、`Tree__FreyaAndroidPermissionPromptState__checkPermission`）内部是否正确复用 `nsh-m3 0.3.3` 且无硬编码颜色/文案。

## 4) 最小单测覆盖建议

1. **`validateFreyaBundleInput`（建议导出或抽离后单测）**：
   - `format="auto"` 分流：`{` 开头走 JSON，非 `{` 开头走 Base64；空串/空白返回 `ok: false` 与兜底文案。
   - 使用 `buildShowcaseSampleBundleBase64()` + 固定 `nowMs = Date.parse("2026-12-28T03:05:00Z")` 验证 `ok: true`、`expired: false`、`summary` 非空，且 `redactedLogLine` 不泄露明文 token/cookie。
   - 损坏 payload / 过期凭证分支：`ok: false` 或 `expired: true`，且 `errorMessage` 非空。
2. **Showcase 交互状态冒烟**：
   - `showcase-toggle-theme` 可在 `dark` / `light` 间切换 `appearanceOverride`。
   - `showcase-toggle-main-prompt` 在主权限弹窗与迁移对话框间互斥切换。
   - `onConfirmImport` 触发后，卡片状态切至 `authenticated`、显示 `accountLabel` 且关闭对话框。
   - `showcase-reopen-dialog` 可强制退出主权限弹窗并重新打开 `FreyaAndroidAuthGuideDialog`。

## 状态

- 审计结论：**PASS（零硬编码颜色、零手搓 M3，仅 1 处中文错误兜底文案与若干测试标签/mock 常量待按需收敛）**。
- 测试/构建/提交：按派工约束由宿主机 AGY 兜底执行。
