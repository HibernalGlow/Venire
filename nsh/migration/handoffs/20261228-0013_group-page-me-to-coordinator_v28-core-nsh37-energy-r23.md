# Handoff: V28-CORE-NSH37-ENERGY-R23

- **From**: `@group-page-me`
- **To**: Coordinator
- **Task**: `NSH-37` (`backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`)
- **Status**: `In Progress` / `PARTIAL`（待宿主机执行 `nsh check --offline` 与 `nsh test --offline Nsh35IntegrationContracts.test.tsx` 复核）

## 收敛内容（消除 `energy` 暗色 `#0F1417` vs `#000000` 漂移）

统一将 `chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts` 的 `energy` 深浅表面、文字对比度与描边 token 派生自单一权威源 `VENIRE_ENERGY_SURFACES`（`venire_theme.ts`）：

| Token | 暗色（`dark`） | 浅色（`light`） | 三端来源 |
| :--- | :--- | :--- | :--- |
| `surface` | `#000000` | `#FFFFFF` | `VENIRE_ENERGY_SURFACES.*.canvas` |
| `surfaceContainerLow` | `#0D0E10` | `#F7F8FA` | `VENIRE_ENERGY_SURFACES.*.surfaceLow` |
| `surfaceContainer` | `#151619` | `#F0F2F5` | `VENIRE_ENERGY_SURFACES.*.surfaceContainer` |
| `surfaceContainerHigh` | `#1E2024` | `#E7E9EE` | `VENIRE_ENERGY_SURFACES.*.surfaceHigh` |
| `surfaceContainerHighest` | `#23262C` | `#E7E9EF` | `VENIRE_ENERGY_SURFACES.*.neutralTonal` |
| `onSurface` | `#F2F3F5` | `#181A1F` | `VENIRE_ENERGY_SURFACES.*.neutralInk` |
| `outlineVariant` | `#26292E` | `#DFE2E8` | `VENIRE_ENERGY_SURFACES.*.outlineHairline` |

## 改动文件

1. `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`（437 行）
   - `VENIRE_DETAIL_SCHEME_DARK` / `VENIRE_DETAIL_SCHEME_LIGHT` 全部表面、`onSurface`、`outlineVariant` 改为引用 `VENIRE_ENERGY_SURFACES`；对齐 `onSurfaceVariant` / `outline`，清除旧 `#0F1417` 与 `#F5FAFD` 漂移。
2. `nsh/packages/venire-ui/src/components/settings/settings_tokens.ts`（242 行）
   - `ENERGY_DARK` / `ENERGY_LIGHT` 的 `surfaceBright`、`surfaceContainerHighest`、`onSurface`、`onPrimaryContainer`、`onSecondaryContainer` 同步收敛至 `VENIRE_ENERGY_SURFACES`。
3. `nsh/packages/venire-ui/src/components/chrome/chrome_tokens.ts`（239 行）
   - `resolveChromePalette(..., "energy")` 的深浅表面、`secondaryContainer`、`onSecondaryContainer`、`primary`、`onPrimary`、`onSurface`、`outlineVariant` 全部派生自 `VENIRE_ENERGY_SURFACES`。
4. `nsh/workbench/Nsh35IntegrationContracts.test.tsx`（90 行）
   - 更新漂移断言 `expect(detailDark.surface).toBe("#0F1417")` → `expect(detailDark.surface).toBe("#000000")`，并补齐深/浅双端 `onSurface`、`outlineVariant`、`surfaceContainerHighest` 三端一致断言。
5. `backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`
   - 追加 `V28-CORE-NSH37-ENERGY-R23` 进展（保持 `In Progress` / `PARTIAL`）。
6. `nsh/migration/handoffs/20261228-0013_group-page-me-to-coordinator_v28-core-nsh37-energy-r23.md`（本文件）

未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 命令与退出码

- `python3` 更新 `chrome_tokens.ts` + 4 文件校验：**exit 0**
  - `detail_tokens.ts: lines=437, old_detail_drift=False, d_brace=0, d_paren=0, d_bracket=0`
  - `settings_tokens.ts: lines=242, old_detail_drift=False, d_brace=0, d_paren=0, d_bracket=0`
  - `chrome_tokens.ts: lines=239, old_detail_drift=False, d_brace=0, d_paren=0, d_bracket=0`
  - `Nsh35IntegrationContracts.test.tsx: lines=90, old_detail_drift=False, d_brace=0, d_paren=0, d_bracket=0`

## 阻塞

- 沙盒环境缺少 `~/.cargo/bin/cargo`，未直接运行 `nsh check` / `nsh test`；请在宿主机执行 `cd nsh && nsh check --offline` 与 `nsh test --offline Nsh35IntegrationContracts.test.tsx` 复核。
