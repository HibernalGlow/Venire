# 【V29-R213C-HEL-NSH66-WATERFALL】NSH-66 瀑布流样式自定义与默认样式对齐（以 `~/.freya/` 为唯一标准）

- **日期**：2026-12-30
- **关联任务卡**：`NSH-66`（`backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`）
- **前置依赖**：`NSH-32`、`NSH-35`
- **前序交接**：`nsh/migration/handoffs/20261228-r55_nsh66-freya-waterfall.md`、`nsh/migration/handoffs/20261228-r58_nsh66-waterfall-matrix.md`、`nsh/migration/handoffs/20261228-r60_nsh66-waterfall-defaults.md`、`nsh/migration/handoffs/20261228-r62_nsh66-waterfall-ui.md`
- **交接方**：`worker (r213c_hel)` → `coordinator`
- **结论状态**：`PARTIAL`（**不标为 `VERIFIED`**）
- **约束检查**：未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、shared hot files、`vendor/`、`.nsh/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`；未执行 `git add` 或 `git commit`。

## 1. `~/.freya/` 实测基准核对

通过只读 SQLite 查询 `/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db`（`ptilo_settings_kv` 表 `cards.*` 与 `appearance.*`）：

- **23/23 非 detail `cards.*` 键与 `FREYA_PTILO_DEFAULTS.cards` 零差异（`Mismatches: 0`）**：
  - `cards.feedLayoutMode = "masonry"`
  - `cards.cardAspectMode = "MASONRY"`
  - `cards.cardCornerRadiusDp = 8`
  - `cards.cardGridSpacingDp = 12`
  - `cards.cardMinWidthDp = 210`
  - `cards.cardInfoStyle = "overlay"`
  - `cards.cardCompactBookmarkCount = true`
  - `cards.cardShowTags = true`
  - `cards.cardTagDisplayMode = "FAVORITES_ONLY"`
  - `cards.cardShowAiBadge = true`
  - `cards.masonryHorizontalMode = false`
  - `cards.masonryMultiImageCarousel = true`
  - `cards.masonrySwipeStepScroll = false`
  - 其余 10 项亦全部一致。
- **动态主题核对（`appearance.*`）**：`appearance.themePackId = "material_3_expressive"`、`appearance.activeThemePresetId = "sakuraClay"`、`appearance.themeMode = "dark"`、`appearance.blackTheme = false`、`appearance.useDynamicColor = false`。
- **旧硬编码绿与裸 token 色值扫描**：
  - `PtiloOverlayArtworkCard.tsx` / `PtiloArtworkBadgeRow.tsx` 旧鼠尾草绿（`#5D7A44`/`#47672E`/`#ACD28B`/`#314E19`/`#C9EEA7`）：`[]`（0 命中）。
  - 4 个核心文件（`PtiloRecommendPage.tsx`、`CardDensityCustomizerShowcase.tsx`、`PtiloOverlayArtworkCard.tsx`、`PtiloArtworkBadgeRow.tsx`）裸 token 字符串充当颜色值：`[]`（0 命中）。

## 2. 本轮源码改动（仅认领瀑布流活 UI 与对应任务卡）

1. `nsh/workbench/pages/PtiloRecommendPage.tsx`（第 84–87 行）：
   - 修正 `store` 未注入时的瀑布流回退默认值，从旧硬编码 `10 / 16 / 180` 对齐至 `~/.freya/` 唯一标准 **`12 / 8 / 210`**（`cardGridSpacingDp: 12`、`cardCornerRadiusDp: 8`、`cardMinWidthDp: 210`）。
2. `nsh/workbench/CardDensityCustomizerShowcase.tsx`：
   - 第 50–51 行：键名从非 canonical 的 `"cards.aspectMode"` / `"cards.infoStyle"` 修正为 `"cards.cardAspectMode"` / `"cards.cardInfoStyle"`。
   - 第 71 行：`DEFAULT_CARD_DENSITY_CONFIG.cornerRadiusDp` 从 `14` 修正为 `8`。
   - 第 229 行：初始状态文案同步为 `r:8`。
3. `backlog/tasks/nsh-66 - 瀑布流样式自定义与默认样式对齐-以Freya为标准.md`：追加 R213C 实施记录（保持 `In Progress`）。

