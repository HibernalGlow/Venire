---
id: 20261228-1016_group-gelbooru-to-coordinator_nsh20-r1-harness-and-baseline-blocker
from: group-gelbooru
to: coordinator
task: NSH-20
type: handoff
status: open
created: 2026-12-28 10:16
---

## 摘要

已完成 `NSH-20`（Gelbooru，`V28-W20-R1`）的 Flutter/Dart 真源 UI 差异盘点，并在独立目录 `nsh/migration/screenshots/group_gelbooru/` 建立隔离验证 harness，通过 `zeron` MCP（`glow-air`）跑通 `nsh check --offline`、`nsh build --offline`、`nsh test --offline --target macos --headless` 并采集 5 张 NSH 真实截图。因仓库内尚未存在 `nsh/migration/screenshots/flutter_latest/gelbooru/{desktop,mobile}/` 真实 Flutter 基线，本轮未产出 4-Panel 对比图与 `MAE`/`Match(<=12)`，按规范标记为 `PARTIAL` / `BLOCKED`（不标 `VERIFIED`）。

## 实测与验收证据

- **Zeron 状态核对**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Engine: running (pid 47117)`，`Mode: synced`；另注 `IPC: not listening on 127.0.0.1:27654`，但 `custom_local_mcp__zeron:run_command` 在 `glow-air`（local）直连可用。
- **Ptilo 子模块 HEAD**：`2026-12-26 13:16:31 +0800 27bc6bf9c (HEAD -> venire, origin/venire) feat(workspace): 全屏分段、气泡与工作区导航`。
- **NSH 离线检查 / 构建 / 测试（全部 `exitCode=0`）**：
  - `nsh check --offline`（目录 `nsh/migration/screenshots/group_gelbooru`）→ `exitCode=0`，`✓ No type errors in .`
  - `nsh build --offline` → `exitCode=0`，`✓ Built App.tsx into .nsh/out (56.4 KB js, 165.0 KB bytecode, 4 assets, 53ms)`
  - `nsh test --offline --target macos --headless GelbooruRealParity.test.tsx` → `exitCode=0`，`✓ 1 test: 1 passed, 0 failed (2.9s)`
- **已落盘 NSH 真实截图**：
  - `nsh/migration/screenshots/group_gelbooru/nsh/gelbooru_desktop_dark_latest.png`（`1920x1208 RGBA`, `448784 bytes`）
  - `nsh/migration/screenshots/group_gelbooru/nsh/gelbooru_desktop_dark_score.png`（`1920x1208 RGBA`, `454832 bytes`）
  - `nsh/migration/screenshots/group_gelbooru/nsh/gelbooru_desktop_dark_random.png`（`1920x1208 RGBA`, `448247 bytes`）
  - `nsh/migration/screenshots/group_gelbooru/nsh/gelbooru_desktop_light_latest.png`（`1920x1208 RGBA`, `449396 bytes`）
  - `nsh/migration/screenshots/group_gelbooru/nsh/gelbooru_mobile_dark_latest.png`（`780x1612 RGBA`, `361534 bytes`）
- **4-Panel Parity（待补基线）**：`nsh/migration/screenshots/flutter_latest/gelbooru/` 目录尚不存在，未生成四联对比图，`MAE` / `Match(<=12)` 为 **N/A（BLOCKED）**。
- **Motion Keyframe Filmstrip**：N/A（本轮未发现 Gelbooru 专属独立动画，沿用 Booru 原型默认切换动效）。

## Gelbooru UI 差异清单（对照真源）

来源：`vendor/ptilo/flutter/lib/workspace/ptilo_qjs_gelbooru.dart`（v1.2.1）、`ptilo_site_archetype.dart`、`ptilo_site_top_tabs.dart`、`ptilo_site_glyphs.dart`、`ptilo_external_engine_resolver.dart`。

1. **站点元信息与原型**：`canonicalKey: "gelbooru"`、`providerId: "gelbooru_dapi"`、`instanceId: "booru.gelbooru"`、`archetype: "booru"`、`accentColor: #0E7490`、`icon: "GB"`、`subtitle: "全量标签帖子流"`。
2. **顶栏分段 Tab（相对 Pixiv 与同原型站点的核心差异）**：
   - 无 `popular` 能力，仅 `navigation: [{id: "home", views: [{id: "latest", method: "search"}]}]`；
   - `sorts: ["date_desc", "date_asc", "score_desc", "updated_desc", "random"]`；
   - 经 `resolvePtiloSiteHomeTabs` 解析为 **3 个 Tab**：`最新`（`latest`）、`最高分`（`score`，`usesRankingLayout: true`）、`随机`（`random`），全部 `supportsDate: false`（无 `日榜 / 周榜 / 月榜 / 最多收藏 / 日期`）。对比 Realbooru（无 `random`，仅 2 Tab）和 Danbooru（含 `day/week/month`，5 Tab）。
