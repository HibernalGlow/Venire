# Handoff: [V28-NSH23-WALLHAVEN-R17] Wallhaven 独立 `nsh-m3@0.3.3` harness 建立、多状态用例与阻塞报告

- **From**: `group-wallhaven`
- **To**: `coordinator`
- **Task**: `NSH-23`
- **Round**: `V28-NSH23-WALLHAVEN-R17`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL` / `BLOCKED`（**未标 `VERIFIED`**，缺真实 Wallhaven Flutter 基线截图与无头 NSH 截图，无法产出 `compare_parity.py` 四联对比图及 `Match(<=12px) >= 95%`）

## 1. Flutter/Dart 真源盘点（`vendor/ptilo`）
- `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`（L318–L327）：
  - `id: 'wallhaven'`, `name: 'Wallhaven'`, `icon: 'WH'`, `subtitle: '高分辨率桌面壁纸'`
  - `providerId: 'wallhaven'`, `instanceId: 'booru.wallhaven'`, `accentColorArgb: 0xFF2B6CB0`, `archetype: PtiloSiteArchetype.booru`
- `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart`：0 命中
- `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：0 命中（尚无 `WALLHAVEN_SITE_PRESET`，本轮未改共享文件，仅在独立 harness 定义 `WALLHAVEN_M3_PRESET`）

## 2. 新增与修改文件（严格在写域内，未 git commit）
新建独立隔离 harness：`nsh/migration/screenshots/group_wallhaven/`
- `nsh.json`（锁定 `"nsh-m3": "0.3.3"`）
- `nsh.lock`（自 `group_kemono/nsh.lock` 复制，保持锁定一致）
- `tsconfig.json`、`.gitignore`、`App.tsx`
- `assets/cover_{main,a,b,c}.png`（自 `group_kemono/assets/` 复制本地占位图）
- `WallhavenM3SiteHome.tsx`：全面使用 `nsh-m3@0.3.3` 原语构建 Booru 壁纸原型页面：
  - `ThemeProvider`（`seed="#2B6CB0"`, `scheme="tonalSpot"`）
  - `NavigationRail` + `NavigationRailItem`（桌面左侧窄轨）
  - `AppBar`（`variant="small"`）+ `Badge`（`inline`, `"Booru"`）
  - `ButtonGroup`（`variant="connected"`, `size="extraSmall"`）+ `ButtonGroupItem`
  - `Button`（`SFW/全部`、`分辨率 4K`、`排序 榜单/浏览/收藏`、`布局 瀑布流/信息流`）
  - `Chip`（`≥ 4K`、`含 Sketchy` 可关闭筛选胶囊）
  - `NavigationBar`（`layout="horizontal"`）+ `NavigationBarItem`（移动底部 Dock）
- `WallhavenM3Parity.test.tsx`：**2 个测试套 / 6 张目标截图**（桌面 `960×604` + 移动 `293×604`）：
  - `nsh/wallhaven_m3_desktop_dark_latest.png`
  - `nsh/wallhaven_m3_desktop_dark_4k_day.png`
  - `nsh/wallhaven_m3_desktop_light_all.png`
  - `nsh/wallhaven_m3_mobile_dark_latest.png`
  - `nsh/wallhaven_m3_mobile_dark_day.png`
  - `nsh/wallhaven_m3_mobile_light_latest.png`

更新任务卡与 handoff：
- `backlog/tasks/nsh-23 - 多站点适配-Wallhaven-UI-适配与基准截图验收.md`
- `nsh/migration/handoffs/20261228-2323_group-wallhaven-to-coordinator_nsh23-wallhaven-r17.md`

未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 3. 命令、退出码与阻塞
| 命令 / 检查 | 退出码 | 实测结果 |
| --- | ---: | --- |
| Python 真源盘点（`ptilo_site_archetype.dart` 等） | `0` | 确认 `WALLHAVEN_M3_PRESET` 全部真源字段 |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，**`IPC: not listening on 127.0.0.1:27654`** |
| `ls nsh/migration/tools/compare_parity.py` | `0` | 脚本就绪（2,589 bytes） |
| `ls nsh/migration/screenshots/flutter_latest/wallhaven/{desktop,mobile}` | `0` | 两个目录均为空（缺真实 Wallhaven Flutter 基线截图） |
| `nsh check --offline` / `nsh build --offline`（沙箱 `$HOME`） | `CHECK_EXIT=1` / `BUILD_EXIT=1` | `error: no matching package named nsh-core found`（指向 `/Users/glow/.gemini/users/user1/.nsh/builds/...`） |

## 4. `compare_parity.py` 就绪命令（待宿主补齐基线与截图后执行）
```bash
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/wallhaven/desktop/<baseline>.png \
  nsh/migration/screenshots/group_wallhaven/nsh/wallhaven_m3_desktop_dark_latest.png \
  nsh/migration/screenshots/group_wallhaven/parity_desktop_dark_latest.png \
  "Wallhaven Desktop Dark Latest"
```

## 5. 剩余阻塞与下一步
1. 宿主恢复 Zeron IPC 或在非沙箱终端执行 `cd nsh/migration/screenshots/group_wallhaven && nsh check --offline && nsh build --offline && nsh test --offline --target macos --headless` 采集 6 张 NSH 截图。
2. 采集真实 Wallhaven Flutter 桌面（`1920×1209`）与移动（`585×1209`）基准截图落盘至 `nsh/migration/screenshots/flutter_latest/wallhaven/{desktop,mobile}/`。
3. 运行 `compare_parity.py` 生成四联对比图并确认 `Match(<=12px) >= 95%` 后再评估是否标 `VERIFIED`。
4. 待 `coordinator` 统一合入 `WALLHAVEN_SITE_PRESET` 至共享 `site_archetype_config.ts`。
