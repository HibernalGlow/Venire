# Handoff: [V28-BIG-NSH39-GLOBALCUSTOM-R27] 全局自定义 4 Showcase + 4 测试闭环收口

- **Task**: `NSH-39`（`backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`）
- **From**: `group-customization-systems`
- **To**: Coordinator
- **Date**: 2026-12-28T00:33:00-08:00
- **Status**: `In Progress`（待宿主机 / Zeron 复跑与单 owner 合入 `App.tsx`）

## 改动文件

1. `nsh/workbench/TopBarMultiStateShowcase.tsx`：补齐 `accessibilityLabel`（`0 → 1`）。
2. `nsh/workbench/ShapeCustomizerShowcase.tsx`：补齐 4 处 `accessibilityLabel`（`0 → 4`）。
3. `nsh/workbench/CardDensityCustomizerShowcase.tsx`：补齐 4 处 `accessibilityLabel`（`0 → 4`）。
4. `nsh/workbench/TopBarMultiStateShowcase.test.tsx`：ES import `resolveChromePalette`，新增 `"top bar Dark/Light/Energy three-theme tokens stay distinct"`。
5. `nsh/workbench/DockCustomizerShowcase.test.tsx`：ES import `VENIRE_ENERGY_SURFACES` / `VENIRE_EXPRESSIVE_SURFACES`，新增 `"dock invalid JSON fallback and Dark/Light/Energy three-theme tokens"`。
6. `nsh/workbench/ShapeCustomizerShowcase.test.tsx`：ES import `VENIRE_ENERGY_SURFACES` / `VENIRE_EXPRESSIVE_SURFACES`，新增 `"shape invalid value fallback and Dark/Light/Energy three-theme tokens"`。
7. `nsh/workbench/CardDensityCustomizerShowcase.test.tsx`：ES import `VENIRE_ENERGY_SURFACES` / `VENIRE_EXPRESSIVE_SURFACES`，新增 `"card density invalid value fallback and Dark/Light/Energy three-theme tokens"`。
8. `backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`：追加 R27 记录，保持 `status: In Progress`。
9. `nsh/migration/handoffs/20261228-0033_group-customization-systems-to-coordinator_v28-big-nsh39-globalcustom-r27.md`（本文件）

## 扫描结果（8 个文件全部 `hex=0, numberOfLines=0, svg=0`）

| 文件 | hex | numberOfLines | svg | a11y |
| :--- | :---: | :---: | :---: | :---: |
| `TopBarMultiStateShowcase.tsx` | 0 | 0 | 0 | 1 |
| `TopBarMultiStateShowcase.test.tsx` | 0 | 0 | 0 | 0 |
| `DockCustomizerShowcase.tsx` | 0 | 0 | 0 | 3 |
| `DockCustomizerShowcase.test.tsx` | 0 | 0 | 0 | 0 |
| `ShapeCustomizerShowcase.tsx` | 0 | 0 | 0 | 4 |
| `ShapeCustomizerShowcase.test.tsx` | 0 | 0 | 0 | 0 |
| `CardDensityCustomizerShowcase.tsx` | 0 | 0 | 0 | 4 |
| `CardDensityCustomizerShowcase.test.tsx` | 0 | 0 | 0 | 0 |

## 四维测试覆盖矩阵（4 份 `.test.tsx` 统一对齐）

| 测试文件 | 序列化往返 | 非法 JSON/值兜底 | reset 默认值 | Dark/Light/Energy 三主题 |
| :--- | :---: | :---: | :---: | :---: |
| `TopBarMultiStateShowcase.test.tsx` | 既有 | 既有（`parseMobileBubblePlacement` / 过期 ID） | 既有 | **R27 新增** |
| `DockCustomizerShowcase.test.tsx` | 既有 | **R27 新增** | 既有 | **R27 新增** |
| `ShapeCustomizerShowcase.test.tsx` | 既有 | **R27 新增** | 既有 | **R27 新增** |
| `CardDensityCustomizerShowcase.test.tsx` | 既有 | **R27 新增** | 既有 | **R27 新增** |

## 命令与退出码

| 命令 | cwd | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| `python3` 初始扫描（8 文件） | repo root | `0` | 全部 `hex=0, nol=0, svg=0`；识别 a11y 与测试缺口 |
| `python3` 补齐 `accessibilityLabel` | repo root | `0` | `TopBar:1`, `Shape:4`, `CardDensity:4` |
| `python3` 追加 4 份测试断言并复核 | repo root | `0` | 全部写入成功，零违规 |

> 注：复核脚本中 3 份测试文件的 `braces=1` / `brackets=1` 仅来自测试断言里的故意损坏 JSON 字面量（`"{not-valid-json"`、`"[broken"`、`"{invalid-json"`）。

## 阻塞与遗留

- 当前沙箱 `PATH` 无 `nsh` 可执行文件，未在沙箱内执行 `nsh check --offline` 与 4 份 `.test.tsx` 的运行时测试（需宿主机 / Zeron 复跑确认）。
- 主入口合入仍待单 owner 串行接入 `App.tsx`。

## 边界确认

- 未修改 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
