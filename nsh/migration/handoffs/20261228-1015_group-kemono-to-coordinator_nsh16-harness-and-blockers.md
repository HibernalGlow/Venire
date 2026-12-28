---
id: 20261228-1015_group-kemono-to-coordinator_nsh16-harness-and-blockers
from: group-kemono
to: coordinator
task: NSH-16
type: blocker
status: open
created: 2026-12-28 10:15
---

## 摘要

已认领并完成 `NSH-16`（Kemono，`creator_archive` 原型）的 Flutter/Dart 真源 UI 差异盘点与独立隔离 harness `nsh/migration/screenshots/group_kemono/`（复用 `@venire/ui` `PtiloSiteHomeView`），`nsh check --offline` 与 `nsh build --offline` 均通过（`exit 0`）。当前状态为 **`BLOCKED` / `PARTIAL`**（未标 `VERIFIED`）：无真实 Kemono Flutter 基准截图，且本机 Zeron Engine IPC 未监听 `127.0.0.1:27654`，回退到受限沙箱执行 `nsh test --offline --target macos --headless` 时 `nsh-macos-host` 因 `com.apple.hiservices-xpcservice` 被拦截超时。

## Kemono UI 差异盘点（对照 `vendor/ptilo` `venire` `27bc6bf9c`, `2026-12-26`）

1. **站点身份与原型映射**（`ptilo_site_archetype.dart:154-162, 328-337`、`ptilo_external_engine_resolver.dart:33-37`、`ptilo_qjs_kemono.dart:1-4`）：
   - 规范键 `kemono`（别名 `prisma.kemono`），原型 `creator_archive`（徽标 `归档`），引擎 `creator_archive`，主色 `#C05621`，图标 `KM`（`_gSiteKemono` / `kemono.png`）。
   - 内容类型：`["article", "gallery", "video", "attachment"]`；支持 `getNavigation`, `search`, `popular`, `getDetail`, `getComments`, `getRelated`, `getRevisions`, `getCreators`, `creatorPosts`, `creatorProfile`, `creatorTags`, `creatorLinks`, `creatorAnnouncements`, `creatorFancards`, `searchHash`, `getFavorites`, `toggleFavorite`, `toggleFollow`, `buildWebLinks`。
2. **导航与顶栏 Tab**（`ptilo_site_top_tabs.dart:71`、`ptilo_floating_bottom_dock.dart:49-55`）：
   - 侧栏浏览 Tab：`FOLLOWING`（重命名为 **关注创作者**）+ `SEARCH`（**搜索**）+ 全局资产脊柱。
   - 首页声明式 Tab（4 项，无 `random`）：`[最新, 日榜, 周榜, 月榜]`。
   - 关注创作者页（`PtiloPawchiveCreatorsView`）：当关注创作者涉及 ≥2 个来源平台时，顶栏动态出现 `all / fanbox / patreon / fantia / gumroad / discord ...` 筛选 Tab。
   - 移动端 Dock（`creator_archive` 默认脊柱）：`['recommend' (首页), 'search' (搜索), 'following' (关注创作者), 'library' (收藏), 'me' (我的)]`（与 Booru 原型将 `downloads` 替换为 `following`）。
3. **搜索与可视化生成器**（`ptilo_visual_search_builder.dart:344-358`）：
   - 方言 `PtiloVisualSearchDialect.creatorArchive`（全文关键词检索，不支持 Booru 标签语法），`engineBadge: 'Kemono API v1'`。
   - 平台过滤（`service:`）：Patreon / Fanbox / Fantia / Gumroad / 爱发电 / Boosty / Discord / DLsite / SubscribeStar。
   - 快捷归档标签（`tag:`）：`['psd', 'highres', 'animation', 'sketch', 'commission', 'fanbox']`。
