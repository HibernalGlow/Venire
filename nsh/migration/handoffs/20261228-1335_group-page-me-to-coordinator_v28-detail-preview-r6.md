# [V28-DETAIL-PREVIEW-R6] 详情页自定义独立验证沙盒 `DetailCustomizerPreviewShowcase.tsx`

- **任务编号**：`V28-DETAIL-PREVIEW-R6`
- **角色**：`group-page-me` → `coordinator` / `Neon`
- **状态**：`COMPLETE`（仅新增 1 个独立预览沙盒文件 + 本 handoff）
- **边界核查**：仅新增 `nsh/workbench/DetailCustomizerPreviewShowcase.tsx`；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

---

## 一、新增文件
- `nsh/workbench/DetailCustomizerPreviewShowcase.tsx`（634 行，23,580 字节）
  - **消费依赖**：
    - `../packages/venire-ui/src/components/detail/detail_customizer_contract`（`PTILO_DETAIL_CUSTOMIZER_DEFAULTS`、`PTILO_DETAIL_DESKTOP_LAYOUT_MODES`、`PTILO_DETAIL_MOBILE_LAYOUT_MODES`、`PTILO_DETAIL_TABS_MODES`、`PTILO_DETAIL_FREYA_KEYS`、`normalizePtiloDetailCustomizerConfig`、`encodePtiloDetailCustomizerConfig`）
    - `../packages/venire-ui/src/components/expressive/VenireControlDial`（`VenireControlDial`、`VenireControlDialPreview`）
    - `../packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer`（`VenireNonModalSideDrawer`、`computeVenireSideDrawerWidth`）
    - `../packages/venire-ui/src/components/expressive/expressive_theme`（`VenireExpressiveThemeProvider`、`useVenireExpressiveTheme`）
    - `nsh-m3@0.3.3`：`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Divider`、`Icon`、`IconButton`、`Switch`
    - `nsh-m3/icons/rounded`（仅使用已核验导出图标：`ARROW_DOWNWARD`、`ARROW_UPWARD`、`BOOKMARK`、`CLOSE`、`DASHBOARD`、`FAVORITE`、`FOLDER`、`LAYERS`、`LIST`、`PERSON`、`RESTART_ALT`、`SCHEDULE`、`SETTINGS`、`STAR`、`TAG`、`TUNE`、`VIEW_AGENDA`、`VISIBILITY_OFF`）
  - **功能覆盖**：
    1. **桌面 / 移动双端切换**：桌面挂载 `VenireNonModalSideDrawer`（支持 `desktopInspector` 340px / `landscapeSplit` 320px 切换、`dismissOnContentTap` 开关、`customize` / `comments` 双面板切换）；移动端挂载真实可交互 `VenireControlDial` 扇形转盘。
    2. **布局与标签页实时预览**：桌面 6 态（`center | dockedLeft | dockedRight | floatingLeft | floatingRight | expanded`）、移动 3 态（`singleColumn | compactSheet | immersive`）、`tabsMode` 4 态。
    3. **工具栏显隐 + 模块排序与显隐**：支持 `Chip` 开关工具栏动作、上下移与隐藏/恢复模块并实时重算渲染序列。
    4. **控制转盘预览与落盘 JSON 预览**：实时渲染 `VenireControlDialPreview` 与 `encodePtiloDetailCustomizerConfig(config())`（标注 `~/.freya/` 持久化键名）。
    5. **深浅色联动修复**：将 `appearance` 信号提升至 `DetailCustomizerPreviewShowcase` 并透传至 `PreviewContent`，确保点击切换时真实驱动 `VenireExpressiveThemeProvider`。
  - **已按 `nsh-m3.d.ts` 核对修正**：
    - `Switch.onChange` 签名修正为 `(event: { checked: boolean }) => void`
    - `Button` 文本统一使用 `label` prop
    - 移除 `Badge label=`（`nsh-m3` `Badge` 仅接受 `count`），改用 `Chip variant="assist"`

---

## 二、命令与退出码
- `python3` 核对 `DetailShowcase` / `DetailRealShowcase` 导入、`rounded.d.ts` 与 `expressive_theme.tsx` 导出：**exit 0**
- `python3` 核对 `VenireExpressiveThemeProviderProps` 与 `rounded.d.ts` 图标导出：**exit 0**
- `python3` 核对 `nsh-m3.d.ts` 中 `SwitchProps` / `ChipProps` / `BadgeProps` / `ButtonProps` / `ButtonGroupItemProps` / `CardProps`：**exit 0**
- `python3` 修补 `DetailCustomizerPreviewShowcase.tsx` 并校验括号平衡：**exit 0**
- 未运行 `nsh check/test --offline`（当前 shell 沙箱无 `~/.cargo` / `~/.nsh` 访问权，交由 `Neon` 在宿主环境执行校验）。
