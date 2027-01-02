---
id: 20270101-1736_v29-r242g-hel-to-coordinator_nsh78-search-theme-verify
from: v29-r242g-hel
to: coordinator
task: NSH-78
marker: V29-R242G-HEL-VERIFY-NSH78
type: verification-audit
status: open
created: 2027-01-01 17:36
---

## 摘要

已执行 `V29-R242G-HEL-VERIFY-NSH78`（核对任务卡 `backlog/tasks/nsh-78 - 视觉对照修复-搜索页接入动态主题色消除硬编码橄榄绿青色.md`：`ordinal: 78000`、`dependencies: []`、`priority: high`、`status: To Do`）。

本机 `/System/Volumes/Data` 可用磁盘仅 **`4.1Gi`（容量 100%）**，严格遵守任务约束：**未触发任何 Cargo/nsh 全量构建或大规模截图采样**，以源码静态扫描、原版 Dart 对照与既有最新截图核查为主，并产出本独立交接。

- **静态结论**：全量扫描 79 个搜索相关 `.ts`/`.tsx` 文件，生产源码中 **0 处硬编码 Hex**、**0 处 Tailwind 橄榄绿/青/绿类名**；`nsh/workbench/PtiloSearchBoardView.tsx` 原 13 处硬编码橄榄绿/青色 Hex **已清零**并全部接入 `useVenireExpressiveTheme()` 动态主题 Token。
- **状态结论**：严格保持非 `VERIFIED`（**`PARTIAL / STATIC_VERIFIED_RUNTIME_DEFERRED`**），因磁盘仅 `4.1Gi` 未重跑 `nsh test` / 新采双种子色截图，且缺少浅色真实 Flutter 搜索页基线。

## 1. 环境与磁盘状态

- `df -h / /Users/glow`（`exit 0`）：
  - `/dev/disk3s1s1` (`/`): `460Gi` 总量 / `13Gi` 已用 / **`4.1Gi` 可用** (`76%`)
  - `/dev/disk3s5` (`/System/Volumes/Data`): `460Gi` 总量 / `427Gi` 已用 / **`4.1Gi` 可用** (`100%`)
- `/Users/glow/.local/zeron-cli/zeron status`（`exit 0`）：
  - `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`
  - `Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`

## 2. 全量静态扫描结果（79 个 `.ts`/`.tsx` 文件）

扫描范围：`nsh/workbench/PtiloSearchBoardView.tsx`、`nsh/workbench/src/PtiloSearchBoardSections.tsx`、`nsh/workbench/search/`、`nsh/packages/venire-ui/src/components/search_workspace/`、`nsh/workbench/pages/rossi/RossiSearchPage.tsx`、`nsh/workbench/src/flutter_parity/venire_shell_search_tail.tsx`、`nsh/workbench/Nsh78SearchThemeContract.test.ts`。

| 扫描项 | 生产源码命中数 | 测试文件命中数 | 明细与判定 |
| --- | ---: | ---: | --- |
| Hex 色值 (`#[0-9a-fA-F]{3,8}`) | **0** | 39 | 测试文件：`PtiloSearchSmartRouter.test.ts`（17 处路由 ID 查询串如 `#555` / `#123` / `#123456`）；`Nsh78SearchThemeContract.test.ts`（22 处断言用 seed Hex） |
| Tailwind 绿/青/橄榄类名 (`bg\|text\|border\|ring\|fill\|stroke)-(olive\|teal\|cyan\|emerald\|lime\|green\|sage)`) | **0** | 0 | 完全清零 |
| `rgb()` / `rgba()` | 10 | 0 | 见下表，无橄榄绿/青色硬编码 |

### 生产源码 10 处 `rgba()` 逐行清单（非缺陷，保留）

| 文件与行号 | 值 | 用途与判定 |
| --- | --- | --- |
| `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBar.tsx:350-351` | `rgba(255,255,255,0.10)` / `rgba(0,0,0,0.08)` | 黑白中性半透明边框（合理） |
| `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBar.tsx:404-405` | `rgba(255,255,255,0.08)` / `rgba(0,0,0,0.08)` | 黑白中性半透明分隔线（合理） |
| `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBar.tsx:418-419` | `rgba(255,255,255,0.06)` / `rgba(0,0,0,0.06)` | 黑白中性半透明底衬（合理） |
| `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts:241-242` | `rgba(49,134,255,0.22)` / `rgba(49,134,255,0.14)` | 仅 Energy 模式（`themeMode !== "calm_m3e"`）蓝光 tint；`calm_m3e` 分支直接消费 `expressiveColors` |
| `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts:248-249` | `rgba(242,243,245,0.68)` / `rgba(24,26,31,0.64)` | 仅 Energy 模式中性文字 alpha |

## 3. 逐项对照：NSH 动态 Token vs 原版 Flutter Dart

`nsh/workbench/PtiloSearchBoardView.tsx:214-230` 已调用 `useVenireExpressiveTheme()`（`c = () => theme().colors`），对照 `vendor/ptilo/flutter/lib/features/search/*.dart`：

