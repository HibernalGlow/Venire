# 20261231-r219-hel-following-unify

- **Task**: `【V29-R219-HEL-FOLLOWING-UNIFY】关注动态页瀑布流与共享卡片统一`
- **Status**: `PARTIAL`（代码统一化补齐完成，纯契约测试 `cards_settings_closure_contract.test.ts` 与 `waterfall_custom_ui_contract.test.ts` 均通过；但 `Nsh79FollowingBar.test.ts` 因沙箱缺 `cargo` 退出码 `1`，且 Zeron IPC 未监听无法完成新截图与 4-Panel 对比，**未标为 `VERIFIED`**）
- **Cards**:
  - `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比`（`ordinal: 38000`，`dependencies: []`）
  - `NSH-79` — `[视觉对照修复] 关注动态页顶栏/筛选栏与 Flutter 原版对齐（消除 outlined/tonal 混用与重复筛选入口）`（`ordinal: 79000`，`dependencies: []`）
- **Write Scope**:
  - `nsh/workbench/pages/PtiloFollowingPage.tsx`
  - `nsh/workbench/pages/ptilo_following_page_feed.tsx`
  - `nsh/migration/handoffs/20261231-r219-hel-following-unify.md`
  - 未碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、共享热点文件；未执行 `git commit`。

## 1. 现状核查与本轮改动

经核查，前置提交 `92f02ff9` 与 `d2f92e36` 已将关注页瀑布流主分支接入：
- `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`（`PtiloMasonryGrid`、`resolvePtiloWaterfallColumns`、`resolvePtiloGridSpacing`、`computePtiloAspectRatio`）
- `nsh/workbench/pages/ptilo_recommend_page_cards.tsx`（`RecommendArtworkCard`）
- `sharedStore.cardDensityConfig()` 中的 `gridSpacingDp`、`cornerRadiusDp`、`cardMinWidthDp`、`densityOffset`、`aspectMode`、`infoStyle`、`cardShowTags`、`cardShowAiBadge`、`masonryMultiImageCarousel`
- 时间分组、画师分组横向滚动条、筛选栏、信息流（`layoutMode() === "stream"`）及收藏/打开详情/打开画师/标签点击交互均完整保留（`layoutMode() === "stream"` 中的 `flex-row flex-wrap` 为 1/2 列 Bento 信息流视图，非瀑布流）。

本轮补齐了剩余 2 处真实缺口：
1. **`nsh/workbench/pages/PtiloFollowingPage.tsx`**
   - 将 `cardConfig` 定义前移至 `layoutMode` 之前，把原静态 `signal(props.initialLayoutMode ?? "masonry")` 改为 `layoutModeOverride` + 响应式 `layoutMode()`：优先使用 `props.initialLayoutMode` 或用户手动切换值，否则响应式读取 `sharedStore.cardDensityConfig()?.layoutMode`（`"stream"` 生效，其余含 `"grid"` 归一化为 `"masonry"`），确保异步 `hydrate()` 后 `cards.feedLayoutMode` 同样生效。
   - 更新 `onToggleLayoutMode` 写入 `layoutModeOverride`。
2. **`nsh/workbench/pages/ptilo_following_page_feed.tsx`**
   - 导入 `PTILO_MASONRY_MIN_CARD_HEIGHT`（`144`），将瀑布流卡片高度改为 `Math.max(PTILO_MASONRY_MIN_CARD_HEIGHT, Math.round(geometry.width / ratio))`，与 `PtiloMasonryGrid` 内部列高装箱逻辑一致。

## 2. 执行命令与退出码

| 检查项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具列表 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| 闭环契约测试 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/cards_settings_closure_contract.test.ts` | `0` | `3 tests: 3 passed, 0 failed (221ms)` |
| 瀑布流契约测试 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/waterfall_custom_ui_contract.test.ts` | `0` | `4 tests: 4 passed, 0 failed (125ms)` |
| Following 定向测试 | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |

## 3. 阻塞与剩余步骤

- **环境阻塞**：当前沙箱中 `cargo` 在 `/Users/glow/.cargo/bin/cargo`、`/opt/homebrew/bin/cargo`、`/Users/glow/.rustup/toolchains/*/bin/cargo` 与 `/Users/glow/.local/share/mise/shims/cargo` 均不可见，导致依赖 `nsh-m3` / `cargo metadata` 的 `Nsh79FollowingBar.test.ts` 返回 `exit_code: 1`；同时 Zeron IPC `127.0.0.1:27654` 未监听且缺少 `ZERON_RUN_FILE` / `ZERON_MCP_URL`，本轮未采集新截图、未重跑 `compare_parity.py`。
- **基线现状**：参考 `20261230-r216_hel-parity-following-suite.md`，`flutter_latest/ptilo/{desktop,mobile}/` 已有暗色 `discover-following.png`（`1920x1209` / `585x1209`），浅色基线仍缺失。
- **剩余步骤**：
  1. 在具备 `cargo` 与 macOS WindowServer 权限的终端（或恢复 Zeron IPC 后）运行：
     ```bash
     CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts
     ```
  2. 采集同尺寸桌面（`1920x1209`）与移动（`585x1209`）真实 NSH 截图（并补齐浅色 Flutter 基线），再执行 `compare_parity.py` 记录 `MAE`、`Match(<=12)` 与差异图。
