# Handoff: [V28-CORE-NSH37-SETTINGS-R24] Settings 20/20 动态舞台审计与契约断言

- **Task**: `NSH-37`（`backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`）
- **From**: `group-dynamic-color`
- **To**: Coordinator
- **Date**: 2026-12-28T00:16:00-08:00
- **Status**: `In Progress` / `PARTIAL`（宿主截图与 `nsh test` 待复核）

## 审计发现与改动文件

- **路径核实**：`nsh/packages/venire-ui/src/components/settings/` 下不存在 `PtiloSettingsPage.tsx`；实际 20/20 动态舞台由 `PtiloSettingsDynamicStages.tsx`、`PtiloSettingsDynamicStagesPart2.tsx`、`PtiloSettingsDynamicStagesPart3.tsx` 与 `settings_dynamic_stage_contract.ts` 组成。
- **改动文件**：
  1. `nsh/workbench/SettingsStagePreviewShowcase.test.tsx`
     - 引入 `PTILO_DYNAMIC_STAGE_SECTION_IDS`、`SETTINGS_DYNAMIC_STAGE_REGISTRY`、`SETTINGS_STAGE_VIEW_MODE_ORDER`、`SETTINGS_STAGE_VIEW_MODES`。
     - 新增测试用例 `"settings dynamic stage registry covers 20/20 sections across 3 stage view modes"`，校验 20/20 分区注册完整性与 3 种舞台模式元数据。
  2. `backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`
     - 追加 R24 审计记录，保持 `status: In Progress`。
  3. `nsh/migration/handoffs/20261228-0016_group-dynamic-color-to-coordinator_v28-core-nsh37-settings-r24.md`（本文件）

## 扫描结果

- `PtiloSettingsDynamicStages.tsx`: `hex=1`（仅第 218 行描述文案 `"深色模式下将画布背景压低至 #000000"`，样式硬编码为 `0`），`numberOfLines=0`，`svg=0`，`braces=0 parens=0 brackets=0`
- `PtiloSettingsDynamicStagesPart2.tsx`: `hex=0`，`numberOfLines=0`，`svg=0`，`braces=0 parens=0 brackets=0`
- `PtiloSettingsDynamicStagesPart3.tsx`: `hex=0`，`numberOfLines=0`，`svg=0`，`braces=0 parens=0 brackets=0`
- `settings_dynamic_stage_contract.ts`: `hex=0`，`numberOfLines=0`，`svg=0`，`braces=0 parens=0 brackets=0`
- `SettingsStagePreviewShowcase.test.tsx`: `hex=12`（均为测试断言用的色板/种子字符串），`numberOfLines=0`，`svg=0`，`braces=0 parens=0 brackets=0`
- **语义色透传**：全部舞台（包括 `SettingsStageLeaderLines` 贝塞尔引线）均直接消费 `useVenireExpressiveTheme()` 动态语义 token（`primary` / `secondary` / `tertiary` / `onSurface` / `onSurfaceVariant` / `surfaceContainerHigh` / `outlineVariant`），无硬编码绿色或写死色板。

## 命令与退出码

| 命令 | cwd | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| `python3` 扫描（改动前） | repo root | `0` | 确认 `PtiloSettingsDynamicStages*` 零样式硬编码色值、零 `numberOfLines`、零 `<svg>` |
| `python3` 复核扫描 + 括号平衡（改动后） | repo root | `0` | 5 个文件均括号平衡（`braces=0 parens=0 brackets=0`） |

## 阻塞与遗留

- 当前沙箱 `PATH` 无 `nsh` 可执行文件，未在沙箱内执行 `nsh check --offline` 与 `nsh test --offline SettingsStagePreviewShowcase.test.tsx`，需在宿主机 / Zeron 复跑确认。
- 实图截图验收（`ptiloSage` / `system` / `energy` / `amoledBlack`）仍待宿主机无超时终端补跑。

## 边界确认

- 未修改 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
