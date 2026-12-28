# NSH-66 交接：瀑布流样式自定义与默认样式对齐（以 `~/.freya/` 为唯一标准）

- **任务**: `V28-R55-NSH66-FREYA-WATERFALL` / `backlog/tasks/nsh-66`
- **状态**: `In Progress`（代码与 `nsh check --offline` 已通过；因缺少 `nsh test` 运行通过与双端四联图证据，**不标为 `VERIFIED`**）
- **约束检查**: 未修改 `vendor/`、未执行 `git commit`、未覆盖并行脏文件（保留 `nsh-65` 与 `nsh/workbench/ext/venire-state-nshm/src/lib.rs`）。

## 1. `FREYA_PTILO_DEFAULTS.cards` vs 真实 `~/.freya/` 逐字段对账表

来源：`sqlite3 /Users/glow/.freya/projects/ptilo/database/ptilo_rust.db` 中 `ptilo_settings_kv` 表的 `cards.*` 键（23 项）。

| 键名 (`~/.freya/`) | 真实 DB 值 | NSH `FREYA_PTILO_DEFAULTS.cards` | 状态 |
| --- | --- | --- | --- |
| `cards.cardAspectMode` | `MASONRY` | `"MASONRY"` | 已对齐 |
| `cards.cardCompactBookmarkCount` | `true` | `true` | 已对齐 |
| `cards.cardCornerRadiusDp` | `8` | `8` | 已对齐 |
| `cards.cardDragFollow` | `false` | `false` | 已对齐 |
| `cards.cardGridSpacingDp` | `12` | `12` | 已对齐 |
| `cards.cardInfoStyle` | `overlay` | `"overlay"` | 已对齐 |
| `cards.cardMinWidthDp` | `210` | `210` | 已对齐 |
| `cards.cardShowAiBadge` | `true` | `true` | 已对齐 |
| `cards.cardShowTags` | `true` | `true` | 已对齐 |
| `cards.cardTagDisplayMode` | `FAVORITES_ONLY` | `"FAVORITES_ONLY"` | 已对齐 |
| `cards.feedLayoutMode` | `masonry` | `"masonry"` | 已对齐 |
| `cards.masonryHorizontalMode` | `false` | `false` | 已对齐 |
| `cards.masonryHoverMagnifier` | `false` | `false` | 已对齐 |
| `cards.masonryMultiImageCarousel` | `true` | `true` | 已对齐 |
| `cards.masonrySwipeStepScroll` | `false` | `false` | **本轮补齐** |
| `cards.mergeSingleImagePosts` | `true` | `true` | 已对齐 |
| `cards.recommendationHistoryFeedLayout` | `MASONRY` | `"MASONRY"` | 已对齐 |
| `cards.recommendedArtistPreviewCount` | `6` | `6` | 已对齐 |
| `cards.socialFeedMinWidthDp` | `460` | `460` | 已对齐 |
| `cards.socialHorizontalMode` | `false` | `false` | **本轮补齐** |
| `cards.socialMultiColumnThresholdDp` | `600` | `600` | 已对齐 |
| `cards.socialPostColumnMode` | `DOUBLE` | `"DOUBLE"` | 已对齐 |
| `cards.socialSwipeStepScroll` | `false` | `false` | **本轮补齐** |

> 跨命名空间差异备注：同一 DB 中 `ptiloExtensions.cardCornerRadiusDp=18`（vs `cards.cardCornerRadiusDp=8`）与 `ptiloExtensions.socialPostColumnMode=SINGLE`（vs `cards.socialPostColumnMode=DOUBLE`）。按 `nsh/migration/docs/freya_defaults_mapping.md` 约定，`FREYA_PTILO_DEFAULTS.cards` 仅映射 canonical `cards.*` 命名空间。

## 2. 本轮修改文件清单

1. `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`：补齐 `masonrySwipeStepScroll: false`、`socialHorizontalMode: false`、`socialSwipeStepScroll: false`。
2. `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`：扩展 `PtiloCardInfoStyle` 支持 `"overlay" | "below" | "classic" | "pure" | "minimal"`。
3. `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`：新增 `showMultiImageBadge` / `showAiBadge`；替换硬编码 `rgba(0,0,0,...)` 与白色播放图标为 `useVenireExpressiveTheme()` 的 `colors().scrim` / `colors().inverseOnSurface`。
4. `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`：
   - 新增 `infoStyle` / `showTags` / `tagDisplayMode` / `showAiBadge` / `compactBookmarkCount` props，默认圆角由 `16` 改为 `8`。
   - 替换底部遮罩旧绿硬编码与普通标签 `rgba(0, 0, 0, 0.45)` 为 `hexWithAlpha(colors().scrim, ...)`。
   - 支持 `pure`/`minimal` 无底部遮罩与元数据、`classic`/`below` 使用 `surfaceContainerLow` / `onSurface` / `onSurfaceVariant` 渲染底部信息条。