4. **认证与设置项**（`ptilo_site_login_dialog.dart:24, 35, 61-62`）：
   - 认证模式 `PtiloSiteAuthStyle.cookieOnly`（粘贴 `session` Cookie，通过 `getFavorites(type: 'artist')` 验证有效性）；官方登录路径 `/authentication/login`（主机见 `ptilo_site_login_dialog.dart:35`）；不支持四级 `sensitive` 评级开关。
5. **当前 `@venire/ui` 共享组件缺口（待 coordinator / 后续波次合入）**：
   - `site_archetype_config.ts` 尚未注册 `KEMONO_SITE_PRESET`（仅存在 `DANBOORU_SITE_PRESET`）。
   - `resolveSiteDockLayout` 仅对 `booru` / `comic` 实现了无覆盖时的移动端默认脊柱，未补齐 `creator_archive` 的 `["recommend", "search", "following", "library", "me"]`。
   - `PtiloSiteHomeView.tsx` 尚未提供创作者归档专属的来源平台筛选 Tab（`service:`）与附件类型徽标视图。

## 实测与验收证据

- OpenSpec / DESIGN 与真源核对：已读 `AGENTS.md`、`venire-dev`、`flutter-to-nsh-migration`、`handoffs/README.md`、`nsh-16` 任务卡及上述 Dart 真源。
- `zeron status`：
  - `exitCode=0`；`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
  - MCP `whoami` / `list_devices` 返回 `401 Unauthorized`（IPC 未监听）。
- 独立 harness 验证（`cwd=nsh/migration/screenshots/group_kemono/`，`nsh 0.11.1 (9b9260c)`）：
  - `nsh check --offline` → `exitCode=0`（`✓ No type errors in .`）
  - `nsh build --offline` → `exitCode=0`（`✓ Built App.tsx into .nsh/out (56.0 KB js, 165.1 KB bytecode, 4 assets, 41ms)`）
  - `nsh test --offline --target macos --headless` → `TEST_EXIT=1`：
    - 禁用网络沙箱下：`cannot start a dev server: Operation not permitted (os error 1)`
    - 允许本地端口下：60s 超时，`nsh-macos-host`: `IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.`
- 4-Panel Parity：待采集（缺 `nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/` 真实基线，且沙箱阻塞 `nsh-macos-host` 出图）。
- Motion Keyframe Filmstrip：`N/A`（本轮尚未采集基线帧）。

## 涉及改动文件（严格在写域内，未 git commit）

- `nsh/migration/screenshots/group_kemono/.gitignore`
- `nsh/migration/screenshots/group_kemono/nsh.json`
- `nsh/migration/screenshots/group_kemono/tsconfig.json`
- `nsh/migration/screenshots/group_kemono/App.tsx`
- `nsh/migration/screenshots/group_kemono/KemonoRealParity.tsx`
- `nsh/migration/screenshots/group_kemono/KemonoRealParity.test.tsx`
- `nsh/migration/screenshots/group_kemono/assets/*.png`（复制自现有 Wallhaven harness 测试资源）
- `backlog/tasks/nsh-16 - 多站点适配-Kemono-UI-适配与基准截图验收.md`
- `nsh/migration/handoffs/20261228-1015_group-kemono-to-coordinator_nsh16-harness-and-blockers.md`

## 需要对方处理的事项 / 剩余步骤

- [ ] 在非沙箱本机终端（或恢复 Zeron Engine IPC `127.0.0.1:27654` 后）运行 `nsh/migration/screenshots/group_kemono/` 的 `nsh test --offline --target macos --headless`，采集桌面 `1920×1208` / 移动 `586×1208` NSH 截图。
- [ ] 采集真实 Kemono Flutter 基准截图落盘至 `nsh/migration/screenshots/flutter_latest/kemono/{desktop,mobile}/`，随后用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联对比图并校验 `Match(<=12px) >= 95%`。
- [ ] （共享热点变更单）请 `coordinator` 在合入波次中向 `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 增补 `KEMONO_SITE_PRESET` 与 `creator_archive` 移动端默认 Dock 脊柱。
