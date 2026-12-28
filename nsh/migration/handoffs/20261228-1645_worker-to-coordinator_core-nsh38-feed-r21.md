# Handoff: 【V28-CORE-NSH38-FEED-R21】`NSH-38` 关注动态信息流审计与硬编码色清零

- **From**: `worker`
- **To**: `coordinator`
- **Task**: `NSH-38`（保持 **`PARTIAL`**，未达 95% 不虚标 `VERIFIED`）
- **Timestamp**: `2026-12-28T16:45`

## 1. 改动文件（严格遵循写入边界）
- `nsh/workbench/pages/PtiloFollowingPage.tsx`
- `backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`
- `nsh/migration/handoffs/20261228-1645_worker-to-coordinator_core-nsh38-feed-r21.md`（本文件，只追加）

未触碰：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 审计与修复详情

### 目录核实
- `nsh/packages/venire-ui/src/components/following/` **不存在**；关注动态页面与子组件位于 `nsh/workbench/pages/PtiloFollowingPage.tsx`，通用卡片组件位于 `nsh/packages/venire-ui/src/components/cards/`。

### `PtiloFollowingPage.tsx` 修复
将 `FollowingArtworkCard` 暗色 scrim 内最后 3 处硬编码 hex 替换为语义主题色 / scrim 透明白墨：
1. 标题文本：`#F2F3EE` → `"rgba(255, 255, 255, 0.96)"`
2. 收藏计数文本：`#FFB4AB` → `theme().colors.error`
3. 收藏心形图标：`props.bookmarked ? "#FF6B8A" : "#E2E3D8"` → `props.bookmarked ? theme().colors.error : "rgba(255, 255, 255, 0.88)"`

### `nsh-m3@0.3.3` 复用与底部 Dock 避让核验
- **底部 Dock 避让**：主滚动内容容器保持 `paddingBottom: isCompact() ? 108 : 88`（移动端 `108px` / 桌面端 `88px`），已避开悬浮 Dock。
- **`nsh-m3@0.3.3` 复用**：`PtiloFollowingPage.tsx` 已完整复用 `Avatar`、`Badge`、`BottomSheet`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Chip`、`Dialog`、`Divider`、`IconButton`、`LoadingIndicator`、`Switch`，外包 `VenireExpressiveThemeProvider`。

## 3. 静态扫描验证结果（`python3` → `exit 0`）

| 文件 | `code_hex` | `numberOfLines` | `<svg>` | 备注 |
|---|---:|---:|---:|---|
| `nsh/workbench/pages/PtiloFollowingPage.tsx` | `0` | `0` | `0` | 已清零 |
| `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx` | `0` | `0` | `0` | R20 已清零 |
| `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx` | `0` | `0` | `0` | R20 已清零 |
| `nsh/packages/venire-ui/src/components/cards/PtiloCardMotion.ts` | `0` | `0` | `0` | — |
| `nsh/packages/venire-ui/src/components/cards/index.ts` | `0` | `0` | `0` | — |
| `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx` | `1` | `0` | `0` | L96 Canvas 粒子色 `#81D4C2` |
| `nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx` | `4` | `0` | `0` | 4 组空预览品牌渐变 `ACCENT_FALLBACKS` |

## 4. 命令退出码
- `python3` 静态审计（hex / `numberOfLines` / `<svg>` / Dock `paddingBottom` / `following/` 目录检查）：**`exit 0`**。

## 5. 阻塞与待办（宿主侧）
1. 当前沙箱环境 `PATH` 无 `nsh` CLI（`nsh_not_on_path`），未伪造 `nsh check` / `nsh test` 结果，需在宿主侧复跑。
2. `NSH-38` 视觉对照仍待宿主接入同素材高分辨率缩略图、锁定移动端 2 列 / 桌面端 5 列与完整壳层后重采四联图，达到 `Match(<=12) >= 95%` 前维持 **`PARTIAL`**。
3. 后续如需进一步清零 `cards/` 仅存 1 处非品牌色 hex，可将 `PtiloBookmarkHeartButton.tsx` L96 Canvas `#81D4C2` 迁至主题色。
