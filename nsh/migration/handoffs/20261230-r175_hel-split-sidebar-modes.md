# V29-R175-HEL-SPLIT-SIDEBAR-MODES Handoff

- **日期**：2026-12-30
- **任务**：P0 红线修复 — 拆分 `PtiloDetailSidebarModes.tsx` 消除 1000 行上限隐患（目标主文件 <=650 行）

## 变更文件

1. **新增** `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarResizeHandle.tsx`（约 535 行）
   - 迁出 `resolveDetailSidebarMotionRole`（纯函数，避免循环依赖）
   - 迁出 `PtiloSidebarResizeHandleProps`、`computeSidebarResizeSignedDelta`、`SidebarResizeDragController`、`createSidebarResizeDragController`、`PtiloSidebarResizeHandle`
   - 迁出 `PtiloFloatingDragHeaderProps`、`PtiloFloatingDragHeader`
   - 迁出 `PtiloSidebarPlaceholderProps`、`PtiloSidebarPlaceholder`
2. **更新** `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`（约 560 行，<=650 行）
   - 保留 `resolveDetailSidebarM3Token` / `resolveDetailSidebarMotionSpec` / `resolveDetailSidebarProgress` / `resolveDetailSidebarTransitionStyle` / `computeDetailSidebarPanelTransform` / `resolveDetailSidebarPanelStyle` / `PtiloSidebarModeSwitcher` / `PtiloDetailSidebarModes`
   - 移除已无用导入 `Card`、`VenireMotionRole`、`DETAIL_RESIZE_DRAG_THRESHOLD`、`PtiloDartSidebarSide`
   - 从 `./PtiloDetailSidebarResizeHandle` 导入所需组件/辅助函数，并完整 `export { ... }` 再导出全部符号与类型签名
   - 原样保留 `export * from "./detail_sidebar_modes_contract";`

## 合规核对

- **无循环依赖**：`PtiloDetailSidebarResizeHandle.tsx` 不反向依赖 `PtiloDetailSidebarModes.tsx`
- **零导出破坏**：原文件全部 20 项 value/type export 100% 保持一致
- **NSH TSX 硬规**：未新增箭头函数 `style`/`accessibilityLabel`/`accessibilityState`，未使用 `numberOfLines`/`accessibilityRole`
- **约束遵守**：未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- **工具遵守**：仅使用 `connect_folders` / `view_file` / `write_to_file`，零编译/零命令执行，待宿主机 AGY 运行 typecheck/test/commit
