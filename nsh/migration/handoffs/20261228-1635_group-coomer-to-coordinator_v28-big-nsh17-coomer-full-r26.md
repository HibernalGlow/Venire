# Handoff: V28-BIG-NSH17-COOMER-FULL-R26 (`group-coomer` → `coordinator`)

- **Date**: 2026-12-28
- **Task**: `NSH-17` — `[多站点适配] Coomer UI 适配与 Flutter 基准截图验收`（`ordinal: 17000`, status: `In Progress` / `PARTIAL`）
- **Branch / Head**: `venire`（未执行 `git commit`）
- **Write Scope Compliance**: 仅修改 `nsh/migration/screenshots/group_coomer/{nsh.json,CoomerRealParity.tsx,CoomerRealParity.test.tsx}`、`backlog/tasks/nsh-17 - 多站点适配-Coomer-UI-适配与基准截图验收.md`，以及本新增 handoff 文件。未修改 `nsh/workbench/App.tsx`（注：`git status` 显示其由并行会话修改）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 1. Completed Upgrades (R26)

1. **依赖显式声明**：
   - `nsh/migration/screenshots/group_coomer/nsh.json` 新增 `"dependencies": { "nsh-m3": "0.3.3" }`。
2. **组件全量复用 `nsh-m3@0.3.3` 与语义主题透传**（`CoomerRealParity.tsx`，907 行）：
   - 接入 `VenireExpressiveThemeProvider` / `useVenireExpressiveTheme`（薄桥接 `nsh-m3` `ThemeProvider`，通过 `appearanceOverride` 支持暗/亮确定性切换），移除原有 `getPalette(dark)` 硬编码色板和 `<ThemeProvider seed="#E07A3A" colors={...}>`。
   - 复用 `nsh-m3` 原语：`NavigationRail` / `NavigationRailItem`、`NavigationBar` / `NavigationBarItem`、`SearchBar`（`size="compact"`, `clearable`）、`ButtonGroup` / `ButtonGroupItem`、`Chip`（`variant="filter"`）、`Card`（`outlined`/`filled`）、`Badge`（`inline` 排名/媒体/来源徽标，`inverseSurface`/`inverseOnSurface` 替代 `rgba` 遮罩）、`Button`、`IconButton`、`Divider`、`Switch`、`Icon`（`nsh-m3/icons/rounded`）。
   - 补齐业务状态与交互闭环：
     - **筛选工具栏**：`SearchBar` 搜索 + `最新/日榜/周榜/月榜`（`ButtonGroup`）+ 来源 `全部/OnlyFans/Fansly/CandFans`（`Chip`）+ 媒体类型 `全部媒体/图集/视频/附件`（`Chip` + leading icon）。
     - **投稿卡片 & 分页**：扩充至 6 条示例投稿（`PAGE_SIZE = 4`），新增 `coomer-pagination` 分页栏（`page-prev` / `page-next` / `第 X / Y 页`）。
     - **创作者列表（`archiveFollowing`）**：支持来源与搜索筛选。
     - **空态**：`coomer-empty-posts` / `coomer-empty-creators`（`INBOX` 图标 + `reset-filters-btn`）。
     - **错误态**：`coomer-error-state`（`ERROR` 图标 + `retry-btn` 恢复重试）。
     - **无障碍**：为导航栏、底部栏、筛选芯片、分页按钮、卡片、封面/预览图、开关与测试控制补齐 `accessibilityLabel`（共 `23` 处）。
3. **Showcase 测试扩充**（`CoomerRealParity.test.tsx`，115 行）：
   - 覆盖桌面暗色、桌面亮色、紧凑移动端（`292.5×604.5` 逻辑）、排名排序与 `#1` 徽标、分页上下页、来源筛选、媒体筛选、空筛选态与重置、错误态与重试恢复（含 `coomer_desktop_dark_error.png`）、关注创作者视图筛选、`save-while-reading-switch` 状态切换及移动端 `dock-following` 切换。

## 2. Verification Evidence

### Static Audit (`group_coomer/CoomerRealParity.tsx`)
- 行数：`907` 行（`CoomerRealParity.test.tsx`: `115` 行），满足 `<= 1000` 行约束。
- 硬编码 hex（`#[0-9a-fA-F]{3,8}`）：`0`
- 硬编码 `rgba(`：代码 `0`（仅头部 JSDoc 注释提及 `1` 次）
- `numberOfLines`：代码 `0`（仅头部 JSDoc 注释提及 `1` 次）
- 内联 `<svg>`：代码 `0`（仅头部 JSDoc 注释提及 `1` 次）
- `accessibilityLabel`：`23`

### Build & Headless Test (`glow-air` Zeron CLI)
- `nsh build --offline`（`cd nsh/migration/screenshots/group_coomer`）：
  - **exit `0`**（`1789ms`）
  - 输出：`✓ Built the Rust crate nsh-m3 (1.1s)` / `✓ Built App.tsx into .nsh/out (65.9 KB js, 232.1 KB bytecode, 4 assets, 157ms)`
- `nsh test --offline --target macos --headless CoomerRealParity.test.tsx`：
  - 状态：**RUNNING（尚未结束，未获得 exitCode）**
  - 后台命令 ID：`cmd-ef122cdb1c2d@bfbf4bcc-56ab-4202-afb8-864f86446650`
  - 已耗时 `309s+`：前 `30s` 等待并行任务释放 `/Users/glow/.nsh/builds/a0fe2a7e5c007498/.describe.lock`，随后触发 `Building the development host for macOS…`（正在编译 `nsh_core`/`nsh_base`/`nsh_engine`/`wgpu_core`）。

## 3. Blockers & Remaining Steps (Why `PARTIAL`, not `VERIFIED`)

1. **缺失真实 Coomer Flutter 基线**：`nsh/migration/screenshots/flutter_latest/coomer/` 仍不存在，AC #1 / #4 无法执行 `compare_parity.py` 生成 4-Panel 对比图与 `MAE` / `Match(<=12)`。
2. **后台 headless 测试待收尾**：macOS dev host 编译完成后，需确认 `CoomerRealParity.test.tsx` 退出码 `0` 并目视验收新增截图（`nsh/coomer_desktop_dark_latest.png`、`nsh/coomer_desktop_dark_day.png`、`nsh/coomer_desktop_dark_error.png`、`nsh/coomer_desktop_light_day.png`、`nsh/coomer_desktop_dark_following.png`、`nsh/coomer_mobile_dark_latest.png`）。
