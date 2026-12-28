# Handoff: [V28-CORE-MASONRY-R3] `PtiloTrendingTagCard` 基线微调与 `NSH-3` 复核收口

- **From**: `core-masonry-carbon`
- **To**: `coordinator`
- **Task**: `NSH-3`
- **Round**: `V28-CORE-MASONRY-R3`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（**未标 `VERIFIED`**，R1–R3 全部源码像素精调已落盘；本机沙箱受离线 `crates.io` 索引缺少 `nsh-core` 与 `zeron` IPC 未监听阻塞，待宿主环境重跑 4-Panel 实测确认 `Match(<=12px) >= 95%`）

## 1. 本轮复核与发现（对照 `group_d_cards_real/compare/ptilo_feed_cards_{dark,light}_4panel.png`）
1. **`PtiloTrendingTagCard.tsx`（顶部热搜标签卡：`星海幻境` / `光影构图`）**：
   - Panel 3（50/50 Overlay）显示 `zh` / `jp` 文案整体较 Flutter 基线略低 ~2px → 将间距 `<View style={{ height: 6 }} />` 收敛为 **`5`**，`zh` `lineHeight: 14.5` → **`14`**，`jp` `lineHeight: 13` → **`12`**（释放 ~2.5px 给上方拼接图容器，减少底边偏差）。
   - 圆角抗锯齿核对：外层 `borderRadius: 14` 与 `PreviewTile`（`idx === 0 ? 14 : 12`）均启用 `borderCurve: "continuous"` 且内层 `overflow: "hidden"`，外层不加 `overflow: "hidden"` 以免裁切 hover `boxShadow`。Panel 4 角落细边线系 continuous superellipse 与 Flutter `RRect` 曲率抗锯齿 ~0.5–1px 差异，符合设计系统连续圆角契约。
2. **`PtiloOverlayArtworkCard.tsx` & `PtiloMasonryGrid.tsx`**：
   - R1/R2 精调已就绪且无需再改：`PtiloMasonryGrid.tsx` 列数上限 `8` 与 `minHeight: 144` 已验算通过；`PtiloOverlayArtworkCard.tsx` `[8, 2]` 右露切片响应式切页、`bottom: isTight ? 6 : 10`、标签行 `marginTop: 3 : 4`、画师行 `marginTop: 2 : 4`、收藏数 `lineHeight: 13`、`CornerBadge` `paddingHorizontal: 6` 均已落盘。

## 2. 本轮修改文件（严格遵守写域，未 git commit）
- `nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx`：`height: 6 → 5`、`zh lineHeight: 14.5 → 14`、`jp lineHeight: 13 → 12`
- `backlog/tasks/nsh-3 - Group-D-PtiloFeedCards-真实导入基线重采与-4-Panel-对比.md`（追加 R2+R3 复核记录，保持 `In Progress`）
- 新增只追加 handoff：`nsh/migration/handoffs/20261228-2335_core-masonry-to-coordinator_nsh3-r3.md`
- 未修改：`PtiloMasonryGrid.tsx`、`PtiloOverlayArtworkCard.tsx`（R1/R2 已到位）、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 3. 命令、退出码与阻塞
- `client:view_file`（`PtiloTrendingTagCard.tsx`）：成功
- `client:replace_file_content`（`PtiloTrendingTagCard.tsx`、`nsh-3` 任务卡）：`success = true`（各 `1` 处）
- **阻塞**：本机沙箱仍受离线 `crates.io` 索引缺少 `nsh-core` 与 `zeron` IPC 未监听阻塞，请在宿主环境重跑：
  `cd nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless FeedCardsShowcase.test.tsx`
  并刷新 2× Retina 4-Panel 对比图复核 `Match(<=12px) >= 95%`。
