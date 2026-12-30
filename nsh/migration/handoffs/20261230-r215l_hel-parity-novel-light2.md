# V29-R215L-HEL-PARITY-NOVEL-LIGHT2 — 小说页浅色二轮真实截图与 4-Panel 对照回执

- **任务**：`V29-R215L-HEL-PARITY-NOVEL-LIGHT2`
- **核实截图组目录**：`nsh/migration/screenshots/group_novel_reader_shell_real/`（原任务路径 `group_novel_real/` 不存在，经核实 `nsh/migration/screenshots/` 下唯一同主题 Novel 截图组为 `group_novel_reader_shell_real/`，与 `r215d` 一致）
- **关联任务卡**：`NSH-60`（`backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md`，`status: To Do`，`dependencies: [NSH-43]`，`priority: high`；无独立 Novel Reader UI parity 卡）
- **时间**：`2026-12-30`
- **状态**：**PARTIAL / BLOCKED（不得标为 `VERIFIED`）**
  1. **无同构、同尺寸、同主题的 Flutter 阅读器基线**：全量检索 `nsh/migration/screenshots/` 下全部 `*novel*` 文件，桌面端（`1920×1209`）与移动端（`585×1209`）仅存暗色小说列表页 `library-novels.png` 与长篇小说榜 `shaft-longNovel.png`，无任何 `NovelReaderView` 正文阅读器实机基线，亦无浅色基线。现有 NSH 原图为 `2560×1600`（`1280×800@2x`），且 `compare_parity.py` 会在尺寸不一致时静默执行 `ns.resize((w, h), Image.Resampling.LANCZOS)`，故**未调用 `compare_parity.py` 跨尺寸/跨页面/跨极性混比，无四联图产出、无 `MAE` / `Match(<=12)`**。
  2. **沙盒阻断本轮 macOS Host 自采且 Zeron IPC 未监听**：`zeron status` 显示引擎运行中但 IPC `127.0.0.1:27654` 未监听，`zeron tool list` 报 `ZERON_RUN_FILE` 不存在；在 `group_novel_reader_shell_real/` 执行 `nsh test --target macos --offline NovelReaderShellRealParity.test.tsx` 报 `cannot start a dev server: Operation not permitted (os error 1)`。
  3. **浅色主题缺陷仍复现（量化实证）**：目视复核与像素亮度统计证实 `novel_reader_light.png` 平均亮度仅为 **`L=40.0`**（对比暗色 `novel_reader_dark.png` 的 `L=31.3`），浅色主题未穿透正文画布、文字与右上浮层容器。
- **改动边界**：仅新增本回执 `nsh/migration/handoffs/20261230-r215l_hel-parity-novel-light2.md`；未修改任何源码、`vendor/`、`flutter/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有截图，未执行 `git add` 或提交。

## 1. 命令与退出码记录

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1 \|\| true` | `0`（原命令失败） | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/.../run): No such file or directory (os error 2)` |
| 3 | `python3`（PIL 读取 6 张原图精确尺寸、模式与字节数） | `0` | 见第 2 节 |
| 4 | `python3`（PIL 计算 6 张原图平均亮度 `L`） | `0` | `novel_reader_dark` `L=31.3`；`novel_reader_light` `L=40.0`；Flutter 基线均属暗色极性（见第 2 节） |
| 5 | `ls -lT ...`（核对修改时间戳） | `0` | Flutter 基线均为 `Dec 27 17:58–18:08 2026`；NSH 原图为 `Dec 30 18:42:40–18:42:41 2026` |
| 6 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline NovelReaderShellRealParity.test.tsx` | `1` | `open("./NovelReaderShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed (594ms)`） |

> **未执行 `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py`**：桌面端与移动端均缺同构、同尺寸、同主题的 Flutter 阅读器基线，严禁跨尺寸缩放或跨极性混比。

## 2. 精确尺寸、亮度与原图路径核查

### 2.1 NSH 现有原图（`nsh/migration/screenshots/group_novel_reader_shell_real/nsh/`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 平均亮度 `L` | 大小 | 修改时间 | 画面内容 |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| `novel_reader_dark.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png` | `2560×1600` | RGBA | `31.3` | 505,514 B | `2026-12-30 18:42:40` | 暗色阅读器主视图 + 右上展开「目录（3）· 书签（0）」浮层 |
| `novel_reader_light.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_light.png` | `2560×1600` | RGBA | `40.0` | 513,264 B | `2026-12-30 18:42:41` | 切换 `light` 主题态 + 右上展开「搜索正文」浮层（正文画布与浮层容器仍为深色） |

