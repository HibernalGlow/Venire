# Handoff: V28-BIG-NSH1-2-3-SHOWCASE-R32 (`group-showcase` → `coordinator`)

- **Date**: 2026-12-28
- **Tasks**: `NSH-1` (`Sidebar`) / `NSH-2` (`Bubbles`) / `NSH-3` (`FeedCards`)
- **Branch / Head**: `venire`（未执行 `git commit`）
- **Write Scope Compliance**: 仅扩充 `nsh/workbench/SidebarShowcase.test.tsx`、`nsh/workbench/BubblesShowcase.test.tsx`、`nsh/workbench/FeedCardsShowcase.test.tsx` 并新增本 R32 handoff；未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。

## 1. Hardcoded Hex / `numberOfLines` / `<svg>` Audit (Pre-Edit Baseline)

| 文件 | 行数 | 硬编码 hex (代码) | `numberOfLines` | 内联 `<svg>` | 说明 |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `nsh/workbench/SidebarShowcase.tsx` | 180 | 7 | 0 | 0 | 3 处工作区种子色（`#3186FF`/`#00B853`/`#FFCA00`）+ 4 处 harness 背景 class（`bg-[#11140E]`/`bg-[#F9FAEF]`/`bg-[#000000]`/`bg-[#FFFFFF]`） |
| `nsh/workbench/SidebarShowcase.test.tsx` | 152 → 190 | 0 | 0 | 0 | 零硬编码 hex |
| `nsh/workbench/BubblesShowcase.tsx` | 237 | 3 | 0 | 0 | 3 处工作区种子色（`#3186FF`/`#00B853`/`#FFCA00`） |
| `nsh/workbench/BubblesShowcase.test.tsx` | 408 → 448 | 26 | 0 | 0 | 单测模拟 `customRoles` 夹具 |
| `nsh/workbench/FeedCardsShowcase.tsx` | 212 | 0 | 0 | 0 | 零硬编码 hex |
| `nsh/workbench/FeedCardsShowcase.test.tsx` | 213 → 260 | 0 | 0 | 0 | 零硬编码 hex |

## 2. Expanded R32 Test Coverage

1. **`SidebarShowcase.test.tsx`**：新增 `VenireSidebar R32` 断言，覆盖窄屏（`64px`）与宽屏（`220px`）、`energy`/`calm_m3e` 暗亮双态色板差异、空列表与超长标题长度/截断边界、`reducedMotion` 直达终态（无过冲）。
2. **`BubblesShowcase.test.tsx`**：新增 `VenireBubbles R32` 断言，覆盖 `energy`/`calm_m3e` 暗亮双态色板差异、窄宽 rail 契约（`64px` vs `252px`）、空列表与超长 CJK 标题（`resolveBubbleInitials` 恒 2 字符 + `resolveBubbleCornerBadge` 正常输出 `999`）、`reducedMotion` 瞬时态断言。
3. **`FeedCardsShowcase.test.tsx`**：新增 `FeedCards R32` 断言，覆盖窄屏 `2` 列（`390`）/ 宽屏 `5` 列（`1280`）、空列表瀑布流分桶（0 height 无崩溃）、超长标题卡片最小高度守卫（`>= 144`）、`reducedMotion` 心脏缩放固定 `1.0` 与 hover 直达终态。

## 3. Remaining Host Verification
- 本轮沙箱环境 `PATH` 不含 `nsh` 且无活跃 `zeron:run_command` 句柄，需在 `glow-air` 执行：
  `cd nsh/workbench && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx FeedCardsShowcase.test.tsx`
- 另建议后续清理 `SidebarShowcase.tsx` 的 4 处 harness 背景 hex class 为 `VenireExpressiveThemeProvider` 语义表面色。
