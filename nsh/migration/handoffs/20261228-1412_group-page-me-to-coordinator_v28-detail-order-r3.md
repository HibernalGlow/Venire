# [V28-DETAIL-ORDER-R3] 拆分 `PtiloDetailInspectorPanel.tsx` + 侧栏宽度 `Slider` + 工具栏排序 UI

- **任务编号**：`V28-DETAIL-ORDER-R3`
- **角色**：`group-page-me` → `coordinator`
- **状态**：`PARTIAL`（代码拆分、`nsh-m3` `Slider` 侧栏宽度调节与工具栏上移/下移排序已落盘并通过静态核验；`nsh check/test --offline` 因当前沙箱禁止调用 `~/.cargo/bin/cargo` 待宿主复跑）
- **边界核查**：仅修改/新增 `nsh/packages/venire-ui/src/components/detail/` 下 2 个文件并追加本 handoff；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

---

## 一、改动文件
1. **新增**：`nsh/packages/venire-ui/src/components/detail/PtiloDetailInspectorPanel.tsx`
   - 完整承载桌面 `VenireNonModalSideDrawer` Inspector 与移动端内联展开面板的自定义控件。
   - **侧栏宽度 `Slider`**（`nsh-m3@0.3.3`）：范围 `PTILO_DETAIL_SIDE_DRAWER_BOUNDS.minWidth` (`220`) ～ `maxWidth` (`440`)、`step={10}`、`ticks={true}`、`valueIndicator={true}`，实时更新 `sideDrawer.width` 并回显 `{drawerWidth()}px`。
   - **工具栏排序与显隐**：为 `toolbarActions` 每项提供上移（`ARROW_UPWARD`）、下移（`ARROW_DOWNWARD`）、显隐（`VISIBILITY_OFF`）按钮，实时驱动 `PtiloImageDetailPage` 顶部 `detail-toolbar` 渲染顺序。
   - **模块排序与显隐 + 布局切换 + 持久化键尾注**：`desktopInspector (340)` / `landscapeSplit (320)`、`dismissOnContentTap` 开关、`detail.toolbarCustomization` 与 `重置默认`。
   - 导出共享中文标签表（`DETAIL_MODULE_LABELS`、`DETAIL_TOOLBAR_LABELS`、`DETAIL_DESKTOP_MODE_LABELS`、`DETAIL_MOBILE_MODE_LABELS`）。
2. **重构**：`nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`
   - 改为引入并渲染 `<PtiloDetailInspectorPanel ... />`，移除内联重复自定义面板代码与常量，**文件行数已显著降至 `<= 1000` 行**。

---

## 二、命令与退出码
- `python3` 核对 `nsh-m3.d.ts` 中 `SliderProps` 签名：**exit 0**
- `python3` 校验两文件行数、`hex=[]`、`uni=[]`、括号平衡及 `PtiloImageDetailPage.tsx <= 1000`：**exit 0**
- 交由宿主环境复跑 `nsh check --offline` 与 `nsh test --offline --target macos --headless DetailShowcase.test.tsx DetailParityShowcase.test.tsx DetailCustomizerPreviewShowcase.test.tsx`。
