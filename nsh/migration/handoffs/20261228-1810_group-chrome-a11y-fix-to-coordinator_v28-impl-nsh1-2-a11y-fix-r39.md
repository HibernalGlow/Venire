# V28-IMPL-NSH1-2-A11Y-FIX-R39 Handoff

- **时间**：2026-12-28 18:10
- **任务**：`NSH-1` / `NSH-2` 实作修复——补齐 `components/sidebar/`、`components/bubbles/`、`components/chrome/` 剩余长标题省略保护、动态 opacity、语义焦点环与 3 份 Showcase 测试断言
- **状态**：`PARTIAL`（实作与静态校验完成；宿主机需运行 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 本轮实作修复清单（6 个组件文件）

1. **`nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader.tsx`**
   - 动态 Tailwind `opacity-[${opPct()}%]` 替换为内联 `style={{ opacity: labelOpacity() }}` 并补齐 `min-w-0`。
   - 工作区标题（line 94）补齐 `flex-1 min-w-0 truncate`；副标题（line 109）补齐 `truncate`。
2. **`nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceQuickStrip.tsx`**
   - 激活工作区名称（line 82）补齐 `max-w-[84px] truncate`，防止挤压快捷条。
3. **`nsh/packages/venire-ui/src/components/sidebar/VenireSidebarFooterRow.tsx`**
   - 新增可选属性 `focused?: () => boolean`，渲染语义焦点环（`borderWidth: props.focused?.() ? 2 : 0`, `borderColor: props.focused?.() ? palette().primary : "transparent"`）。
   - *技术说明*：经全仓检索，`onFocus` / `onBlur` 仅见于 `PtiloSearchBar.tsx` 的输入框，为避免向 `<View>` 虚构不支持的事件属性导致 `nsh check` 失败，本轮采用信号驱动的 `focused?: () => boolean` 语义焦点环契约。
4. **`nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`**
   - 展开态溢出胶囊文案（line 112）补齐 `max-w-[68px] truncate`。
5. **`nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`**
   - 头部计数徽章（line 173）与底部管理按钮文案（line 304）均补齐 `truncate`。
6. **`nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`**
   - 顶栏标题 `<Text>`（line 577）在桌面/移动端双分支均补齐 `truncate`。

> 注：R38 终审已确认 `sidebar/`、`bubbles/`、`chrome/` 全部 16 处 `role="button"` 均已配备 `accessibilityLabel`（合计 30 处），零缺失。

## 2. 同步更新 3 份 Showcase 测试

- `nsh/workbench/SidebarShowcase.test.tsx`：新增 `V28-R39: sidebar focus ring border and long-title truncation contract`（共 7 条测试）。
- `nsh/workbench/BubblesShowcase.test.tsx`：新增 `V28-R39: bubbles popover manage label and count pill stay bounded`（共 11 条测试）。
- `nsh/workbench/TopBarShowcase.test.tsx`：新增 `V28-R39: topbar title truncation under narrow 360px mobile width`（共 6 条测试）。

## 3. 静态校验结果（exit `0`）

以下 9 个文件全部通过 `balanced=True, numberOfLines=0, svg=0` 复核：
- `VenireSidebarWorkspaceHeader.tsx`
- `VenireSidebarWorkspaceQuickStrip.tsx`
- `VenireSidebarFooterRow.tsx`
- `VenireSidebarWorkspaceBubbles.tsx`
- `VenireWorkspaceSwitcherPopover.tsx`
- `PtiloTopBar.tsx`
- `SidebarShowcase.test.tsx`
- `BubblesShowcase.test.tsx`
- `TopBarShowcase.test.tsx`

## 4. 宿主机复验命令

当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际运行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx TopBarShowcase.test.tsx
```
