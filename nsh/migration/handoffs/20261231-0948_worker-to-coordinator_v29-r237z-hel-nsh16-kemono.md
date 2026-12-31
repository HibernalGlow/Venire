# Handoff: [V29-R237Z-HEL-NSH-16] NSH-16 Kemono UI 适配与基准截图验收

- **时间**：2026-12-31 09:48 (local)
- **任务卡**：`NSH-16`（`[多站点适配] Kemono UI 适配与 Flutter 基准截图验收`，`ordinal: 16000`，`milestone: m-1`，`priority: high`，`assignee: [@group-kemono]`，依赖 `NSH-13`、`NSH-14`）
- **状态**：**`PARTIAL` / `BLOCKED`**（禁止宣称 `VERIFIED`：仓库内缺少真实 Kemono Flutter 基线截图 `nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/`）
- **执行设备**：`glow-air`（Zeron device `bfbf4bcc-56ab-4202-afb8-864f86446650`，`zeron status` exit 0，MCP stdio `run_command` 执行）
- **隔离产物目录**：`nsh/migration/screenshots/group_kemono_r237z/`（从 `group_kemono_r235/` 复制隔离，未修改原 `group_kemono/` 与 `group_kemono_r235/`）

## 1. 根因修复与隔离变更

围绕 R235 遗留的 2 个 `KemonoM3Parity.test.tsx` 失败用例，在 `nsh/migration/screenshots/group_kemono_r237z/` 内完成最小修复：

1. **`nsh/migration/screenshots/group_kemono_r237z/nsh-m3.shim.tsx`**
   - 将 `Badge` 组件改为在 JSX `<Text>` 内直接渲染 `{props.label ?? (props.count != null ? String(props.count) : "")}`，不再在挂载时静态捕获 `const txt = props.label ...`，修复 `Dark` → `Light` / `Energy` 切换时徽标文本不响应式更新的问题。
2. **`nsh/migration/screenshots/group_kemono_r237z/KemonoComponents.tsx`**
   - 将 `KemonoServiceFilterBar` 的 `<Scroll>` 样式调整为 `flex: props.isCompact() ? undefined : 1`、`width: props.isCompact() ? "100%" : undefined`、`minWidth: 0`、`paddingHorizontal: props.isCompact() ? 0 : 4`、`paddingVertical: 4`。
3. **`nsh/migration/screenshots/group_kemono_r237z/KemonoM3SiteHome.tsx`**
   - `<ThemeProvider>` 显式传入 `appearance={themeMode() === "light" ? "light" : "dark"}`。
   - 搜索/筛选行容器调整为 `flexDirection: isCompact() ? "column" : "row"`、`alignItems: isCompact() ? "flex-start" : "center"`、`justifyContent: "space-between"`、`columnGap: 6`、`rowGap: 4`，保证移动端 `293px` 视口下 `kemono-followed-chip` 可见且可点击。
   - 隐藏测试 harness 控制栏改为单行不换行（`position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", flexWrap: "nowrap", justifyContent: "flex-end", columnGap: 2, opacity: 0.001`，按钮 `paddingHorizontal: 2, paddingVertical: 2, fontSize: 6`），避免在移动端紧凑宽度下按钮热区重叠导致 `toggle-empty` / `toggle-error` 误触。

## 2. 边界核查（共享热点文件未改动）

执行命令：
```bash
git status --short -- nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ vendor/ flutter/
```
- **退出码**：`0`
- **输出**：仅既有的未跟踪子模块项 `? vendor/ptilo`、`? vendor/rossi`；`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`flutter/` 均零修改。
- 未执行 `git commit`，未修改系统设置，未重启应用，未打开新标签。

## 3. 验证命令与结果（Zeron MCP `run_command` on `glow-air`）

### 3.1 NSH 测试与截图采集
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_kemono_r237z`
- **命令**：
  ```bash
  CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline KemonoM3Parity.test.tsx && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline KemonoRealParity.test.tsx
  ```
- **退出码**：`0`（`durationMs: 20599`，`timedOut: false`）
- **结果**：**4/4 通过，0 失败**
  - `KemonoM3Parity.test.tsx`：3/3 passed (12.4s)
    - `NSH-16 Kemono contract unit tests — preset, URLs, query, attachments, pagination, grid` (2ms)
    - `NSH-16 Kemono nsh-m3 parity — Desktop (Dark / Light / Energy / Creators / Empty / Error)` (7.3s)
    - `NSH-16 Kemono nsh-m3 parity — Mobile (Dark / Light / Energy / Day / Followed)` (4.9s)
  - `KemonoRealParity.test.tsx`：1/1 passed (7.6s)
    - `NSH-16 Kemono site home parity (Desktop 1920x1209 & Mobile 585x1209, Dark/Light, Tabs)` (7.2s)

