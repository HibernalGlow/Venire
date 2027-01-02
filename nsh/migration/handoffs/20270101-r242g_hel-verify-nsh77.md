---
id: 20270101-r242g_hel-verify-nsh77
from: r242g_hel
to: coordinator
task: NSH-77
type: handoff
status: open
created: 2027-01-01 17:38
---

# V29-R242G-HEL-VERIFY-NSH77 回执

- **状态**: `STATIC_VERIFIED / LIGHTWEIGHT_FIX_APPLIED / DISK_LIMITED`（本机 `/System/Volumes/Data` 可用磁盘仅 **`4.0Gi`**，严格遵守任务约束**未触发 Cargo/nsh 全量构建与大规模截图采样**；已完成原版截图与 NSH 源码逐项静态对照、核实上游 Rust 阻塞已解除，并完成 2 处轻量修复；**不标 `VERIFIED`**）。
- **关联任务卡**: `backlog/tasks/nsh-77 - 视觉对照修复-跨页顶栏动作按钮与空间控件形态统一.md`（ordinal `77000`，status `To Do`，dependencies `[]`）

## 1. 环境检查（本轮实测）

1. **磁盘空间**（`df -h / /Users/glow`，exit `0`）：
   - `/`：`460Gi` 总量，`13Gi` 已用，**`4.0Gi` 可用**（77%）。
   - `/System/Volumes/Data`：`460Gi` 总量，`427Gi` 已用，**`4.0Gi` 可用**（100%）。
2. **`zeron` 状态**（`/Users/glow/.local/zeron-cli/zeron status`，exit `0`）：
   - `Engine: running (pid 69143)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`。
3. **上游 Rust 阻塞复查（只读）**：
   - `core/venire_state_core/src/domain/mod.rs:57`：仅保留单条 `pub mod native_primitives;`（`r240g_hel` 报告的重复声明已消除）。
   - `core/venire_state_core/src/domain/native_primitives.rs:226`：`#[serde(tag = "kind", rename_all = "snake_case")]` 未见 `kind` 字段冲突。

## 2. 原版 Flutter vs NSH 跨页顶栏静态逐项核对

已直接视觉核查原版 `flutter_latest/ptilo/desktop/tab-recommend.png`、`tab-following.png`、`tab-search.png` 与既有 `group_c_topbar_real/nsh/real_topbar_shim_{dark,light}.png`：

| 维度 | 推荐页 (`ptilo_recommend_page_sections.tsx`) | 关注动态页 (`ptilo_following_page_header.tsx`) | 搜索页 (`ptilo_search_header.tsx`) | 共享顶栏 (`PtiloTopBar.tsx` / `PtiloTopBarParts.tsx`) |
|---|---|---|---|---|
| 行数 (`wc -l`) | 583 | 387 | 98 | 355 / 425（`ConnectedButtonGroup.tsx` 539） |
| 桌面/紧凑高度 | `36px` / `34px` | `34px` / `32px`（较推荐/共享顶栏小 `2px`） | 由外层插槽决定 | `barHeight`: `36px` / `32px`；`tabHeight`: `38px` / `34px` |
| 组内/独立间距 | `spacing={2}` / 外层 `gap: 6` | `CONNECTED_GROUP_SPACING = 2` / 外层 `gap: 6\|8` | `trailingActions` `gap: 6` | `spacing={2}` / 外层 `gap: 6\|8` |
| 容器变体 | `ButtonGroup variant="connected"` + `TopBarConfiguredActions`（零 `outlined` 按钮；第 438/468 行仅为 `<Card>`） | `ButtonGroup variant="connected"`（`following-lens-group`）+ `TopBarConfiguredActions`（零 `outlined`） | 仅插槽，零 `outlined` | `ButtonGroup variant="connected"` + `Button`/`IconButton`（`filled`/`tonal`，零 `outlined`） |
| 状态与 Color Token | 选中 `filled` + `onPrimary`，未选中 `tonal` + `text`；Tab 用 `onPrimaryContainer` | 选中 `onPrimaryContainer`，未选中 `onSurfaceVariant`；刷新/异常用 `Badge` | `surfaceContainerLow` + `outlineVariant` 底线 | 选中 `filled` + `onPrimary`，未选中 `tonal` + `onSurfaceVariant` |
| 圆角形态 | `VenireSuperellipseConnectedGroup` / `nsh-m3` connected 圆角矩形胶囊 | `ButtonGroup variant="connected"` + `VenireSuperellipseConnectedGroup` | 无硬描边圆框 | `outerRadius = h * 0.5`，组内按 M3E connected 收敛 |
| 图标复用 | `VenireGlyph` + `nsh-m3` `Icon` | `VenireGlyph` | `Button`（返回 `‹`） | `nsh-m3/icons/rounded` via `ChromeGlyphSlot` |

