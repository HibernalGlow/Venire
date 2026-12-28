# V28-NSH37-DYNCOLOR-R1 Handoff

- **任务**: `【V28-NSH37-DYNCOLOR-R1】`（`NSH-37`）
- **状态**: `PARTIAL`（全量硬编码绿色清单已完成、`~/.freya/` 优先级已核对、独立 `ThemeMatrixShowcase` 6 态矩阵已构建并通过 `nsh check`/`build`；macOS 宿主测试因首次编译超出 Zeron MCP 120s 硬超时暂未出图）
- **专属写域**: 仅新增 `nsh/migration/screenshots/group_dynamic_color/{nsh.json,nsh.lock,tsconfig.json,native_stub.ts,ThemeMatrixShowcase.tsx,App.tsx,ThemeMatrixShowcase.test.tsx}` 与更新 `backlog/tasks/nsh-37 - ...md`；**未修改** `nsh/workbench/App.tsx`、其他 `pages/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，**未 `git commit`**。

## 1. 全量硬编码 `#5D7A44` / 绿色强调色变更单（待各页面专属写域修复）

### A. `expressive_theme.tsx`（真源桥接层 — 无锁死 bug）
- `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx` **已正确实现**优先级：
  `customSeedColor > explicit preset (non-system) > systemAccent (macOS accentColor()) > ptiloSage (#5D7A44)`
- 仅 `VENIRE_PALETTE_PRESETS.ptiloSage.seed` 与 `VENIRE_PALETTE_PRESETS.system.seed`（回退值）及 `DEFAULT_FALLBACK_STATE.seed` 使用 `#5D7A44`。

### B. `nsh/workbench/src/freyaSharedStore.ts`（缺失桥接 Getter — 建议优先补齐）
- 当前仅暴露 `isDark()` 与 `uiThemeStyle()`，**尚未暴露** `~/.freya/` 已存在的主题动态色键：
  - `appearance.useDynamicColor`（bool，默认 `false`）
  - `appearance.activeThemePresetId`（string，默认 `"system"`）
  - `appearance.customSeedColor`（hex string）
  - `appearance.blackTheme`（bool，默认 `false`）
- 建议在 `freyaSharedStore.ts` 增加 `themePreset()`、`customSeedColor()`、`useDynamicColor()`、`amoledBlack()` 四个 getter 供所有页面统一接入 `VenireExpressiveThemeProvider`。

### C. `nsh/workbench/pages/*.tsx` 硬编码清单（跨写域变更单）

| 页面文件 | 问题类型 | 精确位置 | 建议修复 |
|---|---|---|---|
| `PtiloDiscoverPage.tsx` | 写死预设 | L1532 `preset="ptiloSage"` | 改为绑定 `store` 解析出的 `preset` / `customSeedColor` / `amoledBlack` |
| `PtiloDiscoverPage.tsx` | 硬编码 `#5D7A44` | L179 `hotPrimary: "#5D7A44"`、L186 `shaftArtist: "#5D7A44"` | 替换为 `useVenireExpressiveTheme().colors.primary` |
| `PtiloFollowingPage.tsx` | 写死预设 | L977 `preset="ptiloSage"` | 改为绑定 `store` 解析出的动态预设 |
| `PtiloFollowingPage.tsx` | 硬编码 `#5D7A44` | L1619 `art.artistRelation === "followed" ? "#5D7A44" : "#4F6D7A"` | 替换为 `theme().colors.primary` / `theme().colors.secondary` |
| `PtiloRecommendPage.tsx` | 绕过桥接 + 硬编码色板 | L1219 `<ThemeProvider colors={buildSageM3Colors(palette())}>`（`getSagePalette()` 含 `#A9D28E` / `#41682E` / `#2C4F1A` / `#0C0F09` / `#F6FAF1`） | 迁移至 `VenireExpressiveThemeProvider` |
| `PtiloMePage.tsx` | 写死种子 + 绕过桥接 | L694–695 `<ThemeProvider seed="#ACD28B" scheme="expressive" colors={colorOverrides()}>` | 迁移至 `VenireExpressiveThemeProvider` |
| `PtiloSettingsPage.tsx` | 写死种子 + 大量硬编码绿 | L934 `<ThemeProvider seed={scheme().isEnergy ? "#78B9BD" : "#6B8E42"} ...>`；`#A7D37C` ×31、`#B5D58E` ×10 | 迁移至 `VenireExpressiveThemeProvider` 并以 `colors.primary` 替代装饰绿 |
| `PtiloLibraryPage.tsx` | 硬编码 `#ACD28B` | L390、L471、L525、L1146、L1376（共 5 处） | 替换为 `theme().colors.primary` |

> 注：未找到 `PtiloSearchPage.tsx`（搜索工作区当前不在 `nsh/workbench/pages/` 下）。

## 2. 独立 `ThemeMatrixShowcase` 6 态矩阵

文件：`nsh/migration/screenshots/group_dynamic_color/ThemeMatrixShowcase.tsx`
涵盖 6 种主题状态与 `~/.freya/` 优先级解析器 `resolveFreyaThemeConfig()`：
1. `ptiloSage`（苔青绿，dark，`#5D7A44`）
2. `systemBlue`（系统动态蓝，`system` + 模拟 `systemAccent=#1A73E8`，dark）
3. `systemRed`（系统动态红，`system` + 模拟 `systemAccent=#D93025`，dark）
4. `energyDark`（EnergyUI 深色，中性灰度基底 + `#3186FF`）
5. `energyLight`（EnergyUI 浅色，中性灰度基底 + `#3186FF`）
6. `amoledBlack`（AMOLED 纯黑，`ptiloSage` + `blackTheme=true`，`#000000`）

## 3. 命令与退出码（Zeron MCP `glow-air`）

- `nsh check --offline && nsh build --offline`（`group_dynamic_color/`，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）→ **`exitCode: 0`**（`6122ms`）
  - `✓ Built the Rust crate nsh-m3 (1.7s)`
  - `✓ No type errors in .`
  - `✓ Built App.tsx into .nsh/out (26.2 KB js, 74.1 KB bytecode, 16ms)`
- `nsh test --offline --target macos ThemeMatrixShowcase.test.tsx` → **`exitCode: null` / `timedOut: true`**（`120016ms`）
  - 输出：`✓ Built the Rust crate nsh-m3 (1.4s)` / `Building the development host for macOS…`（已无 `.describe.lock` 争用，仅首次编译新 harness macOS 宿主超出 Zeron MCP 120s 硬超时）。

## 4. 阻塞与下一步

- **阻塞**：新独立 harness `io.venire.themematrixshowcase` 首次编译 macOS 开发宿主超过 Zeron MCP 120s 硬超时，本轮尚未产出 6 张实机截图（`nsh/theme_{ptiloSage,systemBlue,systemRed,energyDark,energyLight,amoledBlack}.png`）。
- **下一步**：在无 120s 超时的本地终端（如 Paseo）执行一次 `nsh test --offline --target macos ThemeMatrixShowcase.test.tsx` 回收 6 张截图，并按第 1 节变更单依次修复 `freyaSharedStore.ts` 与各页面硬编码。
