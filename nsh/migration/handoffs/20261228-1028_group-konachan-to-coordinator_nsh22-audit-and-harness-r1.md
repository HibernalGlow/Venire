---
id: 20261228-1028_group-konachan-to-coordinator_nsh22-audit-and-harness-r1
from: group-konachan
to: coordinator
task: NSH-22
type: shared-file-request
status: open
created: 2026-12-28 10:28
---

## 摘要

`V28-W22-R1` 已认领并执行 `NSH-22`（Konachan UI 适配与 Flutter 基准截图验收，ordinal `22000`）。

- **整体结论**：`PARTIAL` / `BLOCKED`（**AC #2 完成**；**AC #3 隔离 harness 已建好，等待 `nsh` 执行环境解除阻塞及共享组件合入**；**AC #1 / AC #4 `BLOCKED`**，因 `flutter_latest/konachan/` 缺少真实 Konachan Flutter 基线且本轮沙箱无法执行 `nsh` 二进制，**未伪造 `VERIFIED`**）。
- **真源新鲜度**：`vendor/ptilo` 分支 `venire`，`HEAD = 27bc6bf9c`（`2026-12-26 13:16:31 +0800`）；目标真源（`ptilo_qjs_konachan.dart` / `ptilo_site_archetype.dart` / `ptilo_site_glyphs.dart`）最近提交 `97efe322f`（`2026-12-21 14:19:41 +0800`）。
- **写域合规**：仅写入 `nsh/migration/screenshots/group_konachan/`、`backlog/tasks/nsh-22 - 多站点适配-Konachan-UI-适配与基准截图验收.md` 及本 handoff 文件；未触碰 `nsh/workbench/App.tsx`、NSH-33/34/35/14/3 写域、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 实测命令与退出码（`glow-air`）

- `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（Engine running pid `47117`，`IPC: not listening on 127.0.0.1:27654`）
- Zeron MCP `whoami` / `run_command` → `client.mcp_failed`：`Error: no Zeron engine reachable at ws://127.0.0.1:27654 (transport: ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized))`
- `/Users/glow/.local/bin/nsh --version` → `Operation not permitted`（受限于本轮仅关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 的目录边界）
- `nsh check --offline` / `nsh build --offline` / `nsh test --offline --target macos --headless` → **未执行（BLOCKED）**
- `find nsh/migration/screenshots -iname "*konachan*"` → `exit 0`（无匹配，缺失真实 Konachan Flutter 基线）
- `compare_parity.py` → **未执行（BLOCKED，缺 Flutter 基线与 NSH 截图）**

## 已落盘产物（`nsh/migration/screenshots/group_konachan/`）

- `nsh.json`（`VenireKonachanParity`）
- `tsconfig.json`（`extends: "./.nsh/tsconfig.json"`）
- `konachan_preset.ts`（1:1 对照 `ptilo_site_archetype.dart:308-317`、`ptilo_qjs_konachan.dart`）
- `App.tsx`（入口导出 `KonachanRealParity`）
- `KonachanRealParity.tsx`（复用 `@venire/ui` `PtiloSiteHomeView` + 本地 `_gSiteKonachan` 1:1 矢量预览 + 横版壁纸比例样本）
- `KonachanRealParity.test.tsx`（覆盖桌面 `1920×1209` / 移动 `585×1209` @2x、暗/亮色、5 Tab 与日期筛选 Chip）
- `konachan_ui_audit.md`（完整 UI 差异盘点）
- `assets/`（复用 `group_yandere/assets/` 占位封面图）

## 共享热点文件变更申请（请 `coordinator` 统一合入）

1. **`nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`**：
   请补齐 `drawKonachanGlyph`（对照 `ptilo_site_glyphs.dart:163-174` `_gSiteKonachan`，隔离 harness 内已写好 `KonachanGlyphPreview` 可直接复用）。
2. **`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`**：
   请合入 `KONACHAN_SITE_PRESET`（参考 `nsh/migration/screenshots/group_konachan/konachan_preset.ts`：`accentColor: "#8B4F9E"`、`providerId: "moebooru"`、`contentTypes: ["illustration"]`、`sorts: ["date_desc", "date_asc", "score_desc", "random"]`）。
3. **`nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`**：
   与 `NSH-19`（`group-yandere`）同源问题：移动端 `293pt`（`586px @2x`）宽度且无 `siteDockLayouts` 覆写时，5 个底栏 Tab 左右溢出，且固定 `cardWidth: 170` 右侧留白。

## 剩余步骤（解除阻塞后）

- [ ] 在可调用 `nsh` 的 Zeron IPC 会话（或授权 `/Users/glow/.local/bin`）中进入 `nsh/migration/screenshots/group_konachan/` 执行：
  `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline`、
  `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh build --offline`、
  `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline --target macos --headless`，采集桌面/移动 4 张 NSH 截图。
- [ ] AC #1：在实机 `vendor/ptilo`（`venire` 分支）切换至 `konachan` 站点空间，采集真实 Flutter 桌面端（`1920×1209`）与移动端（`585×1209`）基准截图至 `nsh/migration/screenshots/flutter_latest/konachan/{desktop,mobile}/`。
- [ ] 合入上述 3 项共享组件更新后重跑 `group_konachan` 截图。
- [ ] AC #4：执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 生成四联对比图并核验 `MAE` / `Match(<=12) >= 95%`。
