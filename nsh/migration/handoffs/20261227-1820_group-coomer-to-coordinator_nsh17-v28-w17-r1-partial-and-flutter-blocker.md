---
id: 20261227-1820_group-coomer-to-coordinator_nsh17-v28-w17-r1-partial-and-flutter-blocker
from: group-coomer
to: coordinator
task: NSH-17
type: handoff
status: open
created: 2026-12-27 18:20
---

## 摘要

`[V28-W17-R1]` 已认领 `NSH-17`（ordinal `17000`，依赖 `NSH-13`、`NSH-14`），完成 Coomer Flutter/Dart 真源 UI 差异盘点，并在独立目录 `nsh/migration/screenshots/group_coomer/` 建立零热点冲突的隔离 harness、跑通 `nsh build --offline` 与 `nsh test --offline --target macos --headless` 并采集 5 张桌面/移动端 NSH 截图。因 `nsh/migration/screenshots/flutter_latest/coomer/` 真实 Flutter 基线尚不存在，本轮如实标为 **`PARTIAL` / `BLOCKED`**（未伪造 `compare_parity.py` 四联图、`MAE` / `Match(<=12)` 或 `VERIFIED`）。

## 实测与验收证据

- **环境核对**：`/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（Engine running pid 47117，synced，设备 `glow-air`）；`nsh 0.11.1 (9b9260c)`；`uv 0.12.15`；`vendor/ptilo` 分支 `venire`，HEAD `27bc6bf9c`。
- **命令与退出码**（目录：`nsh/migration/screenshots/group_coomer/`）：
  - `nsh check --offline` → `exit 1`（原因：`group_coomer has no tsconfig.json: nsh init ... adds one`）
  - `nsh build --offline` → `exit 0`（`Built App.tsx into .nsh/out (32.1 KB js, 141.8 KB bytecode, 4 assets, 7ms)`）
  - `nsh test --offline --target macos --headless` → `exit 0`（`1 test: 1 passed, 0 failed (2.4s)`，零警告）
- **原图路径与实测分辨率**（均位于 `nsh/migration/screenshots/group_coomer/nsh/`）：
  - `coomer_desktop_dark_latest.png` — `1920 × 1210` RGBA
  - `coomer_desktop_dark_day.png` — `1920 × 1210` RGBA
  - `coomer_desktop_light_day.png` — `1920 × 1210` RGBA
  - `coomer_desktop_dark_following.png` — `1920 × 1210` RGBA
  - `coomer_mobile_dark_latest.png` — `586 × 1210` RGBA
- **4-Panel Parity（`compare_parity.py`）**：`BLOCKED`（`nsh/migration/screenshots/flutter_latest/coomer/` 不存在，无真实 Coomer Flutter 基线截图，故未运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）。
- **Motion Keyframe Filmstrip**：`N/A`（Coomer 无独立定制动画，复用 `creator_archive` 通用转场）。

## Coomer UI 差异清单（对照 Flutter/Dart 真源）

1. **原型与路由**（`ptilo_site_archetype.dart`、`ptilo_direct_site_catalog.dart`）：
   - `coomer` 归属 `creatorArchive`（`creator_archive`），仅放行站点浏览 Tab `FOLLOWING`（文案改为「关注创作者」）与 `SEARCH`（「搜索」），加全局资产脊柱。
   - **差异/缺口**：`kPtiloQuickSiteTemplates` **未包含 `coomer` 预设模板**（仅有 `pawchive`、`kemono`）；Coomer 通过 `buildPtiloDirectSiteCatalog` 第 3 步从已启用 QuickJS 插件自动注入。
2. **图标资产**（`ptilo_site_logo.dart`、`ptilo_site_glyphs.dart`）：
   - 统一 Glyph 模式下，`coomer` 拥有独立矢量 `_gSiteCoomer`（C 弯月弧 + 右侧双星点，`ptilo_site_glyphs.dart:347-352`），与 `kemono` 狐头清晰区分。
   - **差异/缺口**：原图标回退模式下，`_bundledSiteIconAssetFile('coomer')` 写为 `'kemono' || 'coomer' => 'kemono.png'`，**没有独立 `coomer.png` 资产**，与任务卡提示一致。
3. **顶栏与首页 Tab**（`ptilo_site_top_tabs.dart`、`ptilo_top_bar_config.dart`、`ptilo_qjs_coomer.dart`）：
   - `coomerQjsManifest` 声明 `navigation: home -> [latest, day, week, month]`，顶栏上下文 ID 复用 `archiveHome`（归档首页）与 `archiveFollowing`（归档关注）。
   - `PtiloPawchiveCreatorsView` 在存在 `>= 2` 个来源平台（如 `onlyfans`、`fansly`、`candfans`）时自动展示平台筛选顶部 Tab。
4. **移动 Dock**（`ptilo_floating_bottom_dock.dart`）：
   - `creatorArchive` 默认移动 Dock 顺序为 `[recommend(首页), search(搜索), following(关注创作者), library(收藏), me(我的)]`，区别于 Pixiv 的 `[recommend, discover, following, me]` 与 Booru 的 `[recommend, search, library, downloads, me]`。
5. **搜索方言与缺口**（`ptilo_visual_search_builder.dart`）：
   - `coomerQjsBundle` 的 `parseSearchQuery` 支持 `tag:` 与 `service:` 词元及全文关键词检索；
   - **差异/缺口**：`ptiloVisualSearchSchemaFor('coomer')` 目前返回 `null`（`_normalizeVisualSiteKey` 仅处理了 `pawchive` 与 `kemono`），导致 Coomer 缺失可视化搜索生成器 Schema。
6. **卡片元信息与默认设置**（`ptilo_qjs_coomer.dart`、`freya_defaults.ts`）：
   - 卡片需呈现标题、创作者（`service / user`）、来源平台徽章、媒体类型与附件数（`gallery` / `video` / `attachment`）、收藏数与发布时间；无 Booru `characters · copyright` 语义标题。
   - `FREYA_PTILO_DEFAULTS.download.saveWhileReading.coomer` 为 **`true`**（与 `kemono: false` 不同）。

## 涉及改动文件（严格在写域内）

- `nsh/migration/screenshots/group_coomer/.gitignore`
- `nsh/migration/screenshots/group_coomer/nsh.json`
- `nsh/migration/screenshots/group_coomer/App.tsx`
- `nsh/migration/screenshots/group_coomer/CoomerRealParity.tsx`
- `nsh/migration/screenshots/group_coomer/CoomerRealParity.test.tsx`
- `nsh/migration/screenshots/group_coomer/assets/*.png`（自 `group_multisite_danbooru_real/assets/` 复制）
- `nsh/migration/screenshots/group_coomer/nsh/*.png`（5 张实测截图）
- `backlog/tasks/nsh-17 - 多站点适配-Coomer-UI-适配与基准截图验收.md`
- `nsh/migration/handoffs/20261227-1820_group-coomer-to-coordinator_nsh17-v28-w17-r1-partial-and-flutter-blocker.md`

（未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。）

## 需要对方处理的事项 / 共享文件变更单

- [ ] **共享 `@venire/ui` 变更请求（供 `coordinator` 统一合入）**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：新增 `COOMER_SITE_PRESET`（`archetype: "creator_archive"`，`homeFeeds: ["latest", "day", "week", "month"]`，`topBarPageId: "archiveHome"`）。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：补入 `_gSiteCoomer` 矢量绘制逻辑（已于 `group_coomer/CoomerRealParity.tsx` 验证）。
- [ ] **Flutter 基线阻塞**：需在宿主采集 `Coomer` 真实 App 桌面端 `1920×1209` 与移动端 `585×1209` 截图并落盘至 `nsh/migration/screenshots/flutter_latest/coomer/{desktop,mobile}/`，随后执行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联对比图与实测 `MAE` / `Match(<=12)`。
- [ ] **可选 Dart 真源修补评估**：补充 `coomer.png` 独立图标资产、`kPtiloQuickSiteTemplates` 条目及 `ptiloVisualSearchSchemaFor('coomer')` Schema。
