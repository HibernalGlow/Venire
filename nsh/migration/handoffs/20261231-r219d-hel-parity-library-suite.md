# V29-R219D-HEL-PARITY-LIBRARY-SUITE — 书库页明暗双主题桌面/移动 4-Panel 对照套件回执

- **任务**：`V29-R219D-HEL-PARITY-LIBRARY-SUITE`
- **日期**：`2026-12-31`
- **组目录**：`nsh/migration/screenshots/group_library_shell_real/`
- **状态**：**BLOCKED / PARTIAL（缺同尺寸/同主题/同状态原图，且当前沙盒无法启动 NSH dev server 与调用 Zeron `run_command`，不得标为 `VERIFIED`）**
- **边界声明**：仅新增本回执 `nsh/migration/handoffs/20261231-r219d-hel-parity-library-suite.md`；未修改源码、`vendor/`、`.nsh/`、既有原图、测试文件或 `nsh/migration/ledger/`；未执行 `git commit`。

## 1. 四组 4-Panel 套件核查总览

| 套件 | 目标尺寸 | Flutter 基线 | NSH 原图 | 四联图路径 | MAE | Match(`<=12`) | 阻断原因 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `1920×1209` | **缺失**（`flutter_latest/ptilo/desktop/tab-library.png` 为暗色 `ptiloSage`；`flutter_latest/` 根目录 12 张 `*light*.png` 均非书库页） | `nsh/library_shell_light.png`（`2560×1600` RGBA，2,797,145 B） | 未生成 | N/A | N/A | 缺浅色 Flutter 桌面基线 + 跨尺寸（`2560×1600` vs `1920×1209`）+ NSH 内部卡片区仍停留在暗色 |
| 浅色移动 | `585×1209` | **缺失**（`flutter_latest/ptilo/mobile/tab-library.png` 为暗色 `ptiloSage`） | **缺失**（0 张） | 未生成 | N/A | N/A | 缺浅色 Flutter 移动基线 + 缺 NSH 移动原图 |
| 暗色桌面 | `1920×1209` | `tab-library.png`（`1920×1209` RGBA，1,989,029 B，暗色 `ptiloSage`） | `nsh/library_shell_dark.png`（`2560×1600` RGBA，2,804,199 B） | 未生成 | N/A | N/A | 严禁跨尺寸混比（`2560×1600` vs `1920×1209`） |
| 暗色移动 | `585×1209` | `tab-library.png`（`585×1209` RGBA，584,883 B，暗色 `ptiloSage`） | **缺失**（0 张） | 未生成 | N/A | N/A | 缺 NSH 移动原图（`585×1209`） |

> 本轮严格遵守“严禁跨尺寸/跨主题混比”，未对尺寸或主题不匹配的 PNG 调用 `nsh/migration/tools/compare_parity.py`，未生成伪造 MAE / Match(`<=12`) 数值。

## 2. 命令与退出码

| # | 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | ---: | --- |
| 1 | `client:connect_folders`（`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`） | — | `0` | 3 个目录均返回 `NEWLY_CONNECTED` |
| 2 | `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 3 | `/Users/glow/.local/zeron-cli/zeron tool list --search run_command --json` | `Venire` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| 4 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealParity.test.tsx` | `group_library_shell_real` | `1` | `open("./LibraryShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`1 test: 0 passed, 1 failed (507ms)`） |
| 5 | `python3`（Pillow）核查基线与既有截图精确尺寸与平均亮度 | `Venire` | `0` | 见第 3 节完整清单 |
| 6 | `find nsh/migration/screenshots/flutter_latest -maxdepth 4 -iname "*library*" -o -iname "*lib*"` | `Venire` | `0` | `flutter_latest/ptilo/{desktop,mobile}/` 各 6 张，均为暗色 `ptiloSage` |
| 7 | `find nsh/migration/screenshots/flutter_latest -maxdepth 2 -iname "*light*" -o -iname "*book*"` | `Venire` | `0` | 根目录 12 张 `*light*.png` 均非书库/收藏页 |

## 3. 原图路径与精确尺寸清单

### 3.1 NSH 既有原图（`nsh/migration/screenshots/group_library_shell_real/nsh/`，2 张）

- `library_shell_dark.png` — `2560×1600` RGBA，2,804,199 B，mean_lum=`42.0`
- `library_shell_light.png` — `2560×1600` RGBA，2,797,145 B，mean_lum=`90.7`
- 缺失：`library_shell_mobile_dark.png`、`library_shell_mobile_light.png`（0 张）
- 测试用例现状：
  - `LibraryShellRealParity.test.tsx` 固定为 `platform: "macos", width: 1280, height: 800`（产出 `2560×1600` @2x）。
  - `LibraryShellRealMobileParity.test.tsx` 固定为 `platform: "macos", width: 390, height: 806`。
- `group_library_shell_real/compare/` 既有历史四联图（未在本轮重生成/覆盖）：
  - `library_dark_4panel.png`（6,250,160 B）
  - `library_shell_dark_4panel.png`（6,098,113 B）
  - `library_shell_light_4panel.png`（6,053,684 B）
  - `r216f_bookmark_desktop_dark_4panel.png`（6,098,319 B）
  - `r216f_bookmark_desktop_light_4panel.png`（6,054,352 B）

### 3.2 Flutter 基线原图（精确文件名与尺寸）

**桌面端 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/`（均为暗色 `ptiloSage`）：**
- `tab-library.png` — `1920×1209` RGBA，1,989,029 B，mean_lum=`85.1`
- 其他子视图：`library-blockedTags.png`、`library-history.png`、`library-novels.png`、`library-recommendHistory.png`、`library-siteTags.png`

