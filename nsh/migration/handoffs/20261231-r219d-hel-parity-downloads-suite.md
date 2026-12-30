# V29-R219D-HEL-PARITY-DOWNLOADS-SUITE — 下载中心明暗双主题桌面/移动 4-Panel 对照套件回执

- **任务**：`V29-R219D-HEL-PARITY-DOWNLOADS-SUITE`
- **日期**：`2026-12-31`
- **组目录**：`nsh/migration/screenshots/group_downloads_shell_real/`
- **状态**：**BLOCKED / PARTIAL（缺同尺寸/同主题/同状态原图，且当前沙盒无法启动 NSH dev server 与调用 Zeron MCP `run_command`，不得标为 `VERIFIED`）**
- **边界声明**：仅新增本回执 `nsh/migration/handoffs/20261231-r219d-hel-parity-downloads-suite.md`；未修改源码、`vendor/`、`.nsh/`、既有原图、测试文件或 `nsh/migration/ledger/`；未执行 `git commit`。

## 1. 四组 4-Panel 套件核查总览

| 套件 | 目标尺寸 | Flutter 基线 | NSH 原图 | 四联图路径 | MAE | Match(`<=12`) | 阻断原因 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `1920×1209` | **缺失**（`flutter_latest/ptilo/desktop/` 全部 7 张 `*download*.png` 均为暗色 `ptiloSage`；`flutter_latest/` 根目录 12 张 `*light*.png` 均非下载中心） | `downloads_shell_light.png` / `downloads_shell_light_template.png`（`2560×1600`） | 未生成 | N/A | N/A | 缺浅色 Flutter 桌面基线 + 跨尺寸（`2560×1600` vs `1920×1209`）+ 壳层/状态不同 |
| 浅色移动 | `585×1209` | **缺失**（`flutter_latest/ptilo/mobile/` 全部 7 张 `*download*.png` 均为暗色 `ptiloSage`） | **缺失**（0 张） | 未生成 | N/A | N/A | 缺浅色 Flutter 移动基线 + 缺 NSH 移动原图 |
| 暗色桌面 | `1920×1209` | `tab-downloads.png`（`1920×1209` RGBA，870,814 B）/ `downloads-editor.png`（`1920×1209` RGBA，1,204,811 B） | `downloads_shell_dark.png`（`2560×1600` RGBA，406,786 B）/ `downloads_shell_dark_template.png`（`2560×1600` RGBA，390,977 B） | 未生成 | N/A | N/A | 严禁跨尺寸混比（`2560×1600` vs `1920×1209`）且壳层/数据形态不同 |
| 暗色移动 | `585×1209` | `tab-downloads.png`（`585×1209` RGBA，467,054 B）/ `downloads-editor.png`（`585×1209` RGBA，160,938 B） | **缺失**（0 张） | 未生成 | N/A | N/A | 缺 NSH 移动原图（`585×1209`） |

> 本轮严格遵守“严禁跨尺寸/跨主题混比”，未对尺寸或主题不匹配的 PNG 调用 `nsh/migration/tools/compare_parity.py`，未生成伪造 MAE / Match(`<=12`) 数值。

## 2. 命令与退出码

| # | 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | ---: | --- |
| 1 | `client:connect_folders`（`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`） | — | `0` | 3 个目录均返回 `NEWLY_CONNECTED` |
| 2 | `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 3 | `/Users/glow/.local/zeron-cli/zeron tool list --search run_command --json` | `Venire` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| 4 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx` | `group_downloads_shell_real` | `1` | `open("./DownloadsShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`1 test: 0 passed, 1 failed (3.3s)`） |
| 5 | `python3`（Pillow）盘点原图与基线 PNG 精确尺寸 | `Venire` | `0` | 见第 3 节完整清单 |

## 3. 原图路径与精确尺寸清单

### 3.1 NSH 既有原图（`nsh/migration/screenshots/group_downloads_shell_real/nsh/`，4 张）

- `downloads_shell_dark.png` — `2560×1600` RGBA，406,786 B
- `downloads_shell_dark_template.png` — `2560×1600` RGBA，390,977 B
- `downloads_shell_light.png` — `2560×1600` RGBA，340,374 B
- `downloads_shell_light_template.png` — `2560×1600` RGBA，386,765 B
- `group_downloads_shell_real/compare/` — 空（0 张）
- `DownloadsShellRealParity.test.tsx` 固定为 `platform: "macos", width: 1280, height: 800`（产出 `2560×1600`），且尚无移动端 `585×1209` 采样用例。

### 3.2 Flutter 基线原图（精确文件名与尺寸）

**桌面端 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/`（7 张，均为暗色 `ptiloSage`）：**

