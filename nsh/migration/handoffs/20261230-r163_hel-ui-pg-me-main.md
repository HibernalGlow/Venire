# V29-R163-HEL-UI-PG-ME-MAIN 回执

- 任务：`PtiloMePage` 登录态透传、重复未登录标签去重、关键按钮无障碍与动态明暗语义色（对照 `nsh-76`）
- 状态：已完成代码修改，待宿主机 AGY 执行类型检查 / 测试 / 构建 / 提交

## 改动文件
1. `nsh/workbench/pages/ptilo_me_page_parts.tsx`
   - `meSchemeFromResolvedColors`：移除硬编码错误色 `#93000A` / `#FFDAD6` / `#410002`，改为基于 `VenireResolvedColors` 动态明暗语义色（`isDark ? colors.surfaceContainerHighest : colors.secondaryContainer`，`onErrorContainer: colors.error`）。
   - `profileFromAccount`：修复 `options?.authenticated === true` 且 `account` 缺省时误回退为 `DISCONNECTED_PROFILE`（「未登录账号」）的问题，改为返回已登录兜底态。
   - 核实 `MeQuickActionTile` 与 `MeDirectEntryTile` 已具备 `actionA11yLabel` / `entryA11yLabel` 动态无障碍标签（保留未改动）。
2. `nsh/workbench/pages/ptilo_me_page_sections.tsx`
   - `MeDownloadStatusAndAuthBanners`：正式解构并消费上游透传的 `profile`（`isAuthed` / `isBackendUnavailable` / `isExpired`），避免已登录或后端未就绪状态下重复提示「登录」；过期态提示与按钮文案统一为「重新登录」并补齐对应 `accessibilityLabel`。
3. `nsh/packages/venire-ui/src/components/me/PtiloMeAccountHeader.tsx`
   - 账号卡片 `Card` 的 `accessibilityLabel` 复用 `shouldShowMeAuthStatusChip(p, statusLabel())`，避免「未登录账号，未登录」重复播报。

## 契约与约束核验
- `PtiloMePage.tsx` 及各子模块 props / export 契约保持不变，未新增任何导入。
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 与 `done_queue.jsonl`。
- 本回合严格仅使用 `view_file` / `replace_file_content` / `write_to_file`（以及首次连接目录 `connect_folders`）。

## 宿主机 AGY 后续动作
- 对 `nsh/workbench/pages/PtiloMePage.tsx` 及关联文件执行类型检查 / 单元测试 / 构建验证并提交。
