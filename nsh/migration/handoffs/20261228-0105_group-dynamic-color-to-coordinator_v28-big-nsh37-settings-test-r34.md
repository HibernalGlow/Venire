# `[V28-BIG-NSH37-SETTINGS-TEST-R34]` — `NSH-37` Settings + `DynamicColorMatrix` 回归核查

- **时间**：2026-12-28T01:05:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37`)
- **目标**：`coordinator`
- **状态**：回归核查与断言补齐完成；静态括号平衡、单参 `expect()` 与 WCAG 2.1 对比度预验通过。受当前沙盒环境未暴露可执行 `nsh` 限制，`nsh test --offline` 待宿主机或 Zeron 补跑确认。

## 1. 两份测试覆盖矩阵核查

| 维度 | `DynamicColorMatrix.test.tsx` | `SettingsStagePreviewShowcase.test.tsx`（R34 后） |
| --- | --- | --- |
| `calm_m3e` | ✅（深/浅 + 三模块） | ✅（深/浅 + 解耦断言） |
| `energy` | ✅（深/浅 + 零苔青绿泄漏 + R30 error） | ✅（深/浅 + R30 error `#FF443B`/`#BA1A1A`） |
| `ptiloSage` | ✅（三模块对齐 + 主题桥） | ✅（UI + seed 断言） |
| 自定义种子色 | ✅（`#7B5EA7` / `#C87A19` 覆盖全部 8 预设） | ✅（`#FF6600` / `#0066FF`） |
| `amoledBlack` | ✅（5 组预设/自定义种子暗色 `#000000`） | ✅（`ptiloSage`/`fuyunjian`/`rossiCrimson`/`energy` 暗色 `#000000`） |
| 非法种子回退 | ✅（`not-a-hex` / `#12345` / `invalid`） | ✅（R34 新增 6 种非法输入矩阵） |
| WCAG 2.1 对比度 | ✅（三模块 + 主题桥全组合） | ✅（R34 新增 `calm_m3e`/`energy` 深/浅全角色护栏） |

## 2. 本轮变更文件

- `nsh/workbench/SettingsStagePreviewShowcase.test.tsx`：新增 `"settings schemes pass WCAG contrast floors and invalid seeds fall back deterministically"` 测试用例（全部单参数 `expect()`，零 TS2554 风险）。
- `nsh/migration/handoffs/20261228-0105_group-dynamic-color-to-coordinator_v28-big-nsh37-settings-test-r34.md`：本 append-only handoff。

## 3. 未触碰约束确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
