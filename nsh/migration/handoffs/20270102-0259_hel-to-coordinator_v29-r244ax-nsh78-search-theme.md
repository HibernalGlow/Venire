# Handoff: [V29-R244AX-HEL-IMP-NSH78] NSH-78 搜索页动态主题色复核与四联图采样

- **Task Card**: `backlog/tasks/nsh-78 - 视觉对照修复-搜索页接入动态主题色消除硬编码橄榄绿青色.md` (`ordinal: 78000`, `priority: high`, `dependencies: []`)
- **From**: `hel`
- **To**: `coordinator`
- **Marker**: `[V29-R244AX-HEL-IMP-NSH78]`
- **Date**: `2027-01-02T03:00:00-08:00`
- **Status**: **NOT VERIFIED**（硬编码 Hex/rgba 已清零，但受工具链版本 `nsh 0.11.1` 与 `nsh-m3` 要求 `nsh 0.12.0` 冲突阻塞契约测试执行；且缺少 Flutter 浅色基线与完整壳层同构布局）

## 1. 静态颜色扫描结果（已清零）

扫描目标：`nsh/workbench/PtiloSearchBoardView.tsx`、`nsh/workbench/src/PtiloSearchBoardSections.tsx`、`nsh/workbench/src/PtiloSearchBoardWidgets.tsx`、`nsh/workbench/search/`（排除 `*.test.*`）。

- `grep -rnE '#[0-9a-fA-F]{3,8}' ... --exclude='*.test.*'` → **0 matches** (`ZERO_HEX_MATCHES`, exit `0`)
- `grep -rnE 'rgba?\(' ... --exclude='*.test.*'` → **0 matches** (`ZERO_RGBA_MATCHES`, exit `0`)
- `PtiloSearchBoardView.tsx` 全部 13 个主题槽位均来自 `useVenireExpressiveTheme().colors`（`surface` / `surfaceContainer*` / `outlineVariant` / `secondaryContainer` / `onSecondaryContainer` / `primaryContainer` / `tertiaryContainer` / `onSurface` / `onSurfaceVariant` / `primary` / `onTertiaryContainer`）。

## 2. 实跑命令、退出码与测试结果

| 命令 | 运行环境 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `bun test nsh/workbench/Nsh78SearchThemeContract.test.ts` | local | `1` | `Cannot find module 'nsh/test'`（需由 `nsh test` 运行） |
| `cd nsh/workbench && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh78SearchThemeContract.test.ts` | Paseo (`trm_2625218a4e09b1bf`) | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `cd nsh/migration/screenshots/group_g_search_real && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx` | Paseo (`trm_2625218a4e09b1bf`) | `0` | **1 passed, 0 failed (13.6s)** |
| `cd nsh/migration/screenshots/group_g_search_real && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchSuiteMobile.test.tsx` | Paseo (`trm_2625218a4e09b1bf`) | `0` | **1 passed, 0 failed (5.4s)** |
| `python3 nsh/migration/tools/compare_parity.py ...`（桌面与移动深色） | local | `0` | 已产出两张四联对照图 |

注：本地 `uv run --no-project --with pillow` 因无网络 DNS 解析失败（未走网络），改用已预装 Pillow 的本地托管 `python3` 运行同一脚本 `nsh/migration/tools/compare_parity.py`。

## 3. 实测截图与四联对照图（MAE / Match）

- **桌面深色（960×605 logical / Retina 2x）**
  - Flutter 基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`
  - NSH 截图：`nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_desktop_dark.png` (106510 bytes)
  - 四联对照图：`nsh/migration/screenshots/group_g_search_real/compare_r244ax/desktop_dark_4panel.png`
  - 实测值：**`MAE = 23.74`**, **`Match(<=12) = 43.5%`**
- **移动深色（293×605 logical / Retina 2x）**
  - Flutter 基线：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`
  - NSH 截图：`nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_mobile_dark.png` (72980 bytes)
  - 四联对照图：`nsh/migration/screenshots/group_g_search_real/compare_r244ax/mobile_dark_4panel.png`
  - 实测值：**`MAE = 30.03`**, **`Match(<=12) = 40.1%`**
- **浅色 NSH 截图（已采集，缺 Flutter 浅色基线无法出对照）**
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_desktop_light.png` (97871 bytes)
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_mobile_light.png` (62940 bytes)

## 4. 视觉核验结论与差异说明

1. **动态主题色一致性**：通过目检四联图，NSH 与 Flutter 原版在 `ptiloSage` 深色主题下的配色一致——主搜索卡片为橄榄绿 `primaryContainer`、搜索历史卡片为青绿 `tertiaryContainer`、背景为深中性 `surface`、主按钮为浅鼠尾草绿 `primary`。
2. **像素匹配度低（43.5% / 40.1%）的原因**：均为布局/壳层/数据差异，非硬编码主题色缺陷：
   - 桌面端独立 harness 不含左侧导航栏与右侧预览面板；
   - 移动端 NSH 顶部 `搜索小组件看板` 与芯片条呈两行折行，Flutter 实机为单行；
   - 预设数据为 harness mock（`风景精选 128篇` / `角色插画 64篇`）而非 `~/.freya/` 实机预设。
3. **细节差异记录（未改动代码以免破坏契约）**：`PtiloSearchBoardView.tsx` 中 `historyCardBg` 为不透明 `c().tertiaryContainer`（以保持与 `Nsh78SearchThemeContract.test.ts` 的 `#RRGGBB` 断言一致）；Flutter `ptilo_search_board_widgets.dart` 在 `_ExpressivePresetChip(hasUpdate)` 与 `PtiloSearchFavoriteTagsWidgetCard._buildTagPill` 使用 `tertiaryContainer.withValues(alpha: 0.72 / 0.78)`。

## 5. 剩余阻塞项

1. **工具链版本不匹配**：当前 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，而 `nsh-m3` 要求 `nsh 0.12.0`（`/Users/glow/.nsh/bin/nsh` 不存在），导致 `nsh/workbench/Nsh78SearchThemeContract.test.ts` 无法直接运行。
2. **缺少 Flutter 浅色基线**：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 下仅有深色 `tab-search.png`。
3. **布局对齐未达 >=95%**：需在含壳层同构 harness 与真实 `~/.freya/` 预设下进一步对齐桌面三栏与移动端单行标题栏后复测。

## 6. 变更与产物清单

- **本轮新增交接文件**：`nsh/migration/handoffs/20270102-0259_hel-to-coordinator_v29-r244ax-nsh78-search-theme.md`
- **本轮重跑截图**：
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_desktop_dark.png`
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_desktop_light.png`
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_mobile_dark.png`
  - `nsh/migration/screenshots/group_g_search_real/nsh/r244d_search_mobile_light.png`
- **本轮新增四联图**：
  - `nsh/migration/screenshots/group_g_search_real/compare_r244ax/desktop_dark_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare_r244ax/mobile_dark_4panel.png`
- 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