- **AGENTS.md 行数告警**：实测 `nsh/workbench/App.tsx` 当前 **`711` 行**（超出 `<= 600` 上限，本轮未修改，提请 coordinator 跟踪拆分）。

## 3. 本轮检出的根因与轻量修复

1. **修复 `real_topbar_shim_light.png` 浅色模式右侧动作组滞留深色底色**：
   - **根因**：`nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx` 未用 `ThemeProvider` 包裹 `<PtiloTopBar>`；当 `toggleTheme()` 将 `isDark` 切为 `false` 时，中部 `VenireSegmentedBar` 直接读 `props.isDark()` 切换为浅色，而右侧 `PtiloConnectedActionGroup` 底层 `nsh-m3.shim.tsx` 的 `ButtonGroupItem` 依赖内部信号 `currentIsDark()`（仍停留在 `true`），导致浅色模式下右侧按钮呈现深底 `#282C24` + 浅色模式深灰图标 `#5B606B` 的低对比度错位。
   - **改动**：`nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx` 导入 `ThemeProvider` 并包裹根节点（`appearance={isDark() ? "dark" : "light"}`）。
2. **修复 `Nsh79FollowingBar.test.ts` 过期断言**：
   - **根因**：第 99 行仍保留 `expect(src).not.toContain("ButtonGroup")`，与 R237M 后 `ptilo_following_page_header.tsx` 已切回 `ButtonGroup variant="connected"` 冲突。
   - **改动**：`nsh/workbench/Nsh79FollowingBar.test.ts` 更新 test `#2` 断言 `ButtonGroup`、`following-lens-group`、`connected`，保留零 `outlined` 与零 `following-filter-sheet-btn` 断言。

## 4. 既有实测四联图引用（本轮未重采以保护 4.0Gi 剩余磁盘）

- `nsh/migration/screenshots/group_c_topbar_real/compare/r240g_topbar_mobile_4panel.png`（来自 `r240g_hel`）：`MAE=80.21, Match(<=12)=31.4%`（移动端 `585×1209` dark vs `flutter_latest/ptilo/mobile/tab-discover.png`）。
- `nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_desktop_dark_4panel.png`（来自 `r237_hel`）：`MAE=62.59, Match(<=12)=22.7%`（桌面端 `1920×1209` dark vs `flutter_latest/ptilo/desktop/tab-recommend.png`）。
- `nsh/migration/screenshots/group_c_topbar_real/compare/r237_recommend_mobile_dark_4panel.png`（来自 `r237_hel`）：`MAE=68.39, Match(<=12)=25.4%`（移动端 `585×1209` dark vs `flutter_latest/ptilo/mobile/tab-recommend.png`）。

## 5. 变更文件与未触碰边界

- **修改**:
  - `nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx`
  - `nsh/workbench/Nsh79FollowingBar.test.ts`
- **新增交接**:
  - `nsh/migration/handoffs/20270101-r242g_hel-verify-nsh77.md`
- **未修改**: `nsh/workbench/App.tsx`、`core/venire_state_core/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/`、`vendor/`、既有交接与原版截图。

## 6. 释放磁盘后建议补跑命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/.nsh/bin/nsh test --target macos --offline \
  Nsh77TopbarUnify.test.ts Nsh79FollowingBar.test.ts

cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_c_topbar_real
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/.nsh/bin/nsh test --target macos --offline \
  RealTopBarShim.test.tsx RealTopBarMobileShim.test.tsx
```

唯一标记：`[V29-R242G-HEL-VERIFY-NSH77]`
