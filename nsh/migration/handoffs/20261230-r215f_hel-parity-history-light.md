# V29-R215F-HEL-PARITY-HISTORY-LIGHT — 浏览历史浅色真实截图与 4-Panel 回执

- **任务**：`V29-R215F-HEL-PARITY-HISTORY-LIGHT`（浏览历史浅色真实截图与 4-Panel 对照）
- **日期**：`2026-12-30`
- **目标目录**：`nsh/migration/screenshots/group_history_real/`（原不存在；本轮新建独立零依赖 shim harness）
- **状态**：**PARTIAL / BLOCKED（不标 `VERIFIED`）**
  1. **缺浅色真实 Flutter 基线**：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 下仅存暗色 `ptiloSage` 主题的 `library-history.png`（桌面 `1920×1209` RGBA，移动 `585×1209` RGBA）与 `library-recommendHistory.png`（桌面 `1920×1209` RGBA，移动 `585×1209` RGBA）。全量检索 `flutter_latest/` 下 12 张 `*light*.png`，均无浏览历史页浅色基线。
  2. **缺 NSH 浏览历史原图**：全量检索 `nsh/migration/screenshots/` 下 `*history*.png` 仅命中上述 4 张 Flutter 基线，无任何现有 NSH 历史页截图（`group_library_shell_real/nsh/` 仅有 `library_shell_{dark,light}.png`，`2560×1600` RGBA，属「收藏镜像」Tab 且非同尺寸，未跨组/跨尺寸混比）。
  3. **沙盒阻断 NSH 自采**：本轮在 `group_history_real/` 建好零依赖 shim harness（补齐 `BottomSheet`、`CircularProgressIndicator` 与 `venire-state-nshm` mock，编译零报错），但执行 `nsh test --target macos --offline HistoryLightRealParity.test.tsx` 时被沙盒阻断：`cannot start a dev server: Operation not permitted (os error 1)`（退出码 `1`，`0 passed, 2 failed (970ms)`）。
  4. **未调用 `compare_parity.py`**：因缺 NSH 历史原图及浅色 Flutter 历史基线，未生成伪造或跨尺寸混比四联图；无 MAE / Match(`<=12`) 数值。

