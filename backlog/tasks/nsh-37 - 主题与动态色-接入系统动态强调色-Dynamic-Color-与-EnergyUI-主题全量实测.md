---
id: NSH-37
title: '[主题与动态色] 接入系统动态强调色（Dynamic Color）与 EnergyUI 主题全量实测'
status: In Progress
assignee:
  - group-dynamic-color
created_date: '2026-12-28T12:39:00Z'
labels:
  - theme
  - dynamic-color
  - energy
  - m3e
priority: high
ordinal: 37000
dependencies: []
references:
  - backlog/decisions/nsh-m3-vanilla-design-system.md
  - nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx
  - nsh/migration/screenshots/group_dynamic_color/ThemeMatrixShowcase.tsx
  - nsh/migration/handoffs/20261228-1145_group-dynamic-color-to-coordinator_v28-nsh37-dyncolor-r1.md
  - nsh/migration/handoffs/20261228-1425_group-dynamic-color-to-coordinator_v28-nsh37-energy-r15.md
---

## Description

解除目前页面普遍锁死在苔青绿（`#5D7A44`）的手动种子问题，真实接入系统动态色（Dynamic Color / macOS 系统强调色 `accentColor()`），并对 **EnergyUI** 主题（极简中性灰度基底 + 能量蓝强调 + 1+1=3 叠层）及 **AMOLED 纯黑** 模式进行桌面/移动端双外观全量实测。

## Scope

- 核对 `~/.freya/` 中动态色开关、预设色板、自定义种子优先级：`customSeedColor > explicit preset > systemAccent > ptiloSage`。
- 排查各页面（`Recommend` / `Discover` / `Following` / `Library` / `Me` / `Settings` / `Search`）中硬编码绿色的地方，统一改为消费 `useVenireExpressiveTheme()` / `M3.theme()` 语义色角色。
- 输出独立 EnergyUI + System Dynamic Color 双主题（深/浅）实测截图与 handoff。

## Acceptance Criteria

- [ ] 移除页面内写死的 `#5D7A44` 种子（改为跟 `freyaSharedStore` / 系统强调色动态联动）。*(R1 已完成全量清单排查并写入 handoff 变更单，待各页面专属写域认领修复)*
- [ ] 完成 `ptiloSage`、`system`（模拟非绿强调色如蓝/红）、`energy`（深/浅）、`amoledBlack` 的对照测试与截图。*(R15 已在 `ThemeMatrixShowcase.tsx` 真实接入 `createFreyaSharedStore().resolveThemeSeedConfig()` 并补齐 6 态断言；`nsh check --offline && nsh build --offline` 退出码 `0`（`63.7 KB js, 147.8 KB bytecode`）；macOS 宿主实图截图仍受 Zeron 120s 硬超时约束，待无超时终端补跑出图)*
- [x] 新增只追加 handoff md，禁止 `git commit`。

## V28-CORE-NSH37-DYNCOLOR-R20 进展（2026-12-27，PARTIAL）

- **`settings/` 与 `detail/` 硬编码色值审计**：
  - `detail/` 目录下除令牌定义 `detail_tokens.ts`（152 处）与生成文件 `PtiloDetailMedia.gen.tsx`（1 处 `#000000`）外，全部业务与适配器文件已为 `hex=0`。
  - `settings/` 目录下 `PtiloFoundationSettingsPanel.tsx`（原 16 处硬编码 hex）已全量接入 `useVenireExpressiveTheme()` 语义色（`surfaceContainerLow` / `surfaceContainerHigh` / `onSurface` / `onSurfaceVariant` / `primary` / `onPrimary` / `outlineVariant`），清零硬编码色值（`lines=304, hex=0`）。其余非 `.gen.tsx` `settings/` 文件仅余 `settings_tokens.ts` 令牌表与少量透明占位 `#00000000` / 黑白遮罩（无硬编码苔青绿）。
