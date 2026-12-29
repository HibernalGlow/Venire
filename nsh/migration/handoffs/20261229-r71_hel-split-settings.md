# V29-R71-HEL-SPLIT-SETTINGS-1058 · `PtiloSettingsPage.tsx` 机械拆分交接

- **Task**: `V29-R71-HEL-SPLIT-SETTINGS-1058`（`r71-hel-split-settings`）
- **Based on**: `nsh/migration/handoffs/20261229-r68_hel-nsh40-linecount.md`
- **Status**: `DONE`（已完成 3 文件机械拆分与全部原有 `export` 保留；未标为 `VERIFIED`，因沙箱拦截 `~/.nsh` 且未提供 `tsc`/`node`，`nsh test` 与类型检查**待宿主复跑**）
- **Constraints**: 未改动 `vendor/`、未碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，未执行 `git commit`

## 1. 拆分结果与行数核对

| 文件路径 | 行数 | 职责 |
| --- | ---: | --- |
| `nsh/workbench/pages/ptilo_settings_page_shared.tsx` | **165** | `PtiloSettingSectionId`、`SettingsLayoutViewMode`、`PtiloSettingSectionSpec`、`PTILO_SETTINGS_SECTIONS`、`PtiloSettingsPageProps`、`SECTION_BY_ID`、纯样式/数值 helper（`clampInt`、`sliderNumber`、`resolveAccent`、`resolveSectionBg`、`paneBg`、`railBg`、`cardBg`）以及 `SettingsThemeColorsSlice`、`SettingsSectionRenderCtx` |
| `nsh/workbench/pages/ptilo_settings_page_visuals.tsx` | **620** | `BentoCardVisual` 与 7 个内联详情分组渲染器（`renderAppearanceSection`、`renderCardsSection`、`renderNetworkSection`、`renderDownloadSection`、`renderFushiMediaSection`、`renderNavigationSection`、`renderPermissionsSection`） |
| `nsh/workbench/pages/PtiloSettingsPage.tsx` | **394** | 主入口（原 **1058** 行，满足 `<= 550` 行目标）、`PtiloSettingsPageInner` 响应式状态与导航壳层、`Pill`/`Chip`/`Stepper`/`Card`/`TwoColStage` 控制包装、以及全部原有 `export` 重导出 |
| `nsh/workbench/App.tsx` | **436** | 未修改，满足 `<= 600` 行红线 |

## 2. 原有 `export` 完整性核对

`nsh/workbench/pages/PtiloSettingsPage.tsx` 完整保留原有 6 项导出：

- `export { PTILO_SETTINGS_SECTIONS, type PtiloSettingSectionId, type PtiloSettingSectionSpec, type PtiloSettingsPageProps, type SettingsLayoutViewMode }`
- `export function PtiloSettingsPage(props: PtiloSettingsPageProps)`

## 3. 验证命令、退出码与结果

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/pages/ptilo_settings_page_shared.tsx nsh/workbench/pages/ptilo_settings_page_visuals.tsx nsh/workbench/pages/PtiloSettingsPage.tsx nsh/workbench/App.tsx` | `0` | `165` / `620` / `394` / `436`（总计 `1615` 行） |
| `grep -nE "^export " nsh/workbench/pages/PtiloSettingsPage.tsx ...` | `0` | 确认 `PtiloSettingsPage.tsx` 重导出全部类型与常量并导出 `PtiloSettingsPage` |
| `/Users/glow/.nsh/bin/nsh --version` | `126` | `Operation not permitted`（沙箱拦截 `~/.nsh`） |
| `npx tsc --noEmit -p nsh/workbench/tsconfig.json` | `0`（管道） | `/bin/sh: npx: command not found`（沙箱未提供 `tsc`/`node`/`bun`/`mise`） |

## 4. 待宿主复跑项

请在宿主机执行以下验证后再决定是否标为 `VERIFIED`：

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/.nsh/bin/nsh test SettingsStagePreviewShowcase.test.tsx
# 以及项目可用的 TS 类型检查命令：
# npx tsc --noEmit -p tsconfig.json
```
