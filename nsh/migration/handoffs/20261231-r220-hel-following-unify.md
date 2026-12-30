# 20261231-r220-hel-following-unify

- **Task**: `【V29-R220-HEL-FOLLOWING-UNIFY】关注动态页瀑布流与共享卡片统一闭环复核`
- **Status**: `PARTIAL`（代码闭环核验通过，`FollowingUnifyParity.test.tsx` 与 7 项 `cards.*`/瀑布流契约测试全部通过；但沙箱缺 `cargo` 导致 `Nsh79FollowingBar.test.ts` 退出码 `1`，且 Zeron IPC `127.0.0.1:27654` 未监听无法完成新截图与 4-Panel 对比，**未标为 `VERIFIED`**）
- **Cards**:
  - `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比`（`ordinal: 38000`，`dependencies: []`）
  - `NSH-79` — `[视觉对照修复] 关注动态页顶栏/筛选栏与 Flutter 原版对齐`（`ordinal: 79000`，`dependencies: []`）
- **Write Scope**:
  - `nsh/migration/handoffs/20261231-r220-hel-following-unify.md`
  - 未修改源码、未碰共享热点文件、未执行 `git commit`。

## 1. 复核结论（无伪瀑布流残留，无需二次改动源码）

1. **共享瀑布流与卡片复用**
   - `nsh/workbench/pages/ptilo_following_page_feed.tsx`（331–371 行）在非 `stream` 模式下已直接复用 `PtiloMasonryGrid`（`nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`）与 `RecommendArtworkCard`（`ptilo_recommend_page_cards.tsx`），并使用 `PTILO_MASONRY_MIN_CARD_HEIGHT`（`144`）对齐最小卡片高度。
   - `flex-row flex-wrap` 核查：关注页主目录中仅保留非瀑布流用途：
     - `ptilo_following_page_feed.tsx:190`：空态操作按钮组
     - `ptilo_following_page_feed.tsx:310`：`layoutMode() === "stream"` 的 1/2 列 Bento 信息流视图
     - `ptilo_following_page_cards.tsx:113,169`：卡片角标与标签行
     - `ptilo_following_page_header.tsx:283`：顶栏换行容器
     - `ptilo_following_page_sections_parts.tsx:209,433`：推荐画师预览网格与快捷栏模式选项
2. **`sharedStore.cardDensityConfig()` 接入**
   - `nsh/workbench/pages/PtiloFollowingPage.tsx`（80–88、249–260 行）已接入 `gridSpacingDp`、`cornerRadiusDp`、`cardMinWidthDp`、`densityOffset`、`aspectMode`、`infoStyle`、`cardShowTags`、`cardShowAiBadge`、`masonryMultiImageCarousel` 以及响应式 `layoutMode`（`layoutModeOverride` 未设置时跟随 `cardConfig()?.layoutMode`）。
3. **交互与分组保留**
   - 保留时间分组（`timeBuckets`）、画师分组横向滚动条（`groupByArtist` + `FollowingArtworkCard`）、筛选栏与面板，以及 `onToggleBookmark` / `onOpenDetail` / `onOpenArtist` / `onTagPress`（当前在 `ptilo_following_page_feed.tsx:365` 路由至 `props.onOpenDetail?.(art)`）。
4. **工作区状态**
   - `git status --short` 对 `PtiloFollowingPage.tsx`、`ptilo_following_page_*.tsx`、`20261231-r219-hel-following-unify.md` 无未提交改动（`exit_code: 0`）。

## 2. 本轮执行命令与退出码

| 检查项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Following 定向单测 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline migration/screenshots/r215_following_unify/FollowingUnifyParity.test.tsx` | `0` | `1 test: 1 passed, 0 failed (377ms)` |
| 卡片密度与瀑布流契约 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/cards_settings_closure_contract.test.ts src/waterfall_custom_ui_contract.test.ts` | `0` | `7 tests: 7 passed, 0 failed (344ms)` |
| `Nsh79FollowingBar` 测试 | `PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |

## 3. 阻塞与剩余步骤

- **环境阻塞**：
  1. 当前沙箱中找不到 `cargo` 可执行文件，导致 `Nsh79FollowingBar.test.ts` 返回 `exit_code: 1`（`error run cargo metadata: No such file or directory (os error 2)`）。
  2. Zeron IPC `127.0.0.1:27654` 未监听，本轮未采集新截图、未重跑 `compare_parity.py`（无新原图/四联图路径与 MAE / Match(<=12) 数值）。
- **剩余步骤**：
  1. 在含 `cargo` 与 WindowServer 权限的终端（或恢复 Zeron IPC 后）补跑 `Nsh79FollowingBar.test.ts`。
  2. 采集同尺寸桌面（`1920x1209`）与移动（`585x1209`）真实 Flutter 与 NSH 截图（并补齐浅色基线），运行 `nsh/migration/tools/compare_parity.py` 生成四联图并记录 `MAE` 与 `Match(<=12)` 后再标为 `VERIFIED`。
