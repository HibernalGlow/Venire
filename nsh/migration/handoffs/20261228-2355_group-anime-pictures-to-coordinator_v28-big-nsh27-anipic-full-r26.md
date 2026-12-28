# Handoff: group-anime-pictures → coordinator (V28-BIG-NSH27-ANIPIC-FULL-R26)

- **Task ID**: `NSH-27` (`[多站点适配] Anime-Pictures UI 适配与 Flutter 基准截图验收`, `ordinal: 27000`)
- **Timestamp**: `2026-12-28T23:55:00-08:00`
- **Status**: `PARTIAL` / `BLOCKED`（**未达 95%，未标记 `VERIFIED`**）
- **Modified Files**:
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/AnimePicturesRealParity.tsx`
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/AnimePicturesRealParity.test.tsx`
  - `backlog/tasks/nsh-27 - 多站点适配-Anime-Pictures-UI-适配与基准截图验收.md`
  - `nsh/migration/handoffs/20261228-2355_group-anime-pictures-to-coordinator_v28-big-nsh27-anipic-full-r26.md`（本文件，新增）
- **Forbidden Paths Untouched**: `App.tsx`, `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`, `vendor/`, `flutter/`；未执行 `git commit`。

## 1. R26 完成项

1. **审计范围确认**：`grep -rn "anime_pictures\|AnimePictures\|anime-pictures" nsh/packages/ nsh/workbench/src/` 返回 0 命中，当前全部 Anime-Pictures NSH UI/契约/测试代码位于隔离目录 `nsh/migration/screenshots/group_multisite_anime_pictures_real/`。
2. **复用 `nsh-m3@0.3.3` 原生组件**（零手搓通用 M3 组件）：
   - `Card`（作品卡片、空状态卡片、错误状态卡片）
   - `Chip`（`variant="filter"` 快速标签筛选：`全部`/`ptilopsis`/`landscape`/`hatsune_miku`）
   - `Button`（空态 `恢复示例`、错误重试 `重试`、分页 `加载更多` 与禁用尾态 `已显示全部`）
   - `ButtonGroup` / `ButtonGroupItem`（声明式 2-Tab `[最新, 最高分]`，严格无日期选择器）
   - `Badge`（原型 `Booru`、榜单 `#1`、分级 `G`/`S`）
   - `IconButton`（`瀑布`/`网格`、`Energy`/`常规`、`暗`/`亮`）
   - `NavigationRail` / `NavigationRailItem`（桌面端）与 `NavigationBar` / `NavigationBarItem`（移动端）
3. **清零硬编码审计与补充边界**：
   - 清零 2 处硬编码 hex（`#2B6CB0`、`#EBF4FF`/`#FFFFFF`），`ANIME_PICTURES_SITE_PRESET.accentColor` 置为空串 `""`，所有品牌徽标与画布描边改为读取 `theme().colors.primary` / `theme().colors.onPrimary`。
   - 主题接入 `VenireExpressiveThemeProvider`，支持 `preset={isEnergy() ? "energy" : "indigoNight"}` 与 `appearanceOverride={isDark() ? "dark" : "light"}`。
   - 全量交互节点、卡片、图标、按钮、标签与图片补齐中文 `accessibilityLabel`。
   - 卡片与页头长标题改用 NSH 原生 `class="line-clamp-1"` + `textOverflow: "ellipsis"`（零 `numberOfLines`、零内联 `<svg>`）。
   - 补齐 `ready` / `empty` / `error` 三态切换与分页边界（`ANIME_PICTURES_PAGE_SIZE = 4`、8 项样例数据，含超长语义标题验证截断）。
   - 修复 `item.tags` 可空类型守卫（`(item.tags ?? []).some(...)`）。
4. **测试扩充**（`AnimePicturesRealParity.test.tsx`）：
   - 测试 1：声明式 2-Tab 解析、`accentColor === ""`、分页数据量与语义标题契约。
   - 测试 2：桌面（`960×604`）与移动（`390×806`）双尺寸 × 暗 / 亮 / Energy 三主题 + 瀑布/网格布局切换 + `最高分` 排行角标且无 `日期` 按钮。
   - 测试 3：分页加载更多至禁用尾态 `已显示全部`、标签筛选 `landscape`（`已显示 2 / 2 项`）、空态 `恢复示例` 与错误态 `重试`。

## 2. 实测命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `grep -rnE "#[0-9a-fA-F]{3,8}\|numberOfLines\|<svg" AnimePicturesRealParity.tsx AnimePicturesRealParity.test.tsx` | `1`（0 命中） | 硬编码 hex、`numberOfLines`、内联 `<svg>` 全部清零 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline` | `0` | `✓ No type errors in .` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless AnimePicturesRealParity.test.tsx` | `1` | `[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`（`group_multisite_anime_pictures_real/nsh.json` 未锁定 `nsh-m3@0.3.3` 运行时依赖或离线 alias） |

## 3. 遗留阻塞与协调建议

1. **AC #1 / AC #4（Flutter 基准缺失）**：`nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile}/` 仍为空目录（0 张 PNG），无法生成真实 `compare_parity.py` 四联图及 `MAE`/`Match(<=12px)`；不得标记 `VERIFIED`。
2. **离线运行时打包阻塞**：建议 `coordinator` 为隔离 harness 提供统一的 `nsh-m3@0.3.3` 离线 resolve alias / lockfile 方案，解除 `[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'` 后重跑 `AnimePicturesRealParity.test.tsx` 生成 7 张新版截图。
3. **AC #3 共享热点待合入**：共享 `PtiloSiteGlyph.tsx`、`site_archetype_config.ts` 与 `PtiloSiteHomeView.tsx` 仍需 `coordinator` 统一合入 `anime_pictures` 预设与 `nsh-m3@0.3.3` 迁入。
