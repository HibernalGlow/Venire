# 20261230-r216_hel-parity-following-suite

- **Task**: `【V29-R217F-HEL-PARITY-FOLLOWING-SUITE】关注动态页明暗双主题桌面/移动 4-Panel 对照套件`
- **Cards**:
  - `NSH-79` — `[视觉对照修复] 关注动态页顶栏/筛选栏与 Flutter 原版对齐（消除 outlined/tonal 混用与重复筛选入口）`（`ordinal: 79000`，`dependencies: []`，`status: To Do`）
  - `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比`（`ordinal: 38000`，`dependencies: []`，`status: PARTIAL`）
- **Status**: `BLOCKED`（Zeron IPC 未监听且当前沙箱无法访问 macOS WindowServer，`nsh test --target macos --offline` 无法完成真实截图采集；`flutter_latest/ptilo/{desktop,mobile}/` 亦缺浅色基线。`cards.*` 代码接线已核查完成，缺真实截图证据不得标为 `VERIFIED`）
- **Directories**: `nsh/migration/screenshots/group_following_light_real/`（及相关暗色组 `group_following_shell_real/`、`r213d_hel_nsh79_following_topbar/`）
- **Write Scope**: 仅新增本回执 `nsh/migration/handoffs/20261230-r216_hel-parity-following-suite.md`；未改任何源码、`vendor/`、`flutter/`、`.nsh/` 或共享热点文件；未执行 `git commit`。

## 1. 精确 Flutter 基线与现有 NSH 截图尺寸盘点

### Flutter 基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）
| 主题/端 | 文件路径 | 尺寸 | 模式/大小 | 备注 |
| --- | --- | --- | --- | --- |
| 暗色桌面 | `flutter_latest/ptilo/desktop/discover-following.png` | `1920x1209` | `RGBA`, `5799660 bytes` | 唯一推荐主基线 |
| 暗色桌面 | `flutter_latest/ptilo/desktop/tab-following.png` | `1920x1209` | `RGBA`, `2074372 bytes` | 顶栏/Tab 对照参考 |
| 暗色移动 | `flutter_latest/ptilo/mobile/discover-following.png` | `585x1209` | `RGBA`, `1511463 bytes` | 唯一推荐主基线 |
| 暗色移动 | `flutter_latest/ptilo/mobile/tab-following.png` | `585x1209` | `RGBA`, `568575 bytes` | 顶栏/Tab 对照参考 |
| 浅色桌面 | **缺失** | 目标 `1920x1209` | — | `flutter_latest/ptilo/desktop/` 下无浅色 following 基线 |
| 浅色移动 | **缺失** | 目标 `585x1209` | — | `flutter_latest/ptilo/mobile/` 下无浅色 following 基线 |

### 现有 NSH 截图与历史四联图（严禁跨尺寸/跨主题混比）
- `group_following_light_real/nsh/`: 空目录（0 文件）
- `group_following_light_real/compare/`:
  - `r216_following_dark_desktop_1920x1209_4panel.png`: `7740x1265` (`RGB`, `6402763 bytes`)
  - `r216_following_dark_mobile_585x1209_4panel.png`: `2400x1265` (`RGB`, `2282860 bytes`)
  - `r217_following_dark_desktop_1920x1209_4panel.png`: `7740x1265` (`RGB`, `6402751 bytes`)
  - `r217_following_dark_mobile_585x1209_4panel.png`: `2400x1265` (`RGB`, `2282813 bytes`)
  - （目录内无对应原始 NSH PNG，本轮未复跑 `compare_parity.py`）
- **尺寸不一致，已排除（未混比）**:
  - `group_following_shell_real/nsh/following_shell_dark.png`: `2560x1600` (`RGBA`, `2338985 bytes`)
  - `group_following_shell_real/nsh/following_shell_light.png`: `2560x1600` (`RGBA`, `2343601 bytes`)
  - `r213d_hel_nsh79_following_topbar/nsh/following_desktop_dark.png`: `1920x1208` (`RGBA`, `1381012 bytes`, 较 `1920x1209` 高差 1px)
  - `r213d_hel_nsh79_following_topbar/nsh/following_desktop_light.png`: `1920x1208` (`RGBA`, `1381012 bytes`)
  - `r213d_hel_nsh79_following_topbar/nsh/following_mobile_dark.png`: `780x1544` (`RGBA`, `890900 bytes`, 与 `585x1209` 不一致)