## 3. 验证命令、退出码与实测结果

| 命令 | 运行器 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | local shell | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | local shell | `0` | `nsh 0.11.1 (9b9260c)` |
| `sqlite3 /Users/glow/.freya/projects/ptilo/database/ptilo_rust.db "SELECT key, value FROM ptilo_settings_kv WHERE key LIKE 'cards.%' ORDER BY key;"` | local shell | `0` | 确认全部 23 项非 detail `cards.*` 键 |
| `python3` 只读对账与静态审计脚本 | local shell | `0` | `DB cards.* (non-detail) count: 23`, `Mismatches: 0`, `old_greens: []`, `bare_color_tokens: []`, `PtiloRecommendPage fallbacks ok: True`, `CardDensityCustomizerShowcase canonical ok: True` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos src/waterfall_custom_ui_contract.test.ts` | local shell（改后复跑） | `0` | **`3 tests: 3 passed, 0 failed (482ms)`** |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos FeedCardsRealParity.test.tsx` | Zeron MCP `run_command` (`group_d_cards_real`) | `0` | **`1 test: 1 passed, 0 failed (12.8s)`**，实图已更新 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos FeedCardsMobileParity.test.tsx` | Zeron MCP `run_command` (`group_d_cards_real`) | `1` | 断言失败：界面渲染 `["热度标签",...,"暮色海平线",...,"晨曦云海",...]`，测试期望的 `"雪国列车"` 不在当前视口文本中 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos FreyaWaterfallDefaults.test.tsx` | Zeron MCP `run_command` (`nsh/workbench`) | timeout | 触发 `CLIENT_TIMEOUT`（工作台全量 Rust crate 链接超时） |
| `compare_parity.py flutter/ptilo_feed_cards_{dark,light}.png ...` | Zeron MCP `run_command` | `1` | `flutter/` 下仅有 `real_artwork_card_single.png (332×466)` / `real_artwork_card_multipage.png (332×344)`，缺同尺寸 `840×840` Flutter 源图（故未覆盖既有 `compare/` 产物，新建 `compare_r213c/` 为空） |

## 4. 实图路径与 Parity 说明

- **本轮实采 NSH 桌面卡片截图（`840×840 RGBA`，2026-12-30 21:35）**：
  - `nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_dark.png`（243,386 B）
  - `nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_light.png`（283,979 B）
  - `nsh/migration/screenshots/group_d_cards_real/nsh/ptilo_feed_cards_motion_t{0,40,80,120,160,200,240}.png`
- **既有历史四联图（非本轮重生成，仅作对照参考）**：
  - `nsh/migration/screenshots/group_d_cards_real/compare/ptilo_feed_cards_dark_4panel.png`（`3420×896`）
  - `nsh/migration/screenshots/group_d_cards_real/compare/ptilo_feed_cards_light_4panel.png`（`3420×896`）
- **本轮四联图、`MAE`、`Match(<=12)`**：缺同尺寸（`840×840`）Flutter 对应原图，本轮未产出新四联图与 `MAE`/`Match(<=12)`。

## 5. 剩余风险与下一步

1. **`FeedCardsMobileParity.test.tsx` 断言需与移动端首屏渲染卡片对齐**：当前移动端测试在首屏未滚动前断言 `"雪国列车"`，导致 `exit 1`，需后续认领 `group_d_cards_real` 的轮次修正断言或补滚动步骤。
2. **同尺寸 Flutter↔NSH 瀑布流四联图缺失**：需针对 `flutter_latest/ptilo/{desktop,mobile}/`（如 `discover-recommend.png` / `settings-cards.png`）补齐同尺寸、同主题、同状态的独立 NSH 截图 harness 并运行 `compare_parity.py` 达成 `Match(<=12) >= 95%`。
3. **`FreyaWaterfallDefaults.test.tsx` 全量工作台测试超时**：建议在单独无并行 Rust 编译负载下延长超时重跑，或将纯契约部分独立到轻量配置下验证。
4. **`CardDensityCustomizerShowcase.tsx` 静态主题残留**：仍读取静态 `VENIRE_EXPRESSIVE_SURFACES.dark/light` 而非 `useVenireExpressiveTheme()`（本轮按最小改动原则未重构其内部组件层级）。
