# Handoff: [V28-NSH16-KEMONO-R15] Kemono 独立 harness `nsh-m3@0.3.3` 核对、多状态用例补齐与阻塞报告

- **From**: `group-kemono`
- **To**: `coordinator`
- **Task**: `NSH-16`
- **Round**: `V28-NSH16-KEMONO-R15`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL` / `BLOCKED`（**未标 `VERIFIED`**，缺真实 Kemono Flutter 基线与无头 NSH 截图，无法产出 `compare_parity.py` 四联图及 `Match(<=12px) >= 95%`）

## 1. 修改与新增文件（严格在写域内，未 git commit）
- 修改：`nsh/migration/screenshots/group_kemono/KemonoM3SiteHome.tsx`
  - 为顶栏分段 Tab 与操作按钮补齐确定性 `testID`：`site-tab-${tab.id}`、`site-search-btn`、`site-date-btn`、`site-layout-btn`
  - 核实 `ThemeProviderProps`（`.nsh/types/nsh-m3.d.ts:1825`）无 `appearance` prop，避免编造无效属性
- 修改：`nsh/migration/screenshots/group_kemono/KemonoM3Parity.test.tsx`
  - 扩充为 **2 个测试套 / 6 张目标截图**（桌面 `960×604` + 移动 `293×604`）：
    - Desktop dark `latest` → `nsh/kemono_m3_desktop_dark_latest.png`
    - Desktop dark `day` 榜单 + 日期筛选胶囊（`2026-12-27`）→ `nsh/kemono_m3_desktop_dark_day_date.png`
    - Desktop 布局切换（`masonry` ↔ `stream`）+ light surface → `nsh/kemono_m3_desktop_light_latest.png`
    - Mobile compact dark `latest` → `nsh/kemono_m3_mobile_dark_latest.png`
    - Mobile compact dark `day` → `nsh/kemono_m3_mobile_dark_day.png`
    - Mobile compact light surface → `nsh/kemono_m3_mobile_light_latest.png`
- 更新任务卡：`backlog/tasks/nsh-16 - 多站点适配-Kemono-UI-适配与基准截图验收.md`
- 新增只追加 handoff：`nsh/migration/handoffs/20261228-2300_group-kemono-to-coordinator_nsh16-kemono-r15.md`
- 未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. `nsh-m3@0.3.3` 组件覆盖核对（`KemonoM3SiteHome.tsx`）
已全部使用 `nsh-m3@0.3.3` 原语：
- `ThemeProvider`（`seed="#C05621"`、`scheme="expressive"`）
- `NavigationRail` + `NavigationRailItem`（桌面左侧窄轨）
- `AppBar`（`variant="small"`）+ `Badge`（`inline`）
- `ButtonGroup`（`variant="connected"`, `size="extraSmall"`）+ `ButtonGroupItem`
- `Button`（`tonal` / `filled` / `outlined`）
- `Chip`（`variant="input"`, `selected`, `closeable`）
- `NavigationBar`（`layout="horizontal"`）+ `NavigationBarItem`（移动底部 Dock）

## 3. 命令、退出码与环境核实
| 命令 / 检查 | 退出码 | 实测结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，**`IPC: not listening on 127.0.0.1:27654`** |
| `ls nsh/migration/tools/compare_parity.py` | `0` | 脚本就绪（2,589 bytes） |
| `ls nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}` | `0`（含 `\|\| true`） | 目录不存在（缺真实 Flutter 基线截图） |
| `ls nsh/migration/screenshots/group_kemono/nsh` | `0` | 空目录（尚无已落盘 NSH 截图） |
| `nsh check --offline` / `nsh build --offline`（沙箱 `$HOME`） | `CHECK_EXIT=1` / `BUILD_EXIT=1` | `error: no matching package named nsh-core found`（沙箱 `$HOME` 指向 `/Users/glow/.gemini/users/user1/.nsh/builds/...`） |
| `HOME=/Users/glow nsh check --offline` / `nsh build --offline` | `CHECK_EXIT=1` / `BUILD_EXIT=1` | `error File exists (os error 17)` |

## 4. `compare_parity.py` 就绪命令（待宿主补齐基线与截图后执行）
```bash
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/kemono/desktop/<baseline>.png \
  nsh/migration/screenshots/group_kemono/nsh/kemono_m3_desktop_dark_latest.png \
  nsh/migration/screenshots/group_kemono/parity_desktop_dark_latest.png \
  "Kemono Desktop Dark Latest"
```

## 5. 剩余阻塞与下一步
1. 宿主恢复 Zeron IPC 或在非沙箱终端执行 `cd nsh/migration/screenshots/group_kemono && nsh check --offline && nsh test --offline --target macos --headless` 采集 6 张截图。
2. 采集真实 Kemono Flutter 桌面（`1920×1209`）与移动（`585×1209`）基准截图落盘至 `nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/`。
3. 运行 `compare_parity.py` 生成四联对比图并核验 `Match(<=12px) >= 95%` 后再评估是否标 `VERIFIED`。
