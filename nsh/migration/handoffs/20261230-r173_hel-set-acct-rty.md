# V29-R173-HEL-SET-ACCT-RTY 账号与权限设置闭环回执

- 日期：2026-12-30（本地 2026-12-29 晚）
- 目标目录：`nsh/packages/venire-ui/src/components/settings/`
- 范围：4 个组件文件实改 + 本回执；未调用 `run_command`/`grep_search`/`list_dir`
- 构建/测试：零编译，由宿主机 AGY 兜底校验 TSC / 单测 / 提交

## 变更明细

1. `ptilo_pawchive_account_card.tsx`
   - 动态语义色：状态徽标区分 `busy`（`secondaryContainer`/`onSecondaryContainer`）、`signedIn`（`primaryContainer`/`onPrimaryContainer`）、未登录（`surfaceContainerHighest`/`onSurfaceVariant`），无硬编码色值。
   - 窄宽防裁切：卡片标题行启用 `flexWrap: "wrap"`，标题与两处 `TextInput` 补充 `minWidth: 0` + `flexShrink: 1`。
   - 无障碍与文案：保持 `accessibilityLabel`、`accessibilityState` 直接传字符串/对象，无箭头函数属性、`numberOfLines` 或 `accessibilityRole`。

2. `ptilo_pawchive_account_dialog.tsx`
   - 显式透传 `PtiloPawchiveAccountCardProps` 字段至卡片，避免 `open`/`onClose` 与外层 `testID` 泄漏覆盖。
   - 保持中文状态副标题与动态壳层衔接。

3. `ptilo_permission_center_pane.tsx`
   - 动态语义色：`restricted` 状态徽标接入 `secondaryContainer`/`onSecondaryContainer`，与 `granted`、`denied`、`unknown` 形成清晰明暗对比；所有 token 均已核对 `VenireResolvedColors`。
   - 窄宽防裁切与布局：权限卡片与面板头部文字容器补齐 `flex: 1, minWidth: 0, flexShrink: 1`，头部启用 `flexWrap: "wrap"`。
   - 空行消除：仅当 `item().status !== "granted"` 时渲染操作按钮行，避免已授权项底部多出空白 `rowGap`。
   - 无障碍：授权汇总文案补齐 `accessibilityLabel`，保留中文枚举映射（已授权/未授权/受限/未知）。

4. `ptilo_qjs_site_override_dialog.tsx`
   - 无障碍修正：`Tree__promptNetworkUrl` 新增可选 `accessibilityLabel` 属性；站点覆盖对话框传「覆盖的基础地址」，脚本导入对话框传「脚本地址」，避免标签语义错位。
   - 校验与健壮性：站点覆盖表单新增 `http://`/`https://` 协议提示（使用 `theme().colors.error`），`siteId` 增加 `.trim()` 空串兜底，`save` 复用 `trimmedBaseUrl()`。
   - 窄宽防裁切与封装：`TextInput` 补齐 `minWidth: 0` + `flexShrink: 1`；两个弹窗封装显式透传子表单 props，消除 `open` 泄漏。

## 约束核对

- 色值 token 核对：`expressive_theme.tsx` 中 `VenireResolvedColors` 已确认含 `secondaryContainer`/`onSecondaryContainer`/`primaryContainer`/`onPrimaryContainer`/`surfaceContainer*`/`error`/`onError`/`outlineVariant`。
- 禁区核对：未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码及 `done_queue.jsonl`。
- 后续动作：请宿主机 AGY 执行 TypeScript 检查、构建与提交。
