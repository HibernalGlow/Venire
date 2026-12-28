---
id: 20261228-1655_group-c-to-coordinator_nsh8-header-r29-closeout
from: group-c
to: coordinator
task: NSH-8
type: handoff
status: open
created: 2026-12-28 16:55
---

## 摘要

已完成 **`[V28-BIG-NSH8-HEADER-FULL-R29]`**（`NSH-8` HeaderHorizon + OverlapBadge + 窄屏折叠全闭环）：在保留全部既有实现与 `nsh-m3@0.3.3` 复用结构的基础上，补齐高对比度角标模式、键盘焦点环、无障碍标签、窄屏折叠/三主题交互测试及行数/括号平衡自检。

## 1. 组件深化清单

- **`nsh/packages/venire-ui/src/components/chrome/VenireEnergyOverlapBadge.tsx`**（`302` 行，`diff{()[]}=(0,0,0)`）：
  - 新增可选 `accessibilityLabel?: string`（默认 `${props.family} 图标徽标`）。
  - 新增可选 `highContrast?: () => boolean`：增强玻璃高光边透明度（`0.42 → 0.92`、`0.04 → 0.48`）、加粗外描边（`0.9 → 1.5`）并向 `drawChromeGlyph` 传 `filled=hc` 提升图标对比度。
  - 新增可选 `focused?: () => boolean`：渲染高可见度键盘焦点环（暗色 `rgba(255,255,255,0.94)`，亮色 `hexToRgba(fam.topColor, 0.95)`，`lineWidth: 2.0`）。
- **`nsh/packages/venire-ui/src/components/energy/VenireEnergyHeaderHorizon.tsx`**（`106` 行，`diff{()[]}=(0,0,0)`）：
  - 新增可选 `accessibilityLabel?: string`（默认空串装饰性标签）。
  - 新增可选 `highContrast?: () => boolean`：高对比度模式下将 `baseAlpha` 提升至 `1.0`。
- **`nsh/workbench/TopBarShowcase.tsx`**（`241` 行，`diff{()[]}=(0,0,0)`）：
  - 保留 `PtiloTopBar` 对 `nsh-m3@0.3.3`（`ButtonGroup`/`Button`/`IconButton`/`Chip`/`Badge`/`Menu`/`MenuItem`/`Divider`）的复用。
  - 新增 `m`（窄屏 `mobile` 折叠布局）、`h`（高对比度角标）、`k`（首个家族叠标键盘焦点环）快捷键开关，并为 6 家族叠标补齐 `accessibilityLabel`。
- **`nsh/workbench/TopBarShowcase.test.tsx`**（`130` 行，`diff{()[]}=(0,0,0)`）：
  - 新增 `NSH-8 R29 narrow fold, high-contrast badge, focus ring & 3-theme matrix` 用例（`420×260` 窄屏、高对比度角标、键盘焦点环、Expressive Dark → Expressive Light → Energy Light → Energy Dark 三主题轮切）。

## 2. 边界与运行状态

- **严禁触碰清单已遵守**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
- **共享锁提示**：因本机并行会话正在占用共享 `nsh` 测试锁（前序已实测 `CLIENT_TIMEOUT`），待锁释放后可直接复跑：
  ```bash
  cd nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless TopBarShowcase.test.tsx
  ```
