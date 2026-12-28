# 【V28-R60-NSH66-WATERFALL-DEFAULTS】`FREYA_PTILO_DEFAULTS.cards` 与真实 `~/.freya/` 只读逐字段对账与契约单测

- **日期**：2026-12-28
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`nsh/migration/handoffs/20261228-r55_nsh66-freya-waterfall.md`
- **交接方**：`worker (r60)` → `coordinator`
- **结论状态**：`PARTIAL`（真实 `~/.freya/projects/ptilo/database/ptilo_rust.db` 中 `cards.*` 非详情 23/23 与详情 13/13 共 **36/36** 字段与 `FREYA_PTILO_DEFAULTS` 100% 对齐，**0 偏差、0 缺失**；新增独立只读对账契约单测 `3 pass, 0 fail, 89 expect()` 实跑通过；因 Zeron IPC `127.0.0.1:27654` 未监听且缺少双端四联图对比，`nsh test --offline` 与视觉 parity 未在本轮执行，**未**标为 `VERIFIED`）
- **边界声明**：仅新增 `nsh/packages/venire-ui/src/tokens/freya_defaults_cards_contract.test.ts` 与本 handoff 文件；未修改 `freya_defaults.ts`（无需修正）、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 真实 `~/.freya/` 只读逐字段对账结果

来源：只读打开 `/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db`（`file:...?mode=ro`）查询 `ptilo_settings_kv` 表中全部 `cards.*` 键（共 36 项：23 项瀑布流/卡片 + 13 项详情页），并扫描 `~/.freya/` 下其余非敏感 JSON（确认无其他文件包含 `cardCornerRadius` / `cardMinWidth` / `cardInfoStyle` / `masonryHorizontal` / `feedLayoutMode`）。

### 1.1 `FREYA_PTILO_DEFAULTS.cards` vs `cards.*`（23/23 全对齐）

| `~/.freya/` DB 键名 | 真实 DB 值 | TS `FREYA_PTILO_DEFAULTS.cards` | 类型与大小写 | 状态 |
| --- | --- | --- | --- | --- |
| `cards.cardAspectMode` | `'MASONRY'` | `"MASONRY"` | `string` 一致 | 已对齐 |
| `cards.cardCompactBookmarkCount` | `'true'` | `true` | `boolean` 一致 | 已对齐 |
| `cards.cardCornerRadiusDp` | `'8'` | `8` | `number` 一致 | 已对齐 |
| `cards.cardDragFollow` | `'false'` | `false` | `boolean` 一致 | 已对齐 |
| `cards.cardGridSpacingDp` | `'12'` | `12` | `number` 一致 | 已对齐 |
| `cards.cardInfoStyle` | `'overlay'` | `"overlay"` | `string` 一致 | 已对齐 |
| `cards.cardMinWidthDp` | `'210'` | `210` | `number` 一致 | 已对齐 |
| `cards.cardShowAiBadge` | `'true'` | `true` | `boolean` 一致 | 已对齐 |
| `cards.cardShowTags` | `'true'` | `true` | `boolean` 一致 | 已对齐 |
| `cards.cardTagDisplayMode` | `'FAVORITES_ONLY'` | `"FAVORITES_ONLY"` | `string` 一致 | 已对齐 |
| `cards.feedLayoutMode` | `'masonry'` | `"masonry"` | `string` 一致 | 已对齐 |
| `cards.masonryHorizontalMode` | `'false'` | `false` | `boolean` 一致 | 已对齐 |
| `cards.masonryHoverMagnifier` | `'false'` | `false` | `boolean` 一致 | 已对齐 |
| `cards.masonryMultiImageCarousel` | `'true'` | `true` | `boolean` 一致 | 已对齐 |
| `cards.masonrySwipeStepScroll` | `'false'` | `false` | `boolean` 一致 | 已对齐 |
| `cards.mergeSingleImagePosts` | `'true'` | `true` | `boolean` 一致 | 已对齐 |
| `cards.recommendationHistoryFeedLayout` | `'MASONRY'` | `"MASONRY"` | `string` 一致 | 已对齐 |
| `cards.recommendedArtistPreviewCount` | `'6'` | `6` | `number` 一致 | 已对齐 |
| `cards.socialFeedMinWidthDp` | `'460'` | `460` | `number` 一致 | 已对齐 |
| `cards.socialHorizontalMode` | `'false'` | `false` | `boolean` 一致 | 已对齐 |
| `cards.socialMultiColumnThresholdDp` | `'600'` | `600` | `number` 一致 | 已对齐 |
| `cards.socialPostColumnMode` | `'DOUBLE'` | `"DOUBLE"` | `string` 一致 | 已对齐 |
| `cards.socialSwipeStepScroll` | `'false'` | `false` | `boolean` 一致 | 已对齐 |

