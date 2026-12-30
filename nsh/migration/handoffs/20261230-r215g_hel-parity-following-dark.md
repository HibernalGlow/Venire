# V29-R215G-HEL-PARITY-FOLLOWING-DARK 回执

- **日期**：2026-12-30
- **任务**：`V29-R215G-HEL-PARITY-FOLLOWING-DARK`（关注动态页暗色真实截图与 4-Panel 对照）
- **状态**：`PARTIAL`（**NOT VERIFIED** — 已完成桌面 `1920x1209` 与移动 `585x1209` 两组**严格同尺寸同极性暗色** 4-Panel 实测，但两者 `Match(<=12)` 均为 `16.9%`（远低于 `>=95%` 门禁），主因为 NSH `r54` 实图缺桌面三栏（侧边栏 + 详情栏）、缺移动底部 Dock 且使用占位风景插画；另因 Zeron `tool list` 缺少 `ZERON_RUN_FILE` 未做重采）
- **核实截图组目录**：`nsh/migration/screenshots/group_following_dark_real/` **不存在**；按实际同主题组核实为 `nsh/migration/screenshots/group_following_shell_real/`（另有同主题历史暗色原图 `r54_neon_nsh38_parity_pass/raw/`、`r213d_hel_nsh79_following_topbar/nsh/`、`group_page_following/nsh/`）
- **新增四联图产物**：
  - 桌面：`nsh/migration/screenshots/group_following_shell_real/compare/r215g_following_dark_desktop_1920x1209_4panel.png`（`7740x1265`）
  - 移动：`nsh/migration/screenshots/group_following_shell_real/compare/r215g_following_dark_mobile_585x1209_4panel.png`（`2400x1265`）
- **边界遵守**：仅在 `group_following_shell_real/compare/` 新增 2 张四联图并写入本回执；未改动任何源码、`vendor/`、`flutter/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有原图；未提交。

## 1. 命令与退出码记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: listening on 127.0.0.1:27654` |
| Zeron 工具探测 | `/Users/glow/.local/zeron-cli/zeron tool list \| head -n 30` | `0`（stderr 报错） | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| 尺寸与亮度核查 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 核实 `flutter_latest/ptilo/{desktop,mobile}/tab-following.png` 与全部候选 NSH Following 暗色原图尺寸（见第 2 节） |
| 桌面暗色 4-Panel（精确 `1920x1209`） | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo/desktop/tab-following.png" ".../r54_neon_nsh38_parity_pass/raw/following_desktop_dark.png" ".../group_following_shell_real/compare/r215g_following_dark_desktop_1920x1209_4panel.png" "R215G Following Dark Desktop (1920x1209)"` | `0` | **`MAE=72.12, Match(<=12)=16.9%`**（零缩放） |
| 移动暗色 4-Panel（精确 `585x1209`） | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo/mobile/tab-following.png" ".../r54_neon_nsh38_parity_pass/raw/following_mobile_dark.png" ".../group_following_shell_real/compare/r215g_following_dark_mobile_585x1209_4panel.png" "R215G Following Dark Mobile (585x1209)"` | `0` | **`MAE=81.65, Match(<=12)=16.9%`**（零缩放） |
| 分带与 4×4 网格差异统计 | `uv run --no-project --with pillow --with numpy python - << 'EOF' ... EOF` | `0` | 桌面 `>40px=54.7%`；移动 `>40px=67.7%`（明细见第 3 节） |

## 2. 原图路径、精确尺寸与明暗极性核查（严禁跨尺寸混比）

### A. 本轮严格同尺寸同极性可比配对（已出 4-Panel）

