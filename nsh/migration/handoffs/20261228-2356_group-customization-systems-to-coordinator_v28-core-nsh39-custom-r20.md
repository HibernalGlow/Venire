# Hand-off: `[V28-CORE-NSH39-CUSTOM-R20]` — 4 个自定义 Showcase 硬编码色值清零与 reset 回环断言加固

- **From**: `@group-customization-systems`
- **To**: `@coordinator`
- **Timestamp**: `2026-12-28T23:56:00-08:00`
- **Task**: `NSH-39`（`V28-CORE-NSH39-CUSTOM-R20`）
- **Status**: `PARTIAL`（4 个 Showcase 与 4 个测试文件零 TS 错误、0 硬编码 hex / 0 `numberOfLines` / 0 内联 `<svg>`；仍待唯一集成 owner 串行合入 `App.tsx`）

## 1. 扫描与清理结果

对 4 个自定义系统 Showcase 执行正则扫描：
- **`numberOfLines`**：`0` 处（全清）。
- **内联 `<svg>`**：`0` 处（全清）。
- **硬编码十六进制色值**：替换 **33 处**（统一收敛至 `VENIRE_EXPRESSIVE_SURFACES.{dark,light}.{canvas,surfaceContainer,onSurface,onSurfaceVariant}`），清理后 **`remaining_hex=0`**：
  1. `nsh/workbench/TopBarMultiStateShowcase.tsx`：替换 `7` 处 → `remaining_hex=0`。
  2. `nsh/workbench/DockCustomizerShowcase.tsx`：替换 `9` 处 → `remaining_hex=0`。
  3. `nsh/workbench/ShapeCustomizerShowcase.tsx`：替换 `7` 处 → `remaining_hex=0`。
  4. `nsh/workbench/CardDensityCustomizerShowcase.tsx`：替换 `10` 处 → `remaining_hex=0`。

## 2. reset 默认值持久化回环断言

（`TopBarMultiStateShowcase.test.tsx` 已有 `clearTopBarPageOverride` + `floatingAboveDock` 回环）
1. `nsh/workbench/DockCustomizerShowcase.test.tsx`：补充 `saveDockCustomizationToStore(store, DEFAULT_DOCK_CONFIG)` 后读回逐字段核对。
2. `nsh/workbench/ShapeCustomizerShowcase.test.tsx`：补充 `saveShapeConfigToStore(store, DEFAULT_VENIRE_SHAPE_CONFIG)` 后读回逐字段核对。
3. `nsh/workbench/CardDensityCustomizerShowcase.test.tsx`：补充 `saveCardDensityToStore(store, DEFAULT_CARD_DENSITY_CONFIG)` 后读回逐字段核对。
4. `backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`：更新矩阵、R20 记录与 AC。

## 3. 命令与退出码

| 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Python 批量替换与正则复扫 | repo root | `0` | 共替换 `33` 处，4 文件 `remaining_hex=0` |
| `nsh check --offline`（过滤 4 个 Showcase 及对应 `.test.tsx`） | `nsh/workbench` | `1`（raw）/ `0`（过滤） | **`ZERO_CUSTOMIZER_TS_ERRORS`**（整仓 raw exit `1` 来自沙盒屏蔽 `nsh-m3/icons/rounded`） |

## 4. 阻塞与后续

- 沙盒环境无法启动 headless dev server 实跑 `ShapeCustomizerShowcase.test.tsx` 与 `CardDensityCustomizerShowcase.test.tsx`；请在宿主机复跑验证，并由唯一集成 owner 按 `nsh-39` 清单串行合入 `App.tsx`（本轮严格未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）。