汇总：`total_db=23, total_ts=23, ok=23, mismatches=0, missing_in_ts=0, missing_in_db=0`。

### 1.2 `cards.detail*` 核对（13/13 全对齐）

同一 `cards.*` 命名空间下的其余 13 项 `cards.detail*` 键（`detailAutoAdaptNarrowWidth`、`detailHideTopCloseButton`、`detailMediaSpotlightDefault`、`detailNarrowWidthFallbackStyle`、`detailOverlayActionsPlacement`、`detailOverlayButtonOpacity`、`detailOverlayCompactButtons`、`detailPresentationStyle`、`detailShowBubbleButton`、`detailShowStyleButton`、`detailSidebarPinned`、`detailSidebarSide`、`detailSidebarWidthDp`）全部存在于 `FREYA_PTILO_DEFAULTS.detail` 且在契约单测中通过实时只读值比对。

### 1.3 跨命名空间差异备注（保持 `cards.*` 唯一标准）

同一 DB 中 `ptiloExtensions.*` 存在与 canonical `cards.*` 不同的值（已按规范隔离并在单测中加守卫）：
- `ptiloExtensions.cardCornerRadiusDp = 18`（vs canonical `cards.cardCornerRadiusDp = 8`）
- `ptiloExtensions.socialPostColumnMode = SINGLE`（vs canonical `cards.socialPostColumnMode = DOUBLE`）
- `ptiloExtensions.cardInfoStyle = OVERLAY`（vs canonical `cards.cardInfoStyle = overlay`）

## 2. 新增单测文件

- `nsh/packages/venire-ui/src/tokens/freya_defaults_cards_contract.test.ts`（`bun:test` 独立契约单测，3 个用例）：
  1. 校验 `FREYA_PTILO_DEFAULTS.cards` 全部 23 项键名、值、类型与大小写完全一致。
  2. 跨命名空间守卫：确保 `cardCornerRadiusDp === 8`（非 `18`）、`socialPostColumnMode === "DOUBLE"`、`cardInfoStyle === "overlay"`。
  3. 当本地存在 `/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db` 时，通过只读 `python3 sqlite3`（`file:...?mode=ro`，避免 `bun:sqlite` 对 274 MB 活跃 WAL 文件锁定超时）实时逐字段对账 `cards.*` 23 项 + `cards.detail*` 13 项。

> 说明：现有 `nsh/workbench/FreyaWaterfallDefaults.test.tsx`（`nsh/test` 规范写法）保持不变，未覆盖或移动。

## 3. 验证命令、退出码与结果

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| Python 只读 `sqlite3` 逐字段对账脚本（`cards.*` 23 项 + `cards.detail*` 13 项） | `0` | `total_db=23, total_ts=23, ok=23, mismatches=0, missing_in_ts=0, missing_in_db=0`；`cards.detail*` 13/13 全部 `present=True` |
| `/opt/homebrew/bin/bun test nsh/packages/venire-ui/src/tokens/freya_defaults_cards_contract.test.ts` | `0` | **`3 pass, 0 fail, 89 expect() calls`**（`28.16s`，其中实时只读 DB 对账用例 `145.29ms`） |

**原图、四联图与视觉 Parity**：
- 原图 / 四联图路径：无（本轮未采集真实 Flutter 与 NSH 瀑布流截图，未调用 `nsh/migration/tools/compare_parity.py`）。
- `MAE` / `Match(<=12)`：未产生（`N/A`）。

## 4. 阻塞项与剩余步骤

1. **Zeron IPC 与 `nsh test --offline` 复核**：待 Zeron IPC (`127.0.0.1:27654`) 恢复且 `/Volumes/BOX/nsh-target` NTFS AppleDouble `._*` 竞态清理后（或迁移至 APFS 构建目录），补跑：
   - `nsh check --offline`（上一轮 r55 已通过 exit 0）
   - `nsh test --offline FreyaWaterfallDefaults.test.tsx`
2. **双端四联图验证**：采集真实 Flutter 与 NSH 桌面/移动端同尺寸、同主题、同状态瀑布流原图，使用 `nsh/migration/tools/compare_parity.py` 生成四联图并确认 `Match(<=12) >= 95%` 后，再在 `backlog/tasks/nsh-66` 与 ledger 升级为 `VERIFIED`。
