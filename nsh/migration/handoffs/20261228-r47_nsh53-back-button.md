# R47 Handoff — NSH-53 桌面端悬浮返回按钮与移动端 Predictive Back 加固

- **任务编号**: `V28-NSH53-BACK-BUTTON-R47`
- **日期**: 2026-12-28
- **状态**: 组件实现、状态机加固、单元测试与 Bun TSX 语法解析已完成；`tsc` 因离线沙箱缺失本地 `tsc` 二进制阻塞，未标记为 `VERIFIED`
- **严守边界**: 只读参考 `vendor/ptilo/flutter/lib/shell/ptilo_structural_back_policy.dart`；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`

## 1. 新增与修改文件

| 文件 | 行数 | 说明 |
| --- | ---: | --- |
| `nsh/packages/venire-ui/src/components/chrome/VenireFloatingBackButton.tsx` | 252L | 新增桌面端悬浮返回按钮：基于 `nsh-m3@0.3.3` `Icon` + `ARROW_BACK`、`useVenireExpressiveTheme()`、`resolveChromePalette` 与 `hexToRgba` 动态语义表面（零硬编码颜色）；支持 4 角锚定（`top-left`/`top-right`/`bottom-left`/`bottom-right`）及非负安全边距钳制（`resolveFloatingBackCornerStyle`）、悬停/聚焦展开文案与快捷键提示（如 `Esc`）、`role="button"` 与 `accessibilityLabel`、`visible`/`disabled`/`onPress` 回调 |
| `nsh/workbench/PredictiveBackShowcase.tsx` | 359L | 加固 Predictive Back 逐级消费状态机并保留原有全部导出与向后兼容契约；补齐 `modalOpen`、`drawerOpen`、`detailSubModule` 三层优先级（对齐 `ptilo_structural_back_policy.dart`：`searchOverlayOpen` → `modalOpen` → `drawerOpen` → `switcherOpen` → `detailSubModule` → `activeDetailId` → `settingsSubPage` → `selectedNav !== "recommend"` → `yield_to_system`）；导出 `createPredictiveBackDispatcher`（支持冷却防抖与根层幂等）；页面内接入 `VenireFloatingBackButton` 与对应交互触发按钮 |
| `nsh/packages/venire-ui/src/components/chrome/VenireFloatingBackButton.test.tsx` | 121L | 单元测试覆盖 4 角定位与负值/非有限值安全钳制、完整 9 步逐级消费顺序、以及 `createPredictiveBackDispatcher` 快速双击防抖与下层状态保留 |

## 2. 校验结果

### 2.1 静态审计与 Bun Transpiler 语法解析（exit code `0`）
- `VenireFloatingBackButton.tsx`: `252L | braces=0 parens=0 hex=[] | TSX_PARSE_OK`
- `PredictiveBackShowcase.tsx`: `359L | braces=0 parens=0 hex=[] | TSX_PARSE_OK`
- `VenireFloatingBackButton.test.tsx`: `121L | braces=0 parens=0 hex=[] | TSX_PARSE_OK`
- 所有文件均严格 `<= 1000` 行，零硬编码旧绿或纯黑壳子颜色。

### 2.2 `tsc` 类型检查与 `nsh test`（BLOCKED）
- 仓库内不存在 `nsh/node_modules/.bin/tsc` 与 `nsh/workbench/node_modules/.bin/tsc`（且离线环境无法通过 `npx` 访问 `registry.npmjs.org`，前序实测返回 exit code `1`）。
- 剩余步骤：在具备本地 `tsc` / `nsh` 的终端执行：
  ```bash
  npx tsc --noEmit -p nsh/workbench/tsconfig.json
  nsh test nsh/packages/venire-ui/src/components/chrome/VenireFloatingBackButton.test.tsx
  nsh test nsh/workbench/PredictiveBackShowcase.test.tsx
  ```
