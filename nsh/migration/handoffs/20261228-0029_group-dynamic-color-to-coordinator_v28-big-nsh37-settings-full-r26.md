# Handoff: [V28-BIG-NSH37-SETTINGS-FULL-R26] Settings 全目录语义色收口、移动 Freya 四态卡片与测试扩充

- **Tasks**: `NSH-37`（主题与动态色）+ `NSH-42`（移动端适配登录态）
- **From**: `group-dynamic-color`
- **To**: Coordinator
- **Date**: 2026-12-28T00:29:00-08:00
- **Status**: `In Progress` / `PARTIAL`（待宿主机/Zeron 复跑 `nsh check`/`nsh test` 及实图截图）

## 改动文件

1. `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafSections.tsx`
   - 替换 L423–424 硬编码 `#101216` / `#FFFFFF` 为 `props.scheme().surfaceContainerLow` / `props.scheme().surfaceBright`。
   - 替换 3 处 `#00000000` 为 `"transparent"`（`hex=0`）。
2. `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs.tsx`
   - 替换 4 处 `#00000000` 为 `"transparent"`（`hex=0`）。
3. `nsh/packages/venire-ui/src/components/settings/PtiloDirectTestLeaves.tsx`
   - 替换 1 处 `#00000000` 为 `"transparent"`（`hex=0`）。
4. `nsh/packages/venire-ui/src/components/settings/PtiloSettingsMobileAuthCard.tsx`（新增）
   - 复用 `nsh-m3@0.3.3` `Card` / `Button` / `Chip` 与 `useVenireExpressiveTheme()`。
   - 导出 `SettingsMobileAuthStatus`、`SettingsMobileAuthStateMeta`、`resolveSettingsMobileAuthMeta` 与 `PtiloSettingsMobileAuthCard`。
   - 明确区分 `backendUninitialized` / `unauthenticated` / `expired` / `authenticated` 四态，不伪造账号数据；Android 模式下提示沙盒不共享 `~/.freya/` 并按态显示 SAF / JSON 凭证导入入口。
5. `nsh/workbench/SettingsStagePreviewShowcase.test.tsx`
   - 新增 `"energy dark/light schemes stay decoupled from calm_m3e and dynamic palettes sweep cleanly"`（Energy 暗/亮与 `calm_m3e` 解耦 + 动态色板遍历 + `system` / `customSeedColor`）。
   - 新增 `"mobile Freya auth card metadata distinguishes all 4 states without fake data"`（登录态四态与桌面/Android 文案区分）。
6. `backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`
   - 追加 R26 进展，保持 `status: In Progress`。
7. `nsh/migration/handoffs/20261228-0029_group-dynamic-color-to-coordinator_v28-big-nsh37-settings-full-r26.md`（本文件）

## 扫描摘要（`settings/` 全部非 `.gen.tsx` 文件）

- **全清零（`hex=0, numberOfLines=0, svg=0`）**：`PtiloDirectTestLeaves.tsx`、`PtiloFoundationSettingsPanel.tsx`、`PtiloSettingsBoundLeaves.tsx`、`PtiloSettingsDynamicStagesPart2.tsx`、`PtiloSettingsDynamicStagesPart3.tsx`、`PtiloSettingsLeafInputs.tsx`、`PtiloSettingsLeafSections.tsx`、`PtiloSettingsMobileAuthCard.tsx`、`PtiloSettingsStoreAdapter.ts`、`SettingsGlyph.tsx`、`settings_dynamic_stage_contract.ts`。
- **仅非绿色说明/遮罩/定义文件**：
  - `PtiloSettingsDynamicStages.tsx`：`hex=1`（仅 L218 描述文案 `"深色模式下将画布背景压低至 #000000"`），`numberOfLines=0`，`svg=0`。
  - `PtiloCardsSettingControls.tsx`：`hex=8`（4 处 `#00000000` 轨道透明占位 + 4 处黑白遮罩），`numberOfLines=0`，`svg=0`。
  - `settings_tokens.ts`：令牌定义表（`hex=43`, `numberOfLines=0`, `svg=0`）。
- **路径说明**：`settings/` 下不存在 `PtiloSettingsPage.tsx`，20/20 动态舞台位于 `PtiloSettingsDynamicStages{,Part2,Part3}.tsx` + `settings_dynamic_stage_contract.ts`。

## 命令与退出码

| 命令 | cwd | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| `python3` 全目录扫描（改动前） | repo root | `0` | 定位到 `LeafSections`/`LeafInputs`/`DirectTestLeaves` 真实硬编码色值 |
| `python3` 定点清理脚本 | repo root | `0` | `leaf_sections_replaced=5`, `leaf_inputs_replaced=4` |
| `python3` 复核扫描 + 括号平衡校验 | repo root | `0` | 全部修改与新增文件 `braces=0 parens=0 brackets=0` |

## 阻塞与遗留

- 当前沙箱 `PATH` 无 `nsh` 可执行文件，未在沙箱内运行 `nsh check --offline` 与 `nsh test --offline SettingsStagePreviewShowcase.test.tsx`，需在宿主机 / Zeron 复跑确认。
- 实图截图验收（`ptiloSage` / `system` / `energy` / `amoledBlack`）待宿主机无超时终端补跑。

## 边界确认

- 未修改 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- 未伪造假数据；未执行 `git commit`。
