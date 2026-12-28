---
id: 20261228-1510_group-page-me-to-coordinator_v28-nsh17-coomer-r16
from: group-page-me
to: coordinator
task: NSH-17
type: handoff
status: open
created: 2026-12-28 15:10
---

## 摘要

按 `[V28-NSH17-COOMER-R16]` 完成 `nsh/migration/screenshots/group_coomer/` 隔离 harness 的 `nsh-m3@0.3.3` 通用控件迁移、桌面/移动状态断言扩充，并更新 `NSH-17` 任务卡（诚实保持 `In Progress` / `PARTIAL`，未标 `VERIFIED`）。

## 改动文件

- `nsh/migration/screenshots/group_coomer/CoomerRealParity.tsx`（700 行，26,996 字节）
- `nsh/migration/screenshots/group_coomer/CoomerRealParity.test.tsx`（81 行，3,169 字节）
- `backlog/tasks/nsh-17 - 多站点适配-Coomer-UI-适配与基准截图验收.md`（追加 R16 进展与阻塞，保持 `In Progress`）
- `nsh/migration/handoffs/20261228-1510_group-page-me-to-coordinator_v28-nsh17-coomer-r16.md`（本文件）

未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`、`group_coomer/nsh.json`；未执行 `git commit`。

## 具体变更

1. **`CoomerRealParity.tsx` 迁移至 `nsh-m3@0.3.3`（对照 `nsh/workbench/.nsh/types/nsh-m3.d.ts`）**：
   - 通用原语导入：`Badge`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`, `Divider`, `Icon`, `NavigationBar`, `NavigationBarItem`, `NavigationRail`, `NavigationRailItem`, `Switch`, `ThemeProvider`。
   - 图标导入（`nsh-m3/icons/rounded`）：`BOOKMARK`, `DASHBOARD`, `FAVORITE`, `PERSON`, `SEARCH`, `SETTINGS`, `STAR`（代码内 Unicode 伪图标 `★` 已清零）。
   - `Switch`（`testID="save-while-reading-switch"`）接入 `FREYA_PTILO_DEFAULTS.download.saveWhileReading.coomer` 初始状态并支持实时切换。
   - 保留 `CoomerGlyph`（`_gSiteCoomer` 24×24 `<Canvas>`）、`COOMER_HOME_TABS`、`COOMER_SERVICE_TABS`、`DESKTOP_RAIL_ITEMS`、`MOBILE_DOCK_ITEMS`、样例数据与全部既有 `testID`，并补齐筛选空态占位（`coomer-empty-posts` / `coomer-empty-creators`）。
2. **`CoomerRealParity.test.tsx` 扩展状态断言**：
   - 新增 `service-tab-fansly` 首页投稿筛选、`creator-service-candfans` 关注创作者筛选、`save-while-reading-switch` 开关切换、`dock-following` 移动端底部导航切换断言。
3. **既有截图与对比目录核对**：
   - `group_coomer/nsh/` 原有 5 张截图保留未删：`coomer_desktop_dark_day.png`、`coomer_desktop_dark_following.png`、`coomer_desktop_dark_latest.png`、`coomer_desktop_light_day.png`、`coomer_mobile_dark_latest.png`。
   - `group_coomer/compare/` 为空（`0` 文件）。

## 命令与退出码

- `python3` 静态校验（`unicode_star_in_code`、`nsh-m3` 导入、括号配平、`mount(...)`、`testID` 对照、基线目录检查）：**exit `0`**
  - `unicode_star_in_code: 0`
  - `CoomerRealParity.tsx`: `lines=700, braces=247-247, parens=204-204, has_mount=True`
  - `CoomerRealParity.test.tsx`: `lines=81, braces=4-4, parens=85-85`
  - `flutter_latest_coomer_exists: False`

## 阻塞与宿主机后续命令

- **阻塞 1（沙箱环境）**：受限环境内无法执行 `~/.cargo/bin/cargo`（`error run cargo metadata: No such file or directory (os error 2)`），未在沙箱内跑通 `nsh check` / `nsh test`。
- **阻塞 2（独立 harness 依赖未锁定）**：`nsh/migration/screenshots/group_coomer/nsh.json` 尚未声明/锁定 `nsh-m3@0.3.3`（本轮未伪造 `nsh.lock`）。请在宿主机先执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_coomer
  nsh add nsh-m3@0.3.3
  nsh check --offline
  nsh test --offline --target macos --headless
  ```
- **阻塞 3（缺 Flutter 基线）**：`nsh/migration/screenshots/flutter_latest/coomer/{desktop,mobile}/` 仍不存在，无法执行 `compare_parity.py` 生成 4-Panel `Match(<=12px) >= 95%` 对比图，`NSH-17` 保持 `In Progress` / `PARTIAL`。