- **动态色板测试覆盖补齐**：
  - `nsh/workbench/SettingsStagePreviewShowcase.test.tsx`（173 行）：补齐 `energy` 预设 `primary` / `surfaceContainer` 中性灰阶覆盖断言（原有 `ptiloSage` / `fuyunjian` / `rossiCrimson` / `energy` / `system` / AMOLED 切换断言均保留）。
  - `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`（181 行）：新增 `detail dynamic palette switching decouples schemes from hardcoded green` 用例，校验 `system` / `energy` / `amoledBlack` 种子解析与 `getDetailScheme` 浅/深/EnergyUI/Sage 差异。
- **交接记录**：`nsh/migration/handoffs/20261227-2356_group-page-me-to-coordinator_v28-core-nsh37-dyncolor-r20.md`

## V28-CORE-NSH37-DETAIL-R21 进展（2026-12-28，PARTIAL）

- **`detail/` 硬编码色值与 `numberOfLines` 全量审计（清零非 `.gen.tsx` 问题）**：
  - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（864 → 880 行）：移除包裹层 `VenireExpressiveThemeProvider` 上写死的 `preset="emeraldMist"`，新增可选 `preset?: VenirePalettePreset` 与 `customSeedColor?: string | null` props，默认按 `themeMode` 推导（`"energy"` → `"energy"`，否则 `"ptiloSage"`），使桌面 `VenireNonModalSideDrawer` 与移动 `VenireControlDial` 均在动态 `ThemeProvider` 内继承一致语义色；`hex=0, rgba=0, nol=0`。
  - `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`（414 → 419 行）：移除第 120 行唯一硬编码 `"rgba(0,0,0,0.18)"` 书脊折痕回退，改为 `destination-out` + `globalAlpha = 0.22`；`hex=0, rgba=0, nol=0`。
  - 其余非 `.gen.tsx` 文件（含 `detail_customizer_contract.ts`）复核结果：`Remaining non-gen detail/ issues (excl detail_tokens.ts): []`。
  - 生成文件 `PtiloDetailMedia.gen.tsx` 仍存在第 66 行 `numberOfLines: 1` 与第 89 行 `#000000`（按仓规不手改 `.gen.tsx`，待生成器侧收口）。
- **交接记录**：`nsh/migration/handoffs/20261228-0006_group-page-me-to-coordinator_v28-core-nsh37-detail-r21.md`

## V28-CORE-NSH37-ENERGY-R23 进展（2026-12-28，PARTIAL）

- **三端 `energy` 表面/对比度 token 统一收敛至 `VENIRE_ENERGY_SURFACES`（彻底消除 `#0F1417` vs `#000000` 漂移）**：
  - `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`（437 行）：`VENIRE_DETAIL_SCHEME_DARK` 与 `VENIRE_DETAIL_SCHEME_LIGHT` 的 `surface`、`surfaceContainerLowest`、`surfaceContainerLow`、`surfaceContainer`、`surfaceContainerHigh`、`surfaceContainerHighest`、`onSurface`、`outlineVariant` 全量派生自 `VENIRE_ENERGY_SURFACES`（暗色 `#000000` / `#0D0E10` / `#151619` / `#1E2024` / `#23262C` / `#F2F3F5` / `#26292E`；浅色 `#FFFFFF` / `#F7F8FA` / `#F0F2F5` / `#E7E9EE` / `#E7E9EF` / `#181A1F` / `#DFE2E8`）；同时对齐 `onSurfaceVariant` 与 `outline`。
  - `nsh/packages/venire-ui/src/components/settings/settings_tokens.ts`（242 行）：`ENERGY_DARK` / `ENERGY_LIGHT` 的 `surfaceBright` / `surfaceContainerHighest` / `onSurface` / `onPrimaryContainer` / `onSecondaryContainer` 同步收敛至 `VENIRE_ENERGY_SURFACES`。
  - `nsh/packages/venire-ui/src/components/chrome/chrome_tokens.ts`（239 行）：`resolveChromePalette(..., "energy")` 的深浅表面、`neutralTonal`、`neutralInk`、`outlineHairline` 全部改为派生自 `VENIRE_ENERGY_SURFACES`。
  - `nsh/workbench/Nsh35IntegrationContracts.test.tsx`（90 行）：将原先记录的漂移断言 `expect(detailDark.surface).toBe("#0F1417")` 更新为收敛断言 `expect(detailDark.surface).toBe("#000000")`，并补齐深/浅双端 `onSurface`、`outlineVariant`、`surfaceContainerHighest` 三端一致断言。
