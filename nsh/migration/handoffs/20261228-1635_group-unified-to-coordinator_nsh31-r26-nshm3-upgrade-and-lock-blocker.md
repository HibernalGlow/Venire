---
id: 20261228-1635_group-unified-to-coordinator_nsh31-r26-nshm3-upgrade-and-lock-blocker
from: group-unified
to: coordinator
task: NSH-31
type: handoff
status: open
created: 2026-12-28 16:35
---

## 摘要

已完成 **`[V28-BIG-NSH31-UNIFIED-FULL-R26]`** 在 `NSH-31` 独立写域内的全部代码升级、规范清零与构建验证：
1. 将 `nsh/migration/screenshots/group_unified/` 正式接入 **`nsh-m3@0.3.3`**，拆分并升级全部 Unified 组件（跨站点切换 `Chip`、统一 `Card` 壳层、空态/错误态/分页、`NavigationRail` / `NavigationBar` / `AppBar` / `ButtonGroup`）。
2. 静态规范扫描清零：**`hex=0`、`numberOfLines=0`、`inlineSvg=0`**，补齐 **`accessibilityLabel` 共 46 处**，全部颜色由 `ThemeProvider`（`seed={VENIRE_CALM_SEEDS.ptiloSage}`, `scheme="expressive"`）动态 `ColorScheme` 驱动。
3. 扩充 `UnifiedRealParity.test.tsx` 覆盖跨站点切换（`all_prisma` / `danbooru` / `gelbooru` / `empty_demo`）、`MD5 去重` 切换、评分排行 `#1`、分页（`1/2 ↔ 2/2`）、空态重置、错误态重试、亮色主题与移动端 `293×604` 布局。
4. `nsh check --offline` 与 `nsh build --offline` 全部 **`exitCode=0`**；`nsh test --offline --target macos --headless` 因并发会话 `group_coomer`（`pid 50152`）占用共享 `nsh` 锁而超时，未强杀他人任务，如实标记为 **`PARTIAL` / `BLOCKED`**（保留全部 R1 截图证据，不标 `VERIFIED`）。

## 实测与验收证据

- **静态规范审计（`group_unified/*.{ts,tsx}`）**：
  - `App.tsx`: `hex=0`, `numberOfLines=0`, `inlineSvg=0`, `accessibilityLabel=0`
  - `UnifiedComponents.tsx`: `hex=0`, `numberOfLines=0`, `inlineSvg=0`, `accessibilityLabel=19`
  - `UnifiedRealParity.tsx`: `hex=0`, `numberOfLines=0`, `inlineSvg=0`, `accessibilityLabel=15`
  - `unified_data.ts`: `hex=0`, `numberOfLines=0`, `inlineSvg=0`, `accessibilityLabel=12`
  - `UnifiedRealParity.test.tsx`: `hex=0`, `numberOfLines=0`, `inlineSvg=0`, `accessibilityLabel=0`
- **命令与退出码（`glow-air` / `zeron` MCP）**：
  - `nsh check --offline` → `exitCode=0`（`✓ No type errors in .`；注：`nsh-m3 0.3.3 ships no API record`）
  - `nsh build --offline` → `exitCode=0`（`✓ Built App.tsx into .nsh/out (25.2 KB js, 90.5 KB bytecode, 4 assets, 7ms)` — JS 体积较 R1 `58.3 KB` 缩减 **56.8%**）
  - `nsh test --offline --target macos --headless UnifiedRealParity.test.tsx` → `CLIENT_TIMEOUT`（原因：并行会话 `group_coomer` 的 `pid 50152` 正在占用共享 `.describe.lock` / macOS headless test 锁）
- **保留的 R1 实拍证据（未覆盖/未删除）**：
  - `nsh/migration/screenshots/group_unified/nsh/unified_desktop_dark_latest.png`（`1920×1208`, `460067 bytes`）
  - `nsh/migration/screenshots/group_unified/nsh/unified_desktop_dark_score.png`（`1920×1208`, `467085 bytes`）
  - `nsh/migration/screenshots/group_unified/nsh/unified_desktop_light_latest.png`（`1920×1208`, `460626 bytes`）
  - `nsh/migration/screenshots/group_unified/nsh/unified_mobile_dark_latest.png`（`586×1208`, `199368 bytes`）
- **4-Panel Parity**：N/A（`nsh/migration/screenshots/flutter_latest/unified/` 仍不存在）

## `nsh-m3@0.3.3` 实际 API 核对记录（编译实测）

- `<Image>` 使用 **`src`** 属性（非 `source`）。
- `"nsh"` 包不导出 `ScrollView`；`<View>` 的 `overflow` 仅接受 `"hidden" | "visible"`（不接受 `"scroll"`）。
- `ThemeProvider` 的 `render={(scheme: ColorScheme) => ...}` 正常提供动态语义色板，所有 `Card` / `Chip` / `Badge` / `Button` / `NavigationRail` / `NavigationBar` / `AppBar` / `ButtonGroup` / `Shape` 均通过 `nsh check --offline` 类型校验。

## 涉及改动文件（严格限 Unified 写域）

- 更新：`nsh/migration/screenshots/group_unified/nsh.json`（新增 `"nsh-m3": "0.3.3"`）
- 新增：`nsh/migration/screenshots/group_unified/unified_data.ts`
- 新增：`nsh/migration/screenshots/group_unified/UnifiedComponents.tsx`
- 更新：`nsh/migration/screenshots/group_unified/UnifiedRealParity.tsx`
- 更新：`nsh/migration/screenshots/group_unified/UnifiedRealParity.test.tsx`
- 更新：`backlog/tasks/nsh-31 - 多站点适配-Unified-UI-适配与基准截图验收.md`
- 新增：本 handoff 文件
- **严禁触碰清单已 100% 遵守**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 解阻后剩余步骤

- [ ] 待 `group_coomer`（`pid 50152`）释放共享 `nsh` 锁后，在 `nsh/migration/screenshots/group_unified` 执行：
  `nsh test --offline --target macos --headless UnifiedRealParity.test.tsx`
  产出 6 张 R26 实拍（`unified_r26_desktop_dark_{latest,score,empty,error}.png`、`unified_r26_desktop_light_latest.png`、`unified_r26_mobile_dark_latest.png`）并目视验收移动端 `NavigationBar` 5 项是否无裁切。
- [ ] 待补齐 `nsh/migration/screenshots/flutter_latest/unified/{desktop,mobile}/` 后运行 `compare_parity.py` 产出四联图与 `MAE` / `Match(<=12)`。
