# V29-R215D-HEL-PARITY-DANBOORU — Danbooru 多站点 4-Panel 真实对照回执

- **任务**：`V29-R215D-HEL-PARITY-DANBOORU`
- **截图组目录**：`nsh/migration/screenshots/group_multisite_danbooru_real/`（已核实 `nsh/migration/screenshots/` 下唯一 Danbooru 对应截图组）
- **关联任务卡**：`NSH-18`（`backlog/tasks/nsh-18 - 多站点适配-Danbooru-UI-适配与基准截图验收.md`，`status: In Progress`，`ordinal: 18000`，`dependencies: [NSH-13, NSH-14]`，`priority: high`）
- **时间**：`2026-12-30`
- **状态**：**PARTIAL / BLOCKED（不标 `VERIFIED`）**
  1. **缺真实 Flutter Danbooru 基线截图**：`nsh/migration/screenshots/flutter_latest/danbooru/` 不存在，`group_multisite_danbooru_real/flutter/` 与 `compare/` 均为空目录（0 个文件）。`flutter_latest/` 下仅存 `anime_pictures`、`realbooru`、`rule34`、`safebooru`、`wallhaven`、`ptilo`，无 `danbooru`。严格遵循「严禁跨尺寸/跨站点混比」，**未调用 `compare_parity.py`，无四联图、无 `MAE` / `Match(<=12)`**。
  2. **沙盒阻断本轮 macOS Host 重采**：在 `glow-air` 当前环境运行 `nsh test --target macos --offline DanbooruRealParity.test.tsx`，默认沙盒报 `cannot start a dev server: Operation not permitted (os error 1)`；开启本地端口访问后超时 60s 失败，`nsh-macos-host` 无法连接 `com.apple.hiservices-xpcservice`。Zeron CLI 引擎运行中但 IPC `127.0.0.1:27654` 未监听。
- **改动边界**：仅新增本回执 `nsh/migration/handoffs/20261230-r215d_hel-parity-danbooru.md`；未修改源码、截图组现有文件、`backlog/`、`vendor/`、`nsh/theme.json` 或 `ledger/`，未执行 `git add` 或提交。

