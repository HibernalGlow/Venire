# V29-R162-HEL-UI-PG-ME-PARTS

- **任务**: 对照 `nsh-76` 我的页规范改进 `nsh/workbench/pages/ptilo_me_page_parts.tsx`
- **日期**: 2026-12-30
- **状态**: 已完成源码改动（未执行构建/测试/提交，由宿主机 AGY 兜底）

## 改动摘要 (`nsh/workbench/pages/ptilo_me_page_parts.tsx`)

1. **消除冗余/重复未登录状态提示**
   - `DISCONNECTED_PROFILE`: 保留 `displayName: "未登录账号"`（兼容 `PtiloMeAccountHeader.shouldShowMeAuthStatusChip` 抑制重复「未登录」Chip），移除重复的 `handle: "未连接账号服务"`。
   - `EXPIRED_PROFILE`: 移除与副标题/主按钮重复的 `handle: "请重新登录"`。
   - `BACKEND_UNINITIALIZED_PROFILE`: 移除与副标题重复的 `handle: "原生后端未就绪"`。
2. **统一动态明暗语义色**
   - `meSchemeFromResolvedColors`: 将原 `errorContainer` / `onErrorContainer` 的中性/次级容器混用回退改为与 `me_tokens.ts` 一致的 M3 动态明暗语义色（深色 `#93000A` / `#FFDAD6`，浅色 `#FFDAD6` / `#410002`）。
   - 保持未新增任何外部导入。
3. **补齐账户与操作按钮无障碍标签**
   - `MeQuickActionTile`: 新增 `actionA11yLabel()`，在 `disconnected` 时播报 `（未连接）`，无 `onPress` 时播报 `（暂不可用）`。
   - `MeDirectEntryTile`: 新增 `entryA11yLabel()`，区分 `…`（正在加载）、`—`（暂无数据）与常规数量（`共 N 项`）。

## 契约与约束核查

- 所有 `props` 与 `export` 契约完全保持不变（含 `DISCONNECTED_PROFILE`、`EXPIRED_PROFILE`、`BACKEND_UNINITIALIZED_PROFILE`、`LOADING_PROFILE`、`meSchemeFromResolvedColors`、`toM3ColorOverrides`、`profileFromAccount`、`MeQuickActionTile`、`MeDirectEntryTile` 等）。
- 未新增未核实导入。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 仅使用 `view_file` / `replace_file_content` / `write_to_file` 工具（及首步 `connect_folders`）。

## 后续建议（宿主机 AGY）

- 执行 NSH 类型检查 / 单测验证 `ptilo_me_page_parts.tsx` 与 `PtiloMePage.tsx`（含明暗双主题与未登录/过期/离线态截图对比）。
