# Handoff: `[V29-R242Z-HEL-VERIFY-NSH37]` 主题与动态色静态盘点（NSH-37）

- **Task ID**: `V29-R242Z-HEL-VERIFY-NSH37`（`NSH-37`，ordinal `37000`，dependencies `[]`）
- **From**: `group-dynamic-color` (`gemini-nsh-dispatch`)
- **To**: `coordinator`
- **Date**: `2027-01-01T18:20:00-08:00`
- **Status**: `READ_ONLY_AUDIT_COMPLETE (NOT VERIFIED — 磁盘 4.9Gi < 5Gi，严格遵守禁止 Cargo/nsh 构建与截图采样约束)`
- **改动边界**: 仅新增本交接文件；未修改任何源码、`nsh/theme.json`、`nsh/workbench/App.tsx`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`；未触碰 Telegram / 远程浏览器 / Quill 会话。

## 1. 环境与安全门禁实测

| 检查项 | 命令 / 依据 | 实测结果 |
| --- | --- | --- |
| 磁盘空间 | `df -h /Users/glow /Volumes/BOX`（exit `0`） | `/dev/disk3s5` 可用 **`4.9Gi`**（427Gi / 460Gi，`99%`），低于 5Gi 红线，**已禁止 Cargo / nsh 构建与截图采样** |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status`（exit `0`） | `Engine: running (pid 69143)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| 仓内 NSH CLI | `build/nsh/nsh-latest/bin/nsh --version`（exit `0`） | `nsh 0.11.1 (9b9260c)`（与 `nsh-m3@0.3.3` 不兼容，据 R239V/R241G 回执报错 `requires nsh 0.12.0`） |
| 宿主 NSH 0.12.0 | `/Users/glow/.nsh/bin/nsh` | 当前沙箱不可见（`NOT FOUND`）；R241G 回执记录宿主机存在 `nsh 0.12.0 (7b4d3a7)`，但离线链接阶段阻塞于 `ort-sys` 缺少 `libonnxruntime` |
| Backlog 序号冲突 | `backlog/tasks/*nsh-37*` | 发现两张同编号 `NSH-37`：`主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`（本任务，`2026-12-28`）与 `小组件系统-VenireWidgetBoard-与-Settings-Bento-引擎移植.md`（`2026-12-31`），建议总控重编号消歧 |

## 2. 动态强调色 Token 接入现状（源码依据）

### 2.1 解析主链路与硬编码 `#5D7A44` 审计

- **唯一解析入口**：`nsh/workbench/App.tsx:111` 通过 `sharedStore.resolveThemeSeedConfig(accentColor())` 计算 `resolvedSeed` 并传入 `VenireExpressiveThemeProvider`。优先级固定为 `customSeedColor > explicit preset (non-system) > systemAccent > ptiloSage (#5D7A44)`（源码依据：`nsh/workbench/src/freyaSharedStore.ts:204`、`nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx:138`）。
- **硬编码 `#5D7A44`**：全仓非测试 `.ts/.tsx` 仅剩 **9 处**，全部位于令牌定义与回退逻辑，业务页面/组件目录命中为 **0**：
  - `packages/venire-ui/src/components/expressive/expressive_theme.tsx`: L50、L92、L138
  - `packages/venire-ui/src/tokens/venire_theme.ts`: L28
  - `workbench/src/freyaSharedStore.ts`: L204、L222、L225
  - `workbench/src/freyaSharedStoreHelpers.ts`: L145、L152
- **主壳层残留硬编码背景色**：`nsh/workbench/App.tsx:183-184` 仍写死 `bg = isDark() ? "#000000" : "#FFFFFF"` 与 `panelBg = isDark() ? "#0D0E10" : "#F7F8FA"`（属 EnergyUI 灰阶，切回 `calm_m3e` 苔青绿模式时未消费 `useVenireExpressiveTheme()` 的 `#11140E` / `#F9FAEF`）。
- **Showcase 硬编码 `preset="..."` 残留（17 处）**：分布于 `WidgetSettingsFixture.tsx:49`、`BubblesShowcase.tsx:144`、`DetailCustomizerPreviewShowcase.tsx:623`（`emeraldMist`）、`DetailParityShowcase.tsx:243`（`fuyunjian`）、`FeedCardsShowcase.tsx:201`、`ImageInspectorShowcase.tsx:49`、`NativePrimitivesShowcase.tsx:319`、`NavCustomizationShowcase.tsx:43`、`Nsh93BreezeComicDetailShowcase.tsx:77,96`、`PredictiveBackShowcase.tsx:240`、`TelegramShowcase.tsx:342`、`TmpHostReactivityShowcase.tsx:33`、`VenireSyncStatusCardShowcase.tsx:118`、`WidgetChromeHarness.tsx:8`、`WidgetLiveSceneHarness.tsx:15`、`WorkspaceSwitcherFilterHarness.tsx:13`。
- **`accentColor()` 直接调用（14 处）**：集中于 `expressive_theme.tsx:542,550`、`App.tsx:111`、`DetailDynamicColorScope.tsx:197,206`、`VenireSidebarWorkspaceHeader.tsx:50,52,107,124,133`、`_TimelineBucketSection.tsx:27,38`、`root_theme_and_motion.tsx:221`、`SettingsStagePreviewShowcase.tsx:384`。
- **`M3.theme()` 直接调用**：仅 `expressive_theme.tsx:401` 真正调用 `M3.theme(options)`（外部测试无 `--target` 上下文时经 `tryResolveM3Theme` 安全回退，并已修复 `onPrimary` WCAG 2.1 对比度自动选色）；其余 12 处命中均为注释或类型说明。

### 2.2 各模块/页面 `useVenireExpressiveTheme()` 接入矩阵

统计口径：扫描非测试 `.ts/.tsx`，`non_token_non_parity_hex` 排除 `*_tokens.ts`、`*.gen.*`、`*parity*`。

| 模块目录 | 文件数 | 接入文件数 | hook 调用数 | 非令牌/非 parity hex | `#5D7A44` | 现状 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `settings` | 111 | 93 | 340 | 0 | 0 | 已清零 |
| `discover` | 40 | 31 | 135 | 0 | 0 | 已清零 |
| `search_workspace` | 56 | 30 | 97 | 0 | 0 | 已清零 |
| `me` | 22 | 11 | 38 | 0 | 0 | 已清零 |
| `chrome` | 17 | 6 | 16 | 0 | 0 | 已清零 |
| `telegram` | 16 | 8 | 24 | 0 | 0 | 已清零 |
| `widget_board` | 10 | 4 | 11 | 0 | 0 | 已清零 |
| `detail` | 151 | 86 | 255 | 6 | 0 | 基本收口（余 6 处待核对） |
| `bubbles` | 12 | 10 | 21 | 6 | 0 | 基本收口（余 6 处待核对） |
| `sidebar` | 12 | 11 | 23 | 2 | 0 | 基本收口（余 2 处） |
| `workbench/pages` | 62 | 27 | 64 | 2 | 0 | 基本收口（余 2 处） |
| `downloads` | 37 | 27 | 98 | **37** | 0 | **重点待清理** |
| `expressive` | 32 | 18 | 48 | 106 | 3 | 含核心令牌/预设色板定义 |
| `energy` | 8 | 1 | 3 | 6 | 0 | 含光学色定义与数学常量 |
| `mobile` | 3 | 0 | 0 | 0 | 0 | 透传外层主题色 |

## 3. EnergyUI 主题差异与规范冲突

对比 `nsh/theme.json`、`nsh/packages/venire-ui/src/tokens/venire_theme.ts` (`VENIRE_ENERGY_SURFACES`)、`nsh/packages/venire-ui/src/components/energy/energy_core_parity.ts` (`EnergyThemePack`)、`chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts` 与 `expressive_theme.tsx`：

| Token / 规则 | `nsh/theme.json` / `energy_core_parity.ts` | `VENIRE_ENERGY_SURFACES` 派生端 (`expressive` / `chrome` / `settings` / `detail`) | 差异说明与源码依据 |
| --- | --- | --- | --- |
| `onSurface` (light) | `#131518` | `#181A1F` | 派生端直接复用 `neutralInk` 同时充当 `primary` 与 `onSurface` |
| `surfaceContainerHighest` (dark/light) | `#282B30` / `#DDE0E7` | `#23262C` / `#E7E9EF` | 派生端复用 `neutralTonal` |
| `outline` (dark/light) | `#4B4F58` / `#7D838F` | `#767C88` / `#6D737F` | 派生端 `chrome` / `settings` / `detail` 一致但与 `theme.json` 偏移 |
| `onPrimaryContainer` (dark) | `#F5F6F8` | `settings`: `#F5F6F8`；`expressive`: `#F2F3F5` | 轻微亮度漂移 |
| `secondaryContainer` (dark/light) | `#1D1F24` / `#ECEEF3` | `expressive`: `#1E2024` / `#E7E9EE`；`chrome`: `#23262C` / `#E7E9EF` | 三端取值不统一 |
| `detail.primary` (dark/light) | 中性墨 `#F2F3F5` / `#181A1F` | `#89CEEB` / `#006781` | `detail_tokens.ts:62` 有意保留青蓝强调色，与 EnergyUI「Neutral-Ink Controls，零蓝溅色」规范冲突 |
| `amoledBlack` 表面压低 | `EnergyThemePack` 仅将 `surface` 置 `#000000` | `expressive_theme.tsx:257-260` 同时将 `surfaceContainerLow` 置 `#0A0C0E` | AMOLED 模式下层阶不一致 |
| EnergyUI vs `customSeedColor` | 规范要求 EnergyUI 不接受动态壁纸色或自定义种子色覆写 | `freyaSharedStore.ts:212-220` 若 `customSeedColor` 存在仍会覆写 `seed` | 需总控裁决：`isEnergy` 时是否强制忽略 `customSeedColor` |

**Git 新鲜度核对**：
- `expressive_theme.tsx`: `ce9446b9` (`2027-01-02`)
- `energy_core_parity.ts`: `afaa6b6c` (`2026-12-30`)
- `venire_theme.ts`: `6ddc74f1` (`2026-12-27`)
- `nsh/theme.json`: `fcfb09c7` (`2026-12-27`)
- Flutter 原版 `venire_energy_theme_pack.dart`: `10760b35` (`2026-12-08`)

## 4. `nsh-m3@0.3.3` 结合点与类型缺口

核对 `nsh/migration/screenshots/group_dynamic_color/nsh.lock`（`nsh-m3@0.3.3`，checksum `sha256-372c79272ff9db1e4683e44ee1f1ad822f8407dceaa097cba11a4020a67d820c`）与 `.nsh/types/nsh-m3.d.ts`（90710 B）：
- **可直接复用能力**：`M3.theme(ThemeOptions)`、`ThemeProvider`、`ColorOverrides`（支持单色或 `{ light, dark }`）、`ColorRole`、`SchemeVariant`（`"tonalSpot" | "neutral" | "vibrant" | "expressive" | "fidelity"`）、`ComponentDefaults`。
- **类型缺口**：`nsh-m3.d.ts` 的 `Shapes` 接口（pos `18651`）**不含** `curve` 字段，但 `expressive_theme.tsx:120` 传入了 `curve: "continuous"`，严格 `tsc` 或版本升级时需确认。
- **Shim 局限**：R219F / R237R 所用零依赖 `nsh-m3.shim.tsx` 的 `M3.theme()` 为静态暗/亮色表，不支持从任意 `seed` 派生 tonal 色阶，导致 R237R 实测 `ptiloSage vs systemBlue` 仅 `MAE=2.30, Match=95.1%`；真实动态色阶重算必须挂载真 `nsh-m3@0.3.3`（需 `nsh 0.12.0`）。

## 5. 实测缺口与未验证项

1. **Flutter 实机基线缺口**：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`（桌面 84 张、移动 73 张）中仅存在 `settings-theme.png`（暗色 `ptiloSage`）。**缺失**：`energy` 深/浅、`ptiloSage` 浅色、`system` 非绿强调色、`amoledBlack` 的 `1920×1209` 与 `585×1209` 同尺寸同主题基线。
2. **四联图尚未达 `>=95%` 门禁**：既有 R219F / R237R 均用 swatch 矩阵探针对比全量 `settings-theme.png`（桌面 `MAE 24.55–25.10, Match 39.7%–40.0%`；移动 `MAE 38.64–39.21, Match 44.0%–46.1%`）。
3. **本机环境阻塞**：磁盘可用 `4.9Gi`（<5Gi）禁止构建与截图；`nsh 0.11.1` 与 `nsh-m3@0.3.3` 不兼容；`nsh 0.12.0` 离线链接阶段缺 `libonnxruntime`（`ort-sys`）。
4. **R239V 详情页动态取色未合入根入口**：`core/venire_state_core/src/domain/detail_dynamic_color.rs` 与 `DetailDynamicColorScope.tsx` 已就绪，但尚未在 `venire-ui/src/index.ts` 导出及在 `venire-state-nshm` 暴露薄转发，且待 Rust/NSH 实跑。

## 6. 可派发任务清单（按写域隔离、零热点冲突）

| 优先级 | 建议任务 | 专属写域 | 依赖 / 前置 | 验收标准 |
| --- | --- | --- | --- | --- |
| P0 | **释放磁盘 + 修复 `nsh 0.12.0` `ort-sys` 离线链接** | 环境 / `coordinator` | 无 | `df -h` 可用空间充足；`nsh test --target macos --offline` 可通过 `ort-sys` 链接 |
| P0 | **消歧双 `NSH-37` Backlog 序号** | `backlog/tasks/`（`coordinator`） | 无 | 将 `主题与动态色` 与 `小组件系统` 拆为唯一 ordinal/ID |
| P1 | **统一 `VENIRE_ENERGY_SURFACES` 与 `nsh/theme.json` / `EnergyThemePack` 漂移** | `tokens/venire_theme.ts`、`chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts`（`nsh/theme.json` 交 `coordinator`） | 确认是否保留 `detail.primary` 青蓝特例与 `isEnergy` 忽略 `customSeedColor` 规则 | `onSurface`/`surfaceContainerHighest`/`outline`/`secondaryContainer`/`amoledBlack` 三端 100% 一致，且 `DynamicColorMatrix.test.tsx` 全绿 |
| P1 | **清理 `downloads/` 剩余 37 处硬编码 hex** | `nsh/packages/venire-ui/src/components/downloads/` | 无 | 非令牌 hex 清零，全量接入 `useVenireExpressiveTheme()` |
| P2 | **核对并收口 `detail/` (6)、`bubbles/` (6)、`sidebar/` (2)、`workbench/pages/` (2) 残余 hex 与 `App.tsx:183-184` 背景硬编码** | 各对应目录（`App.tsx` 由 `coordinator` 合入） | 无 | `calm_m3e` 与 `energy` 切肤时主壳层背景色同步切换 |
| P2 | **补齐 `nsh-m3@0.3.3` `Shapes.curve` 类型核对与真运行时 `DynamicColorMatrix` 回归** | `expressive_theme.tsx` | 依赖 P0 `nsh 0.12.0` 恢复 | 无 shim，真 `nsh-m3@0.3.3` 下验证 `ptiloSage` / `systemBlue` / `systemRed` / `energy` 深浅 / `amoledBlack` 6 态 |
| P2 | **补采 Flutter 同尺寸基线并改用真实 `PtiloSettings` 主题页出四联图** | `nsh/migration/screenshots/group_dynamic_color/` | 依赖 P0 | 补齐 1920×1209 与 585×1209 的 `energy` 深/浅、`ptiloSage` 浅、`system`、`amoledBlack` 基线，四联图 `Match(<=12) >= 95%` |
| P3 | **合入 R239V 详情页动态取色导出与 `venire-state-nshm` 薄转发** | `venire-ui/src/index.ts`、`ext/venire-state-nshm/src/lib.rs`（`coordinator`） | 依赖 P0 | Rust `detail_dynamic_color` 与 `DetailDynamicColorScope.test.tsx` 全绿 |

## 7. 任务标记与文件路径

- **唯一标记**：`V29-R242Z-HEL-VERIFY-NSH37`
- **交接文件**：`nsh/migration/handoffs/20270101-1820_v29-r242z-hel-to-coordinator_nsh37-theme-dynamic-color-audit.md`
- **变更文件**：无源码变更（只读静态盘点）
- **截图文件**：无新增截图（磁盘可用 `4.9Gi` < 5Gi，严格禁止构建与截图采样）
