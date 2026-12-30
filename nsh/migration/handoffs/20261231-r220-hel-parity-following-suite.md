# 20261231-r220-hel-parity-following-suite

- **Task**: `【V29-R220-HEL-PARITY-FOLLOWING-SUITE】关注动态页明暗双主题桌面/移动 4-Panel 对照套件`
- **Cards**:
  - `NSH-79` — `[视觉对照修复] 关注动态页顶栏/筛选栏与 Flutter 原版对齐（消除 outlined/tonal 混用与重复筛选入口）`（`ordinal: 79000`，`dependencies: []`，`status: To Do`）
  - `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比`（`ordinal: 38000`，`dependencies: []`，`status: PARTIAL`）
- **Status**: `BLOCKED`（Zeron IPC `127.0.0.1:27654` 未监听且沙箱内 `nsh-macos-host` 无法连接 macOS WindowServer/XPC，2 组测试均在 60s 超时退出；`flutter_latest/ptilo/` 缺浅色 `following` 基线；缺真实 NSH 原图与四联图实测证据，**不得标为 `VERIFIED`**）
- **Write Scope**: 仅新增本回执 `nsh/migration/handoffs/20261231-r220-hel-parity-following-suite.md`；未修改任何源码、`vendor/`、`flutter/`、`nsh/packages/` 或共享热点文件，未执行 `git commit`。

## 1. 本轮执行命令、退出码与阻塞错误

| 通道 | 命令 | 退出码 | 结果 / 错误摘要 |
| --- | --- | --- | --- |
| Zeron status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron tool list | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1; echo "ZERON_TOOL_EXIT=$?"` | `0`（内层 `EXIT=1`） | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| 工具路径核验 | `which uv python3 2>&1; ls -la /opt/homebrew/bin/uv 2>&1 \|\| true` | `0` | `uv` 不在默认 PATH，位于 `/opt/homebrew/bin/uv`（`uv 0.13.15`）；`python3` 为托管运行时（含 `PIL`） |
| 基线尺寸盘点 | `python3 - << 'EOF' ...`（`PIL.Image`） | `0` | 核验全部基线与历史四联图尺寸/模式/字节数 |
| NSH 截图（无网） | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx` | `1` | `0 passed, 2 failed (913ms)`：`cannot start a dev server: Operation not permitted (os error 1)`（桌面与移动均报同错） |
| NSH 截图（允许本机端口） | 同上（`RequiresNetworkAccess: true`） | `1` | `0 passed, 2 failed (2m 0s)`：桌面与移动均 `the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice. / Error received in message reply handler: Connection invalid` |

## 2. 精确 Flutter 基线与现有 NSH 截图盘点（严禁跨尺寸/跨主题混比）

### Flutter 基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）
| 主题/端 | 文件路径 | 尺寸 | 模式 / 大小 | 说明 |
| --- | --- | --- | --- | --- |
| 暗色桌面 | `flutter_latest/ptilo/desktop/discover-following.png` | `1920×1209` | `RGBA` / `5799660 bytes` | 主基线 |
| 暗色桌面 | `flutter_latest/ptilo/desktop/tab-following.png` | `1920×1209` | `RGBA` / `2074372 bytes` | Tab 对照参考 |
| 暗色移动 | `flutter_latest/ptilo/mobile/discover-following.png` | `585×1209` | `RGBA` / `1511463 bytes` | 主基线 |
| 暗色移动 | `flutter_latest/ptilo/mobile/tab-following.png` | `585×1209` | `RGBA` / `568575 bytes` | Tab 对照参考 |
| 浅色桌面 | **缺失** | 目标 `1920×1209` | — | `flutter_latest/` 下检索无浅色 `following` PNG |
| 浅色移动 | **缺失** | 目标 `585×1209` | — | `flutter_latest/` 下检索无浅色 `following` PNG |

### `group_following_light_real/` 现有文件与 4 套件状态
- `group_following_light_real/nsh/`：空目录（0 文件），本轮无新产出原始 NSH PNG。
- `group_following_light_real/compare/`：仅存历史暗色合成图（无对应原始 NSH PNG，本轮未重跑 `compare_parity.py`）：
  - `r216_following_dark_desktop_1920x1209_4panel.png`：`7740×1265`（`RGB`，`6402763 bytes`）
  - `r216_following_dark_mobile_585x1209_4panel.png`：`2400×1265`（`RGB`，`2282860 bytes`）
  - `r217_following_dark_desktop_1920x1209_4panel.png`：`7740×1265`（`RGB`，`6402751 bytes`）
  - `r217_following_dark_mobile_585x1209_4panel.png`：`2400×1265`（`RGB`，`2282813 bytes`）