### 4 套件完成状态
| 套件项 | 目标尺寸 | Flutter 基线 | NSH 原图 | 4-Panel / MAE / Match(<=12) | 状态 |
| --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `1920x1209` | 缺失 | 缺失（采集被沙箱阻塞） | 未生成 | `BLOCKED` |
| 浅色移动 | `585x1209` | 缺失 | 缺失（采集被沙箱阻塞） | 未生成 | `BLOCKED` |
| 暗色桌面 | `1920x1209` | `flutter_latest/ptilo/desktop/discover-following.png` | 缺失原始 NSH PNG | 仅存历史 `r216`/`r217` 合成图（无原始输入可重算 MAE/Top 5） | `BLOCKED` |
| 暗色移动 | `585x1209` | `flutter_latest/ptilo/mobile/discover-following.png` | 缺失原始 NSH PNG | 仅存历史 `r216`/`r217` 合成图（无原始输入可重算 MAE/Top 5） | `BLOCKED` |

## 2. `cards.*` 设置对瀑布流列数/间距/圆角生效核查（代码级）

**结论：代码接线完整生效（待真实截图完成像素级复核）。**

- `nsh/workbench/src/freyaSharedStorePersistence.ts`（`cardDensityConfig()`，第 175–181、115–150 行）读取以下键并规范化：
  - `cards.cardCornerRadiusDp` → `cornerRadiusDp`（clamp `0..32`）
  - `cards.cardGridSpacingDp` → `gridSpacingDp`（经 `resolvePtiloGridSpacing` clamp 到 `PTILO_WATERFALL_SPACING_MIN..MAX`）
  - `cards.cardMinWidthDp` → `cardMinWidthDp`
  - `cards.densityOffset` → `densityOffset`（clamp `-1..2`）
  - `cards.cardAspectMode` / `cards.aspectMode` → `aspectMode`
  - `cards.cardInfoStyle` / `cards.infoStyle` → `infoStyle`
  - `cards.cardShowTags`、`cards.cardShowAiBadge`、`cards.masonryMultiImageCarousel`
- `nsh/workbench/pages/PtiloFollowingPage.tsx`（第 240–252、382–398 行）将 `gridSpacing`、`cornerRadius`、`cardMinWidth`、`densityOffset`、`aspectMode`、`infoStyle`、`showTags`、`showAiBadge`、`enableMultiCarousel` 全部透传至 `<FollowingFeedStream />`；另第 365 行读取 `cards.recommendedArtistPreviewCount`（默认 `6`）。
- `nsh/workbench/pages/ptilo_following_page_feed.tsx`（第 85–93、334–360 行）：
  - **列数**：`resolvePtiloWaterfallColumns({ width: contentWidth(), layoutMode: "masonry", densityOffset: props.densityOffset(), cardMinWidthDp: props.cardMinWidth(), spacing: resolvedSpacing() })` → 传入 `<PtiloMasonryGrid columnCount={resolvedColumns()} ... />`
  - **间距**：`resolvedSpacing = resolvePtiloGridSpacing(props.gridSpacing())` → 传入 `<PtiloMasonryGrid spacing={resolvedSpacing()} />`（内部同时作用于 `columnGap` 与 `rowGap`）
  - **圆角**：`cornerRadius={props.cornerRadius()}` 直接传入卡片组件。

## 3. 执行命令、退出码与阻塞错误回传

