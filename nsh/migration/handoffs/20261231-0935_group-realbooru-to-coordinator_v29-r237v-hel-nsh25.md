---
from: group-realbooru-r237v
to: coordinator
date: 2026-12-31 09:35
scope: NSH-25
status: partial
---

# Handoff: [V29-R237V-HEL-NSH-25] Realbooru UI 适配核查、Harness 类型修复与基准阻塞回执

- **轮次标记**: `V29-R237V-HEL-NSH-25`
- **Task**: `NSH-25`（`backlog/tasks/nsh-25 - 多站点适配-Realbooru-UI-适配与基准截图验收.md`，`ordinal: 25000`，依赖 `NSH-13` / `NSH-14`）
- **Status**: **`PARTIAL` / `BLOCKED`**（严格**不标 `VERIFIED`**）
- **隔离目录**: `nsh/migration/screenshots/group_multisite_realbooru_real/`

## 1. 本轮改动（仅限独立 Harness 目录 + 本追加交接文件）

1. `nsh/migration/screenshots/group_multisite_realbooru_real/nsh-m3.shim.tsx`
   - 修复 `glyphMap` 类型为 `Record<string, Parameters<typeof VenireGlyph>[0]["name"]>`。
   - 补齐 `nsh-m3` 零依赖 shim 缺失的类型导出（`MotionToken`、`LayoutSpringConfig`、`ColorOverrides`、`ColorRole`、`ComponentDefaults`、`M3Theme`、`SchemeVariant`、`Shapes`、`ThemeOptions`、`Typography`）。
   - 补齐 `ThemeProvider` / `Button` / `ButtonGroup` / `ButtonGroupItem` / `Card` / `Chip` 可选属性及 `M3.layoutSpring` / `M3.theme(_opts)`。
   - 修复 `ColorOverrides`（支持 `{ light?: string; dark?: string }`）、`ThemeOptions`、`M3Theme` 与 `M3.theme` 返回类型，使 `nsh check --offline` 零报错。
2. `nsh/migration/screenshots/group_multisite_realbooru_real/tsconfig.json`
   - 合并 `.nsh/tsconfig.json` 原有 `paths`（`nsh`、`nsh/*`、`*`）与零依赖 shim 映射（`nsh-m3`、`nsh-m3/icons/rounded`、`venire-ptilo-native`），移除已废弃的 `baseUrl`。

## 2. 静态合规审计（只读核查）

| 文件 | 行数 | hardcode hex | `<svg>` | `accessibilityLabel` |
| --- | ---: | ---: | ---: | ---: |
| `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` | 274 | 0 | 0 | 3 |
| `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` | 660 | 0 | 0 | 11 |
| `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` | 429 | 0 | 0 | 6 |
| `nsh/migration/screenshots/group_multisite_realbooru_real/RealbooruRealParity.tsx` | 168 | 0 | 0 | 6 |
| `nsh/migration/screenshots/group_multisite_realbooru_real/RealbooruRealParity.test.tsx` | 108 | 0 | 0 | 0 |

全部受检文件 `<= 1000` 行、`hex=0`、`svg=0`。

## 3. 执行命令与退出码

| 命令 | 目录 / 环境 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `Venire/` | **`0`** | `Engine: running (pid 695)`，**`IPC: not listening on 127.0.0.1:27654`** |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `Venire/` | **`0`** | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh check --offline`（修复前） | `group_multisite_realbooru_real/` | **`1`** | `nsh-m3.shim.tsx` `glyphMap` 类型冲突 + TS2307 缺 `nsh-m3` 声明 |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh check --offline`（修复后） | `group_multisite_realbooru_real/` | **`0`** | **`✓ No type errors in .`** |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline RealbooruRealParity.test.tsx`（无回环） | `group_multisite_realbooru_real/` | **`1`** | `open("./RealbooruRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（2/2 failed） |
| 同上（允许回环 `RequiresNetworkAccess: true`） | `group_multisite_realbooru_real/` | 已终止 | 首用例 60s 超时：`the host did not connect in 60 s`；`nsh-macos-host`: `IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice` |

## 4. 基线、原图与四联图状态

- **真实 Flutter 基线**：
  - `nsh/migration/screenshots/flutter_latest/realbooru/desktop/`：**0 PNG**（空）
  - `nsh/migration/screenshots/flutter_latest/realbooru/mobile/`：**0 PNG**（空）
- **现有 NSH 历史截图**（`group_multisite_realbooru_real/nsh/`，2026-12-28 00:24 产出）：
  - `realbooru_desktop_dark_latest.png`：`1920x1208` `RGBA`（559,344 B）
  - `realbooru_desktop_dark_score.png`：`1920x1208` `RGBA`（485,835 B）
  - `realbooru_desktop_light_score.png`：`1920x1208` `RGBA`（488,416 B）
  - `realbooru_mobile_dark_latest.png`：`780x1548` `RGBA`（380,800 B；与移动基准目标 `585x1209` 不一致）
- **四联图与 MAE / Match(<=12)**：**未生成 / 未执行**（缺同构 `flutter_latest/realbooru/{desktop,mobile}/` 基线，严禁跨站点/跨尺寸混比或伪造指标）。

## 5. 阻塞与剩余步骤

1. **缺真实 Realbooru Flutter 基线**：需采集真实 App `Realbooru` 桌面（`1920×1209`）与移动（`585×1209`）截图落盘至 `nsh/migration/screenshots/flutter_latest/realbooru/{desktop,mobile}/`。
2. **宿主 GUI / Zeron IPC 受限**：`zeron` IPC（`127.0.0.1:27654`）未监听且无 `ZERON_RUN_FILE`；沙箱拦截 `nsh-macos-host` 的 `com.apple.hiservices-xpcservice` XPC。待宿主恢复后复跑：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_realbooru_real
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealbooruRealParity.test.tsx
   ```
   产出新鲜截图后再运行：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"
   ```

## 6. 边界确认

- 未修改共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。
- 未修改系统设置、未主动重启应用、未打开新标签、未执行 `git commit`。