- 现有 `FollowingLightParity.test.tsx` 逻辑视口：`width: 960, height: 604`（2× 为 `1920×1208`，高差 `1px`）与 `width: 293, height: 605`（2× 为 `586×1210`，各差 `1px`）。

| 套件项 | 目标尺寸 | Flutter 基线 | NSH 原图 | 四联图 / MAE / Match(<=12) / Top 5 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `1920×1209` | 缺失 | 缺失（WindowServer 超时） | 未生成 | `BLOCKED` |
| 浅色移动 | `585×1209` | 缺失 | 缺失（WindowServer 超时） | 未生成 | `BLOCKED` |
| 暗色桌面 | `1920×1209` | `flutter_latest/ptilo/desktop/discover-following.png` | 缺失原始 NSH PNG | 仅存历史 `r216`/`r217` 合成图 | `BLOCKED` |
| 暗色移动 | `585×1209` | `flutter_latest/ptilo/mobile/discover-following.png` | 缺失原始 NSH PNG | 仅存历史 `r216`/`r217` 合成图 | `BLOCKED` |

## 3. `cards.*` 设置对瀑布流列数/间距/圆角生效核查（代码级）

**结论：代码级接线完整，像素级复核待真实截图采集后完成。**

- `nsh/workbench/src/freyaSharedStorePersistence.ts`：完整读写并持久化 `cards.cardCornerRadiusDp`（clamp `0..32`）、`cards.cardGridSpacingDp`、`cards.feedLayoutMode`、`cards.cardAspectMode`、`cards.cardInfoStyle`、`cards.densityOffset`（`-1..2`）、`cards.cardMinWidthDp`、`cards.cardShowTags`、`cards.cardTagDisplayMode`、`cards.cardShowAiBadge`、`cards.cardCompactBookmarkCount`、`cards.masonryMultiImageCarousel`、`cards.masonryHorizontalMode`、`cards.masonrySwipeStepScroll`。
- `nsh/workbench/pages/PtiloFollowingPage.tsx`：
  - L250–258：定义 `gridSpacing`、`cornerRadius`（L252：`cardConfig()?.cornerRadiusDp ?? 8`）、`cardMinWidth`、`densityOffset`、`aspectMode`、`infoStyle`、`showTags`、`showAiBadge`、`enableMultiCarousel`。
  - L387–419：透传至 `<FollowingFeedStream />`（L397 传 `cornerRadius={cornerRadius}`）。
- `nsh/workbench/pages/ptilo_following_page_feed.tsx`：
  - **列数**：L87–94、L337 — `resolvePtiloWaterfallColumns({ width: contentWidth(), layoutMode: "masonry", densityOffset: props.densityOffset(), cardMinWidthDp: props.cardMinWidth(), spacing: resolvedSpacing() })` → `<PtiloMasonryGrid columnCount={resolvedColumns()} ... />`。
  - **间距**：L86、L341 — `resolvePtiloGridSpacing(props.gridSpacing())` → `<PtiloMasonryGrid spacing={resolvedSpacing()} />`。
  - **圆角**：L357 — `cornerRadius={props.cornerRadius()}` 直接传入 `<RecommendArtworkCard />`。
  - **最小高度**：L348–351 — `Math.max(PTILO_MASONRY_MIN_CARD_HEIGHT, Math.round(geometry.width / ratio))`。

## 4. 剩余步骤

1. 在可连接 macOS WindowServer 的宿主机终端（或恢复 Zeron IPC `127.0.0.1:27654` 后）补齐 4 组原始 NSH PNG（注意对齐精确 `1920×1209` 与 `585×1209`）：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_following_light_real
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx
   ```
2. 补齐 `flutter_latest/ptilo/desktop/`（`1920×1209`）与 `flutter_latest/ptilo/mobile/`（`585×1209`）浅色 `discover-following` Flutter 基线。
3. 使用 `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 产出 4 组同尺寸同主题四联图，补全实测 `MAE`、`Match(<=12)`、Top 5 差异及 `cards.*` 像素级验证后再评估标为 `VERIFIED`。
