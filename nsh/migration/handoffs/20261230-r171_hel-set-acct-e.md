# V29-R171-HEL-SET-ACCT-E 汇总回执

- 任务：账号与权限设置闭环包 E（4 文件）
- 日期：2026-12-30（本地 2026-12-29）
- 目录：`nsh/packages/venire-ui/src/components/settings/`
- 约束遵守：未调用 `run_command` / `grep_search` / `list_dir`；未改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 或 `done_queue.jsonl`；未新增未核实导入，未破坏原有 props/export 契约。

## 逐文件改动摘要

1. `ptilo_pawchive_account_card.tsx`
   - 保持全部动态明暗语义色（`primaryContainer`/`onPrimaryContainer`、`surfaceContainerLowest`/`Low`/`Highest`、`onSurface`/`onSurfaceVariant`、`outlineVariant`），无硬编码 Hex。
   - 账号状态升级为圆角语义胶囊，补齐 `服务地址`、`用户名 / 访问令牌` 中文标签与 `busy` 加载提示文案（`正在连接 Pawchive 服务，请稍候…`）。
   - 为卡片、状态胶囊、输入框、登录/重连/退出按钮补齐动态 `accessibilityLabel` 与 `accessibilityState`（`disabled`/`busy`）。
   - 标题、输入框、提示文本与按钮行补齐 `flexShrink` / `flexWrap: "wrap"`，防止窄宽裁切。

2. `ptilo_pawchive_account_dialog.tsx`
   - 保持 `PtiloPawchiveAccountDialogProps` 与 `Tree_showPtiloPawchiveAccountDialog` 导出契约不变。
   - 弹窗副标题改为随 `busy` / `signedIn` 动态切换的中文状态说明，与内嵌卡片状态文案一致。

3. `ptilo_permission_center_pane.tsx`
   - 抽离 `resolvePermissionStatusLabel` 统一状态中文映射（`已授权`/`未授权`/`受限`/`未知`），避免英文枚举泄漏。
   - 状态胶囊区分 `granted`、`denied`、`restricted`、`unknown` 语义色；顶部新增 `已授权 X / Y 项` 汇总。
   - 空态升级为容器化中文卡片，说明系统权限按需申请。
   - 为面板、状态胶囊、权限条目、刷新/申请/前往设置按钮补齐 `accessibilityLabel` 与 `accessibilityState`。
   - 头部、条目、状态胶囊及操作行补齐 `flexShrink` / `flexWrap: "wrap"` 与 `alignItems: "flex-start"`，窄宽防裁切。

4. `ptilo_qjs_site_override_dialog.tsx`
   - 将 `站点 ID：` 调整为中文 `目标站点：`，减少英文标识符泄漏。
   - 覆写弹窗留空时补充 `留空保存将恢复默认镜像地址` 中文提示；导入弹窗补充空态与 `http://`/`https://` 协议校验提示（`theme().colors.error`）。
   - 为输入框、表单、取消/保存/导入按钮补齐动态 `accessibilityLabel` 与 `accessibilityState`。
   - 文本与按钮行补齐 `flexShrink` / `flexWrap: "wrap"`，窄宽防裁切。

## 待宿主机 AGY 兜底项

- 类型检查 / 编译 / 单元测试 / 提交由宿主机 AGY 统一执行。
- 无遗留阻塞项。
