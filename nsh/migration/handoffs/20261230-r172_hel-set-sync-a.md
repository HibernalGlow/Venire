# V29-R172-HEL-SET-SYNC-A 回执

- **批次**：同步与备份设置闭环包（4 文件）
- **日期**：2026-12-30
- **状态**：已完成静态源码实改（零编译/构建/测试，由宿主机 AGY 兜底）

## 改动文件与要点

1. `nsh/packages/venire-ui/src/components/settings/ptilo_sync_backup_sections.tsx`
   - 保持全部 3 个接口与 5 个导出函数契约不变；无新增导入。
   - 标题/副标题补齐 `flexShrink: 1` 与容器 `minWidth: 0`，按钮行补齐 `flexWrap: "wrap"` 与 `gap: 6` 防止窄宽裁切。
   - 导出/导入/JSON 快照按钮补齐中文 `accessibilityLabel`、`accessibilityState={{ busy, disabled }}` 及 busy 防重复触发守卫。
   - 统一加载态中文副标题（`正在导出…` / `正在恢复…` / `正在读取…`）；备份域列表为空时渲染中文空态 `暂无可选备份域`。
   - 备份域芯片补齐 `accessibilityLabel="备份域：<domain>"` 与 `accessibilityState={{ selected }}`。

2. `nsh/packages/venire-ui/src/components/settings/ptilo_sync_login.tsx`
   - 保持 `PtiloSyncLoginFieldsProps` 与 `Tree__SyncLogin__loginFields` 契约不变；无新增导入。
   - 标题/状态文本补齐 `flexShrink: 1`，按钮行补齐 `flexWrap: "wrap"`。
   - 接入 `theme().colors.error` 区分失败/错误/无效状态文案，busy 且无状态文案时显示中文加载态 `正在验证同步服务凭证…`。
   - 验证按钮补齐中文 `accessibilityLabel`、`accessibilityState={{ busy, disabled }}` 及 busy 守卫，提交时 `trim()` endpoint/username。

3. `nsh/packages/venire-ui/src/components/settings/ptilo_sync_path_dialog.tsx`
   - 保持 `PtiloSyncPathDialogProps` 与 `Tree__PtiloSyncPathDialogState_build` 契约不变；无新增导入。
   - 补齐中文路径格式提示、空值/空白提交拦截与 `theme().colors.error` 内联错误文案（`请输入有效的同步目录路径`），输入变化自动清除错误。
   - 按钮行补齐 `flexWrap: "wrap"`，取消/保存按钮补齐中文 `accessibilityLabel`。

4. `nsh/packages/venire-ui/src/components/settings/ptilo_sync_settings_pane.tsx`
   - 保持 `PtiloSyncSettingsPaneProps` 与两个导出函数契约不变；无新增导入。
   - 消除 `accessibilityLabel={item.toUpperCase()}` 英文枚举泄漏，统一使用 `SYNC_PROVIDER_LABELS` 中文标签并补齐 `accessibilityState={{ selected }}`。
   - 补齐多处 `flexWrap: "wrap"`、`flexShrink: 1`、`minWidth: 0`，修复空字符串路径回退为 `未配置远端同步目录`。
   - `Switch` 补齐 `accessibilityState={{ checked }}`；路径/立即同步/编辑路径按钮补齐中文 `accessibilityLabel`；错误状态接入 `theme().colors.error`。

## 约束核对

- 4 个文件均无硬编码 Hex/固定黑白/橄榄绿/青色，全部使用 `useVenireExpressiveTheme()` 动态语义色。
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
- 未调用 `run_command` / `grep_search` / `list_dir`。

## 宿主机 AGY 待办

- 执行类型检查、单测与桌面/窄宽截图回归验证。
