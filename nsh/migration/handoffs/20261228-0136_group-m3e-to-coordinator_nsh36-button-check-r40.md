# Handoff: 【V28-IMPL-NSH36-BUTTON-CHECK-R40】`expressive/` 全部 `<Button />` / `<IconButton />` 无障碍、禁用态与防重入保护

- **Date**: 2026-12-28 01:36 -08:00
- **Task**: `NSH-36`（检查并加固 `VenireEnergyOverlapLab` 及 `components/expressive/` 中全部 9 处 `<Button />` / `<IconButton />`）
- **Branch / Commit**: 未执行 `git commit`；未改动热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。

## 1. 全量检查与加固结果（9 处调用点，7 个文件）

| 文件:行号 | 组件 | `accessibilityLabel` | `disabled` 保护 | 防重入 / handler 守卫 | 本轮动作 |
| --- | --- | --- | --- | --- | --- |
| `VenireEnergyDecorators.tsx:875` | `<Button>` | `"切换交叠偏移"` ✅ | `disabled={false}` ✅ | `isStepping` + `try/finally` ✅ | **已加固** |
| `VenireControlDial.tsx:497` | `<IconButton>` | `action.label` ✅ | `action.disabled === true` ✅ | `if (action.disabled === true) return;` ✅ | **已加固** |
| `VenireControlDial.tsx:592` | `<IconButton>` | `action.label` ✅ | `action.disabled === true` ✅ | `if (action.disabled === true) return;` ✅ | **已加固** |
| `VenireCoverTintedBentoCard.tsx:228` | `<Button>` | `props.title` ✅ | 沿用现有 props（未破坏接口） | `if (pressed()) return;` + `try/finally` ✅ | **已加固** |
| `VenireTactileDockCluster.tsx:95` | `<IconButton>` | `props.action.tooltip` ✅ | `!enabled()` ✅ | `onPressDown` / `onPress` 双重 `if (enabled())` ✅ | **已加固** |
| `VenireNonModalSideDrawer.tsx:178` | `<IconButton>` | `"关闭"` ✅ | `!props.open` ✅ | `if (props.open) props.onDismiss?.();` ✅ | **已加固** |
| `VenireFloatingDock.tsx:98` | `<Button>` | `dest.label` ✅ | `disabled` ✅ | `if (disabled) return;` ✅ | 原已完备 |
| `VenireSettingsToggleList.tsx:146` | `<Button>` | `item.title` ✅ | `!enabled` ✅ | `if (enabled) item.onChange(...)` ✅ | 原已完备 |
| `VenireShapedWidgets.tsx:127` | `<Button>` | `props.accessibilityLabel` ✅ | `props.disabled ?? false` ✅ | `if (!props.disabled) props.onPress?.();` ✅ | 原已完备 |

## 2. 测试补充
- **`nsh/workbench/ExpressiveShowcase.test.tsx`**：追加 `R40 button check: disabled & re-entrancy guards preserve dock & bento actions`（验证连续快速点击 `dock-item-discover` 状态幂等、`bento-feed-card` 防重入选中、`btn-shaped-action` 递增确定）。

## 3. 校验边界
- 所有修改文件保持全部公开导出不变、括号平衡检查 `(0, 0, 0)`。
- 延续沙盒限制，宿主机侧补跑 `nsh check` / `nsh test` 时请一并验证 R40 新增用例。
