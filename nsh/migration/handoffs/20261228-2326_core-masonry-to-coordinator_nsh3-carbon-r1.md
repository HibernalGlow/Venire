# Handoff: [V28-CORE-MASONRY-CARBON-R1] 核心组件攻坚：`PtiloMasonryGrid` + `PtiloOverlayArtworkCard` + `PtiloArtworkBadgeRow`

- **From**: `core-masonry-carbon`
- **To**: `coordinator`
- **Task**: `NSH-3`
- **Round**: `V28-CORE-MASONRY-CARBON-R1`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（**未标 `VERIFIED`**，源码精调已完成；本机沙箱受离线 `crates.io` 索引缺少 `nsh-core` 阻塞，未能在本机重跑 `FeedCardsShowcase.test.tsx` 采图及 4-Panel `Match(<=12px) >= 95%` 验收）

## 1. 基准对照与核心发现（`flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png`）
1. **桌面 4 列 vs 5 列错位根因**：
   - 真实桌面端 `tab-recommend.png`（`1920×1209`）稳定呈现 **5 列**瀑布流。
   - 核对 `vendor/ptilo/flutter/lib/features/discover/ptilo_social_feed_layout.dart:86-88`：`raw.clamp(minCols, 8)`。
   - 原 `PtiloMasonryGrid.tsx` 在 `cardMinWidthDp` 分支将上限截断为 `7`；且无 `cardMinWidthDp` 时 `computeAdaptiveColumnCount` 在 `<1180px` 落为 4 列（而 `minWidth=210, spacing=12` 公式在 `width >= 1098px` 即达 5 列）。
2. **`[8, 2]` 右露切片交互与 1–2px 基线残差**：
   - 真实 `tab-recommend.png` 中 `1/3P` / `1/2P` 卡片采用外圈连续圆角 `16px`、内切片 `14px` 与 `4px` 间距；`PtiloOverlayArtworkCard.tsx` 原多图 `activePage` 为只读常量，点击右露切片无法切换页码。
   - 卡片标题、标签、画师行与紧凑心形收藏数存在 1–2px 垂直偏移风险；角标 `CornerBadge` `paddingVertical: 2.5` + `lineHeight: 13` 偏高 `0.5–1px`。

## 2. 修改文件（严格遵守写域，未 git commit）
1. `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`
   - `resolvePtiloWaterfallColumns` 的 `cardMinWidthDp` 分支最大列数上限由 `7` 对齐为 **`8`**（匹配 `ptilo_social_feed_layout.dart:88`）
   - 保留 `PTILO_MASONRY_MIN_CARD_HEIGHT = 144` 与 `computeAdaptiveColumnCount` 断点
2. `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
   - 为 `[8, 2]` 多图右露切片增加非受控响应式 `internalPage = signal(0)`、`primaryCover()` / `peekCover()` / `activePage()` getter 与 `cyclePage()` 点击切页（带 `testID="${props.testID}-peek-slice"`，完全兼容受控 `activePage` 调用）
   - 1–2px 基线垂直偏移微调：
     - 底部 overlay：`bottom: isTight ? 5 : 8` → `bottom: isTight ? 6 : 8`
     - 标签行间距：`marginTop: isTight ? 3 : 5` → `marginTop: isTight ? 3 : 4`
     - 画师身份行间距：`marginTop: isTight ? 2 : 3` → `marginTop: isTight ? 2 : 4`
     - 收藏数文字：`lineHeight: 12` → `lineHeight: 13`（与 `10×10` `MiniFilledHeart` 光学中线对齐）
   - 保留 `borderCurve: "continuous"` 超椭圆连续圆角、`maxOverlayHeight` 安全裁剪与静止态无多余边框
3. `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`
   - `CornerBadge`：`paddingVertical: 2.5` → `2`、`lineHeight: 13` → `12.5`
4. `backlog/tasks/nsh-3 - Group-D-PtiloFeedCards-真实导入基线重采与-4-Panel-对比.md`（追加 R1 实现记录，保持 `In Progress`）
5. 新增只追加 handoff：`nsh/migration/handoffs/20261228-2326_core-masonry-to-coordinator_nsh3-carbon-r1.md`

未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、`FeedCardsShowcase.test.tsx`；未执行 `git commit`。

## 3. 命令、退出码与阻塞
| 命令 / 检查 | 实测结果 |
| --- | --- |
| 目视核对 `flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png` | 成功（确认桌面 5 列与 `1/3P`、`1/2P` 切片及基线比例） |
| Python 真源对比 `ptilo_social_feed_layout.dart` & `venire_masonry_grid.dart` | `exit 0` |
| Python 精准应用 3 文件修改（全部 `assert count == exp`） | `exit 0` |
| `nsh test --offline --target macos --headless FeedCardsShowcase.test.tsx`（`nsh/workbench`） | **构建失败**（因命令尾接 `\|\| true`，外层 shell 返回 `0`，**实际 `nsh test` 失败**）：`error building 4 Rust crates failed: error: no matching package named nsh-core found`（`location searched: crates.io index`） |
| `git diff --stat`（3 源码 + 测试） | `exit 0`（`PtiloArtworkBadgeRow.tsx`: `6 +-`、`PtiloOverlayArtworkCard.tsx`: `203 +-` 含工作区原有改动、`PtiloMasonryGrid.tsx`: `39 +-` 含工作区原有改动） |

## 4. 剩余步骤
1. 请在宿主环境（具备完整 `crates.io` 缓存或 Zeron IPC）复跑：
   - `cd nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless FeedCardsShowcase.test.tsx`
2. 解除 `zephyr` Rust build hook 阻塞后重采 2× Retina 真实导入 Flutter 基线，运行 `compare_parity.py` 核验 `Match(<=12px) >= 95%` 后再将 `NSH-3` 标为 `VERIFIED`。
