# [V28-NEON-DETAIL-R1] 图片详情页组件双端重构（桌面侧栏 Inspector + 移动 `VenireControlDial` + 自定义契约）

- **任务编号**：`V28-NEON-DETAIL-R1`
- **角色**：`group-page-me` → `coordinator`
- **状态**：`PARTIAL`（核心双端改造与硬编码色值清理已完成并通过静态核验；`nsh check/test --offline` 因当前 shell 沙箱无法执行 `cargo metadata` 待宿主复跑）
- **边界核查**：仅修改 `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx` 与 `VenireDetailIdentityActionCard.tsx` 并追加本 handoff；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

---

## 一、改动文件与核心升级

### 1. `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（988 行）
- **主题底座**：外层包裹 `VenireExpressiveThemeProvider`（`preset="emeraldMist"`、`appearanceOverride={props.isDark() ? "dark" : "light"}`），确保独立挂载时 `nsh-m3@0.3.3` 与 `VenireControlDial` / `VenireNonModalSideDrawer` 均具备完整 M3 主题上下文。
- **`nsh-m3@0.3.3` 原语迁移**：顶栏返回/自定义按钮、信息徽章、统计卡、评论卡、分割线、自定义开关与图标全面迁移至 `Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Divider`、`Icon`、`IconButton`、`Switch` 与已核验的 `nsh-m3/icons/rounded` 图标。
- **接入 `detail_customizer_contract.ts`**（向后兼容全部既有 props）：
  - 新增可选 `customizerConfig`、`onCustomizerChange`、`contextId`；未受控时自动回退至 `PTILO_DETAIL_CUSTOMIZER_DEFAULTS`（并兼容旧 `moduleOrder` prop）。
  - 实时响应 `resolvePtiloDetailZone`：工具栏显隐规则（`toolbarActions`）、模块顺序与隐藏（`moduleOrder` / `hiddenModules`）、桌面 6 态（`center | dockedLeft | dockedRight | floatingLeft | floatingRight | expanded`，支持左/右栏切换与 `expanded` 主图高度）、移动 3 态（`singleColumn | compactSheet | immersive`）、`sideDrawer`（宽度/形态/`dismissOnContentTap`）与 `controlDial` 绑定。
- **真实双端适配**：
  - **桌面端（`wideLayout === true`）**：挂载 **`VenireNonModalSideDrawer`** 非模态侧栏（默认 `desktopInspector` 340px），支持「自定义」/「评论」双面板切换、`重置默认` 与 `~/.freya/` 键名标注（`detail.toolbarCustomization`）。
  - **移动端（`wideLayout !== true`）**：挂载真实可交互 **`VenireControlDial`** 扇形转盘（绑定收藏/关注/下载/暂存/稍后看/翻译/阅读/评论/自定义/布局切换/外链/精选），点击 `customize` / `comments` 在流内展开零遮罩卡片面板。
- **清除硬编码色值与假占位**：移除原 `#2B6BE6`、`#8AAEFF`、`#00B853`、`#FFFFFF` 及硬编码遮罩色，全部收敛到 `getDetailScheme` 语义令牌；评论为空时显式渲染「暂无评论」空态；`likes` 缺失时显示 `"—"`。

### 2. `nsh/packages/venire-ui/src/components/detail/VenireDetailIdentityActionCard.tsx`（399 行）
- 清除剩余 2 处硬编码色值：`#3186FF`（默认画师色）与 `#0096FA`（Pixiv 跳转胶囊色），统一收敛至 `scheme().primary` 语义令牌。

---

## 二、命令与退出码
- `python3` 清理 `VenireDetailIdentityActionCard.tsx` 硬编码色值：**exit 0**
- `python3` 静态核验（`PtiloImageDetailPage.tsx` 与 `VenireDetailIdentityActionCard.tsx`：`hex=[]`、`uni=[]`、花括号/圆括号平衡）：**exit 0**
- `nsh check --offline`（`/Users/glow/Base/Code/Freya/Venire/nsh/workbench`）：**exit 1**
  - 阻塞原因：`error run cargo metadata: No such file or directory (os error 2)`（即使显式设置 `PATH=/Users/glow/.cargo/bin:...`、`CARGO_HOME`、`RUSTUP_HOME`，当前 shell 沙箱仍禁止直接调用 `~/.cargo/bin/cargo`）。

---

## 三、待宿主环境复验命令
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless DetailShowcase.test.tsx
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless DetailCustomizerPreviewShowcase.test.tsx
```
