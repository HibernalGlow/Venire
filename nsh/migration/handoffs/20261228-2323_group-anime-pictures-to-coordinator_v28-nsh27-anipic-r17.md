# Hand-off: `[V28-NSH27-ANIPIC-R17]` — Anime-Pictures 隔离 Harness 升级至 `nsh-m3@0.3.3` 与状态诚实核对

- **From**: `@group-anime-pictures`
- **To**: `@coordinator`
- **Timestamp**: `2026-12-28T23:23:00-08:00`
- **Task**: `NSH-27`（`V28-NSH27-ANIPIC-R17`）
- **Status**: `PARTIAL` / `BLOCKED`（未达 `95%`，不标记 `VERIFIED`）

## 1. 路径勘误与改动文件

- **目录说明**：`nsh/migration/screenshots/group_anime_pictures/` 不存在，实际既有隔离 harness 目录为 **`nsh/migration/screenshots/group_multisite_anime_pictures_real/`**。本轮仅修改该真实目录与 `nsh-27` 卡，未新建重复目录，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

1. `nsh/migration/screenshots/group_multisite_anime_pictures_real/tsconfig.json`
   - 补齐 `nsh-m3` 与 `nsh-m3/icons/*` 路径映射（对齐 `group_page_recommend` 与 `group_yandere`）。
2. `nsh/migration/screenshots/group_multisite_anime_pictures_real/AnimePicturesRealParity.tsx`
   - 升级为 `VenireExpressiveThemeProvider`（`customSeedColor={ANIME_PICTURES_SITE_PRESET.accentColor}`，`scheme="expressive"`，`appearanceOverride`）。
   - 替换通用控件为 `nsh-m3@0.3.3` 真实导出组件：`NavigationRail`/`NavigationRailItem`（桌面侧栏）、`NavigationBar`/`NavigationBarItem`（移动底栏）、`ButtonGroup`/`ButtonGroupItem`（固定 `[最新, 最高分]` 两 Tab，无日期按钮）、`Badge`（`Booru` 原型、排行 `#N`、评级 `G`/`S`）、`Card`（作品卡片）、`IconButton`（布局模式与深浅色切换）。
   - 保留领域逻辑：`ANIME_PICTURES_SITE_PRESET`、`AnimePicturesGlyphPreview`（猫耳品牌矢量预览）、`resolveSiteHomeTabs`、`resolveSiteDockLayout` 与 `resolveBooruCardTitle`（回退 `fallbackTitle`）。
3. `nsh/migration/screenshots/group_multisite_anime_pictures_real/AnimePicturesRealParity.test.tsx`
   - 保留声明式 2-Tab 解析与无日期按钮断言，新增 `toggle-layout`（瀑布 ↔ 网格）、桌面浅色与移动浅色截图用例。
4. `backlog/tasks/nsh-27 - 多站点适配-Anime-Pictures-UI-适配与基准截图验收.md`
   - 状态由 `To Do` 推进为 `In Progress`（AC #2 勾选，AC #1/#3/#4 诚实保持未勾选并标注阻塞，不虚标 `VERIFIED`）。

## 2. 命令与退出码

| 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| `ls -laR flutter_latest/anime_pictures/` | `nsh/migration/screenshots` | `0` | `desktop/` 与 `mobile/` 目录均存在，但均为 **0 个文件**（无真实 Flutter 基线） |
| `nsh check --offline` | `group_multisite_anime_pictures_real` | `0` | `✓ No type errors in .`（一次通过，零 TS 错误） |
| `nsh test --offline --target macos --headless` | `group_multisite_anime_pictures_real` | `1` | `[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`（`nsh.json` 未锁定 `nsh-m3@0.3.3` 或配置离线 alias） |

## 3. 阻塞与后续建议（供 Coordinator 裁决）

1. **AC #1 / AC #4（真实 Flutter 基线为空）**：`nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile}/` 为空目录，无法运行 `compare_parity.py` 四联图对比与 `MAE`/`Match(<=12)` 计算。
2. **离线测试打包**：`group_multisite_anime_pictures_real/nsh.json` 与 `group_yandere/nsh.json` 一样未锁定 `nsh-m3@0.3.3` 运行时依赖；建议由总控统一决定是为独立站点 harness 锁定 `nsh-m3@0.3.3` 还是统一通过 `workbench` 挂载验证。
3. **AC #3 共享组件待合入**：共享 `PtiloSiteGlyph.tsx` / `site_archetype_config.ts` 仍缺 `anime_pictures` 专属预设与猫耳图标，共享 `PtiloSiteHomeView.tsx` 仍未迁至 `nsh-m3@0.3.3`。
