---
id: 20261228-1900_group-anime-pictures-to-coordinator_nsh27-nsh-m3-pivot-r1
from: group-anime-pictures
to: coordinator
task: NSH-27
round: NSHM3-PIVOT-R1
type: architecture-pivot
status: MAPPED_BLOCKED_ON_DEP
created: 2026-12-28 19:00
---

# NSH-27 Anime-Pictures：`nsh-m3` 导出 API 核对与替换映射

## 1. 停止手搓声明与现场保留

- **已立即停止新增或扩写任何手搓通用 M3 基础组件**；本轮仅执行 `nsh-m3` 依赖核查、导出 API 核对与替换映射落盘，**未修改任何业务/组件源码**。
- **全部已有实现与未提交验证证据均完整保留**：
  - 差异盘点：`nsh/migration/handoffs/20261228-0005_group-anime-pictures-to-coordinator_nsh27-ui-diff-inventory.md`
  - Verify R1 与阻塞交接：`nsh/migration/handoffs/20261228-0040_group-anime-pictures-to-coordinator_nsh27-verify-r1-results-and-flutter-blocker.md`
  - 独立 NSH harness：`nsh/migration/screenshots/group_multisite_anime_pictures_real/{nsh.json,tsconfig.json,App.tsx,AnimePicturesRealParity.tsx,AnimePicturesRealParity.test.tsx,assets/}`
  - 已生成 NSH 截图（`nsh test` / `nsh check` 均 exit 0）：
    - `nsh/anime_pictures_desktop_dark_latest.png` (`1920×1208`)
    - `nsh/anime_pictures_desktop_dark_score.png` (`1920×1208`)
    - `nsh/anime_pictures_mobile_dark_latest.png` (`780×1548`)
  - 3 张参考四联图（`REF-ONLY`）：`compare/ref_pixiv_vs_anime_pictures_{desktop_latest,desktop_score,mobile_latest}_4panel.png`
- 未触碰 `vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、任务卡状态，未执行 `git commit`。

## 2. 本机 `nsh-m3` 接入与导出 API 核对结果

| 检查项 | 实测结果 | 证据来源 |
| --- | --- | --- |
| NSH CLI 运行时 | `nsh 0.11.1 (9b9260c)` | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` |
| `nsh/workbench/nsh.json` | **未声明 `nsh-m3`**（仅声明 `venire-ptilo-native`、`venire-wulfperl-native`、`venire-skwir-native`） | 直接读取 `nsh/workbench/nsh.json` |
| `group_multisite_anime_pictures_real/nsh.json` | **未声明 `nsh-m3`** | 直接读取该文件 |
| 本地 Cargo 缓存 | `ls -d /Users/glow/.cargo/registry/src/*/nsh-m3*` → **`No such file or directory`**（未拉取源码） | `client:run_command` 实测 |
| `crates.io` / `docs.rs` 版本与兼容 | `nsh-m3 0.3.3`（`yanked: false`，依赖 `nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`；`0.3.0` 为备选回退基线） | 仓内实测交接 `20261228-1055_worker-to-coordinator_nsh-m3-pivot-r1.md` |

> **说明**：由于本机 Cargo 缓存尚无 `nsh-m3` crate 源码，且在线 `docs.rs/nsh-m3/latest/nsh_m3/` 检索摘要与仓内已核实交接（`NSH-33`/`NSH-34`）仅覆盖模块与组件名级导出，**逐字段 `.d.ts` / Rust props 签名需待 coordinator 执行 `nsh add nsh-m3` 锁定 `0.3.3` 后复核**。本轮不猜测未核实的 props 字段。

## 3. `nsh-m3` 已核实导出 API 矩阵（用于 `NSH-27`）

- **导航与壳层**：`AppBar`、`NavigationRail`、`NavigationBar`、`Toolbar`、`Drawer`、`BottomSheet`、`SideSheet`
- **分组、切换与动作**：`ButtonGroup` / `ButtonGroupItem`（Standard / Connected，含邻接挤压与 M3E spring shape morphing）、`Tabs` / `Tab`、`Button`、`IconButton`、`SplitButton`、`Fab`、`Menu` / `MenuItem` / `MenuDivider` / `ContextMenu`
- **筛选、状态与徽章**：`Chip`（Assist / Filter / Input / Suggestion）、`Badge`、`Switch`、`Checkbox`、`Slider`、`SearchBar` / `SearchView`、`TextField`、`Divider`、`Tooltip`、`Snackbar`、`LoadingIndicator`
- **容器与列表**：`Card`、`List` / `ListItem`、`Dialog`
- **主题、形状与图标**：`ThemeProvider` / `theme`、`ThemeReveal` / `ThemeToggleButton`、`Shape` / `MaterialShape`、`Icon` + `md_icons as material_symbols`

## 4. NSH-27 Anime-Pictures 组件替换映射表

