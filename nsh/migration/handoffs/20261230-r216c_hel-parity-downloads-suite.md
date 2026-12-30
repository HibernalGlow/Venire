# V29-R216C-HEL-PARITY-DOWNLOADS-SUITE — 下载中心明暗双主题 4-Panel 套件核查回执

- **任务**：`V29-R216C-HEL-PARITY-DOWNLOADS-SUITE`
- **日期**：`2026-12-30`
- **实际组目录**：`nsh/migration/screenshots/group_downloads_shell_real/`（`nsh/migration/screenshots/group_downloads_real/` 不存在，按同主题组核实，未跨组混比）
- **状态**：**PARTIAL / BLOCKED（缺同尺寸/同主题/同状态原图与沙盒自采权限，不得标为 `VERIFIED`）**
- **边界声明**：仅新增本回执 `nsh/migration/handoffs/20261230-r216c_hel-parity-downloads-suite.md`；未修改源码、`vendor/`、`.nsh/`、`group_downloads_shell_real/` 既有原图与配置、共享热点文件或 `ledger/`；未执行 `git commit`。

## 1. 四组 4-Panel 套件状态总览

| 套件 | Flutter 基线 | NSH 原图 | 四联图路径 | MAE | Match(`<=12`) | 阻断原因 |
| --- | --- | --- | --- | --- | --- | --- |
| 浅色桌面 | **缺失**（`flutter_latest/ptilo/desktop/` 全部 7 张 `*download*.png` 为暗色 `ptiloSage`，`1920×1209`；`flutter_latest/` 根目录 12 张 `*light*.png` 均非下载中心） | `downloads_shell_light.png` / `downloads_shell_light_template.png`（`2560×1600`） | 无（未生成） | N/A | N/A | 缺浅色 Flutter 基线 + 跨尺寸/壳层不同 |
| 浅色移动 | **缺失**（`flutter_latest/ptilo/mobile/` 全部 7 张 `*download*.png` 为暗色 `ptiloSage`，`585×1209`） | **缺失**（0 张） | 无（未生成） | N/A | N/A | 缺浅色 Flutter 基线 + 缺 NSH 移动图 |
| 暗色桌面 | `tab-downloads.png` / `downloads-editor.png`（`1920×1209` RGBA） | `downloads_shell_dark.png` / `downloads_shell_dark_template.png`（`2560×1600` RGBA） | 无（未生成） | N/A | N/A | 严禁跨尺寸混比（`2560×1600` vs `1920×1209`）且壳层/顶栏/数据形态不同 |
| 暗色移动 | `tab-downloads.png` / `downloads-editor.png`（`585×1209` RGBA） | **缺失**（0 张） | 无（未生成） | N/A | N/A | 缺 NSH 移动图（`585×1209`） |

> 因 `compare_parity.py` 会在尺寸不一致时缩放对齐，本轮严格未调用 `compare_parity.py` 生成跨尺寸混比四联图，亦未产出伪造 MAE / Match(`<=12`) 指标。

