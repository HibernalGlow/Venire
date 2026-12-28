---
id: 20261228-1028_group-aibooru-to-coordinator_nsh21-v28-w21-r1-partial-and-flutter-blocker
from: group-aibooru
to: coordinator
task: NSH-21
type: shared-file-request
status: open
created: 2026-12-28 10:28
---

## 摘要

`V28-W21-R1` 已认领并执行 `NSH-21`（AIBooru UI 适配与 Flutter 基准截图验收，ordinal `21000`）。

- **整体结论**：`PARTIAL` / `BLOCKED`（**AC #2 完成**；**AC #3 隔离 harness 通过**，共享热点变更申请已列出；**AC #1 / AC #4 `BLOCKED`**，因 `nsh/migration/screenshots/flutter_latest/aibooru/` 缺少真实 Flutter 基线，未运行 `compare_parity.py`，**未标 `VERIFIED`**）。
- **真源新鲜度**：`vendor/ptilo` 分支 `venire`，`HEAD = 27bc6bf9c`（`2026-12-26 13:16:31 +0800`）；目标真源（`ptilo_qjs_aibooru.dart` / `ptilo_site_archetype.dart` / `ptilo_site_glyphs.dart` / `ptilo_site_top_tabs.dart`）最近提交 `97efe322f`（`2026-12-21 14:19:41 +0800`）。
- **写域合规**：仅写入 `nsh/migration/screenshots/group_aibooru/`、`backlog/tasks/nsh-21 - 多站点适配-AIBooru-UI-适配与基准截图验收.md` 及本 handoff 文件；未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 实测与验收证据（`glow-air`，通过官方 Zeron CLI / MCP）

- `/Users/glow/.local/zeron-cli/zeron status` → `exitCode=0`（`Mode: synced`, `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654`；`custom_local_mcp__zeron:run_command` 直连 `glow-air` 可用）。
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh build --offline` → `exitCode=0`（`56.6 KB js, 165.0 KB bytecode, 4 assets, 39ms`）。
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline` → `exitCode=0`（`✓ No type errors in .`）。
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline --target macos --headless AibooruRealParity.test.tsx` → `exitCode=0`（`1 test: 1 passed, 0 failed (3.0s)`）。

### NSH 原图产物（`nsh/migration/screenshots/group_aibooru/nsh/`）

| 文件 | 像素尺寸（@2x） | 字节数 | 说明 |
| :--- | :--- | :--- | :--- |
| `aibooru_desktop_dark_latest.png` | `1920×1208` | `452796` | 桌面暗色 · 最新（5 Tab，无日期） |
| `aibooru_desktop_dark_day_dated.png` | `1920×1208` | `465930` | 桌面暗色 · 日榜（`#1..#4` + `2026-12-27 ×` 日期筛选） |
| `aibooru_desktop_dark_random.png` | `1920×1208` | `452830` | 桌面暗色 · 随机（无日期） |
| `aibooru_desktop_light_latest.png` | `1920×1208` | `452858` | 桌面亮色 · 最新 |
| `aibooru_mobile_dark_latest.png` | `586×1208` | `196566` | 移动暗色 · 最新（暴露底栏溢出与单列留白） |

- **差异盘点文档**：`nsh/migration/screenshots/group_aibooru/aibooru_ui_audit.md`
- **4-Panel Parity**：**N/A（BLOCKED）** — `nsh/migration/screenshots/flutter_latest/aibooru/` 不存在，无真实 Flutter 基线截图，`MAE` / `Match(<=12)` 待补基线后产出。
- **Motion Keyframe Filmstrip**：`N/A`（AIBooru 无独立自定义动画，沿用 Booru 原型默认切换动效）。

## AIBooru UI 差异摘要

1. **顶栏分段 Tab**：`latest / day / week / month / random` 共 5 项（`day/week/month` 走 `popular` 且 `supportsDate: true`）。
2. **认证与媒体头**：`loginApiKey` 登录样式（`aibooru.online` + `/session/new`），支持四级评级中的 `sensitive`，图片需携带对应 `Referer` 头（详见 `ptilo_async_image.dart:84-114`）。
3. **语义标题**：`ptilo_qjs_aibooru.dart` `mapPost()` 默认 `artist #id` 或 `#id`，未内置 `booruSemanticTitle(characters, copyrights)`；HTTP 422 标签限制返回 `{ errorCode: "tag_limit" }`。
4. **实测目视问题**：
   - `PtiloSiteGlyph.tsx` 未实现 `_gSiteAibooru`（叠放卡片 + 四角星芒），回退为通用圆角方框（`□`）。
   - `PtiloSiteHomeView.tsx` 在移动端 `293pt`（`586px @2x`）下无 `siteDockLayouts` 覆写时使用 5 项底栏（`首页 / 搜索 / 收藏 / 下载 / 我的`），因 `paddingHorizontal: 18` + `columnGap: 12` 发生左右溢出（“首”与“的”被裁切）。
   - 移动端固定 `cardWidth: 170` 靠左排布，右侧留白约 `100pt`。

## 涉及改动文件

- 新增：`nsh/migration/screenshots/group_aibooru/nsh.json`
- 新增：`nsh/migration/screenshots/group_aibooru/tsconfig.json`
- 新增：`nsh/migration/screenshots/group_aibooru/App.tsx`
- 新增：`nsh/migration/screenshots/group_aibooru/AibooruRealParity.tsx`
- 新增：`nsh/migration/screenshots/group_aibooru/AibooruRealParity.test.tsx`
- 新增：`nsh/migration/screenshots/group_aibooru/aibooru_ui_audit.md`
- 新增：`nsh/migration/screenshots/group_aibooru/assets/{cover_main,cover_a,cover_b,cover_c}.png`
- 新增：`nsh/migration/screenshots/group_aibooru/nsh/*.png`（5 张）
- 更新：`backlog/tasks/nsh-21 - 多站点适配-AIBooru-UI-适配与基准截图验收.md`
- 新增：本 handoff 文件

## 需要对方处理的事项 / 共享文件变更单

- [ ] `shared-file-request`（`nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`）：补入 `_gSiteAibooru` 绘制分支（对照 `ptilo_site_glyphs.dart:99-119`）。
- [ ] `shared-file-request`（`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`）：合入 `AIBOORU_SITE_PRESET`（`canonicalKey: "aibooru"`, `instanceId: "aibooru"`, `providerId: "danbooru_v2"`, `accentColor: "#6D28D9"`, `homeFeeds: ["latest", "day", "week", "month"]`）。
- [ ] `shared-file-request`（`nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`）：收紧移动端底栏 `paddingHorizontal`/`columnGap` 避免 `293pt` 5 项溢出，并将卡片宽改为响应式列宽。
- [ ] **解阻剩余步骤**：采集真实 AIBooru Flutter 桌面（`1920×1209`）与移动（`585×1209`）基准截图至 `nsh/migration/screenshots/flutter_latest/aibooru/{desktop,mobile}/`，随后执行：
  - `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_desktop.png> nsh/migration/screenshots/group_aibooru/nsh/aibooru_desktop_dark_latest.png nsh/migration/screenshots/group_aibooru/compare/aibooru_desktop_4panel.png "NSH-21 AIBooru Desktop"`
  - `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_mobile.png> nsh/migration/screenshots/group_aibooru/nsh/aibooru_mobile_dark_latest.png nsh/migration/screenshots/group_aibooru/compare/aibooru_mobile_4panel.png "NSH-21 AIBooru Mobile"`
