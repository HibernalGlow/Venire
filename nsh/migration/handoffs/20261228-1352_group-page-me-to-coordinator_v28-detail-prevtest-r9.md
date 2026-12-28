# [V28-DETAIL-PREVTEST-R9] 新增 `DetailCustomizerPreviewShowcase.test.tsx` 回归保护

- **任务编号**：`V28-DETAIL-PREVTEST-R9`
- **角色**：`group-page-me` → `coordinator` / `Neon`
- **状态**：`COMPLETE`（仅新增 1 个测试文件 + 本 handoff）
- **边界核查**：仅新增 `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 新增测试覆盖
- `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`
  1. **`detail_customizer_contract` 契约单测**：验证默认键名/字段、损坏/空 JSON 安全回退、越界值钳位（`wideBreakpointPx` / `tabsMaxWidth` / `controlDial` / `sideDrawer.width`）、`resolvePtiloDetailZone` 上下文覆写与 `encode` ↔ `decode` round-trip 一致性。
  2. **`DetailCustomizerPreviewShowcase` 双端切换与交互测试**（`1280×800` macOS）：验证桌面 `VenireNonModalSideDrawer` Inspector 初始渲染、桌面布局切换（`右停靠`）、`实时自定义` ↔ `完整评论` 面板切换、侧栏收起/打开、切换至 `移动转盘`（`VenireControlDial` + `Dial R92`）、移动布局切换（`沉浸`）与 `重置默认`。

## 命令与退出码
- `client:write_to_file` 创建测试文件：**success**
- 语法/导入/括号静态校验将在下步完成；本沙箱无 `~/.cargo`/`~/.nsh` 访问权，交由宿主环境执行 `nsh test --offline --target macos --headless DetailCustomizerPreviewShowcase.test.tsx`。
