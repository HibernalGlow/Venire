# 【V28-R62-NSH66-WATERFALL-CUSTOM-UI】瀑布流自定义样式设置面板与 `freya_defaults.ts` 默认值接线核查

- **日期**：2026-12-28
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`nsh/migration/handoffs/20261228-r55_nsh66-freya-waterfall.md`、`nsh/migration/handoffs/20261228-r58_nsh66-waterfall-matrix.md`、`nsh/migration/handoffs/20261228-r60_nsh66-waterfall-defaults.md`
- **交接方**：`worker (r62)` → `coordinator`
- **结论状态**：`PARTIAL`（完成 `PtiloSettingsPage.tsx` 画框预览区 bug 修复、全量 23 个设置键接线核查、以及新增可实跑的 `bun:test` 契约单测 **`6 pass, 0 fail, 107 expect()`**；因 Zeron IPC 未监听、`nsh test --offline` 及真实双端四联图尚未在本轮产出，**不标为 `VERIFIED`**）
- **约束检查**：未修改 `vendor/`、未修改 `nsh/workbench/App.tsx`、未修改 `nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/`、未执行 `git commit`。

## 1. 核查结果与接线矩阵

对 `nsh/` 下 1,212 个 `.ts`/`.tsx` 文件（跳过 `node_modules`/`target`/`dist`/`.git`/`screenshots`/`archive`）执行了瀑布流设置键接线扫描，并逐行核对了 `PtiloSettingsPage.tsx`（`renderCards`）、`CardDensityCustomizerShowcase.tsx`、`freya_defaults.ts`、`freyaSharedStore.ts`、`PtiloMasonryGrid.tsx`、`PtiloOverlayArtworkCard.tsx`、`PtiloArtworkBadgeRow.tsx`、`expressive_theme.tsx` 与 `venire_theme.ts`。

### 1.1 已与 `freya_defaults.ts` / `freyaSharedStore.ts` / 组件打通的核心项

| 设置键 (`cards.*`) | `FREYA_PTILO_DEFAULTS.cards` | 命中文件数 | 接线位置摘要 |
| --- | --- | ---: | --- |
| `cards.cardCornerRadiusDp` | `8` | 14 | `PtiloSettingsPage`、`PtiloLibraryPage`、`PtiloRecommendPage`、`freyaSharedStore`、`PtiloOverlayArtworkCard`（默认 `8`） |
| `cards.cardGridSpacingDp` | `12` | 16 | `PtiloMasonryGrid`（`[4, 24]`）、`PtiloSettingsPage`、`PtiloLibraryPage`、`PtiloRecommendPage`、`freyaSharedStore` |
| `cards.cardMinWidthDp` | `210` | 16 | `PtiloMasonryGrid`（`[140, 320]`）、`PtiloSettingsPage`、`PtiloRecommendPage`、`freyaSharedStore` |
| `cards.cardInfoStyle` | `"overlay"` | 13 | `PtiloSettingsPage`、`PtiloRecommendPage`、`freyaSharedStore`、`freyaSharedStoreHelpers`、`ptilo_artwork_feed.tsx` |
| `cards.feedLayoutMode` | `"masonry"` | 13 | `PtiloSettingsPage`、`freyaSharedStore`、`freyaSharedStoreHelpers`、`settings_dynamic_stage_contract.ts` |
| `cards.cardAspectMode` | `"MASONRY"` | 15 | `PtiloSettingsPage`、`PtiloRecommendPage`、`PtiloMePage`、`freyaSharedStore` |
| `cards.cardShowTags` | `true` | 9 | `PtiloSettingsPage`、`PtiloRecommendPage`、`freyaSharedStore`、`PtiloOverlayArtworkCard` |
| `cards.cardTagDisplayMode` | `"FAVORITES_ONLY"` | 8 | `PtiloSettingsPage`、`freyaSharedStore`、`PtiloOverlayArtworkCard` |
| `cards.cardShowAiBadge` | `true` | 9 | `PtiloSettingsPage`、`PtiloRecommendPage`、`freyaSharedStore`、`PtiloOverlayArtworkCard` / `PtiloArtworkBadgeRow` |
| `cards.cardCompactBookmarkCount` | `true` | 7 | `freyaSharedStore`、`freyaSharedStoreHelpers`、`PtiloOverlayArtworkCard` |
| `cards.masonryMultiImageCarousel` | `true` | 8 | `PtiloSettingsPage`、`PtiloRecommendPage`、`freyaSharedStore`、`PtiloArtworkBadgeRow`（`showMultiImageBadge`） |

### 1.2 本轮发现的 Bug 与未接线缺口

1. **已修复 — `PtiloSettingsPage.tsx` `renderCards` 预览区 bug（第 492、502 行）**：
   - **修复前**：点击「经典」写入 `"classic"`，但预览摘要判断为 `infoStyle === "overlay" ? "叠层" : infoStyle === "below" ? "图下栏" : "纯图"`，导致选中 `"classic"` 时错误显示「纯图」；且内容显隐只判断 `infoStyle !== "pure"`，未覆盖 `"minimal"`。
   - **修复后**：改为 `infoStyle !== "pure" && infoStyle !== "minimal"` 以及 `infoStyle === "overlay" ? "叠层" : infoStyle === "classic" || infoStyle === "below" ? "经典" : "纯图"`。
