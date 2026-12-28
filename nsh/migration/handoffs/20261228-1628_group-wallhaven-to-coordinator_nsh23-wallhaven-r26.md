---
id: 20261228-1628_group-wallhaven-to-coordinator_nsh23-wallhaven-r26
from: group-wallhaven
to: coordinator
task: NSH-23
type: handoff
status: open
created: 2026-12-28 16:28
---

## 摘要

已完成 `[V28-BIG-NSH23-WALLHAVEN-R26]` Wallhaven 组件全面审计与 `nsh-m3@0.3.3` + `VenireExpressiveThemeProvider` 升级：重写 `WallhavenM3SiteHome.tsx`（瀑布流 `Card` + 分辨率/比例 `Badge` + 5 色板筛选 `Chip` + 空态/错误态恢复 + 31 处 `accessibilityLabel`），扩充 `WallhavenM3Parity.test.tsx` 至 8 张多状态/双尺寸截图与边界测试，并更新 `nsh-23` 任务卡。因缺真实 Wallhaven Flutter 基线截图且 Zeron IPC 未监听，保持 `PARTIAL` / `BLOCKED`（未标 `VERIFIED`）。

## 实测与验收证据

- **静态审计（`WallhavenM3SiteHome.tsx`）**：
  - `numberOfLines`：**0 处**
  - 内联 `<svg>`：**0 处**
  - 硬编码 UI hex / `rgba(`：**0 处**（仅 L49 保留 `ptilo_site_archetype.dart:322` 真源站点种子 `accentColor: "#2B6CB0"` 传入 `VenireExpressiveThemeProvider`）
  - `accessibilityLabel`：**31 处**（覆盖 NavigationRail、NavigationBar、AppBar、ButtonGroup、色板 Chip、可移除筛选 Chip、Card、分辨率/比例/榜单/分级 Badge、收藏按钮、空态重置与错误态重试按钮）
- **升级内容**：
  - `VenireExpressiveThemeProvider`（`customSeedColor="#2B6CB0"`, `scheme="tonalSpot"`, `appearanceOverride={isDark() ? "dark" : "light"}`）替代静态 `VENIRE_EXPRESSIVE_SURFACES`。
  - `WallhavenWallpaperCard`：复用 `nsh-m3` `Card`（`variant="filled"`, `shape="large"`）、`Image`、`Badge`（`4K · 16:9` / `2K · 16:9` / `21:9 · 21:9` / `5K · 16:9`、榜单 `#1`、分级 `Sketchy`）、收藏 `Button`，标题/元数据使用 `class="line-clamp-1"`。
  - 色板筛选栏 `site-color-filter-row`：5 项 `nsh-m3` `Chip variant="filter"`（`深海蓝` / `绯红` / `松林绿` / `琥珀金` / `极简灰`），色点完全取自动态语义色板 `theme().colors.{primary,error,tertiary,secondary,outline}`。
  - 空态 `site-empty-state`（`Shape clover4Leaf` + `重置筛选` 按钮恢复全部推荐）与错误态 `site-error-state`（`Shape cookie9Sided` `errorContainer` + `重试` 按钮恢复列表）。
- **测试扩充（`WallhavenM3Parity.test.tsx`）**：
  - 桌面 `960×604`：暗色最新（含角标断言 & Sketchy 隐藏）、收藏切换、4K 筛选 + 榜单 `#1`、色板筛选空态 → 重置恢复、正例色板筛选、错误态 → 重试恢复、Sketchy 全量 + 排序/布局切换、亮色主题。
  - 移动 `293×604`：暗色最新（底部 `NavigationBar` Dock）、暗色榜单、色板空态 → 重置恢复、亮色最新。
- **命令与退出码**：
  - `grep -n -E "#[0-9a-fA-F]{3,8}|numberOfLines|<svg|rgba\(" WallhavenM3SiteHome.tsx`：退出码 `0`，仅命中 L49 `accentColor: "#2B6CB0"`。
  - `grep -c "accessibilityLabel" WallhavenM3SiteHome.tsx`：退出码 `0`，输出 `31`。
  - `nsh check --offline`（在 `group_page_discover/` 下经临时 `_wallhaven_r26_check.tsx` 校验，已删除）：退出码 `1`，`WallhavenM3SiteHome.tsx` **自身 0 错误**（报错均为无关组件 `PtiloTopBar.tsx` / `PtiloImageDetailPage.tsx` / `VenireControlDial.tsx` / `VenireTriCheckbox.tsx` 的桥接图标声明缺失 `TS2305`）。
  - `/Users/glow/.local/zeron-cli/zeron status`：退出码 `0`，`Engine: running (pid 47117)`，**`IPC: not listening on 127.0.0.1:27654`**。
  - `group_wallhaven/` 直接执行 `nsh check --offline`（`HOME=/Users/glow`）：退出码 `1`，`error File exists (os error 17)`。

## 涉及改动文件

- `nsh/migration/screenshots/group_wallhaven/WallhavenM3SiteHome.tsx`
- `nsh/migration/screenshots/group_wallhaven/WallhavenM3Parity.test.tsx`
- `backlog/tasks/nsh-23 - 多站点适配-Wallhaven-UI-适配与基准截图验收.md`
- 新增（本交接单）：`nsh/migration/handoffs/20261228-1628_group-wallhaven-to-coordinator_nsh23-wallhaven-r26.md`

## 边界遵守

未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在共享 `site_archetype_config.ts` 合入 `WALLHAVEN_SITE_PRESET`（与 R17 一致）。
- [ ] 在宿主恢复 Zeron IPC 或非沙箱终端补跑 `WallhavenM3Parity.test.tsx` 采集 8 张截图，并补齐 `flutter_latest/wallhaven/{desktop,mobile}/` 真实基线截图后跑 `compare_parity.py`。