3. **搜索与 API 契约差异**：
   - 无 Danbooru 匿名 2 标签限制；未配置 `userId`/`apiKey` 时自动走 HTML `parseList`（`pageSize: 42`），配置后走 DAPI JSON。
   - 评分映射：`safe` 自动归一化为 `general`，支持 `general / sensitive / questionable / explicit`。
   - 列表项 `work()` 默认 `title: "#" + id`，无 `characters`/`copyrights` 语义标题字段（`tagGroups` 仅在 `getDetail` HTML 抓取时填充）。
   - 支持 `getComments`（每页 10 条）与 `autocomplete`（`index.php?page=autocomplete2&type=tag_query&term=`）。
4. **实拍目视确认的共享组件缺口（供 coordinator 合入）**：
   - `PtiloSiteGlyph.tsx`：桌面左侧轨与顶栏站点徽标均回退为通用圆角方框（`□`），缺失 Flutter `ptilo_site_glyphs.dart:121-131` 的 `_gSiteGelbooru` 几何 G 字轮廓。
   - `site_archetype_config.ts`：尚未导出 `GELBOORU_SITE_PRESET`（目前仅导出 `DANBOORU_SITE_PRESET`）。
   - 桌面左侧轨当前显示 5 项（含 `发现`），移动端浮动 Dock 显示 Booru 原型默认 5 项（`首页 / 搜索 / 收藏 / 下载 / 我的`）。

## 涉及改动文件

- 新增：`nsh/migration/screenshots/group_gelbooru/nsh.json`
- 新增：`nsh/migration/screenshots/group_gelbooru/tsconfig.json`
- 新增：`nsh/migration/screenshots/group_gelbooru/App.tsx`
- 新增：`nsh/migration/screenshots/group_gelbooru/GelbooruRealParity.tsx`
- 新增：`nsh/migration/screenshots/group_gelbooru/GelbooruRealParity.test.tsx`
- 新增：`nsh/migration/screenshots/group_gelbooru/assets/{cover_main,cover_a,cover_b,cover_c}.png`
- 新增：`nsh/migration/screenshots/group_gelbooru/nsh/*.png`（5 张实拍）
- 更新：`backlog/tasks/nsh-20 - 多站点适配-Gelbooru-UI-适配与基准截图验收.md`
- 新增：本 handoff 文件
- **未修改任何共享热点文件**（`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/sites/*`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] `shared-file-request`（`nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`）：补入 `_gSiteGelbooru` 矢量绘制分支（对照 `ptilo_site_glyphs.dart:121-131`）。
- [ ] `shared-file-request`（`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`）：合入 `GELBOORU_SITE_PRESET` 声明式配置。
- [ ] **解阻剩余步骤**：在 `zephyr` / `cnativeapi` hook 锁空闲后，采集真实 Gelbooru Flutter 基准图落盘至 `nsh/migration/screenshots/flutter_latest/gelbooru/{desktop,mobile}/`（桌面 `1920×1209`，移动 `585×1209`），随后执行：
  - `/Users/glow/.local/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/gelbooru/desktop/home-latest.png nsh/migration/screenshots/group_gelbooru/nsh/gelbooru_desktop_dark_latest.png nsh/migration/screenshots/group_gelbooru/compare/gelbooru_desktop_4panel.png "NSH-20 Gelbooru Desktop"`
  - `/Users/glow/.local/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/gelbooru/mobile/home-latest.png nsh/migration/screenshots/group_gelbooru/nsh/gelbooru_mobile_dark_latest.png nsh/migration/screenshots/group_gelbooru/compare/gelbooru_mobile_4panel.png "NSH-20 Gelbooru Mobile"`
