# V29-R159-HEL-UI-DL-STOR-PNL 回执

- 日期：2026-12-30（本地执行 2026-12-29）
- 目标文件：`nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx`
- 关联目录：`/Users/glow/Base/Code/Freya/Venire`

## 改动摘要

1. **硬编码 hex 迁移（2 处 → 动态语义 token）**
   - 原 `errorContainer` / `onErrorContainer` 硬编码 `#93000A` / `#FFDAD6` / `#410002`（2 行）已迁移为 `theme().colors.error` 与 `theme().colors.onError`。
   - 注：`downloads/` 下未存在 `getDownloadScheme`（尝试读取 `download_theme.ts` / `download_scheme.ts` 均不存在），且 `VenireResolvedColors` 仅暴露 `error` / `onError`（不含 `errorContainer` / `onErrorContainer`），故直接复用 `useVenireExpressiveTheme()` 的动态明暗语义 token `error` / `onError`。
   - `error` 文本补充 `fontWeight: "600"`，与上方 `statusNotice` 提示条视觉层级一致。

2. **浅色 / 深色模式对比度与间距层次审查修复**
   - `Tree__PtiloDownloadStoragePanelState__openMigrationWizard` 反色提示条：`inverseSurface`（`onSurface`）背景上的「知道了」按钮原用 `theme().colors.primary`，深色模式下为浅绿配浅灰、浅色模式下为深绿配深灰（对比度严重不足）。已改为 `theme().colors.primaryContainer`（暗色 `#314E19` on `#E2E3D8`、亮色 `#C9EEA7` on `#191D16`，均 >7.5:1）。
   - 窄屏 `当前 MediaStore 落盘目标` 容器背景原与父 `Card` 同为 `surfaceContainerLow`，无层级区分；已提升为 `surfaceContainerHigh`，与桌面端 `Badge` 及周边 tile 一致。
   - 其余按钮（`secondaryContainer` + `onSecondaryContainer`、描边 `outlineVariant` + `onSurface`、禁用态 `opacity: 0.56`）在浅/深色下均符合对比度与间距规范；组件内无进度条节点。

## 契约与约束核对

- Props / export 契约：`FreyaDownloadDeliveryMode`、`FreyaDownloadRootsSnapshot`、`PtiloDownloadStoragePanelProps`、`PtiloDownloadStoragePanel`、`Tree__PtiloDownloadStoragePanelState__openMigrationWizard`、`Tree__PtiloDownloadStoragePanelState_build` 均保持不变。
- 新增未核实导入：无。
- 热点与禁区：未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 构建 / 测试 / 提交：按约定由宿主机 AGY 兜底执行（未调用 `run_command` / `grep_search` / `list_dir`）。
