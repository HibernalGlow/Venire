# [V29-R238D-HEL-NSH-9] Group E (`library` & `me`) 交互透传与实机四联图验收交接

- **任务标记**：`V29-R238D-HEL-NSH-9`
- **关联任务卡**：`NSH-9`（`ordinal: 9000`，`backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md`）
- **状态**：**`PARTIAL` / `In Progress`**（未达 `VERIFIED` 门槛，详见阻塞项）
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **共享热点文件**：**未改动**（未碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）

## 1. 本轮核对与代码变更

### 核对范围
- `nsh/packages/venire-ui/src/components/me/`（24 文件，含 `PtiloMeWidgetShell.tsx`、`PtiloMeAccountHeader.tsx`、`ptilo_me_account_header.tsx`、`ptilo_me_page.tsx`、`ptilo_me_downloads_widget.tsx`）
- `nsh/packages/venire-ui/src/components/library/PtiloLibraryAdapter.tsx`（698 行，4 个适配器均已齐备）
- `nsh/migration/ptilo_ast/lanes/E/`（`nsh.json`、`HANDOFF.md`、`LaneE.test.tsx`、`LibraryAdapters.test.tsx`、`BaselineAudit.test.tsx`、`capture.sh`、`capture_runner.tsx`）
- Flutter 实机基线：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/tab-me.png`（2026-12-27 18:18，桌面 `1920x1209` / 移动 `585x1209`）

### 实际修改（仅 E 组独立组件）
- `nsh/packages/venire-ui/src/components/me/ptilo_me_page.tsx`（**262 行**，`<= 1000` 行）：
  1. `PtiloMePageProps` 补齐登录态透传：`displayName?: () => string`、`authenticated?: () => boolean`、`accountSubtitle?: () => string`，透传至 `Tree__MeCompactAccountHeader_build`。
  2. `PtiloMePageProps` 补齐交互回调透传：`onOpenDownloads?: () => void`、`onOpenSlot?: (slot: string) => void`。
  3. `Tree__PtiloMePageState__buildWidgetForSlot` 为 `downloads` 槽位透传 `activeCount` 与 `onOpenDownloads ?? onOpenHistory`，为自定义槽位透传 `onOpenSlot(slot)`。
  4. `下载中心` 快捷入口改接 `props.onOpenDownloads ?? props.onOpenHistory`。

## 2. 执行命令、退出码与阻塞记录

| 命令 | 退出码 | 结果 / 具体错误 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，但 **`IPC: not listening on 127.0.0.1:27654`**（当前会话无法经 Zeron IPC/MCP 派发非沙箱命令） |
| `cd nsh/migration/ptilo_ast/lanes/E && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LaneE.test.tsx LibraryAdapters.test.tsx BaselineAudit.test.tsx` | `1` | `0 passed, 6 failed`：`[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`（`lanes/E/nsh.json` 尚未声明 `"dependencies": { "nsh-m3": "0.3.3" }`） |
| `cd nsh/workbench && CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline MeShowcase.test.tsx MeStripParityShowcase.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（沙箱访问 `/Users/glow/.cargo/bin/` 返回 `Operation not permitted`） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `2` | 沙箱无外网 DNS：`Failed to fetch: https://pypi.org/simple/pillow/` |
| `python3 nsh/migration/tools/compare_parity.py ...`（托管 Pillow） | `0` | 成功产出桌面与移动端四联对比图（见第 3 节） |

## 3. 四联对比图与像素指标（对照 `flutter_latest/ptilo/{desktop,mobile}/tab-me.png`）

> 注：因沙箱无法跑 `nsh test --target macos` 新采截图，本轮四联图使用现有最新 NSH 截图（桌面 `2026-12-28 19:23`、移动 `2026-12-27 18:35`）生成基线对照。

| 平台 | Flutter 原图 | NSH 原图 | 四联图输出路径 | MAE | Match(<=12) | 主要差异 |
| --- | --- | --- | --- | --- | --- | --- |
| Desktop | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png` (`1920x1209`) | `nsh/migration/screenshots/nsh_latest/ptilo_me_desktop_dark.png` | `nsh/migration/screenshots/nsh_latest/nsh9_v29_r238d/parity_desktop_me_dark.png` | `29.87` | `56.7%` | 1) Flutter 为含左侧导航栏的整窗截图，NSH 为内容区；2) 实图封面 vs 渐变占位卡；3) 账号名/头像/主题容器色差异（示例夹具 vs 实机账号）；4) **Flutter 实机存在 `BOTTOM OVERFLOWED BY 8.0 PIXELS` 溢出黄黑条与英文 `"Follow system"`，NSH 已修复且统一为 `"跟随系统"`** |
| Mobile | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png` (`585x1209`) | `nsh/migration/screenshots/nsh_latest/ptilo_me_mobile_dark.png` | `nsh/migration/screenshots/nsh_latest/nsh9_v29_r238d/parity_mobile_me_dark.png` | `34.57` | `54.2%` | 1) 纵向偏移约 `~20px` 导致账号头/快捷入口/工作台标题逐行错位；2) 实图封面 vs 渐变占位；3) 底部 Dock 图标与位置轻微差异；4) 示例账号 vs 实机账号 |

## 4. 剩余步骤（待可访问 Cargo / Zeron IPC 的终端补齐后才可标 `VERIFIED`）

1. 在允许 `nsh-m3` 依赖或联网拉取的环境下为 `nsh/migration/ptilo_ast/lanes/E/nsh.json` 补齐 `"dependencies": { "nsh-m3": "0.3.3" }`（或改在 `nsh/workbench` 统一运行），复跑 `LaneE.test.tsx`、`LibraryAdapters.test.tsx`、`BaselineAudit.test.tsx`。
2. 在可访问 `/Users/glow/.cargo/bin/`（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）的终端复跑：
   - `MeShowcase.test.tsx`、`MeStripParityShowcase.test.tsx`
   - 采集桌面/移动端最新无头截图（含同尺寸同主题同状态同时间对齐），复跑 `compare_parity.py` 达成 `Match(<=12) >= 95%`。
3. 排查并修复移动端 `Me` 页面顶部纵向偏移（约 `~20px`）与桌面端容器配色对齐。