- `downloads-1.png` — `1920×1209` RGBA，159,563 B
- `downloads-2.png` — `1920×1209` RGBA，1,952,935 B
- `downloads-3.png` — `1920×1209` RGBA，162,983 B
- `downloads-4.png` — `1920×1209` RGBA，436,575 B
- `downloads-editor.png` — `1920×1209` RGBA，1,204,811 B
- `settings-download.png` — `1920×1209` RGBA，385,687 B
- `tab-downloads.png` — `1920×1209` RGBA，870,814 B

**移动端 `nsh/migration/screenshots/flutter_latest/ptilo/mobile/`（7 张，均为暗色 `ptiloSage`）：**

- `downloads-1.png` — `585×1209` RGBA，60,412 B
- `downloads-2.png` — `585×1209` RGBA，467,889 B
- `downloads-3.png` — `585×1209` RGBA，61,045 B
- `downloads-4.png` — `585×1209` RGBA，98,683 B
- `downloads-editor.png` — `585×1209` RGBA，160,938 B
- `settings-download.png` — `585×1209` RGBA，167,346 B
- `tab-downloads.png` — `585×1209` RGBA，467,054 B

**`nsh/migration/screenshots/flutter_latest/` 根目录：** `*download*.png` 为 0 张；`*light*.png` 共 12 张，均非下载中心页面（`ptilo_detail_*`, `ptilo_feed_cards_*`, `ptilo_local_ranking_*`, `ptilo_search_*`, `ptilo_topbar_*`, `venire_bubbles_*`, `venire_sidebar_*`）。

## 4. Top 5 视觉与结构差异（本轮直接看图核实）

对照 `downloads_shell_light_template.png`、`downloads_shell_dark.png` 与 `flutter_latest/ptilo/desktop/{tab-downloads,downloads-editor}.png`、`mobile/tab-downloads.png`：

1. **浅色模式下「下载路径规划器」仍为深炭色（高优先级缺陷）**：`downloads_shell_light_template.png` 中外层背景、顶栏药丸、指标条与下方任务卡片均已为浅米白亮色，但展开的「下载路径规划器」容器、预览条、快捷预设与变量芯片全部仍为深色。
2. **画布尺寸与左侧导航轨缺失**：NSH 截图为独立无侧栏 `2560×1600`（`1280×800@2x`）；Flutter 桌面基线为 `1920×1209`，左侧包含完整图标导航轨（`p` 徽标、功能图标、底部头像/设置/折叠按钮）。
3. **顶栏控件形态不同**：Flutter 顶栏为「返回箭头 + 下载中心 `3/3` + 5 个图标按钮 + 右侧 3 个图标按钮」；NSH 为文字药丸 Tab 行（「全部 (5) / 进行中 (3) / 已完成 (1) / 失败 (1) / 下载记录 (2)」）+ 右上角「全部重试 / 路径模板」按钮。
4. **内容区形态与路径规划器图标差异**：Flutter `tab-downloads.png` / `downloads-editor.png` 下方为 3 列真实插画瀑布流（桌面）或 2 列（移动），路径规划器含绿色图标徽标、语义图标与「自定义文本」按钮；NSH 为 5 条纵向队列任务卡片、占位图片图标，且路径规划器缺失标题徽标、语义图标与「自定义文本」按钮。
5. **指标胶囊饱和度与状态数据差异**：Flutter 基线展示真实空闲态（`进行中 0 / 已完成 3 / 记录 3 / 0 B/s / 5.7 GB`），指标胶囊为低饱和暗灰；NSH 为 mock 队列（`进行中 3 / 已完成 1 / 失败 1 / 记录 2 / 4.2 MB/s / 122.7 MB`），其中「进行中 / 失败 / 速度」使用高饱和绿/红/青实色胶囊。

## 5. 宿主机剩余步骤

1. 在独立源码任务中修复浅色模式下「下载路径规划器」未随 `isDark` 切换亮色主题的缺陷。
2. 在 Flutter 宿主机补采下载中心浅色桌面（`1920×1209`）与浅色移动（`585×1209`）基线；并将 `group_downloads_shell_real` 的 harness 尺寸与壳层对齐为桌面 `1920×1209`、移动 `585×1209`。
3. 在非沙盒宿主机终端（或有效 Zeron agent 会话）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real && \
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx
   ```
4. 同尺寸、同主题、同状态原图齐全后，分别执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成 4 组四联图并记录实测 `MAE` / `Match(<=12)`。
