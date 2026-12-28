# V28-IMPL-NSH1-2-KEYNAV-R40 Handoff

- **时间**：2026-12-28 18:20
- **任务**：`NSH-1` / `NSH-2` 为 `components/sidebar/`、`components/bubbles/`、`components/chrome/` 补齐无破坏可选键盘方向键 / Enter / Space 交互契约及 Showcase 测试断言
- **状态**：`PARTIAL`（键盘交互契约与测试断言写入完成；宿主机需运行 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 官方类型契约核对

已直接核对 `nsh/workbench/.nsh/types/nsh/types.d.ts`：
- `KeyEvent` 字段：`key: string`（`"Enter"`, `" "`, `"ArrowUp"`, `"ArrowDown"`, `"ArrowLeft"`, `"ArrowRight"` 等）、`code`、`modifiers`、`repeat`、`defaultPrevented`、`timestamp`、`cancelled`、`isComposing`。
- `View` 真实事件属性：`onFocus?: () => void`、`onBlur?: () => void`、`onKeyDown?: (e: KeyEvent) => void`、`onKeyUp?: (e: KeyEvent) => void`。

## 2. 本轮实作修复（无破坏可选 props）

1. **`nsh/packages/venire-ui/src/components/sidebar/VenireSidebarFooterRow.tsx`**
   - 新增可选属性 `onKeyDown?: (e: { key: string }) => void`。
   - 绑定 `onKeyDown`：透传给 `props.onKeyDown?.(e)`，并在 `e.key === "Enter" || e.key === " "` 时触发 `props.onPress()`。
2. **`nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`**
   - 新增可选属性 `readonly onNavigate?: (delta: -1 | 1) => void`。
   - 展开态与折叠态 `role="button"` 均绑定 `onKeyDown`：受 `surfaceState().interactive` 守卫，`Enter`/`Space` 触发 `onSelect(item.workspaceId)`，`ArrowUp`/`ArrowLeft` 触发 `props.onNavigate?.(-1)`，`ArrowDown`/`ArrowRight` 触发 `props.onNavigate?.(1)`。
3. **`nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx`**
   - 分段选项 `role="button"` 绑定 `onKeyDown`：`Enter`/`Space` 选中当前项，`ArrowLeft` / `ArrowRight` 安全切换相邻选项（带索引边界守卫）。

## 3. 新增测试断言

- **`nsh/workbench/SidebarShowcase.test.tsx`**（共 8 条）：新增 `V28-R40: sidebar keyboard activation responds to Enter and Space`。
- **`nsh/workbench/BubblesShowcase.test.tsx`**（共 12 条）：新增 `V28-R40: bubble keyboard navigation maps arrows and Enter/Space safely`。

## 4. 静态校验结果（exit `0`）

- 5 个修改文件全部通过 `balanced=True, numberOfLines=0, svg=0` 复核。

## 5. 宿主机复验命令

当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际运行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx TopBarShowcase.test.tsx
```
