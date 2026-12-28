# Handoff: [V28-NSH40-AUDIT-R11] NSH-40 收尾只读复扫与 R1→R11 清零进度报告

- **From**: `group-polish-audit`
- **To**: `coordinator`
- **Round**: `V28-NSH40-AUDIT-R11`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（静态只读复扫与 `nsh-40` 任务卡更新已完成；本机沙箱仍受 `zeron` IPC 未监听及离线 `libc` 阻塞，未在本机跑 `App.test.tsx` 截图验证，不标 `VERIFIED`）

## 1. 写域与变更文件（严格遵守约束）
- 仅修改任务卡：`backlog/tasks/nsh-40 - 细节打磨-跨页小细节缺陷巡检与修复-图标-圆角-截断-间距-状态一致性.md`（追加 R1→R11 清零进度表与剩余清单）
- 新增只追加 handoff：`nsh/migration/handoffs/20261228-2201_group-polish-audit-to-coordinator_nsh40-audit-r11.md`
- 未修改任何 `.ts/.tsx` 源码，未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 扫描范围
- 目录：`nsh/workbench/pages/` + `nsh/packages/venire-ui/src/components/`
- 文件数：**514** 个 `.ts`/`.tsx` 文件（R1 基线为 548 个文件，含 `nsh/workbench/` 非递归与 showcase）

## 3. R1 → R11 清零进度对比

| 指标 | R1 基线 | R11 实测 | 变化 | 当前说明 |
| --- | ---: | ---: | ---: | --- |
| 内联 `<svg>` / `data:image/svg+xml` 资产 | 57（8 文件） | **0 实际资产**（1 处字符串守卫） | **-100%**（资产清零） | 仅 `ConnectedButtonGroup.tsx:86` 为 `icon.trimStart().startsWith("<svg")` 判断逻辑，非内联 SVG 资产 |
| `style={{ numberOfLines }}` | 106（35 文件） | **35**（23 文件） | **-67.0%** | 页面侧已 **0** 处；全部 35 处均位于 `nsh/packages/venire-ui/src/components/` |
| `numberOfLines={...}` JSX prop | 8（3 文件） | **0**（0 文件） | **-100%** | 已全部清零 |
| 硬编码 `#6B8E42` | —（未单独统计） | **0**（0 文件） | — | 全量清零 |
| 硬编码 `#5D7A44` | 页面/组件多处 | **3**（1 文件） | 收敛至真源 | 仅 `expressive_theme.tsx:50,92,137`（主题 preset 种子定义真源），页面与业务组件 **0** 处 |
| 硬编码 `#ACD28B` | token/组件多处 | **9**（8 文件） | 收敛 | 6 个 token 文件共 7 处 + 2 个 sidebar 组件共 2 处 |

## 4. 剩余明细清单（供后续按需推进）

### 4.1 剩余 `style={{ numberOfLines }}`（35 处 / 23 文件，均在 `venire-ui/src/components/`）
- `detail/DetailLaneBPrimitives.tsx`: 3（L266, L317, L340）
- `cards/PtiloTrendingTagCard.tsx`: 2（L158, L170）
- `detail/PtiloArtistWorkspaceProfileAdapter.tsx`: 2（L201, L280）
- `dialogs/PtiloDialogActionButtons.tsx`: 2（L83, L190）
- `expressive/VenireSettingsToggleList.tsx`: 2（L175, L185）
- `local_ranking/PtiloLocalRankingRunControls.tsx`: 2（L89, L219）
- `reactions/PtiloReactionInlineChip.tsx`: 2（L82, L167）
- `reactions/PtiloReactionRatingItem.tsx`: 2（L103, L215）
- `shaft_rank_cards/PtiloShaftTrendingArtistCard.tsx`: 2（L90, L102）
- `widget_board/VenireWidgetBoard.tsx`: 2（L119, L207）
- `widget_board/VenireWidgetStack.tsx`: 2（L148, L166）
- 其余 12 个文件各 1 处：`PtiloArtistMangaSeriesSectionAdapter.tsx:179`、`PtiloDetailMedia.gen.tsx:66`、`PtiloNovelExternalOpenAdapter.tsx:484`、`VenireExpressiveAvatar.tsx:216`、`VenireFloatingDock.tsx:123`、`VenireMetaphorSegmentedSlider.tsx:396`、`PtiloLocalRankingToolbar.tsx:72`、`MeTinyBadge.gen.tsx:15`、`PtiloSearchArtistScopeBar.gen.tsx:25`、`PtiloSearchBoardAdapters.tsx:354`、`PtiloSearchControlsAdapters.tsx:219`、`PtiloSpotlightArticleCard.tsx:122`

### 4.2 剩余硬编码 `#5D7A44`（3 处 / 1 文件）
- `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`: L50, L92, L137（预设主题种子定义真源，保留）

### 4.3 剩余硬编码 `#ACD28B`（9 处 / 8 文件）
- `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`: 2（L114, L175）
- `nsh/packages/venire-ui/src/components/bubbles/types.ts`: 1（L146）
- `nsh/packages/venire-ui/src/components/chrome/chrome_tokens.ts`: 1（L177）
- `nsh/packages/venire-ui/src/components/downloads/ptilo_download_models.ts`: 1（L177）
- `nsh/packages/venire-ui/src/components/me/me_tokens.ts`: 1（L48）
- `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts`: 1（L182）
- `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx`: 1（L181）
- `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader.tsx`: 1（L138）

## 5. 验证命令、退出码与阻塞
- Python 只读复扫（514 个 `.ts/.tsx`）：`exit_code = 0`
- `client:view_file` 读取 R1 handoff、`nsh-40` 任务卡、`ConnectedButtonGroup.tsx:80-92`：成功
- **阻塞**：本机沙箱仍受 `zeron` IPC 未监听与离线 `crates.io` 索引缺少 `libc` 阻塞，未能在本机重跑 `nsh check --offline` / `nsh test --offline --target macos --headless`。请在宿主环境确认最后复核通过后再将 `NSH-40` 标为 `VERIFIED`。