## 1. 命令与退出码记录

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `python3`（PIL 读取 `group_multisite_danbooru_real/nsh/*.png` 精确尺寸、模式与字节大小） | `0` | 见第 2.1 节 |
| 3 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DanbooruRealParity.test.tsx`（沙盒默认） | `1` | `open("./DanbooruRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（耗时 `555ms`，`0 passed, 1 failed`） |
| 4 | 同上（`RequiresNetworkAccess: true`） | `1` | `open("./DanbooruRealParity.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice.`（耗时 `1m 0s`，`0 passed, 1 failed`） |

> **未执行 `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py`**：因 `flutter_latest/danbooru/` 与 `group_multisite_danbooru_real/flutter/` 均无 Flutter Danbooru 原图，严禁跨站点或跨尺寸混比。

## 2. 精确尺寸与原图路径

### 2.1 NSH 现有截图（`group_multisite_danbooru_real/nsh/`）

| 文件名 | 绝对路径 | 像素尺寸 | 模式 | 大小 | 修改日期 | 画面内容 |
| --- | --- | --- | --- | ---: | --- | --- |
| `danbooru_desktop_dark_latest.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_danbooru_real/nsh/danbooru_desktop_dark_latest.png` | `1920×1208` | RGBA | 475,246 B | `2026-12-27` | 桌面暗色「最新」Tab（4 列卡片） |
| `danbooru_desktop_dark_day_dated.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_danbooru_real/nsh/danbooru_desktop_dark_day_dated.png` | `1920×1208` | RGBA | 491,701 B | `2026-12-27` | 桌面暗色「日榜」Tab + `2026-12-27 ×` 日期筛选 |
| `danbooru_desktop_light_day.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_danbooru_real/nsh/danbooru_desktop_light_day.png` | `1920×1208` | RGBA | 485,300 B | `2026-12-27` | 桌面亮色「日榜」Tab（`#1`–`#4` 排行徽章） |
| `danbooru_mobile_dark_latest.png` | `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_danbooru_real/nsh/danbooru_mobile_dark_latest.png` | `780×1548` | RGBA | 378,237 B | `2026-12-27` | 移动暗色「最新」Tab（2 列网格 + 底部 Dock） |

### 2.2 Flutter 基线核查

- `nsh/migration/screenshots/flutter_latest/danbooru/`：**不存在**
- `nsh/migration/screenshots/group_multisite_danbooru_real/flutter/`：**空目录（0 文件）**
- `nsh/migration/screenshots/group_multisite_danbooru_real/compare/`：**空目录（0 文件）**
- **四联图输出路径**：无
- **MAE / Match(`<=12`)**：不适用（无 Flutter 同构基线，未运行 `compare_parity.py`）

## 3. 人工实图核查与 Top 5 差异/缺口

1. **缺失真实 Flutter Danbooru 基线与尺寸口径差**：仓库无 `flutter_latest/danbooru/{desktop,mobile}/` 实机基线；按 `NSH-18` 约定桌面基线为 `1920×1209`、移动端为 `585×1209`，而现有 NSH 截图为桌面 `1920×1208`（差 1px）与移动 `780×1548`（宽高与比例均不一致）。
2. **既有 NSH 截图已过期（早于 `nsh-m3@0.3.3` 升级）**：4 张 `nsh/*.png` 生成于 `2026-12-27`，而 `DanbooruRealParity.tsx` / `DanbooruRealParity.test.tsx` 与 `PtiloSiteHomeView.tsx` 已在 `2026-12-28` 升级（补齐 `ALL`/`G`/`S`/`Q`/`E` 评级筛选栏、分页条、Energy 模式、空态/错误态）；旧截图未包含这些控件，且样本 `db-1003`（`raiden_shogun`）在源码中为 `ratingBadge: "Q"`，旧截图仍显示 `S`。
3. **封面素材为低分占位渐变图**：4 张卡片使用 `assets/cover_{main,a,b,c}.png` 渐变圆与山丘占位图，存在明显色带与锯齿像素块，无法与真实 Flutter 作品图做像素级对齐。
4. **标题省略截断较明显**：桌面端与移动端 `character · copyright` 标题均出现较短截断（如 `frieren, fern · souso...`、`hatsune miku · voca...`、`raiden shogun · gen...`），移动端作者名也出现截断（`mika_pi...`）。
5. **移动端 Dock 仅显示 2 项**：`danbooru_mobile_dark_latest.png` 底部仅见「首页」「我的」，与桌面左轨「首页」「搜索」「我的」「设置」4 项差异较大（需与真实 Flutter Danbooru 实机基线及 `~/.freya/` `siteDockLayouts.danbooru` 核对）。

## 4. Harness 约束核查

- `group_multisite_danbooru_real/nsh.json` 使用零依赖 `resolve.alias` shim：`venire-ptilo-native`、`nsh-m3`、`nsh-m3/icons/rounded`，无外部 `dependencies` 冲突。

## 5. 剩余阻塞与宿主机可执行步骤

1. 在真实 Ptilo 桌面端与移动端切换至 Danbooru 站点，补采真实基线截图至 `nsh/migration/screenshots/flutter_latest/danbooru/{desktop,mobile}/`（固定尺寸：桌面 `1920×1209`、移动 `585×1209`，记录精确文件名与分辨率）。
2. 在非沙盒宿主机（或恢复 Zeron IPC 监听后）按匹配尺寸重跑 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DanbooruRealParity.test.tsx`，刷新 4 张 `nsh/*.png`（并对齐移动端逻辑宽高以匹配 `585×1209`）。
3. 桌面/移动同尺寸、同主题、同状态原图就绪后，执行：
   `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"`
   产出 4-Panel 并回报 `MAE`、`Match(<=12)` 与 Top 5 差异，再评估 `NSH-18` AC #1 / #4 验收。