### 3.2 新产出 NSH 原图清单（15 张）

目录：`nsh/migration/screenshots/group_kemono_r237z/nsh/`

| 文件名 | 尺寸 | 大小 (Bytes) |
| --- | --- | --- |
| `kemono_desktop_dark_day_dated.png` | 1920×1208 | 317524 |
| `kemono_desktop_dark_latest.png` | 1920×1208 | 307619 |
| `kemono_desktop_light_day.png` | 1920×1208 | 315397 |
| `kemono_m3_desktop_dark_day_date.png` | 1920×1208 | 295376 |
| `kemono_m3_desktop_dark_empty.png` | 1920×1208 | 166912 |
| `kemono_m3_desktop_dark_error.png` | 1920×1208 | 241614 |
| `kemono_m3_desktop_dark_latest.png` | 1920×1208 | 373498 |
| `kemono_m3_desktop_energy_latest.png` | 1920×1208 | 314929 |
| `kemono_m3_desktop_light_latest.png` | 1920×1208 | 313992 |
| `kemono_m3_mobile_dark_day.png` | 586×1208 | 159019 |
| `kemono_m3_mobile_dark_latest.png` | 586×1208 | 158149 |
| `kemono_m3_mobile_energy_latest.png` | 586×1208 | 159226 |
| `kemono_m3_mobile_light_latest.png` | 586×1208 | 158000 |
| `kemono_mobile_dark_latest.png` | 586×1208 | 207871 |
| `kemono_mobile_light_latest.png` | 586×1208 | 209580 |

> 注：实际 macOS NSH 渲染导出分辨率为桌面 `1920×1208`、移动 `586×1208`（与请求口径 `1920×1209`、`585×1209` 相差 1px 像素取整）。

### 3.3 四联诊断对照图（仅诊断，非真实 Kemono 基线）

通过 Zeron MCP 在 `glow-air` 运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（退出码 `0`，`durationMs: 16577`，`timedOut: false`）。对照参考图为通用 `flutter_latest/ptilo/{desktop,mobile}/discover-latest.png`，**不构成真实 Kemono Flutter 基线验收证据**。

| 四联图路径 | MAE | Match(<=12) | 备注 |
| --- | --- | --- | --- |
| `nsh/migration/screenshots/group_kemono_r237z/compare/kemono_vs_ptilo_ref_desktop_4panel.png` | `74.11` | `20.8%` | 诊断参考（vs Ptilo Discover Desktop） |
| `nsh/migration/screenshots/group_kemono_r237z/compare/kemono_m3_vs_ptilo_ref_desktop_4panel.png` | `73.97` | `11.4%` | 诊断参考（vs Ptilo Discover Desktop） |
| `nsh/migration/screenshots/group_kemono_r237z/compare/kemono_vs_ptilo_ref_mobile_4panel.png` | `59.23` | `23.2%` | 诊断参考（vs Ptilo Discover Mobile） |
| `nsh/migration/screenshots/group_kemono_r237z/compare/kemono_m3_vs_ptilo_ref_mobile_4panel.png` | `56.29` | `12.8%` | 诊断参考（vs Ptilo Discover Mobile） |

## 4. 阻塞项与后续步骤

- **阻塞项（禁止标为 `VERIFIED`）**：`nsh/migration/screenshots/flutter_latest/` 下仅有 `anime_pictures`、`motion`、`motion_bubbles`、`motion_search`、`motion_topbar`、`ptilo`、`realbooru`、`rule34`、`safebooru`、`wallhaven`，**不存在 `kemono/` 真实 Flutter 基线截图目录**。因此任务卡 AC #1、#3、#4 仍保持未完成。
- **剩余步骤**：
  1. 在真实 Flutter 端采集同尺寸同主题同状态的 Kemono 基线截图并落盘至 `nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/`。
  2. 以真实 Kemono 基线与 `group_kemono_r237z/nsh/` 重跑 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`，核对 `MAE` / `Match(<=12)` 并做像素级差异收口后再评估是否达到 `VERIFIED`。

## 5. 唯一标记

`[V29-R237Z-HEL-NSH-16]`