2. **仅 UI 写入、尚未接入 `freya_defaults.ts` / 卡片 props 的设置项（11 项，需后续波次决策是否补齐）**：
   - 标题/元数据显隐：`cards.cardShowTitle`（仅 `PtiloSettingsPage.tsx` + 旧 `LaneAApp.tsx`）、`cards.cardShowBookmarks`（1 文件）、`cards.cardShowAuthor`（1 文件）、`cards.cardShowAuthorAvatar`（1 文件）。
   - 角标独立开关：`cards.cardShowPageBadge`（1 文件；当前多图角标走 `cards.masonryMultiImageCarousel`）、`cards.cardShowRankBadge`（1 文件）、`cards.cardShowR18Badge`（1 文件）。
   - 边框/阴影/交互：`cards.cardBorderWidthDp`（2 文件）、`cards.cardElevationDp`（2 文件）、`cards.autoTwoColumn`（1 文件）、`cards.longPressPreview`（1 文件）。
3. **旧 Showcase 漂移 — `nsh/workbench/CardDensityCustomizerShowcase.tsx`**：
   - `DEFAULT_CARD_DENSITY_CONFIG.cornerRadiusDp` 仍为 `14`（与 canonical `8dp` 不一致）；
   - 仍使用非 canonical 键 `cards.aspectMode` / `cards.infoStyle`（canonical 为 `cards.cardAspectMode` / `cards.cardInfoStyle`）；
   - 直接读取静态 `VENIRE_EXPRESSIVE_SURFACES.dark/light` 而非 `useVenireExpressiveTheme()`。本轮未做大重构以避免并行冲突，留待后续清理。
4. **动态主题对齐结论（`useVenireExpressiveTheme()`）**：
   - `PtiloOverlayArtworkCard.tsx`、`PtiloArtworkBadgeRow.tsx`、`PtiloSettingsPage.tsx` 均已接入 `useVenireExpressiveTheme()`；
   - `PtiloOverlayArtworkCard.tsx` 与 `PtiloArtworkBadgeRow.tsx` 未残留硬编码旧绿（`#5D7A44`/`#47672E`/`#ACD28B`/`#314E19`/`#C9EEA7`）；
   - `expressive_theme.tsx` 确认 AMOLED 暗色覆盖 `surface`/`background`/`surfaceContainerLowest` 为 `#000000`、`surfaceContainerLow` 为 `#0A0C0E`；
   - `VENIRE_ENERGY_SURFACES` 键名为 `neutralInk`（而非 `onSurface`），`dark.canvas = "#000000"`、`light.canvas = "#FFFFFF"`。

## 2. 本轮改动清单

1. `nsh/workbench/pages/PtiloSettingsPage.tsx`（第 492、502 行）：修复画框设置预览区 `classic` 文案与 `minimal` 显隐判断。
2. `nsh/workbench/src/waterfall_custom_ui_contract.test.ts`（新增）：`bun:test` 可实跑契约单测，覆盖 `FREYA_PTILO_DEFAULTS.cards` 默认值、设置面板 `classic/below/pure/minimal` 预览分支、列数/间距/圆角边界、标题显隐与角标接线状态、以及暗/亮/AMOLED/Energy 主题表面色值与 WCAG 对比度。
3. `nsh/migration/handoffs/20261228-r62_nsh66-waterfall-ui.md`（本文件）。

## 3. 验证命令、退出码与结果

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| `/opt/homebrew/bin/bun test nsh/workbench/src/waterfall_custom_ui_contract.test.ts` | `0` | **`6 pass, 0 fail, 107 expect() calls`**（`53.34s`） |
| `/opt/homebrew/bin/bun test nsh/packages/venire-ui/src/tokens/freya_defaults_cards_contract.test.ts` | `1` | `2 pass, 1 fail, 51 expect() calls`（前 2 个契约用例通过；第 3 个只读 DB 用例在子进程中报 `sqlite3.OperationalError: unable to open database file`） |

**原图、四联图与视觉 Parity**：
- 原图 / 四联图路径：无（本轮未采集真实 Flutter 与 NSH 瀑布流截图，未调用 `nsh/migration/tools/compare_parity.py`）。
- `MAE` / `Match(<=12)`：未产生。

## 4. 阻塞项与剩余步骤

1. **Zeron IPC 与 `nsh test --offline`**：待 `127.0.0.1:27654` 恢复及构建目录 AppleDouble `._*` 竞态清理后，补跑 `nsh check --offline` 与 `nsh test --offline FreyaWaterfallDefaults.test.tsx WaterfallFreyaMatrix.test.tsx`。
2. **双端四联图验证**：采集真实 Flutter 与 NSH 同尺寸、同主题、同状态桌面/移动端瀑布流原图并运行 `nsh/migration/tools/compare_parity.py` 达成 `Match(<=12) >= 95%` 后，再评估是否将 `NSH-66` 标为 `VERIFIED`。
3. **可选后续接线**：视产品需要决定是否将 `cardShowTitle` / `cardShowBookmarks` / `cardShowAuthor` / `cardShowPageBadge` / `cardShowRankBadge` / `cardShowR18Badge` 正式下沉到 `PtiloOverlayArtworkCard` 与 `PtiloArtworkBadgeRow` props，并收敛 `CardDensityCustomizerShowcase.tsx` 到 canonical 键与 `useVenireExpressiveTheme()`。