| 端 | 角色 | 路径 | 精确尺寸 | 平均亮度 (`L`) | 字节数 |
| --- | --- | --- | --- | --- | --- |
| 桌面 | Flutter 基线 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` | `1920x1209` (RGBA) | `84.8` | `2,074,372` |
| 桌面 | NSH 原图 | `nsh/migration/screenshots/r54_neon_nsh38_parity_pass/raw/following_desktop_dark.png` | `1920x1209` (RGBA) | `68.5` | `1,429,718` |
| 桌面 | 四联图输出 | `nsh/migration/screenshots/group_following_shell_real/compare/r215g_following_dark_desktop_1920x1209_4panel.png` | `7740x1265` (RGB) | — | — |
| 移动 | Flutter 基线 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png` | `585x1209` (RGBA) | `90.2` | `568,575` |
| 移动 | NSH 原图 | `nsh/migration/screenshots/r54_neon_nsh38_parity_pass/raw/following_mobile_dark.png` | `585x1209` (RGBA) | `110.0` | `808,077` |
| 移动 | 四联图输出 | `nsh/migration/screenshots/group_following_shell_real/compare/r215g_following_dark_mobile_585x1209_4panel.png` | `2400x1265` (RGB) | — | — |

- **桌面端指标**：`MAE=72.12`，`Match(<=12)=16.9%`，`>40px=54.7%`
  - 分带：Top (0–12%) MAE `45.52` / Match `34.2%`；UpperMid (12–40%) MAE `91.10` / Match `15.8%`；Mid (40–70%) MAE `79.79` / Match `17.1%`；LowerMid (70–88%) MAE `44.95` / Match `9.9%`；Bottom (88–100%) MAE `75.90` / Match `12.2%`
- **移动端指标**：`MAE=81.65`，`Match(<=12)=16.9%`，`>40px=67.7%`
  - 分带：Top (0–12%) MAE `22.38` / Match `71.2%`；UpperMid (12–40%) MAE `78.47` / Match `17.0%`；Mid (40–70%) MAE `86.37` / Match `6.0%`；LowerMid (70–88%) MAE `121.93` / Match `7.4%`；Bottom (88–100%) MAE `76.23` / Match `4.3%`

### B. 既有未混比候选（尺寸不同，仅供核查留痕）

| 路径 | 精确尺寸 | 平均亮度 (`L`) | 字节数 | 说明 |
| --- | --- | --- | --- | --- |
| `group_following_shell_real/nsh/following_shell_dark.png` | `2560x1600` (RGBA) | `62.0` | `2,338,985` | `1280x800@2x` 独立页壳，与 Flutter `1920x1209` 尺寸不同 |
| `group_following_shell_real/compare/following_dark_4panel.png` | `7740x1265` (RGB) | `70.7` | `6,327,119` | 既有四联图产物（未覆盖） |
| `r213d_hel_nsh79_following_topbar/nsh/following_desktop_dark.png` | `1920x1208` (RGBA) | `77.7` | `1,381,012` | 高度少 1px（`1208` vs `1209`） |
| `r213d_hel_nsh79_following_topbar/nsh/following_mobile_dark.png` | `780x1544` (RGBA) | `81.8` | `890,900` | 与 Flutter 移动 `585x1209` 尺寸不同 |
| `group_page_following/nsh/following_desktop.png` | `1920x1210` (RGBA) | `33.1` | `183,160` | 高度多 1px（`1210` vs `1209`） |
| `group_page_following/nsh/following_mobile.png` | `586x1210` (RGBA) | `40.6` | `131,248` | 与 Flutter `585x1209` 差 1px |
| `r215_following_unify/nsh/` | — | — | — | 目录无 PNG 实图 |

## 3. Top 5 差异

### 桌面端（`r215g_following_dark_desktop_1920x1209_4panel.png`）