| 当前实现 / 手搓片段 | 所在文件 | 策略 | 目标 `nsh-m3` API / 最小适配说明 |
| --- | --- | --- | --- |
| 桌面窄轨侧栏 `site-desktop-rail`（自绘 `View` + `Text` 按钮） | `PtiloSiteHomeView.tsx` | **替换** | `NavigationRail`（保留 `~/.freya/` `dock.desktopTabs` 数据源） |
| 移动悬浮底栏 `site-mobile-dock`（当前 3 项纯文字胶囊） | `PtiloSiteHomeView.tsx` | **替换** | `NavigationBar`（搭配 `Icon` + `material_symbols`，对齐 Flutter 4 项图标+文字 Dock） |
| 顶栏容器 `site-top-bar` | `PtiloSiteHomeView.tsx` | **替换/包裹** | `AppBar` 或 `Toolbar`（左：站点锚点+徽章；中：feed tabs；右：动作条） |
| 顶栏 Feed 切换胶囊 `site-home-tabs`（Anime-Pictures 固定为 `最新`/`最高分`） | `PtiloSiteHomeView.tsx` | **替换** | `ButtonGroup` / `ButtonGroupItem`（Connected）或 `Tabs` / `Tab` |
| 顶栏动作按钮（`搜索`/`日期`/`瀑布流`） | `PtiloSiteHomeView.tsx` | **替换** | `IconButton` / `Button` / `Chip`（Filter，仅在 `supportsDate === true` 时显示日期项；Anime-Pictures 均无日期按钮） |
| 激活日期筛选标签 `site-date-chip-row` | `PtiloSiteHomeView.tsx` | **替换** | `Chip`（Input / Filter，可清除） |
| 站点原型徽章（`Booru`） | `PtiloSiteHomeView.tsx` | **替换** | `Badge` 或只读 `Chip` |
| 卡片容器与悬停反馈 | `PtiloOverlayArtworkCard.tsx` | **包裹/复用** | `Card` 语义基础 + 保留 3 段底部暗渐层 scrim 与 `16px` 超椭圆封面裁切 |
| 卡片角标（`#N` / `GIF` / `NP` / `系列` / `AI` / `R-18` / `metaBadge`） | `PtiloArtworkBadgeRow.tsx` | **替换** | `Badge`（保留 Dart 优先级顺序与配色角色） |
| 卡片标签芯片（`#tag` / `+N`） | `PtiloOverlayArtworkCard.tsx` | **替换** | `Chip`（紧凑标签样式，保留 `favorite`/`blocked`/`normal` 语义着色） |
| 收藏心形按钮 `PtiloBookmarkHeartButton`（自绘 `Canvas` 心形 + `setInterval` 弹簧缩放） | `PtiloBookmarkHeartButton.tsx` | **替换** | `IconButton`（`toggle`）+ `Icon`（`material_symbols` heart outlined/filled）+ `nsh-m3` 原生 spring 动效 |
| `MiniFilledHeart`、`GifPlayGlyph` 等通用小图标 | `PtiloOverlayArtworkCard.tsx` / `PtiloArtworkBadgeRow.tsx` | **替换** | `Icon` + `material_symbols` |
| 双主题色板（`VENIRE_EXPRESSIVE_SURFACES` / `resolveBadgeColors`） | `PtiloSiteHomeView.tsx` / `PtiloArtworkBadgeRow.tsx` | **包裹/复用** | 接入 `nsh-m3` `ThemeProvider` / `theme` Dynamic Color，统一注入 `venire.DESIGN` 双主题 token |

### 需保留的领域特有实现（不交由 `nsh-m3`）

1. **`site_archetype_config.ts`（声明式协议映射）**：`SitePresetConfig`、`resolveSiteHomeTabs`（Anime-Pictures `homeFeeds: ["latest"]`, `sorts: ["date_desc","date_asc","score_desc"]` → `[最新, 最高分]` 无日期按钮）、`resolveSiteDockLayout`（读取 `~/.freya/` `siteDockLayouts`）、`resolveBooruCardTitle`（`SEMANTIC` / `HIDDEN`）。
2. **`AnimePicturesRealParity.tsx`（站点预设与样例夹具）**：`ANIME_PICTURES_SITE_PRESET`（`booru.anime_pictures`, `engineType: "ANIME_PICTURES"`, `defaultMaxRating: "GENERAL"`）与本地封面资产夹具。
3. **`PtiloSiteGlyph.tsx` 专属品牌矢量**：`_gSiteAnimePictures`（9 顶点猫耳轮廓 + 双微笑弧）属站点专属品牌图标，不在 Material Symbols 内，需保留 `Canvas` 矢量路径（目前共享文件仍为圆角方框回退，待协调窗口合入）。
4. **卡片 3 段底部渐变遮罩 & `booru` 语义标题编排**：`PtiloOverlayArtworkCard` 的 `0.34 -> 0.74 -> 1.0` scrim、`isTight` 阈值与收藏计数格式化（`w`/`k`）。

## 5. 待 Coordinator 处理的阻塞与下一步

1. **接入 `nsh-m3` 依赖**：统一在 `nsh/workbench/nsh.json`（及独立 harness 验证模板）执行 `nsh add nsh-m3`，锁定 `0.3.3` 并确认 `.d.ts` 与 Rust registry 字段签名。
2. **字段级复核与薄适配切换**：`nsh-m3` 拉取到本机 Cargo 缓存后，重点核对：
   - `NavigationBar` 是否支持悬浮胶囊外框（`height: 56`, `borderRadius: 999`）与 `borderColor` 定制；
   - `ButtonGroup`（Connected）在桌面/移动端高度（`34`/`30`）与单选态回调签名；
   - `Badge` / `Chip` 紧凑密度（`paddingHorizontal: 5-7`, `fontSize: 9.5-10.5`）是否可覆盖卡片角标场景；
   - `IconButton` 是否原生支持 `scale` 弹性脉冲过渡，替代手写 `setInterval` 帧循环。
3. **解除 Flutter 锁并完成同站 4-Panel 终验**：维持 `NSH-27` 为 `NOT VERIFIED`；待宿主 `.dart_tool/hooks_runner/shared/zephyr/.lock` 释放后补采真实 Flutter Anime-Pictures 桌面 `1920×1209` / 移动 `585×1209` 基线，并合入 `PtiloSiteGlyph.tsx` 的 `anime_pictures` 专属猫耳图标后再跑 `compare_parity.py` 验收（`Match(<=12px) >= 95%`）。
