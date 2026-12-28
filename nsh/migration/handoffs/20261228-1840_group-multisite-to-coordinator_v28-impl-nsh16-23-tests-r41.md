# V28-IMPL-NSH16-23-TESTS-R41 — 四站点空态/错误重试按钮触发断言补齐（零硬编码 hex）

- **Status**: `PARTIAL`（4/4 站点桌面+移动空态/错误重试触发断言均已补齐并与 R40 文案对齐，通过 `nsh check --offline`；整站运行时截图/MAE 验收待排期）
- **Device**: `glow-air`（Zeron CLI MCP `run_command`）
- **Constraint Check**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 本轮变更明细

| 测试文件 | 行数 | `hex` | `br/pa/sq` | 变更内容 | `nsh check --offline` |
| :--- | ---: | ---: | :--- | :--- | :--- |
| `group_kemono/KemonoM3Parity.test.tsx` | `220` | `0` | `0/0/0` | 移动端补齐 `toggle-empty` → `kemono-empty-reset-btn` 与 `toggle-error` → `kemono-error-retry-btn` 触发及恢复断言 | `EXIT=0` |
| `group_coomer/CoomerRealParity.test.tsx` | `123` | `0` | `0/0/0` | 对齐 R40 文案（`"加载归档内容失败"` → `"加载失败"`）并补充 `not.toContain("加载失败")` 恢复断言；移动端补齐 `toggle-error` → `retry-btn` 触发及恢复断言 | `EXIT=0` |
| `group_wallhaven/WallhavenM3Parity.test.tsx` | `102` | `0` | `0/0/0` | 移动端补齐 `toggle-error` → `"壁纸加载失败"` → `site-retry-btn` 触发及恢复断言 | `EXIT=0` |
| `group_pawchive/PawchiveM3Parity.test.tsx` | `112` | `0` | `0/0/0` | 桌面/移动端对齐 R40 文案（`"归档源站连接失败"` → `"加载失败"`）并补充 `not.toContain("加载失败")`；移动端补齐 `toggle-empty` → `reset-filter-btn` 触发及恢复断言 | `EXIT=0` |

## 2. 验证结果（`glow-air` / Zeron CLI MCP）

- 批量 `nsh check --offline`（`1073 ms`）：`group_kemono`、`group_coomer`、`group_wallhaven`、`group_pawchive` **4/4 全部 `EXIT=0`**（`✓ No type errors in .`）。
- 4 个测试文件硬编码 hex 扫描均为 **`0`**，括号平衡均为 **`0/0/0`**。
