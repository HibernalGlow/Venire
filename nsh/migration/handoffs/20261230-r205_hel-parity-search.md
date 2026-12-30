# V29-R205-HEL-PARITY-SEARCH 回执

- **任务**: 为 `group_search_shell_real/nsh/search_shell_light.png` 与 `search_shell_empty_reset_dark.png` 补齐 4-Panel 对比并产出 MAE/Match；依据实测差异精修 `PtiloSearchBoardSections.tsx` 与「重置筛选」空态布局。
- **状态**: 4-Panel 生成完成；代码精修完成并通过 NSH API / 行数静态校验；`nsh test --target macos --offline` 因沙箱禁起 dev server 端口（`os error 1`）未在当前会话重拍，已附宿主机复跑命令。

## 4-Panel 与实测 MAE / Match

- **基线说明**: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/` 下仅存在暗色整页基线 `tab-search.png` (`1920x1209`)，无独立浅色桌面整页基线（`ptilo_search_energy_light.png` 为 `1920x400` 搜索栏裁剪图）。
- `compare/search_light_4panel.png`:
  - 对比: `flutter_latest/ptilo/desktop/tab-search.png` vs `group_search_shell_real/nsh/search_shell_light.png` (`2560x1600`)
  - 结果: **MAE = 198.09, Match (<=12px) = 0.3%**（暗/浅基线极性不同，主要反映背景色阶差；浅色实图自身对比度清晰，#F8FAF1 背景 / #BEEFA7 搜索卡 / #BCEBEC 历史卡 / 浅色 Chip 均已生效）。
- `compare/search_empty_reset_dark_4panel.png`:
  - 对比: `flutter_latest/ptilo/desktop/tab-search.png` vs `group_search_shell_real/nsh/search_shell_empty_reset_dark.png` (`2560x1600`)
  - 结果: **MAE = 18.99, Match (<=12px) = 53.3%**。

## 代码精修

- `nsh/workbench/src/flutter_parity/venire_search_workspace/`: 经核查不存在（仅存在 `flutter_parity/venire_shell_search_tail.tsx`），未做改动。
- `nsh/workbench/src/PtiloSearchBoardSections.tsx` (547 行):
  - 对齐 Flutter `tab-search.png` 间距规范，将顶栏 Row 2/3、智能建议 Chip 行、输入模式 Chip 行、预设 Chip 行、历史 Chip 行的间距统一为 `gap-[8px]`，历史项内 Chip 与「置顶/取消」按钮间距从 `gap-[2px]` 调至 `gap-[4px]`，并为顶栏 Row 2 增加 `flex-wrap` 防窄屏裁切。
- `nsh/workbench/search/SearchResultsPane.tsx` (465 行):
  - 精修 `renderEmptyState`「重置筛选」空态卡片：垂直内边距由 `20` 调至 `paddingVertical: 28, paddingHorizontal: 20`、`rowGap: 12`；标题与副标题补充 `textAlign: "center"`（副标题 `maxWidth: 420`）；操作按钮行补充 `flex-wrap items-center justify-center pt-[6px]` 防窄屏错位，并增加 `testID="search-empty-reset-card"` / `"search-empty-state-card"`。

## 约束与验证

- 静态校验: `PtiloSearchBoardSections.tsx` (547 行) 与 `SearchResultsPane.tsx` (465 行) 禁用 API 命中为 `[]`；未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`done_queue.jsonl` 及 `nsh.json`（零依赖 shim 保持不变）；未跑 `cargo`。
- **宿主机复跑命令**:
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_search_shell_real && \
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target \
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchShellRealParity.test.tsx
```
