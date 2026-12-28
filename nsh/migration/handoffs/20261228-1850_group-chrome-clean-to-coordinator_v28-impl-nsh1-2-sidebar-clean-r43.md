# V28-IMPL-NSH1-2-SIDEBAR-CLEAN-R43 Handoff

- **时间**：2026-12-28 18:50
- **任务**：`NSH-1` / `NSH-2` 核查 `SidebarShowcase.tsx` 与 `BubblesShowcase.tsx` 残留背景 hex 并补充暗 / 亮 / Energy 三主题 WCAG AA 对比度断言
- **状态**：`PARTIAL`（核验与断言追加完成；宿主机需运行 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 背景色核查结论

- **`nsh/workbench/SidebarShowcase.tsx`**：硬编码背景 hex = **`0`**；已通过 `VENIRE_EXPRESSIVE_SURFACES[mode].canvas` 与 `VENIRE_ENERGY_SURFACES[mode].canvas` 动态绑定 `style={{ backgroundColor: rootBg() }}`。仅保留 3 个 workspace `accentColor` 示例数据色（`#3186FF`、`#00B853`、`#FFCA00`）。
- **`nsh/workbench/BubblesShowcase.tsx`**：硬编码背景 hex = **`0`**；已全部使用 `scheme().surface` 与 `scheme().surfaceContainerLow`。仅保留 3 个 workspace `accentColor` 示例数据色（`#3186FF`、`#00B853`、`#FFCA00`）。

## 2. 本轮新增 WCAG AA（`>= 4.5`）对比度断言

- **`nsh/workbench/SidebarShowcase.test.tsx`**（共 10 条）：新增 `V28-R43: dark/light/energy surface contrast meets WCAG AA (>= 4.5)`，覆盖 `VENIRE_EXPRESSIVE_SURFACES.{dark,light}` 与 `VENIRE_ENERGY_SURFACES.{dark,light}`。
- **`nsh/workbench/BubblesShowcase.test.tsx`**（共 14 条）：新增 `V28-R43: bubble scheme contrast meets WCAG AA across dark/light/energy`，覆盖 `getBubbleScheme(true/false, "energy" / "calm_m3e")`。

## 3. 静态校验结果（exit `0`）

- `SidebarShowcase.tsx`：`balanced=True, bg_hex=0, numberOfLines=0, svg=0`
- `BubblesShowcase.tsx`：`balanced=True, bg_hex=0, numberOfLines=0, svg=0`
- `SidebarShowcase.test.tsx`：`balanced=True, bg_hex=0, numberOfLines=0, svg=0`
- `BubblesShowcase.test.tsx`：`balanced=True, bg_hex=0, numberOfLines=0, svg=0`

## 4. 宿主机复验命令

当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际运行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx
```