5. `nsh/workbench/src/freyaSharedStoreHelpers.ts`：`parseCardInfoStyle` 支持 `overlay/classic/below/pure/minimal` 并新增 `normalizeCardInfoStyleBucket`；`parseCustomizersImportPayload` 统一写入 canonical `cards.cardAspectMode`（大写）与 `cards.cardInfoStyle`，并支持标签/AI 角标/多图轮播/横向滚动/步进滚动字段。
6. `nsh/workbench/src/freyaSharedStore.ts`：修正 `cardAspectMode`/`cardInfoStyle` 使用 canonical 键；补齐并导出 `cardShowTags`、`cardTagDisplayMode`、`cardShowAiBadge`、`cardCompactBookmarkCount`、`masonryMultiImageCarousel`、`masonryHorizontalMode`、`masonrySwipeStepScroll` 的响应式 getter/setter 并接入 `cardDensityConfig()` / `setCardDensityConfig()`。
7. `nsh/workbench/pages/PtiloSettingsPage.tsx`：修正 `cards.cardShowTags` 回退默认值 `false → true`；信息样式选项对齐 `经典 (classic)` / `叠层 (overlay)` / `纯图 (pure)`；新增 `多图预览` 与 `仅收藏标签` 开关。
8. `nsh/workbench/pages/PtiloLibraryPage.tsx`：移除 `cardCornerRadiusDp` 的 `Math.max(12, ...)` 下限（避免覆盖 `8dp`），并将 `gridGap` 下限从 `6` 放宽至 `4`。
9. `nsh/workbench/pages/PtiloRecommendPage.tsx`：移除 `Math.max(12, ...)` 下限；绑定 `layoutMode`/`infoStyle`/`aspectMode`/`cardMinWidth`/`showTags`/`showAiBadge`/`enableMultiCarousel`；接入 `themeState().colors.scrim` 动态遮罩；支持 `classic`/`pure` 信息样式。
10. `nsh/workbench/pages/PtiloFollowingPage.tsx`：将 `FollowingArtworkCard` 遮罩中的硬编码 `rgba(0,0,0,...)` 替换为 `theme().colors.scrim`。
11. `nsh/workbench/FreyaWaterfallDefaults.test.tsx`：契约单测已从 `src/freya_waterfall_defaults.test.ts` 迁移至工作台根目录并改用 `import { expect, test } from "nsh/test"`，以正确匹配根 `nsh.json` 的目标别名配置。

## 3. 验证命令、退出码与结果

| 命令 | 工具链 / 环境 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| `nsh check --offline` | `nightly-aarch64-apple-darwin` + `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target` | `0` | `✓ Checked` 全部 5 个 crate，`✓ Built 6 Rust crates (51.3s)`，`✓ No type errors in .` |
| `nsh test --offline FreyaWaterfallDefaults.test.tsx` | 同上 | `1` | **阻塞**：headless runner 链接失败，命中 `/Volumes/BOX/nsh-target/debug/build/venire-wulfperl-native/b7941cd45017e831/out/._venire_wulfperl_native-*.rcgu.o: No such file or directory (os error 2)`（macOS NTFS AppleDouble `._*` 竞态） |
| `nsh test --offline FreyaSharedStore.test.tsx` | 同上 | `1` | 同上（`._venire_wulfperl_native-*.rcgu.o` NTFS AppleDouble `os error 2`） |

## 4. 剩余步骤与阻塞项

1. **单测执行阻塞**：`/Volumes/BOX`（NTFS）在 `rustc` 清理临时 `.rcgu.o` 时触发 AppleDouble `._*` 文件竞态，导致 `nsh test --offline` 的 headless runner 无法完成链接。建议调度器在 APFS 或已清理 `._*` 的构建目标上重跑：
   - `nsh test --offline FreyaWaterfallDefaults.test.tsx`
   - `nsh test --offline FreyaSharedStore.test.tsx`
2. **双端四联图待采集**：本轮未采集真实 Flutter 与 NSH 同尺寸/同主题/同状态截图，也未生成 `nsh/migration/tools/compare_parity.py` 四联图（`MAE`、`Match(<=12)` 暂无实测值）。
3. **可选后续清理**：`PtiloDiscoverPage.tsx`（第 413/783/814/972/995/1368 行）及其他非主瀑布流卡片组件仍存在部分 `rgba(0,0,0,...)` 叠层底色，可按需在后续轮次统一收敛到 `colors().scrim`。
