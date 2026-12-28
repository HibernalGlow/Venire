# V28-BIG-NSH1-2-M3E-CHROME-R36 Handoff

- **时间**：2026-12-28 17:40
- **任务**：`NSH-1` / `NSH-2` 侧栏、气泡与 `components/chrome/` 非语义色、`accessibilityLabel`、长标题截断、`nsh-m3@0.3.3` 复用审计及三份 Showcase 测试补齐
- **状态**：`PARTIAL`（审计、最小安全修复与测试断言追加完成；宿主机需复验 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. `components/chrome/` 与 `TopBarShowcase` 审计结论

- **`numberOfLines`**：全量 `0`。
- **内联 `<svg>` 命中**：`ConnectedButtonGroup.tsx` line 86 存在 1 处 `<svg` 命中（待后续确认为注释或内联资源）。
- **硬编码色值分类**：
  - `chrome_tokens.ts`：87 行主题色/色族 token 源定义（保留）。
  - `TopBarShowcase.tsx`：6 行示例 accentColor（`#3186FF`、`#8EA8FF`、`#00B853`、`#42E6D6`、`#FF9800`、`#FF6E9C`）。
  - `VenireEnergyOverlapBadge.tsx`：1 行 `#FFFFFF` 与 3 行高光 `rgba(255,255,255,...)`（高光玻璃描边效果）。
  - `VenireSegmentedBar.tsx`：1 行 `#FFFFFF` 与 2 行阴影/高光 `rgba(...)`。
  - `ConnectedButtonGroup.tsx` / `ConnectedSettingsToolbar.tsx` / `PtiloTopBar.tsx`：均为 `hex=0, rgba=0`。
- **`nsh-m3@0.3.3` 复用**：
  - `ConnectedButtonGroup.tsx`：已深度复用 `ButtonGroup`、`ButtonGroupItem`、`Button` 与 `nsh-m3/icons/rounded`。
  - `ConnectedSettingsToolbar.tsx`：已复用 `CROP_SQUARE`、`LAYERS`、`VIEW_AGENDA` from `nsh-m3/icons/rounded`。
  - `PtiloTopBar.tsx`：已复用 `ButtonGroup`、`Button`、`IconButton`、`Chip`、`Menu`、`MenuItem`、`Divider`。
- **无障碍缺口与已修项**：
  - `VenireSegmentedBar.tsx` 修复前存在 2 处 `role="button"`（lines 211, 299）且 `accessibilityLabel=0`、无截断保护；本轮已全部补齐。
  - `components/sidebar/` 与 `components/bubbles/` 在 R34/R35 已完成硬编码背景/中性 `rgba` 清理、长标题 `truncate`、折叠宽度 `[64, 220]` 夹紧及角标 `99+` 溢出保护。

## 2. 本轮落地修复

1. **`nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx`**
   - 为分段选项按钮（line 211）补齐 `accessibilityLabel={opt.label}` 与 `overflow-hidden`，内部 `<Text>` 补齐 `truncate`。
   - 为底部/指示器切换按钮（line 299）补齐 `accessibilityLabel={isSelected() ? \`管理工作区 ${item.id}\` : \`切换到工作区 ${item.id}\`}`。
2. **三份 Showcase 测试追加 R36 窄屏断言**
   - `nsh/workbench/SidebarShowcase.test.tsx`：`V28-R36: sidebar narrow collapsed rail a11y and expand toggle`（`390×800`）。
   - `nsh/workbench/BubblesShowcase.test.tsx`：`V28-R36: bubbles showcase narrow width stays renderable across themes`（`390×800`）。
   - `nsh/workbench/TopBarShowcase.test.tsx`：`V28-R36: topbar mobile 390px compact guard`（`390×260` + Energy/暗亮切换）。

## 3. 静态校验结果（exit `0`）

- `VenireSegmentedBar.tsx`：`balanced=True, numberOfLines=0, svg=0, accessibilityLabel=2`
- `SidebarShowcase.test.tsx`：`balanced=True, numberOfLines=0, svg=0`
- `BubblesShowcase.test.tsx`：`balanced=True, numberOfLines=0, svg=0, accessibilityLabel=1`
- `TopBarShowcase.test.tsx`：`balanced=True, numberOfLines=0, svg=0`

## 4. 宿主机复验命令

当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际运行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx TopBarShowcase.test.tsx
```
