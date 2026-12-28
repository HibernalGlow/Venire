# V28-IMPL-NSH1-2-KEYNAV2-R41 Handoff

- **时间**：2026-12-28 18:30
- **任务**：`NSH-1` / `NSH-2` 完善 `PtiloTopBar.tsx` 窄屏溢出折叠菜单的无障碍/Escape 关闭与焦点返回契约，以及 `VenireEnergyHeaderHorizon.tsx` 装饰性语义标注，补充 `TopBarShowcase.test.tsx` 断言
- **状态**：`PARTIAL`（实作与静态校验完成；宿主机需运行 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 本轮实作修改

1. **`nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`**
   - 新增可选属性 `readonly onOverflowDismiss?: () => void`，并在桌面/移动端两处调用透传。
   - 在溢出 `<Menu>` 外层 `<View>` 绑定 `onKeyDown`：按下 `Escape` 且菜单处于打开态时调用 `props.onToggleOverflow?.()` 与 `props.onOverflowDismiss?.()`，以便宿主完成触发器焦点返回。
   - 溢出触发器 `<IconButton>` 的 `accessibilityLabel` 升级为含展开/收起状态提示：`更多操作 (${props.overflowEntries.length})，${props.overflowOpen() ? "已展开" : "已收起"}`。
   - `MenuItem` 的 `onSelect` 在执行动作后自动收起已展开的溢出菜单并触发 `onOverflowDismiss`。
   - `Menu.onOpenChange` 在关闭时同样触发 `props.onOverflowDismiss?.()`。
2. **`nsh/packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon.tsx`**（`components/chrome/VenireEnergyHeaderHorizon.tsx` 为 1 行 re-export barrel）
   - 为装饰性光带根 `<View>` 增加 `role={props.accessibilityLabel ? undefined : "none"}`，无标签时显式对读屏隐藏。
3. **`nsh/workbench/TopBarShowcase.test.tsx`**（共 7 条测试）
   - 新增 `V28-R41: topbar overflow menu a11y label and Escape dismiss contract`。

## 2. 静态校验结果（exit `0`）

- `PtiloTopBar.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `energy/VenireEnergyHeaderHorizon.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `TopBarShowcase.test.tsx`：`balanced=True, numberOfLines=0, svg=0`

## 3. 宿主机复验命令

当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际运行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless TopBarShowcase.test.tsx
```
