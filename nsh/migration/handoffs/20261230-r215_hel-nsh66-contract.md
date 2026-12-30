# 【V29-R215-HEL-NSH66-CONTRACT】NSH-66 瀑布流契约测试核对

- **日期**：2026-12-30
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`，status: `In Progress`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`nsh/migration/handoffs/20261230-r213c_hel-nsh66-waterfall.md`
- **交接方**：`worker (r215_hel)` → `coordinator`
- **结论状态**：`PARTIAL`（本轮纯契约核对与测试加固已完成；缺同尺寸 Flutter↔NSH 瀑布流四联图与 `~/.freya` 数据库本轮沙盒直读复验，**不标为 `VERIFIED`**）
- **认领与约束检查**：仅修改 `nsh/workbench/src/waterfall_custom_ui_contract.test.ts` 并新增本回执文件；未修改 `PtiloFollowingPage.tsx`、`PtiloMasonryGrid.tsx`、`freya_defaults.ts`、首页、`backlog/tasks/nsh-66*`、`nsh/theme.json`、`nsh/migration/ledger/` 或其他并行任务文件；未执行 `git commit`。

## 1. 核对结果与偏差清单

对照 `nsh/workbench/src/waterfall_custom_ui_contract.test.ts`、`nsh/packages/venire-ui/src/tokens/freya_defaults.ts` 与 `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`：

1. **偏差 1（已修复）：公式与常量为本地手写副本，未直接导入 `PtiloMasonryGrid.tsx`**
   - 原测试第 19–35 行本地复制了 `computeAdaptiveColumnCount` 与 `resolveWaterfallColumns`，虽计算逻辑与 `PtiloMasonryGrid.tsx` 一致（断点 `<520:2 / <840:3 / <1180:4 / <1520:5 / >=1520:6`，`clamp(base + densityOffset, 1, 7)`；最小宽度模式 `Math.floor((width + gap) / (minWidth + gap)) + densityOffset`，`minCols = width >= 300 ? 2 : 1`，`clamp(raw, minCols, 8)`），但签名不同且无法在组件漂移时告警。
   - 现有测试未覆盖 `resolvePtiloWaterfallColumns` 省略 `cardMinWidthDp` 时回退到 `computeAdaptiveColumnCount` 的分支，也未覆盖 `resolvePtiloGridSpacing`（`[4, 24]`）、`cardMinWidthDp`（`[140, 320]`）与 `densityOffset` 钳制边界。
   - **修复**：改为直接从 `../../packages/venire-ui/src/components/discover/PtiloMasonryGrid` 导入 `computeAdaptiveColumnCount`、`resolvePtiloGridSpacing`、`resolvePtiloWaterfallColumns` 及 7 个 `PTILO_*` 常量并补齐上述边界断言。

2. **偏差 2（已修复）：`FREYA_PTILO_DEFAULTS.cards` 默认键覆盖不全（11/23 键）**
   - 原测试仅断言 11 个键（`cardCornerRadiusDp`、`cardGridSpacingDp`、`cardMinWidthDp`、`cardInfoStyle`、`feedLayoutMode`、`cardAspectMode`、`cardShowTags`、`cardTagDisplayMode`、`cardShowAiBadge`、`cardCompactBookmarkCount`、`masonryMultiImageCarousel`）。
   - 缺少以下 12 个键的断言：`cardDragFollow`、`masonryHorizontalMode`、`masonryHoverMagnifier`、`masonrySwipeStepScroll`、`mergeSingleImagePosts`、`recommendationHistoryFeedLayout`、`recommendedArtistPreviewCount`、`socialFeedMinWidthDp`、`socialHorizontalMode`、`socialMultiColumnThresholdDp`、`socialPostColumnMode`、`socialSwipeStepScroll`。
   - **修复**：补齐全部 23 键精确断言、`Object.keys(c).length === 23`，以及 `PTILO_WATERFALL_MIN_WIDTH_DEFAULT === c.cardMinWidthDp`（`210`）、`PTILO_WATERFALL_SPACING_DEFAULT === c.cardGridSpacingDp`（`12`）、`PTILO_MASONRY_MIN_CARD_HEIGHT === 144` 一致性断言。

3. **未发现公式数值不一致**：
   - `PtiloMasonryGrid.tsx` 中 `PTILO_WATERFALL_MIN_WIDTH_MIN=140`、`MAX=320`、`DEFAULT=210`、`PTILO_WATERFALL_SPACING_MIN=4`、`MAX=24`、`DEFAULT=12`、`PTILO_MASONRY_MIN_CARD_HEIGHT=144` 与 `FREYA_PTILO_DEFAULTS.cards` 及 R213C 记录的 `~/.freya/` 基准一致。

## 2. 验证命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos src/waterfall_custom_ui_contract.test.ts`（改前基线） | `0` | `3 tests: 3 passed, 0 failed (264ms)` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos src/waterfall_custom_ui_contract.test.ts`（改后复跑） | `0` | `3 tests: 3 passed, 0 failed (212ms)` |
| `sqlite3 /Users/glow/.freya/projects/ptilo/database/ptilo_rust.db "SELECT key, value FROM ptilo_settings_kv WHERE key LIKE 'cards.%' ORDER BY key;"` | `1` | `authorization denied`（本轮沙盒未授权读取该 SQLite 文件；23 项基准以 R213C 交接记录为参考） |

## 3. 阻塞与建议

1. **视觉 parity 未在本轮执行**：本轮任务限定只读源码、仅改 `waterfall_custom_ui_contract.test.ts` 与新增回执，未触发 UI 截图与 `compare_parity.py` 四联图对比，因此不产出新原图/四联图路径、`MAE` 或 `Match(<=12)`，NSH-66 保持 `In Progress`。
2. **后续建议**：
   - 将 R107 注释中移交的 5 项静态检查（尤其是 `PtiloSettingsPage.tsx` 回退值、`PtiloOverlayArtworkCard.tsx` / `PtiloArtworkBadgeRow.tsx` 禁用旧绿与 `useVenireExpressiveTheme()` 消费）落地为独立 CI 静态脚本。
   - 在下一轮认领截图/UI 验证时补齐同尺寸桌面与移动端 Flutter↔NSH 四联图对比，并修复 R213C 记录的 `FeedCardsMobileParity.test.tsx` 首屏断言问题后，再评估 NSH-66 是否满足 `VERIFIED`。