1. **左/中列作品流内容与列数差异（`r1c1 [480:960,302:604]` MAE=`124.20`，`r1c0 [0:480,302:604]` MAE=`123.53`）**：Flutter 基线为真实插画 3 列瀑布流且左侧带精简图标导航栏；NSH `r54` 无左侧栏，改以 `今天 2` / `昨天 2` 时间分组 + 2 列巨幅占位风景插画呈现。
2. **右侧作品详情分栏缺失（`r0c3 [1440:1920,0:302]` MAE=`101.58`，`r1c3 [1440:1920,302:604]` MAE=`99.54`）**：Flutter 基线为三栏工作区（右侧完整显示漫画预览图、标题、作者、操作行与标签）；NSH 为单栏页面，右侧区域全部被瀑布流画布占据。
3. **中右瀑布流与卡片布局错位（`r2c2 [960:1440,604:906]` MAE=`91.14`，Match=`21.5%`）**：NSH 仅渲染 2 列高画幅卡片，底部为深色遮罩 + 胶囊标签；Flutter 3 列紧凑卡片直接贴附标题与收藏心形计数。
4. **推荐画师区卡片视觉差异（UpperMid 12–40%，MAE=`91.10`）**：Flutter 使用真实画师头像、真实作品预览图与低对比描边 `关注 >` 按钮；NSH 使用纯色首字头像、扁平占位风景缩略图与实心按钮。
5. **顶栏与工具条密度差异（Top 0–12%，MAE=`45.52`，Match=`34.2%`）**：Flutter 顶栏含 `关注动态` + `全部 60` + 3 个图标按钮，下排紧凑集成筛选/排序/信息流；NSH 顶栏偏扁、按钮分布与左侧栏缺失导致整体横向偏移。

### 移动端（`r215g_following_dark_mobile_585x1209_4panel.png`）

1. **底部导航 Dock 缺失与底栏卡片差异（`r3c1 [146:292,906:1209]` MAE=`119.72`，`r3c3 [438:585,906:1209]` MAE=`110.14`，`r3c0` MAE=`103.15`，`r3c2` MAE=`96.33`）**：Flutter 底部悬浮胶囊 Dock（`推荐 / 发现 / 动态 / 我的`）在 NSH `r54` 中完全缺失，且 Bottom 88–100% 区域 `>40px=92.2%`。
2. **中段瀑布流真实作品 vs 占位风景插画（`r2c1 [146:292,604:906]` MAE=`104.87`，Mid 40–70% MAE=`86.37`）**：Flutter 展示真实缩略图（C109新刊折本、番外：《归处》等）与紧凑卡片元信息；NSH 显示 `今天 2` / `昨天 2` 分组标题与大块扁平风景占位图。
3. **推荐画师横向卡片差异（UpperMid 12–40%，MAE=`78.47`，Match=`17.0%`）**：Flutter 为宽卡真实头像 + 真实缩略图 + 描边 `关注 >`；NSH 为 3 张窄卡占位缩略图 + 实心 `+ 关注` / `已关注` 胶囊。
4. **画师筛选芯片行与分组标题偏移**：Flutter 芯片为 `✓ アイズキラー`、`✓ -02-027-` 且紧接瀑布流；NSH 显示 `✓ 全部`、`アリス工房 1`、`星見禁 1` 等并多出 `今天 2` 分组条与 `瀑布流` 角标。
5. **顶栏与次级工具条结构差异（Top 0–12%，MAE=`22.38`，Match=`71.2%`，为全图最接近区域）**：Flutter 顶栏大字号 `关注动态` + 头像/设置/通知角标 + `全部 60` 双行控件；NSH 为更紧凑的单行顶栏加 `全部 / 插画 / 小说` 胶囊与右侧 `预置` / 图标组。

## 4. 阻塞与剩余步骤

1. **当前阻塞**：Zeron `tool list` 报告 `could not read ZERON_RUN_FILE`（未在本次 CLI 上下文注入 run token），未执行新的 `nsh test --target macos --offline` 自采。
2. **剩余步骤**：
   - 将 `group_following_shell_real/FollowingShellRealParity.tsx`（或新独立 harness）视口严格对齐到 `1920x1209`（桌面三栏壳：含侧边栏与右侧详情栏）与 `585x1209`（移动含底部 Dock），并注入与 Flutter 基线一致的真实作品/画师缩略图。
   - 在可执行的无沙盒终端运行：
     `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>.test.tsx`
   - 重跑 `compare_parity.py` 刷新桌面与移动 4-Panel，直至 `Match(<=12) >= 95%` 后再标为 `VERIFIED`。
