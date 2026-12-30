# V29-R215D-HEL-PARITY-NOVEL — 小说页 4-Panel 真实对照回执

- **任务**：`V29-R215D-HEL-PARITY-NOVEL`
- **截图组目录**：`nsh/migration/screenshots/group_novel_reader_shell_real/`（已核实 `nsh/migration/screenshots/` 下唯一 Novel 对应截图组）
- **关联任务卡**：`NSH-60`（`backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md`，`status: To Do`，`dependencies: [NSH-43]`，`priority: high`；无独立 Novel Reader UI parity 卡）
- **时间**：`2026-12-30`
- **状态**：**PARTIAL / BLOCKED（不标 `VERIFIED`）**
  1. **无同构 Flutter 阅读器基线且严禁跨尺寸混比**：`flutter_latest/ptilo/desktop/` 下仅存小说列表页 `library-novels.png`（`1920×1209`）与长篇小说榜 `shaft-longNovel.png`（`1920×1209`）；`flutter_latest/ptilo/mobile/` 下同样仅存同名列表/榜页（`585×1209`）。全量检索 `nsh/migration/screenshots/` 确认无任何 `NovelReaderView` 正文阅读器实机基线。现有 NSH 截图为 `2560×1600`（`1280×800@2x`），且 `compare_parity.py` 会在尺寸不同时静默调用 `ns.resize((w, h), Image.Resampling.LANCZOS)`，故**未调用 `compare_parity.py` 混比，无四联图、无 `MAE` / `Match(<=12)`**。
  2. **沙盒阻断本轮 macOS Host 重采**：在 `glow-air` 当前环境运行 `nsh test --target macos --offline NovelReaderShellRealParity.test.tsx`（`RequiresNetworkAccess: true`）超时 60s 失败，`nsh-macos-host` 无法连接 `com.apple.hiservices-xpcservice`；Zeron CLI 引擎运行中但 IPC `127.0.0.1:27654` 未监听。
- **改动边界**：仅新增本回执 `nsh/migration/handoffs/20261230-r215d_hel-parity-novel.md`；未修改源码、未修改 `vendor/` / `nsh/theme.json` / `ledger/`，未执行 `git add` 或提交。

## 1. 命令与退出码记录

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `python3`（PIL 读取 4 张 Flutter 基线 PNG 精确尺寸与模式） | `0` | 见第 2.2 节 |
| 3 | `python3`（PIL 读取 2 张 NSH 现有 PNG 精确尺寸与模式） | `0` | 见第 2.1 节 |
| 4 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline NovelReaderShellRealParity.test.tsx`（`RequiresNetworkAccess: true`） | `1` | `open("./NovelReaderShellRealParity.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice.`（耗时 `1m 0s`，`0 passed, 1 failed`） |

> **未执行 `uv run --no-project --with pillow python .../compare_parity.py`**：因缺同构 Flutter 阅读器基线，且 NSH（`2560×1600`）与 Flutter 桌面基线（`1920×1209`）/ 移动端基线（`585×1209`）像素尺寸均不匹配，严禁跨尺寸缩放混比。

## 2. 精确基线尺寸与原图路径

### 2.1 NSH 现有截图（`group_novel_reader_shell_real/nsh/`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 大小 | 画面内容 |
| --- | --- | --- | --- | ---: | --- |
| `novel_reader_dark.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png` | `2560×1600` | RGBA | 505,514 B | 暗色阅读器主视图 + 右上展开「目录（3）· 书签（0）」浮层 |
| `novel_reader_light.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_light.png` | `2560×1600` | RGBA | 513,264 B | 切换 `light` 主题态 + 右上展开「搜索正文」浮层（正文画布与面板容器仍为暗色） |

### 2.2 Flutter 真实基线（`flutter_latest/ptilo/` 下全部 `*novel*`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 大小 | 画面内容 | 可比性 |
| --- | --- | --- | --- | ---: | --- | --- |
| `library-novels.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-novels.png` | `1920×1209` | RGBA | 200,114 B | 暗色 `ptiloSage`，含左轨，小说作品列表页（「推荐小说 / 热门标签」） | **NON-ISO**（非阅读器主视图 + 尺寸不同） |
| `shaft-longNovel.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-longNovel.png` | `1920×1209` | RGBA | 883,819 B | 暗色 `ptiloSage`，含左轨，长篇小说榜网格页 | **NON-ISO**（非阅读器主视图 + 尺寸不同） |
| `library-novels.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/library-novels.png` | `585×1209` | RGBA | 124,873 B | 移动端小说作品列表页 | **NON-ISO**（端型/视图/尺寸均不同） |
| `shaft-longNovel.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-longNovel.png` | `585×1209` | RGBA | 1,642,449 B | 移动端长篇小说榜 | **NON-ISO**（端型/视图/尺寸均不同） |

- **四联图输出路径**：无
- **MAE / Match(`<=12`)**：不适用（未执行跨尺寸混比）

## 3. 人工实图核查与主要差异

1. **无同构 Flutter 基线且尺寸不一致**：桌面与移动端均缺 `NovelReaderView` 打开正文后的实机截图，仅存在列表页与榜单页（`1920×1209` / `585×1209`），与 NSH `2560×1600` 无法像素对齐。
2. **亮色主题未穿透正文画布与浮层容器（已复核）**：`novel_reader_light.png` 中仅返回按钮、底部工具栏图标按钮、进度药丸与搜索输入框变为浅色；阅读器背景画布、正文文字、左上标题药丸与右上「搜索正文」浮层容器仍为深色。
3. **正文插图标签裸文本泄露（已复核）**：暗色与亮色两张图中均将 `[uploadedimage:img_station_01]` 直接渲染为纯文本，未解析为占位插图卡片或图片组件。
4. **右上浮层遮挡正文行尾（已复核）**：暗色图「目录（3）· 书签（0）」浮层遮挡第一段末尾文字；亮色图「搜索正文」浮层遮挡多行正文右侧文字。
5. **交互态/移动端覆盖缺口**：当前 harness（`NovelReaderShellRealParity.test.tsx`）仅覆盖 `1280×800@2x` 桌面展开浮层态，缺少移动端视口测试与纯净默认阅读态截图。

## 4. Harness 约束核查

- `group_novel_reader_shell_real/nsh.json` 复用零依赖 `resolve.alias` shim：`venire-ptilo-native`、`venire-state-nshm`、`venire-reader`、`nsh-m3`、`nsh-m3/icons/rounded`，无外部 `dependencies` 冲突。

## 5. 剩余阻塞与宿主机可执行步骤

1. 在真实 Ptilo 桌面端与移动端补采 `NovelReaderView` 正文阅读器暗色/亮色基线（固定尺寸，例如桌面统一 `1920×1209` 或 `2560×1600`，移动统一 `585×1209`）放入 `flutter_latest/ptilo/{desktop,mobile}/`。
2. 在非沙盒宿主机（或恢复 Zeron IPC 监听后）按匹配尺寸重跑 `NovelReaderShellRealParity.test.tsx` 采集 NSH 同构原图（并补充移动端视口用例）。
3. 同尺寸、同主题、同状态原图就绪后再执行 `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成四联图并回报 `MAE` / `Match(<=12)`。
4. 在源码认领任务中修复上述 3 项已确认 UI 缺陷（`light` 主题穿透、`[uploadedimage:...]` 裸文本、浮层遮挡正文）。
