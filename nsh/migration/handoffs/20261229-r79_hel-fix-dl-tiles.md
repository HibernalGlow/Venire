# Handoff: V29-R79-HEL-FIX-DL-TILES

- **任务 ID**：`V29-R79-HEL-FIX-DL-TILES`
- **日期**：`2026-12-29`
- **目标文件**：`nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles.tsx`
- **参考模式**：`components/settings/ptilo_network_proxy_bypass_tile.tsx`、`components/settings/PtiloSettingsDynamicStages.tsx`、`components/expressive/expressive_theme.tsx`、`components/downloads/PtiloDownloadStorageTilesAdapter.tsx`
- **Git 提交**：未执行 `git commit`

## 根因与修复摘要

与宿主 `nsh check --offline` 在 `ptilo_download_storage_panel.tsx` 暴露的同类根因一致，本次仅修改 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles.tsx`（未碰 `panel.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`）：

1. **无效 `nsh` 导入移除**：
   - `import { Each, Pressable, Show, Text, View } from "nsh"` → `import { Text, View, type JSX } from "nsh"`
   - `<Pressable>` → `<View role="button" onPress={...}>`
   - `<Show when={...} fallback={...}>` → 标准 JSX 三元/条件表达式
   - `<Each of={...} key={...}>` → `badgeLabels().map(...)`
   - `{titleText}` / `{subtitleText}` 函数子节点 → `{titleText()}` / `{subtitleText()}`
2. **主题字段修复**：
   - `VenireExpressiveThemeState` 仅暴露 `colors: VenireResolvedColors`（无 `.scheme` 字段），全部 `theme().scheme.*` 已替换为 `theme().colors.*`。
   - `nsh-m3` `<Badge>` 的 `containerColor` / `contentColor` 由 hex 字符串改为语义 `ColorRole` 枚举值（`"primaryContainer"` / `"onPrimaryContainer"` / `"surfaceContainerHighest"` / `"onSurfaceVariant"`），与 `components/settings/PtiloSettingsDynamicStages.tsx` 保持一致。
3. **`style` 函数写法修复**：
   - 全部 `style={() => ({ ... })}` 改为 `style={{ ... }}`，由 NSH 0.11 JSX 编译器自动追踪响应式读取。
4. **公共 API 保持不变**：
   - 保留全部导出类型与组件：`FreyaDownloadRootKind`、`FreyaDownloadRootEntry`、`FreyaNomediaEntry`、`SelectableOptionTile`、`DownloadRootItemTile`、`NomediaItemTile`、`formatDownloadRootKindBadge`、`formatNomediaRoleLabel`、`Tree__DownloadStorageTiles__*`。

## 自主验证结果

- **Zeron 连接状态**（`/Users/glow/.local/zeron-cli/zeron status`）：`Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`
- **变更范围检查**：本次仅改动 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles.tsx`（`git status` 显示的 `ptilo_download_storage_panel.tsx` 与 `vendor/ptilo`、`vendor/rossi` 为本轮前已存在状态，本轮未触碰）
- **行数约束**：
  - `nsh/workbench/src/App.tsx`：`43` 行（`<= 600`）
  - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_tiles.tsx`：`573` 行（`<= 1000`）
- **静态反模式扫描**：`grep -nE '\b(Each|Pressable|Show)\b|\.scheme\b|style=\{\(\) =>'` → `CLEAN: 0 matches`
- **待宿主复跑**：当前沙箱拦截 `/Users/glow/.nsh/bin`（`Operation not permitted` / `SANDBOX_BLOCKED_NSH`），**需在宿主环境复跑 `nsh check --offline`** 确认原 61 条 TS 报错归零。

## 后续建议

- 宿主执行 `nsh check --offline` 核验 `ptilo_download_storage_tiles.tsx` 0 error。
- 若仍存在其他 downloads 模块报错（如 `ptilo_download_storage_panel.tsx` 同样包含 `Each`/`Pressable`/`Show`/`theme().scheme`/`style={() => ...}`），可按本 handoff 同类规则另开切片修复。
