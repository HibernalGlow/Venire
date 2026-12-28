# Handoff: V28-CORE-NSH37-DYNCOLOR-R20

- **From**: `@group-page-me`
- **To**: Coordinator
- **Task**: `NSH-37` (`backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`)
- **Status**: `In Progress` / `PARTIAL`（macOS 宿主实图截图与 `nsh test` 仍待宿主机复跑）

## 审计结论

1. **`nsh/packages/venire-ui/src/components/settings/`**：
   - `PtiloFoundationSettingsPanel.tsx` 原含 16 处硬编码色值（`#171A14`、`#F2F4F7`、`#20241C`、`#FFFFFF`、`#E2E3D8`、`#191D16`、`#9EA394`、`#5B6270`、`#A8C7FA`、`#1A73E8`、`#343A2E`、`#DDE1E8` 及前景 `#0C1322`/`#FFFFFF`），本轮已全量改为消费 `useVenireExpressiveTheme()` 语义色角色。
   - 其余非 `.gen.tsx` 文件中仅 `settings_tokens.ts`（令牌定义表，49 处）及少量 `#00000000` 透明占位 / `#000000` / `#FFFFFF` / `#101216` 遮罩存在 hex，未发现硬编码苔青绿。
2. **`nsh/packages/venire-ui/src/components/detail/`**：
   - 除令牌定义 `detail_tokens.ts`（152 处）与生成文件 `PtiloDetailMedia.gen.tsx`（1 处 `#000000`）外，全部业务与适配器文件已为 `hex=0`。

## 改动文件

1. `nsh/packages/venire-ui/src/components/settings/PtiloFoundationSettingsPanel.tsx`（300 → 304 行）
   - 接入 `useVenireExpressiveTheme()`，将 `bg`/`card`/`text`/`muted`/`accent`/`onAccent`/`border` 全部映射至 `surfaceContainerLow` / `surfaceContainerHigh` / `onSurface` / `onSurfaceVariant` / `primary` / `onPrimary` / `outlineVariant`。
2. `nsh/workbench/SettingsStagePreviewShowcase.test.tsx`（173 行）
   - 在 `dynamic theme seed priority and AMOLED/EnergyUI overrides resolve cleanly` 中补充 `energy` 预设的 `primary` 与 `surfaceContainer` 覆盖断言。
3. `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`（181 行）
   - 新增 `detail dynamic palette switching decouples schemes from hardcoded green` 测试用例，校验 `resolveVenireThemeSeed`、`buildVenireM3ThemeOptions` 与 `getDetailScheme` 在 `system`、`energy`、`amoledBlack`、`calm_m3e`、`ptilo_sage` 下的语义色隔离。
4. `backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`
   - 追加 `V28-CORE-NSH37-DYNCOLOR-R20` 进展（保持 `In Progress` / `PARTIAL`）。
5. `nsh/migration/handoffs/20261227-2356_group-page-me-to-coordinator_v28-core-nsh37-dyncolor-r20.md`（本文件）

未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 命令与退出码

- `python3` 硬编码 hex 扫描（`settings/`、`detail/`）→ **exit 0**
- `python3` 静态校验（修改后 3 个文件）→ **exit 0**
  - `PtiloFoundationSettingsPanel.tsx: lines=304, hex=0 [], d_brace=0, d_paren=0, d_bracket=0`
  - `SettingsStagePreviewShowcase.test.tsx: lines=173, d_brace=0, d_paren=0, d_bracket=0`
  - `DetailCustomizerPreviewShowcase.test.tsx: lines=181, d_brace=0, d_paren=0, d_bracket=0`

## 阻塞

- 沙盒环境缺少 `~/.cargo/bin/cargo`，未直接运行 `nsh check` / `nsh test`；请在宿主机执行 `cd nsh && nsh check` 与对应 Showcase 单测（`SettingsStagePreviewShowcase.test.tsx`、`DetailCustomizerPreviewShowcase.test.tsx`）。
