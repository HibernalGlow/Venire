# V29-R172-HEL-SET-SITE-H 汇总回执

- **批次**：站点登录与网络编辑闭环包 H（5 文件）
- **日期**：2026-12-30（本地 2026-12-29）
- **路径前缀**：`nsh/packages/venire-ui/src/components/settings/`

## 逐文件改动摘要

1. **`ptilo_site_login_dialog.tsx`**
   - 保留原有 props/export 契约与动态 `theme().colors.*` 语义色（无硬编码 Hex）。
   - 外层容器补齐 `accessibilityLabel`；标题与提示文本增加 `flexShrink: 1`。
   - 底部动作栏及按钮组增加 `flexWrap: "wrap"` / `alignItems: "center"` 防窄宽裁切，并为「退出登录 / 取消 / 验证并保存」补齐明确 `accessibilityLabel`。
2. **`ptilo_site_network_editor.tsx`**
   - 保留原有 props/export 契约，测速结果卡背景从与父卡同色的 `surfaceContainerHigh` 调整为 `surfaceContainerHighest` 并补 `outlineVariant` 边框，增强明暗主题层次对比。
   - 外层容器与测速结果卡补齐 `accessibilityLabel`；标题与测速文本增加 `flexShrink: 1`。
   - 底部动作栏与按钮组增加 `flexWrap: "wrap"` / `alignItems: "center"`，为「测速 / 重置 / 取消 / 保存」补齐明确 `accessibilityLabel`。
3. **`ptilo_expressive_dialog_shell.tsx`**
   - 保留动效函数（`resolveDialogShellMotionSpec`、`resolveDialogShellPanelStyle`）与原有 props/export 契约。
   - 头部改为 `alignItems: "flex-start"`，标题容器补 `flex: 1, minWidth: 0, flexShrink: 1`，标题/副标题补 `flexShrink: 1`。
   - 底部 `actions` 容器补 `flexWrap: "wrap"` / `alignItems: "center"` 防窄宽裁切。
4. **`ptilo_settings_extra_dialog_parts.tsx`**
   - 修复预览区英文枚举泄漏：`containerStyle()` 原先直接输出 `capsule/card/glass/minimal`，现通过 `containerStyleLabels` 映射为「胶囊 / 卡片 / 毛玻璃 / 极简」。
   - 外层容器、全部模式/位置/数量/操作按钮与 3 个 `Switch` 补齐 `accessibilityLabel`；缩略图预览按钮补 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
   - 预览头/缩略图条/按钮组/开关行/底部动作栏补齐 `flexWrap: "wrap"` / `gap` / `flexShrink: 1`。
5. **`ptilo_settings_feature_dialog_parts.tsx`**
   - 四个对话框（画师详情 / 热度标签目录 / 排行榜时光机 / 推荐画师）外层容器与全部交互控件（按钮 / Tab / 作品卡 / 标签卡 / 日期预设芯片）补齐 `accessibilityLabel`，选中态补 `accessibilityState={{ selected }}`。
   - 头部、标签栏、列表文本与底部按钮行统一补齐 `flexWrap: "wrap"` / `minWidth: 0` / `flexShrink: 1`。
   - 补齐画师作品为空（「暂无公开作品」）与标签列表为空（「暂无匹配标签」）的统一中文空态。

## 约束核对

- 未新增未核实导入，未破坏任何既有 props/export 契约。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码或 `done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`；编译、测试、构建与提交由宿主机 AGY 兜底。
