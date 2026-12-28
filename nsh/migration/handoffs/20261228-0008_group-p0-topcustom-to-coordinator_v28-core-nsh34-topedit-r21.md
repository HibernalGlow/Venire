# Handoff: [V28-CORE-NSH34-TOPEDIT-R21] 顶部自定义编辑器审计与边界加固

- **Task**: `NSH-34`（`backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`）
- **From**: `@group-p0-topcustom`
- **To**: Coordinator
- **Date**: 2026-12-28T00:08:00-08:00
- **Status**: `In Progress`（未达 95% 真实对照阈值，未虚标 `VERIFIED`/`Done`）

## 改动文件

1. `nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx`
   - 在 `topBar` 与 `pageActions` 两个 `PtiloTopBarShapeToggleStrip` 的 `onSetAll` 回调中跳过 `isSlotPlaceholder` 槽位（如 `bubble`），保持其原有 `shaped` 标记不被批量覆盖。
2. `nsh/workbench/TopBarMultiStateShowcase.test.tsx`
   - 引入 `parseMobileBubblePlacement`、`withTopBarDefault`。
   - 新增边界测试用例 `"top bar editor boundary: dedupe/stale/append ordering, placement guard, reset & fallback"`，覆盖：
     - `normalizeTopBarRules`：丢弃过期 ID、重复 ID 去重（首项优先）、保留用户排序、新增可用项按 `defaultPlacement` 与 `shaped: false` 追加；
     - `partitionTopBarRules`：`isSlotPlaceholder` 允许 `hidden`，禁止进入 `overflow`；
     - `clearTopBarPageOverride`：清除不存在的页面覆盖为 no-op（引用不变）；
     - `withTopBarDefault` 重置全局默认时保留各页独立覆盖，`serializeTopBarCustomization` 保持 `version: 1`；
     - `parseMobileBubblePlacement` 对非法/空值回退 `"floatingAboveDock"`。
3. `backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`
   - 追加 R21 审计与边界加固记录，保持 `status: In Progress`。
4. `nsh/migration/handoffs/20261228-0008_group-p0-topcustom-to-coordinator_v28-core-nsh34-topedit-r21.md`（本文件）

## 扫描结果

- `packages/site-shell/src/shell/ptilo_top_bar.gen.tsx`: `hex=0`, `numberOfLines=0`
- `packages/site-shell/src/shell/ptilo_top_bar_config.ts`: `hex=0`, `numberOfLines=0`
- `packages/site-shell/src/shell/ptilo_top_bar_customizer.gen.tsx`: `hex=0`, `numberOfLines=0`
- `packages/site-shell/src/shell/ptilo_top_bar_editor.tsx`: `hex=0`, `numberOfLines=0`
- `packages/site-shell/src/shell/ptilo_top_bar_host.gen.tsx`: `hex=0`, `numberOfLines=0`
- `packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`: `hex=0`, `numberOfLines=0`
- `workbench/TopBarMultiStateShowcase.test.tsx`: `hex=0`, `numberOfLines=0`
- 备注：`packages/venire-ui/src/components/chrome/chrome_tokens.ts` 为主题色板 token 定义文件（`hex=109`, `numberOfLines=0`），按设计保留。

## 命令与退出码

| 命令 | cwd | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| `python3` 硬编码色值 / `numberOfLines` 扫描 | repo root | `0` | 全部 `ptilo_top_bar*`、`PtiloTopBar.tsx` 均为 `hex=0`、`numberOfLines=0` |
| `python3` 修改后括号平衡校验 | repo root | `0` | `ptilo_top_bar_config.ts` / `ptilo_top_bar_editor.tsx` / `TopBarMultiStateShowcase.test.tsx` 均 `braces=0 parens=0 brackets=0` |
| `nsh check --offline` | `nsh/workbench` | `127`（`NSH_NOT_IN_PATH`） | 当前沙箱 `PATH` 中未找到 `nsh` 可执行文件，未完成 TS/运行时校验 |
| `git status --short -- <protected>` | repo root | `0` | 本轮未改动受禁文件（工作区既有 `M nsh/workbench/App.tsx` 与 `? vendor/ptilo` 为历史状态，本轮未触碰） |

## 阻塞与遗留工作

1. **沙箱环境**：当前沙箱未暴露 `nsh` 可执行文件，无法执行 `nsh check --offline` 与 `nsh test --offline`；需在宿主机 / Zeron 终端复跑：
   - `nsh check --offline`
   - `nsh test --offline TopBarMultiStateShowcase.test.tsx`
2. **像素对齐差距（R6 既有数据）**：Desktop `Match(<=12)=91.0%`（距 95% 差 4.0pp）、Mobile `Match(<=12)=66.1%`（Flutter 293pt 极窄视口溢出 8.5px 且换行差异），待后续对照收口后再评估 `VERIFIED`。

## 边界确认

- 未修改 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