### 2.2 Flutter 基线原图（固定记录，`flutter_latest/ptilo/` 下全部 `*novel*`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 平均亮度 `L` | 大小 | 修改时间 | 可比性 |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| `library-novels.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-novels.png` | `1920×1209` | RGBA | `30.6` | 200,114 B | `2026-12-27 17:58:49` | **NON-ISO**（暗色列表页，非阅读器正文视图，且尺寸不同） |
| `shaft-longNovel.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-longNovel.png` | `1920×1209` | RGBA | `48.2` | 883,819 B | `2026-12-27 17:58:52` | **NON-ISO**（暗色长篇榜网格页，非阅读器正文视图，且尺寸不同） |
| `library-novels.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-novels.png` | `585×1209` | RGBA | `34.1` | 124,873 B | `2026-12-27 17:58:59` | **NON-ISO**（移动端暗色列表页，端型/视图/尺寸/主题均不同） |
| `shaft-longNovel.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-longNovel.png` | `585×1209` | RGBA | `76.2` | 1,642,449 B | `2026-12-27 18:08:29` | **NON-ISO**（移动端暗色长篇榜，端型/视图/尺寸/主题均不同） |

- **四联图输出路径**：无
- **MAE / Match(`<=12`)**：不适用（未执行跨尺寸/跨极性混比）

## 3. Top 5 差异（基于实图目视核查与亮度统计）

1. **浅色主题未穿透正文画布与浮层容器（`novel_reader_light.png` `L=40.0`）**：仅左上返回按钮、底部工具栏图标按钮组、进度条底槽、搜索输入框与筛选胶囊（「正则」「区分大小写」）切换为浅色；阅读器背景画布、正文文字、左上标题药丸与右上「搜索正文」浮层容器仍为深色，与预期浅色阅读态严重不符。
2. **无同构 Flutter 阅读器基线且尺寸/端型/极性不匹配**：Flutter 现有资产为暗色 `library-novels.png` / `shaft-longNovel.png`（桌面 `1920×1209`、移动 `585×1209`），而 NSH 为 `2560×1600` 的 `NovelReaderView` 正文阅读器，缺少可做像素对照的同构浅色基线。
3. **正文插图标签 `[uploadedimage:img_station_01]` 裸文本泄露**：暗色与浅色两张图中均将 `[uploadedimage:img_station_01]` 直接渲染为普通文本，未解析为占位插图卡片或图片组件。
4. **右上浮层遮挡正文行尾**：暗色图「目录（3）· 书签（0）」浮层遮挡第一段末尾文字；浅色图「搜索正文」浮层遮挡前三行正文右侧文字及「候车室」附近区域。
5. **移动端与纯净默认阅读态覆盖缺口**：`NovelReaderShellRealParity.test.tsx` 仅覆盖桌面 `1280×800@2x` 且展开浮层的交互态，缺少移动端视口用例与无浮层默认阅读态截图。

## 4. Harness 零依赖核查

- `group_novel_reader_shell_real/nsh.json` 通过 `resolve.alias` 挂载本地零依赖 shim：`venire-ptilo-native`、`venire-state-nshm`、`venire-reader`、`nsh-m3`、`nsh-m3/icons/rounded`，无外部依赖冲突。

## 5. 阻塞与剩余步骤

1. **当前阻塞**：
   - 缺少桌面端与移动端 `NovelReaderView` 正文阅读器浅色（及暗色）真实 Flutter 基线；
   - Zeron IPC 未监听 `127.0.0.1:27654`（`zeron tool list` 缺失 `ZERON_RUN_FILE`）；
   - 当前终端沙盒禁止绑定本地端口，`nsh test --target macos --offline` 报 `cannot start a dev server: Operation not permitted (os error 1)`。
2. **剩余步骤（解除阻塞后执行）**：
   - 在源码认领任务中修复 `NovelReaderView` 浅色主题穿透（背景画布/文字/标题药丸/浮层容器）、`[uploadedimage:...]` 占位解析与浮层遮挡正文问题；
   - 在真实 Ptilo 桌面端与移动端补采同尺寸、同主题、同状态的 `NovelReaderView` 浅色基线放入 `flutter_latest/ptilo/{desktop,mobile}/`；
   - 在非沙盒宿主机或恢复 Zeron IPC 后重跑 `NovelReaderShellRealParity.test.tsx`（并补齐移动端视口用例），再执行 `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成四联图并回报实测 `MAE` 与 `Match(<=12)`。