## 1. Zeron CLI 与执行命令 / 退出码

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `python3` Pillow 核查 `flutter_latest/ptilo/{desktop,mobile}/library-{history,recommendHistory}.png` 尺寸 | `0` | 见第 2 节基线表 |
| 3 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline HistoryLightRealParity.test.tsx`（第 1 次，Cwd: `group_history_real`） | `1` | `error no App.tsx in ...`（已补 `App.tsx`） |
| 4 | 同上（第 2 次，补 `App.tsx`） | `1` | `[MISSING_EXPORT] "BottomSheet" is not exported by "nsh-m3.shim.tsx"`（已复用 `group_settings_shell_real/nsh-m3.shim.tsx`） |
| 5 | 同上（第 3 次） | `1` | `[MISSING_EXPORT] "CircularProgressIndicator" is not exported by "nsh-m3.shim.tsx"`（已补导出） |
| 6 | 同上（第 4 次） | `1` | `[UNRESOLVED_IMPORT] Could not resolve 'venire-state-nshm'`（已复用 `group_settings_shell_real/venire-state-nshm.mock.ts` 并在 `nsh.json` 配置 alias） |
| 7 | 同上（第 5 次，最终运行，零编译/打包错误） | `1` | `open("./HistoryLightRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 2 failed (970ms)`） |
| 8 | `find .../nsh/migration/screenshots -iname "*history*.png"` | `0` | 仅 4 张 Flutter 基线 PNG，0 张 NSH PNG |

## 2. Flutter 基线文件与精确尺寸（固定记录）

| 文件名 | 相对路径 | 像素尺寸 | 模式 | 字节数 | 主题 / 状态 |
| --- | --- | --- | --- | ---: | --- |
| `library-history.png`（桌面） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-history.png` | `1920×1209` | RGBA | 2,497,344 | 暗色 `ptiloSage`，真实「浏览历史 (187)」瀑布流 |
| `library-history.png`（移动） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-history.png` | `585×1209` | RGBA | 769,770 | 暗色 `ptiloSage`，真实「收藏 / 浏览历史 (187)」2 列瀑布流 |
| `library-recommendHistory.png`（桌面） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-recommendHistory.png` | `1920×1209` | RGBA | 392,185 | 推荐历史（独立视图，不与浏览历史混比） |
| `library-recommendHistory.png`（移动） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-recommendHistory.png` | `585×1209` | RGBA | 439,446 | 推荐历史（独立视图，不与浏览历史混比） |

- **NSH 原图路径**：待非沙盒宿主机执行自采后产出至 `nsh/migration/screenshots/group_history_real/nsh/history_{desktop,mobile}_{light,dark}.png`（目标尺寸 `1920×1209` / `585×1209`）。
- **四联图路径**：无（本轮未运行 `compare_parity.py`）。
- **MAE / Match(`<=12`)**：不适用（待同尺寸原图产出后测量）。

## 3. 新增 Harness 文件清单（均位于 `nsh/migration/screenshots/group_history_real/`）

- `App.tsx`：入口 re-export `HistoryLightRealParity`
- `HistoryLightRealParity.tsx`：挂载真实 `PtiloLibraryPage`（`useFixtures={true}`、`initialSection="history"`、`themePreset="ptiloSage"`、`showStandaloneShell={true}`），支持桌面 `1920×1209` 与移动 `585×1209` 及浅/暗主题切换
- `HistoryLightRealParity.test.tsx`：自动化采集 `history_desktop_light.png`、`history_desktop_dark.png`、`history_mobile_light.png`、`history_mobile_dark.png`
- `nsh.json`：配置 `venire-ptilo-native`、`venire-state-nshm`、`nsh-m3`、`nsh-m3/icons/rounded` 零依赖 alias
- `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-state-nshm.mock.ts`
- `nsh/`、`compare/`（当前空，待宿主机运行）

## 4. Top 5 差异 / 风险项（基于基线目视与代码核查）

1. **主题基线极性缺失**：任务要求「浅色真实截图与 4-Panel」，但 `flutter_latest/ptilo/{desktop,mobile}/library-history.png` 均为暗色 `ptiloSage`，缺浅色真实 Flutter 基线。
2. **数据量与素材差异**：Flutter 桌面/移动基线为真实 `~/.freya/` 187 条浏览历史与真实插画封面；`ptilo_library_page_fixtures.tsx` 中 `DEFAULT_HISTORY` 仅 5 条文本记录，无真实封面图与「187」计数，即使后续跑出图也会导致内容区高差。
3. **顶栏与工具条形态差异**：Flutter 桌面基线含左侧紧凑导航轨（`p` 标、功能图标、底部头像/设置/折叠）与「返回 + 徽标 + 浏览历史 (187) + 搜索历史... + Pixiv 筛选 + 时间/视图/刷新/清空」；需在宿主机实拍后逐像素核对 NSH `PtiloLibraryPage` 历史区布局。
4. **移动端壳层差异**：Flutter 移动基线顶部同时显示「收藏」标题行（返回箭头 + 头像 + 设置 + 多屏）与下方「浏览历史 (187)」工具栏，下方为 2 列带角标插画瀑布流；需核对 NSH 移动端 `isCompact={true}` 渲染。
5. **沙盒阻断 dev server 启动**：`nsh test --target macos --offline` 虽已完成 JS/TSX bundle 且零依赖错误，但被 macOS 沙盒拦截 `cannot start a dev server: Operation not permitted (os error 1)`，无法在当前沙盒内完成截图落盘。

## 5. 宿主机剩余可执行步骤

1. 在非沙盒宿主机终端（或经 Zeron IPC 可用时）执行已就绪的 `group_history_real` 测试采集 4 张原图：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real && \
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline HistoryLightRealParity.test.tsx
   ```
2. 补采 **Flutter 浅色 `library-history.png`**（桌面 `1920×1209` 与移动 `585×1209`），随后生成同尺寸同主题四联图：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-history.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/nsh/history_desktop_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/compare/r215f_history_desktop_dark_4panel.png" \
     "V29-R215F History Desktop Dark (Flutter 1920x1209 vs NSH 1920x1209)" && \
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-history.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/nsh/history_mobile_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_history_real/compare/r215f_history_mobile_dark_4panel.png" \
     "V29-R215F History Mobile Dark (Flutter 585x1209 vs NSH 585x1209)"
   ```
   （浅色 Flutter 基线补采完成后，用同命令对 `history_desktop_light.png` 与 `history_mobile_light.png` 生成浅色 4-Panel。）

## 6. 边界核查

- **仅新增**：`nsh/migration/screenshots/group_history_real/`（独立 harness 目录）与本回执 `nsh/migration/handoffs/20261230-r215f_hel-parity-history-light.md`。
- **未修改**：源码、`vendor/`、仓库根 `.nsh/`、其他截图组（`group_library_shell_real/`、`group_settings_shell_real/` 等）、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；未执行 `git commit`。