- **交接记录**：`nsh/migration/handoffs/20261228-0013_group-page-me-to-coordinator_v28-core-nsh37-energy-r23.md`

## V28-CORE-NSH37-SETTINGS-R24 进展（2026-12-28，PARTIAL）

- **Settings 20/20 动态舞台全量审计**（注：仓内不存在 `PtiloSettingsPage.tsx`，实际动态舞台模块为 `PtiloSettingsDynamicStages{,Part2,Part3}.tsx` + `settings_dynamic_stage_contract.ts`）：
  - `PtiloSettingsDynamicStages.tsx`：样式硬编码 hex=`0`（仅第 218 行描述文案含 `"深色模式下将画布背景压低至 #000000"`）、`numberOfLines=0`、`<svg>=0`。
  - `PtiloSettingsDynamicStagesPart2.tsx`：`hex=0`、`numberOfLines=0`、`<svg>=0`。
  - `PtiloSettingsDynamicStagesPart3.tsx`：`hex=0`、`numberOfLines=0`、`<svg>=0`。
  - `settings_dynamic_stage_contract.ts`：`hex=0`、`numberOfLines=0`、`<svg>=0`。
  - 全部动态舞台（含 `SettingsStageLeaderLines` 贝塞尔引线）均已直接消费 `useVenireExpressiveTheme()` 动态语义 token（`primary` / `secondary` / `tertiary` / `onSurface` / `onSurfaceVariant` / `surfaceContainerHigh` / `outlineVariant`），未见硬编码绿色或写死色板。
- **契约测试补齐**：`nsh/workbench/SettingsStagePreviewShowcase.test.tsx` 新增 `"settings dynamic stage registry covers 20/20 sections across 3 stage view modes"` 用例，校验 `PTILO_DYNAMIC_STAGE_SECTION_IDS` 与 `SETTINGS_DYNAMIC_STAGE_REGISTRY` 均覆盖 **20/20** 分区及 `callout` / `canvas` / `list` 三种舞台模式元数据。
- **验证与阻塞**：`python3` 扫描与括号平衡校验退出码 `0`；当前沙箱 `PATH` 无 `nsh` 可执行文件，未在沙箱内执行 `nsh check --offline` 与 `nsh test --offline SettingsStagePreviewShowcase.test.tsx`（需宿主机 / Zeron 复跑确认）。
- **交接记录**：`nsh/migration/handoffs/20261228-0016_group-dynamic-color-to-coordinator_v28-core-nsh37-settings-r24.md`

## V28-BIG-NSH37-SETTINGS-FULL-R26 进展（2026-12-28，PARTIAL）

- **`settings/` 全目录非生成文件清零与打磨**（注：仓内不存在 `PtiloSettingsPage.tsx`，20/20 动态舞台位于 `PtiloSettingsDynamicStages{,Part2,Part3}.tsx` + `settings_dynamic_stage_contract.ts`）：
  - `PtiloSettingsLeafSections.tsx`：原 5 处 hex 清零（L423–424 `#101216`/`#FFFFFF` → `props.scheme().surfaceContainerLow`/`surfaceBright`，3 处 `#00000000` → `"transparent"`）→ **`hex=0, numberOfLines=0, svg=0`**。
  - `PtiloSettingsLeafInputs.tsx`：4 处 `#00000000` → `"transparent"` → **`hex=0, numberOfLines=0, svg=0`**。
  - `PtiloDirectTestLeaves.tsx`：1 处 `#00000000` → `"transparent"` → **`hex=0, numberOfLines=0, svg=0`**。
  - `PtiloFoundationSettingsPanel.tsx` / `PtiloSettingsDynamicStagesPart2.tsx` / `PtiloSettingsDynamicStagesPart3.tsx` / `PtiloSettingsBoundLeaves.tsx` / `settings_dynamic_stage_contract.ts` / `SettingsGlyph.tsx`：全部 **`hex=0, numberOfLines=0, svg=0`**；`PtiloSettingsDynamicStages.tsx` 仅余 L218 描述文案 `"#000000"`；`PtiloCardsSettingControls.tsx` 仅余 4 处透明轨道占位 + 4 处黑白遮罩（无硬编码绿色）。
