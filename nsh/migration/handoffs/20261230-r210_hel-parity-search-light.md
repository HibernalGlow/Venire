# V29-R210-HEL-PARITY-SEARCH-LIGHT 回执

- **任务**: 为 `group_search_shell_real/nsh/search_shell_{light,empty_reset_dark}.png` 匹配 `flutter_latest/ptilo/desktop/search-filter.png` 等真实基线并跑 `compare_parity.py` 产出 4-Panel 与 MAE/Match，列出 Top 5 差异；纯截图与诊断，**未改源码**。
- **状态**: 完成。`nsh.json` 保持零依赖 `resolve.alias` shim（未写 `nsh-m3` 依赖，未跑 `cargo`，未碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`）。

## 真实基线与同构性核实

- **缺同构基线（如实记录）**: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/` 下无「浅色整页搜索看板」基线，亦无「空态 / 重置筛选」基线。
  - `flutter_latest/ptilo/desktop/search-filter.png` (`1920x1209`): 实为**暗色「搜索筛选」弹窗**叠加态，非看板或空态页。
  - `flutter_latest/ptilo/desktop/tab-search.png` (`1920x1209`): 暗色整页搜索看板（双列预设+历史），与浅色实图极性相反。
  - `flutter_latest/ptilo_search_energy_light.png` (`1920x400`): 唯一浅色同极性真实基线，但仅为顶部搜索栏局部裁剪图。
- **NSH 实图尺寸**: `search_shell_light.png` / `search_shell_empty_reset_dark.png` 均为 `2560x1600` RGBA（无左导航栏独立 Harness）。

## 4-Panel 与 MAE / Match（输出于 `group_search_shell_real/compare/`）

| 产出文件 | 基线 → NSH 实图 | MAE | Match (≤12px) | 备注 |
|---|---|---:|---:|---|
| `search_light_vs_filter_4panel.png` | `desktop/search-filter.png` → `search_shell_light.png` | 201.03 | 0.4% | 极性+页面态双重非同构 |
| `search_light_vs_tab_search_4panel.png` | `desktop/tab-search.png` → `search_shell_light.png` | 198.09 | 0.3% | 暗/浅极性反转 |
| `search_light_vs_energy_light_4panel.png` | `ptilo_search_energy_light.png` → `search_shell_light.png` | 23.43 | 5.3% | 同浅色但 `1920x400` 裁剪域缩放 |
| `search_empty_reset_dark_vs_filter_4panel.png` | `desktop/search-filter.png` → `search_shell_empty_reset_dark.png` | 18.91 | 58.3% | 同暗色，筛选弹窗 vs 空态卡 |
| `search_empty_reset_dark_vs_tab_search_4panel.png` | `desktop/tab-search.png` → `search_shell_empty_reset_dark.png` | 18.82 | 53.2% | 同暗色，双列看板 vs 空态卡 |

## Top 5 差异（基于实图与 4x Diff 热力图）

1. **极性与页面态非同构（MAE 主因）**: `search_shell_light.png`（浅色整页看板）对比暗色基线产生全屏 ~200 级亮度差；`search_shell_empty_reset_dark.png`（空态卡）对比弹窗 `search-filter.png` 及看板 `tab-search.png` 均缺同构基准。
2. **左侧全局 Navigation Rail 缺失**: Flutter 桌面基线左侧含约 72px 竖向导航栏（Logo、Tab 图标、底部头像），NSH Harness 为无侧栏独立视图，造成横向对齐整体左偏。
3. **看板列布局不一致**: Flutter `tab-search.png` 下方为「左预设 / 右青蓝历史置顶」双列布局；NSH `search_shell_light.png` 为单列垂直堆叠三卡（搜索 → 预设 → 历史），Diff 热力图右侧青蓝历史区整片高亮。
4. **顶栏与右栏细节差异**: Flutter 顶栏含图标分段按钮及右侧语言/筛选/布局/更多圆形工具集群，右栏带圆角内边框；NSH 为文字 Pill（「在线搜索」「本地采集」「筛选 · 最新」），右栏为直边分割空态。
5. **空态卡与辅助条结构差异**: `search_shell_empty_reset_dark.png` 含顶部「返回看板」与绿色「识别到直达路由: artwork #12345678」条，以及居中星形图标 + 三按钮空态卡（「重置筛选」「清空搜索」「刷新重试」），无对应 Flutter 实拍基线可供像素验收。

## 后续建议 / 宿主机复跑命令

- 如需有效像素回归，建议先在 Flutter 桌面端补拍 **浅色整页搜索看板** 与 **暗色空态/重置筛选** 两张同构基线（含或统一裁剪左 Rail）。
- NSH 宿主机复跑命令（未改源码，仅备查）:
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_search_shell_real && \
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target \
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SearchShellRealParity.test.tsx
```
