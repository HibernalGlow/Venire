# Handoff: group-x → coordinator (V28-BIG-NSH29-TWITTER-R28)

- **Task ID**: `NSH-29` (`[多站点适配] X UI 适配与 Flutter 基准截图验收`, `ordinal: 29000`)
- **Timestamp**: `2026-12-28T23:58:00-08:00`
- **Status**: `PARTIAL` / `BLOCKED`（**未达 95%，未标记 `VERIFIED`**）
- **Modified / Added Files**:
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`
  - `nsh/packages/venire-ui/src/components/x/x_tokens.ts`
  - `nsh/packages/venire-ui/src/components/x/XActionButton.tsx`
  - `nsh/packages/venire-ui/src/components/x/XDmMessageRow.tsx`
  - `nsh/packages/venire-ui/src/components/x/XNotificationRow.tsx`
  - `nsh/packages/venire-ui/src/components/x/XPostMediaGalleryPlaceholder.tsx`
  - `nsh/packages/venire-ui/src/components/x/XPostCard.tsx`（新增）
  - `nsh/workbench/XSiteShowcase.tsx`（新增）
  - `nsh/workbench/XSiteShowcase.test.tsx`（新增）
  - `backlog/tasks/nsh-29 - 多站点适配-X-UI-适配与基准截图验收.md`
  - `nsh/migration/handoffs/20261228-2358_group-x-to-coordinator_v28-big-nsh29-twitter-r28.md`（本文件，新增）
- **Forbidden Paths Untouched**: `App.tsx`, `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`, `vendor/`, `flutter/`；未执行 `git commit`。

## 1. R28 完成项

1. **站点配置与图标（对齐 AC #2 盘点交接推荐最小改动）**：
   - `site_archetype_config.ts`：新增 `X_SITE_PRESET`、`X_DEFAULT_HOME_TIMELINE_TABS`（6 项默认时间线标签），补齐社交中文标签映射（`home/notifications/lists/dm/overview`），并修复 `resolveSiteDockLayout("x", "social")` 独立社交站点默认回退（桌面端 8 项、移动端 5 项，不再误继承 Pixiv 的 `discover`/`me`）。
   - `PtiloSiteGlyph.tsx`：1:1 移植 `_gSiteX` 为 `drawXGlyph`，按 `siteKey === "x" || siteKey === "twitter"` 分发。
2. **X/Twitter 组件全面升级（复用 `nsh-m3@0.3.3`，零硬编码）**：
   - `x_tokens.ts`：升级 `getXUiScheme(isDark, isEnergy)` 支持 Dark / Light / Energy 三套动态主题，并新增 `onOverlay` / `overlayScrim` / `overlayMask` 令牌。
   - `XActionButton.tsx`：补齐含计数的中文 `accessibilityLabel`、`accessibilityState` 与图标无障碍标签。
   - `XDmMessageRow.tsx`：复用 `nsh-m3` `Badge`（未读点）与 `Button`（删除操作），补齐 `accessibilityLabel` 与 `line-clamp-1` 截断。
   - `XNotificationRow.tsx`：复用 `nsh-m3` `Card`（空态/错误态）与 `Button`（`重试`），补齐 `accessibilityLabel` 与 `line-clamp-1/2` 截断。
   - `XPostMediaGalleryPlaceholder.tsx`：清零 2 处硬编码 `#FFFFFF`，改用 `scheme().onOverlay` / `overlayScrim` / `overlayMask`，补齐媒体格 `accessibilityLabel`。
   - `XPostCard.tsx`（新增）：复用 `nsh-m3` `Card` / `Badge` / `Chip` + `XPostMediaGalleryPlaceholder` + `XActionButton`，覆盖转推头、认证徽标、回复提示、长文本截断、长文章/语音空间 `Chip`、投票摘要、引用推文、社区注释与 4 项互动栏。
3. **Showcase 与测试**：
   - `nsh/workbench/XSiteShowcase.tsx`：集成 `VenireExpressiveThemeProvider`、`NavigationRail`/`NavigationBar`、`ButtonGroup`（6 首页时间线标签）、`Chip`（搜索模式与帖子筛选）、`XPostCard`（5 图 `+1`、3 图混排、视频 `0:45`、GIF、长文本）、通知与私信示例，支持 Dark/Light/Energy 与桌面/移动双尺寸及 `ready`/`empty`/`error` 边界态。
   - `nsh/workbench/XSiteShowcase.test.tsx`：覆盖站点契约、Dock 布局断言、formatter 工具、三主题 token、桌面（`960×604`）/移动（`390×806`）× 三主题切换、搜索筛选与空错态重试。

## 2. 实测命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `grep -rnE "#[0-9a-fA-F]{3,8}\|numberOfLines\|<svg" <9 个改动/新增 X 文件>` | `1`（0 命中） | 硬编码 hex、`numberOfLines`、内联 `<svg>` 全部清零 |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（`nsh/workbench`） | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless XSiteShowcase.test.tsx`（`nsh/workbench`） | `1` | `error run cargo metadata: No such file or directory (os error 2)` |

## 3. 遗留阻塞与协调建议

1. **AC #1 / AC #4（Flutter 基准缺失）**：`nsh/migration/screenshots/flutter_latest/x/{desktop,mobile}/` 尚无真实 Flutter App 基准截图，无法生成 4-Panel 对比与 `MAE`/`Match(<=12px)`；不得标记 `VERIFIED`。
2. **工具链环境阻塞**：当前执行环境 `PATH` 与 `/Users/glow/.cargo/bin/cargo` 下缺少 `cargo`，请在已启用 `cargo`/mise 的本地终端补跑 `nsh check --offline` 与 `nsh test --offline --target macos --headless XSiteShowcase.test.tsx`。
3. **共享导出与主壳接线**：若需从 `nsh/packages/venire-ui/src/index.ts` 对外 re-export 新增 `X_SITE_PRESET` / `X_DEFAULT_HOME_TIMELINE_TABS` / `XPostCard`，请由 `coordinator` 统一合入。