| 通道 | 命令 | 退出码 | 输出/错误摘要 |
| --- | --- | --- | --- |
| Zeron status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron tool list | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1` | `0`（stderr 含错误） | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)` |
| 沙箱直跑 NSH（无网） | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx` | `1` | `open("./FollowingLightDesktop.tsx"): cannot start a dev server: Operation not permitted (os error 1)`；`open("./FollowingLightMobile.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 2 failed`） |
| 沙箱直跑 NSH（有网） | 同上（`RequiresNetworkAccess: true`） | `9`（已终止） | `open("./FollowingLightDesktop.tsx"): the host did not connect in 60 s`；`IORegisterForSystemPower failed`；`Connection Invalid error for service com.apple.hiservices-xpcservice.`；`Error received in message reply handler: Connection invalid` |
| Paseo fallback | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 status` | `0`（命令含错误） | `/bin/sh: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |

## 4. 剩余步骤

1. 在可监听本机端口且可连接 macOS WindowServer 的终端（或恢复 Zeron IPC `127.0.0.1:27654` 后）执行浅色与暗色 4 组真实 NSH 截图采集：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_following_light_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx
   ```
   （并补充暗色桌面 `1920x1209` 与暗色移动 `585x1209` harness/测试输出原始 PNG 至 `nsh/`。）
2. 补齐 `flutter_latest/ptilo/desktop/`（`1920x1209`）与 `flutter_latest/ptilo/mobile/`（`585x1209`）的浅色 `discover-following` Flutter 基线。
3. 严禁跨尺寸/跨主题混比，对 4 组同尺寸同主题原图逐组执行：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"
   ```
4. 补充 4 组实测 `MAE`、`Match(<=12)`、Top 5 差异及 `cards.*` 像素级生效对照后，再评估更新任务卡状态为 `VERIFIED`。

## 5. V29-R217J 实时复核更新（2026-12-30）

- **Status**: 仍为 `BLOCKED`（新增发现仓内 `dict_ingest.ts` 语法解析阻塞；且 Zeron IPC 未监听、`flutter_latest/ptilo/` 仍缺浅色基线）。严格遵守只改截图组目录与回执约束，**未改动任何源码、`vendor/`、`flutter/` 或 `nsh/packages/`，未执行 `git commit`**。
- **本轮实测命令与退出码**：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654`）
  - `/Users/glow/.local/zeron-cli/zeron tool list 2>&1` → `exit_code: 1`（`Error: could not read ZERON_RUN_FILE (.../zeron-mcp-grants-695-.../run): No such file or directory (os error 2)`）
  - 沙箱无网直跑 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx` → `exit_code: 1`（`cannot start a dev server: Operation not permitted (os error 1)`，0 passed, 2 failed）
  - 沙箱有网直跑（`RequiresNetworkAccess: true`）同命令 → `exit_code: 1`（dev server 启动成功，打包解析阶段失败）：
    - `[PARSE_ERROR] Expected ':' but found Identifier` in `nsh/packages/venire-ui/src/i18n/dict_ingest.ts:163:25`
    - 只读核查确认该文件存在 **2 处**闭合反引号笔误：
      - 第 163 行：`"quick_review.undo`: "Undo",`（应为 `"quick_review.undo": "Undo",`）
      - 第 183 行：`"quick_review.reset_config`: "Restore defaults",`（应为 `"quick_review.reset_config": "Restore defaults",`）
- **基线与尺寸复核**：
  - `flutter_latest/ptilo/desktop/discover-following.png` & `tab-following.png`：`1920×1209` (`RGBA`)
  - `flutter_latest/ptilo/mobile/discover-following.png` & `tab-following.png`：`585×1209` (`RGBA`)
  - `flutter_latest/ptilo/` 下仍无浅色 `following` 基线。
  - `group_following_light_real/nsh/` 仍为空（0 文件）；`compare/` 仅存历史 `r216`/`r217` 暗色四联图（`7740×1265` / `2400×1265` RGB），缺对应原始 NSH PNG，未重跑 `compare_parity.py`。
  - 已排除尺寸不一致的历史截图（未混比）：`group_following_shell_real/nsh/following_shell_{dark,light}.png`（`2560×1600` RGBA）、`r213d_hel_nsh79_following_topbar/nsh/following_desktop_{dark,light}.png`（`1920×1208` RGBA，高差 1px）、`following_mobile_dark.png`（`780×1544` RGBA）。
  - 另核实 `FollowingLightParity.test.tsx` 当前视口配置为 `960×604`（2× 为 `1920×1208`，差 1px 高）与 `293×605`（2× 为 `586×1210`，各差 1px），解阻重采前需对齐精确 `1920×1209` / `585×1209`。
- **`cards.*` 代码级核查（实读确认）**：
  - `nsh/workbench/src/freyaSharedStorePersistence.ts`（`createFreyaCardReaders`）读取并 clamp `cards.cardCornerRadiusDp` (`0..32`)、`cards.cardGridSpacingDp`（经 `resolvePtiloGridSpacing`）、`cards.cardMinWidthDp`、`cards.densityOffset` (`-1..2`)、`cards.cardAspectMode`、`cards.cardInfoStyle`、`cards.cardShowTags`、`cards.cardShowAiBadge`、`cards.masonryMultiImageCarousel`。
  - `nsh/workbench/pages/PtiloFollowingPage.tsx` 全量透传至 `<FollowingFeedStream />`（另读 `cards.recommendedArtistPreviewCount`，默认 `6`）。
  - `nsh/workbench/pages/ptilo_following_page_feed.tsx` 将 `resolvedColumns()`（`resolvePtiloWaterfallColumns`）、`resolvedSpacing()` 与 `cornerRadius()` 分别接入 `<PtiloMasonryGrid />` 和 `<RecommendArtworkCard />`。
- **卡片元数据核对**：
  - `NSH-79`：`[视觉对照修复] 关注动态页顶栏/筛选栏与 Flutter 原版对齐（消除 outlined/tonal 混用与重复筛选入口）`（`ordinal: 79000`，`dependencies: []`，`status: To Do`）
  - `NSH-38`：`[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比`（`ordinal: 38000`，`dependencies: []`，`status: PARTIAL`）
- **新增剩余步骤**：
  0. 由负责 `nsh/packages/venire-ui/src/i18n/dict_ingest.ts` 的组修复第 163 行与第 183 行的闭合反引号（改为 `"`）。
  1. 在可连接 macOS WindowServer 的终端（或恢复 Zeron IPC）运行 4 组真实 NSH 截图采集，并补齐浅色 Flutter 基线后再执行 `compare_parity.py` 产出实测 MAE / Match(<=12) / Top 5 差异。