**移动端 `nsh/migration/screenshots/flutter_latest/ptilo/mobile/`（均为暗色 `ptiloSage`）：**
- `tab-library.png` — `585×1209` RGBA，584,883 B，mean_lum=`76.3`
- 其他子视图：`library-blockedTags.png`、`library-history.png`、`library-novels.png`、`library-recommendHistory.png`、`library-siteTags.png`

## 4. Top 5 视觉与结构差异（本轮直接看图核实）

对照 `nsh/library_shell_dark.png`、`nsh/library_shell_light.png` 与 `flutter_latest/ptilo/desktop/tab-library.png`、`mobile/tab-library.png`：

1. **浅色模式下主体容器与作品卡片未跟随主题切换（高优先级缺陷）**：`library_shell_light.png` 中仅外层画布、左侧导航栏与顶部栏切换为浅米白；「收藏镜像」筛选面板（`公开收藏 / 私密收藏`、同步状态文字、搜索框）、动作芯片行（`仅看 Pixiv / 筛选 / 排序 / 多选作品 / 整理收藏与标签`）以及整个 5 列作品卡片区仍为深炭色，且左侧栏与顶部右侧 Tab 栏文字/图标在浅底上对比度极低、几乎不可辨认。
2. **画布尺寸与设备形态不匹配**：NSH 桌面原图为 `2560×1600`（`1280×800@2x`），Flutter 桌面基线为 `1920×1209`；且 `group_library_shell_real/nsh/` 尚未产出移动端截图（`LibraryShellRealMobileParity.test.tsx` 仍为 `390×806`）。
3. **语义图标大量退化为四芒星占位符**：Flutter 基线中左侧栏与顶部工具栏为完整语义图标（动态、网格、筛选、搜索、个人、设置、折叠等）；NSH 原图左侧栏除搜索与 `p` 徽标外几乎全为四芒星占位图标，动作芯片与顶部 Tab 栏图标亦存在占位退化（`nsh-m3-icons.shim.ts` 映射不全）。
4. **作品封面缺失真实插画纹理**：Flutter 基线 5 列（桌面）/ 2 列（移动）瀑布流展示真实插画封面；NSH 原图全部 9 张可见卡片均为纯色/暗绿蓝渐变占位块。
5. **顶部栏右侧导航控件与卡片右下角交互图标形态不同**：Flutter 桌面顶栏右侧为圆形图标按钮组（`网格 / 书本 / 书签 / 个人 / 更多`）+ 左侧返回箭头；NSH 顶栏右侧为带文字药丸组（`收藏 / 策展 / Keep / 历史 / 缓存`），无返回箭头；卡片右下角收藏心形在 Flutter 中为青绿色实心心形，在 NSH 中为深绿圆形按钮包裹空心心形。

## 5. 宿主机剩余步骤

1. 在独立源码任务中修复 `PtiloLibraryPage` 浅色模式下主体容器、筛选芯片、瀑布流卡片未随 `isDark` 切换亮色主题及浅底低对比度缺陷，并补齐 `nsh-m3-icons.shim.ts` 语义图标映射。
2. 在 Flutter 宿主机补采书库页浅色桌面（`1920×1209`）与浅色移动（`585×1209`）基线；并将 `group_library_shell_real` harness 桌面/移动尺寸对齐为 `1920×1209`、`585×1209`（考虑 Retina DPR）。
3. 在非沙盒宿主机终端（或有效 Zeron agent 会话）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real && \
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealParity.test.tsx && \
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealMobileParity.test.tsx
   ```
4. 同尺寸、同主题、同状态原图齐全后，分别执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成 4 组四联图并记录实测 `MAE` / `Match(<=12)`。