## 2. 命令与退出码

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `client:connect_folders`（`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`） | `0` | 3 个目录均返回 `NEWLY_CONNECTED` |
| 2 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 3 | `/Users/glow/.local/zeron-cli/zeron tool list --search run_command --json` | `0` | stdout 报错：`Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)`（无活跃 Zeron MCP grant） |
| 4 | `python3`（Pillow）批量核查 `group_downloads_shell_real/{nsh,compare}/*.png`、`flutter_latest/ptilo/{desktop,mobile}/*download*.png` 与 `flutter_latest/*light*.png` | `0` | 见第 3 节精确尺寸与字节数清单 |
| 5 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx`（Cwd: `group_downloads_shell_real`） | `1` | `open("./DownloadsShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`1 test: 0 passed, 1 failed (284ms)`） |

## 3. 原图路径与精确尺寸核实

### 3.1 NSH 原图（`group_downloads_shell_real/nsh/`，共 4 张）

| 文件名 | 像素尺寸 | 模式 | 字节数 | 说明 |
| --- | --- | --- | ---: | --- |
| `downloads_shell_dark.png` | `2560×1600` | RGBA | 406,786 B | 暗色默认队列视图（`1280×800@2x`，无左轨） |
| `downloads_shell_dark_template.png` | `2560×1600` | RGBA | 390,977 B | 暗色展开「下载路径规划器」态（无左轨） |
| `downloads_shell_light.png` | `2560×1600` | RGBA | 340,374 B | 浅色默认队列视图（无左轨） |
| `downloads_shell_light_template.png` | `2560×1600` | RGBA | 386,765 B | 浅色展开「下载路径规划器」态（无左轨；卡片仍呈深炭色） |

- `group_downloads_shell_real/compare/`：**空（0 张）**。
- `group_downloads_shell_real/nsh/` 移动端截图：**缺失（0 张）**。
- `DownloadsShellRealParity.test.tsx` 固定配置为 `platform: "macos", width: 1280, height: 800`（产出 `2560×1600`）。

### 3.2 Flutter 基线原图（固定记录文件名与尺寸）

**桌面端 `flutter_latest/ptilo/desktop/`（7 张，全部为暗色 `ptiloSage`，无浅色基线）：**

| 文件名 | 像素尺寸 | 模式 | 字节数 |
| --- | --- | --- | ---: |
| `downloads-1.png` | `1920×1209` | RGBA | 159,563 B |
| `downloads-2.png` | `1920×1209` | RGBA | 1,952,935 B |
| `downloads-3.png` | `1920×1209` | RGBA | 162,983 B |
| `downloads-4.png` | `1920×1209` | RGBA | 436,575 B |
| `downloads-editor.png` | `1920×1209` | RGBA | 1,204,811 B |
| `settings-download.png` | `1920×1209` | RGBA | 385,687 B |
| `tab-downloads.png` | `1920×1209` | RGBA | 870,814 B |

**移动端 `flutter_latest/ptilo/mobile/`（7 张，全部为暗色 `ptiloSage`，无浅色基线）：**

| 文件名 | 像素尺寸 | 模式 | 字节数 |
| --- | --- | --- | ---: |
| `downloads-1.png` | `585×1209` | RGBA | 60,412 B |
| `downloads-2.png` | `585×1209` | RGBA | 467,889 B |
| `downloads-3.png` | `585×1209` | RGBA | 61,045 B |
| `downloads-4.png` | `585×1209` | RGBA | 98,683 B |
| `downloads-editor.png` | `585×1209` | RGBA | 160,938 B |
| `settings-download.png` | `585×1209` | RGBA | 167,346 B |
| `tab-downloads.png` | `585×1209` | RGBA | 467,054 B |

- `flutter_latest/` 根目录：`*download*.png` 共 0 张；`*light*.png` 共 12 张，均非下载中心页面。

## 4. Top 5 视觉与结构差异（本轮看图直接核对）

对照 `downloads_shell_light_template.png`、`downloads_shell_dark.png`、`downloads_shell_dark_template.png` 与 `flutter_latest/ptilo/{desktop,mobile}/tab-downloads.png`、`desktop/downloads-editor.png`：

1. **浅色模式下「下载路径规划器」仍为深色（高优先级 Bug）**：在 `downloads_shell_light_template.png` 中，页面背景、顶栏药丸、指标条与下方任务卡片均已切换为浅米白亮色，但展开的「下载路径规划器」容器、预览区、快捷预设与变量芯片全部仍为深炭色。
2. **画布尺寸与页面壳层不一致**：NSH 截图为独立无侧栏 `2560×1600`（`1280×800@2x`）视图；Flutter 桌面基线为 `1920×1209`，左侧含 `p` 图标导航轨及底部头像/设置/折叠按钮。
3. **顶栏控件形态不同**：Flutter 顶栏为「返回箭头 + 下载中心 `3/3` + 5 个图标按钮（视图/进行中/已完成/失败/历史）+ 右侧 3 个图标按钮」；NSH 为文字药丸 Tab 行（「全部 (5) / 进行中 (3) / 已完成 (1) / 失败 (1) / 下载记录 (2)」）+ 右上角「全部重试 / 路径模板」按钮。
4. **内容区形态、封面素材与规划器图标差异**：Flutter `tab-downloads.png` 与 `downloads-editor.png` 下方为 3 列真实插画瀑布流（含「已下载」角标、标题、来源与点赞数），且路径规划器含绿色图标徽标、语义图标与「自定义文本」按钮；NSH 为 5 条纵向队列任务卡片、占位图片图标（无真实缩略图），路径规划器缺标题徽标、语义图标与「自定义文本」按钮。
5. **状态数据/指标胶囊差异及原图缺口**：Flutter 基线展示真实空闲态（`进行中 0 / 已完成 3 / 记录 3 / 0 B/s / 5.7 GB`），指标条为低饱和灰胶囊；NSH 为 mock 队列（`进行中 3 / 已完成 1 / 失败 1 / 记录 2 / 4.2 MB/s / 122.7 MB`），其中「进行中 / 失败 / 速度」使用高饱和绿/红/青实色胶囊。此外缺浅色 Flutter 桌面与移动基线，以及 NSH 移动端 `585×1209` 原图。

## 5. 关联任务与宿主机剩余步骤

- `backlog/tasks/` 下检索 `*download*` 返回 0 匹配。
- 剩余步骤：
  1. 在允许修改源码的独立任务中，修复浅色模式下「下载路径规划器」未随 `isDark` 切换亮色主题的缺陷。
  2. 在真实 Flutter 宿主机补采下载中心浅色桌面（`1920×1209`）与浅色移动端（`585×1209`）基线；并将 `group_downloads_shell_real` 的 NSH Harness 对齐壳层、数据状态与目标尺寸（桌面 `1920×1209`、移动 `585×1209`）。
  3. 在具备 dev server 与 WindowServer 权限的非沙盒宿主机终端（或有效 Zeron MCP grant 会话）重采 NSH 原图：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real && \
     CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DownloadsShellRealParity.test.tsx
     ```
  4. 同尺寸、同主题、同状态原图齐全后，依次产出 4 组 4-Panel 并核对 `MAE` / `Match(<=12)`：
     ```bash
     uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
       "<flutter_same_size.png>" "<nsh_same_size.png>" \
       "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_downloads_shell_real/compare/<suite>_4panel.png" \
       "<title>"
     ```