- **新增移动端 Freya 登录态四态卡片**：`nsh/packages/venire-ui/src/components/settings/PtiloSettingsMobileAuthCard.tsx`，复用 `nsh-m3@0.3.3` `Card` / `Button` / `Chip` 与 `useVenireExpressiveTheme()`，明确区分 `backendUninitialized` / `unauthenticated` / `expired` / `authenticated` 四态（不伪造数据，移动端提示 Android 沙盒不共享 `~/.freya/` 并提供 SAF/JSON 凭证导入入口）。
- **测试扩充**：`nsh/workbench/SettingsStagePreviewShowcase.test.tsx` 新增 Energy 暗/亮与 `calm_m3e` 解耦、动态色板全量遍历（`ptiloSage` / `fuyunjian` / `rossiCrimson` / `energy` / `system` / `customSeedColor`）及登录态四态元数据断言。
- **校验与阻塞**：`python3` 全目录扫描与括号平衡校验退出码 `0`；当前沙箱 `PATH` 未暴露 `nsh` 可执行文件，待宿主机 / Zeron 复跑 `nsh check --offline` 与 `nsh test --offline SettingsStagePreviewShowcase.test.tsx`。
- **交接记录**：`nsh/migration/handoffs/20261228-0029_group-dynamic-color-to-coordinator_v28-big-nsh37-settings-full-r26.md`

## R30 主题桥梁与动态色预设全矩阵（2026-12-28 00:52｜`[V28-BIG-NSH36-TOKENS-R30]`）

- 见 handoff `nsh/migration/handoffs/20261228-0052_group-dynamic-color-to-coordinator_nsh36-tokens-r30.md`。
- 完成 8 套 `VENIRE_PALETTE_PRESETS`、种子优先级、`amoledBlack`、`energy` 表面/边框语义及 `VenireSurfaceTint` WCAG 对比度审计。
- 实测对比度：`VENIRE_ENERGY_SURFACES` 主前景 `13.66–18.91:1`，`VENIRE_EXPRESSIVE_SURFACES` 全组合 `6.47–16.24:1`（均远超 AA `4.5:1`）。
- `nsh/workbench/ExpressiveShowcase.test.tsx`（544 行，`balance=(0, 0, 0)`）新增 2 组 R30 全矩阵测试：全部 8 预设 hex/排序/AMOLED 覆写校验 + Energy 表面/边框与全部预设封面染色对比度护栏。
- **阻塞**：本沙箱无权调用 `/Users/glow/.local/bin/nsh`（`Operation not permitted`），待宿主机运行 `nsh test --offline ExpressiveShowcase.test.tsx`；维持 `In Progress` / `PARTIAL`。

## V28-BIG-NSH37-DYNCOLOR-TEST-R32 进展（2026-12-28，PARTIAL）

- **新增动态色全矩阵自动化单测**：`nsh/workbench/DynamicColorMatrix.test.tsx`（7 组测试），覆盖 `calm_m3e`、`energy`、`ptiloSage`、自定义种子色（`#7B5EA7` / `#C87A19`）、`system` 回退与非法 hex 兜底、`amoledBlack` 纯黑覆写，横跨 `chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts` 与 `expressive_theme.tsx`。
- **静态与 WCAG 预验**：`python3` 括号平衡与 20 组核心前景/背景 WCAG 2.1 对比度预验全部通过（`exit_code: 0`，`ALL_MATRIX_PRECHECKS_PASSED`，`energy_dark` `onSurface/surface = 18.91:1`、`error/surface = 6.14:1`、`energy_light` `error/surface = 6.46:1`）。
- **阻塞**：当前沙盒无权调用 `nsh` 可执行文件，待宿主机 / Zeron 执行 `nsh test --offline DynamicColorMatrix.test.tsx`；维持 `In Progress` / `PARTIAL`。
- **交接记录**：`nsh/migration/handoffs/20261228-0056_group-dynamic-color-to-coordinator_v28-big-nsh37-dyncolor-test-r32.md`