| UI 槽位 | NSH 动态绑定 | 原版 Flutter `colorScheme` | 一致性 |
| --- | --- | --- | --- |
| 页面根背景 `rootBg` | `material.content(c().surface)` | `surface` | 一致 |
| 右侧预览栏 `sidePaneBg` | `c().surfaceContainerLow` | `surfaceContainerLow` | 一致 |
| 常规胶囊背景 `pillBg` | `c().surfaceContainer` | `surfaceContainer` | 一致 |
| 边框/分隔 `pillBorder` | `c().outlineVariant` | `outlineVariant` | 一致 |
| 选中胶囊底/字 | `secondaryContainer` / `onSecondaryContainer` | `secondaryContainer` / `onSecondaryContainer` | 一致 |
| 主搜索卡片背景 `searchCardBg` | `c().primaryContainer` | `scheme.primaryContainer` (`ptilo_search_board_widgets.dart:486,851`) | 一致 |
| 历史与置顶卡片背景 `historyCardBg` | `c().tertiaryContainer` | `scheme.tertiaryContainer.withValues(alpha: 0.72\|0.78)` (`ptilo_search_board_widgets.dart:488,926`) | 轻微差异：NSH 为不透明 `tertiaryContainer`，Flutter 叠加 `0.72`/`0.78` alpha |
| 强调色 `accentGreen` / `catTeal` | `c().primary` / `c().onTertiaryContainer` | `scheme.primary` / `scheme.onTertiaryContainer` | 一致 |
| 文字层级 | `onSurface` / `onSurfaceVariant` | `onSurface` / `onSurfaceVariant` | 一致 |

## 4. 现有截图与四联对照图核查（未新采）

已通过 `client:view_file` 人工检视以下既有截图（含最新 `r241c` 实采产物）：

| 场景 | Flutter 原图 | NSH 原图 | 四联对照图 | 既有实测 MAE / Match(<=12) | 视觉核查结论 |
| --- | --- | --- | --- | ---: | --- |
| 桌面暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` (`1920×1209`, 275K) | `nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_desktop_dark.png` (`1920×1210`, 257K) | `nsh/migration/screenshots/group_g_search_real/compare/r241c_search_desktop_dark_4panel.png` (1.3M) | `23.82` / `43.7%`（引自 `r241c`） | 主搜索卡、图源/媒体胶囊、预设与历史卡片配色均随 `ptiloSage` 深色动态方案协调渲染；差异主因是独立 harness 缺少左导航栏与右预览栏，且 `widget_board` mock 缺失触发红字报错横幅下移主内容约 40px |
| 移动暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` (`585×1209`, 134K) | `nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_mobile_dark.png` (140K) | `nsh/migration/screenshots/group_g_search_real/compare/r241c_search_mobile_dark_4panel.png` (796K) | `29.83` / `41.2%`（引自 `r241c`） | 同上：`widget_board` 报错横幅占高并挤占历史卡首屏高度，动态主题色块结构对齐 |
| 桌面浅色 | **缺失** | `nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_desktop_light.png` (`1920×1210`, 227K) | 未产出（不跨主题混比） | N/A | 视觉确认浅色模式下主搜索卡 (`primaryContainer`)、历史卡 (`tertiaryContainer`)、胶囊与按钮均随浅色 `ptiloSage` 主题动态切换，无暗色橄榄绿/深青残留 |
| 移动浅色 | **缺失** | `nsh/migration/screenshots/group_g_search_real/nsh/r241c_search_mobile_light.png` (138K) | 未产出（不跨主题混比） | N/A | 同上 |

## 5. 行数与规范预警（未越界修改）

- `nsh/workbench/App.tsx`: **`711` 行**（超出 600 行红线，本轮未触碰，提醒协调者安排拆分）
- `nsh/workbench/PtiloSearchBoardView.tsx`: `995` 行（临近 1000 行上限）
- `nsh/workbench/src/PtiloSearchBoardSections.tsx`: `853` 行
- `nsh/workbench/search/LocalRankingBoardPane.tsx`: **`1156` 行**（超出 1000 行上限，建议后续拆分）

## 6. 剩余阻塞与解阻路径

1. **磁盘释放**：`/System/Volumes/Data` 当前仅余 `4.1Gi`（`100%`），需清理缓存/旧 target 后再执行 Cargo/nsh 验证与截图采样。
2. **动态双种子色验收**：在可用磁盘充足且 `zeron` IPC / GUI 宿主可用后，补跑：
   - `Nsh78SearchThemeContract.test.ts`（注意需 `nsh 0.12.0` + `ORT_LIB_PATH` 配置）
   - `ptiloSage` 与蓝青系双动态种子色 × 深/浅模式截图
   - 修复 `group_g_search_real/venire-state-nshm.mock.ts` 中 `widget_board` mock 消除红字报错横幅
   - 补采真实 Flutter 浅色搜索页基线
3. **可选精修**：确认是否将 `historyCardBg` 对齐 Flutter `ptilo_search_board_widgets.dart:488` 的 `0.72`/`0.78` alpha。

## 7. 本轮变更文件

- **仅新增本交接文件**：`nsh/migration/handoffs/20270101-1736_v29-r242g-hel-to-coordinator_nsh78-search-theme-verify.md`
- 未修改任何源码、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
