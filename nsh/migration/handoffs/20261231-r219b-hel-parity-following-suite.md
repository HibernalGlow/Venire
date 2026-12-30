# 20261231-r219b-hel-parity-following-suite

- **Task**: `【V29-R219B-HEL-PARITY-FOLLOWING-SUITE】关注动态页明暗双主题桌面/移动 4-Panel 对照套件`
- **Cards**:
  - `NSH-79` — `[视觉对照修复] 关注动态页顶栏/筛选栏与 Flutter 原版对齐（消除 outlined/tonal 混用与重复筛选入口）`（`ordinal: 79000`，`dependencies: []`，`status: To Do`）
  - `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比`（`ordinal: 38000`，`dependencies: []`，`status: PARTIAL`）
- **Status**: `BLOCKED`（Zeron IPC `127.0.0.1:27654` 未监听且沙箱无法连接 macOS WindowServer/XPC，真实 NSH 截图采集在 60s 后超时；`flutter_latest/ptilo/` 缺浅色 `following` 基线；沙箱内亦无 `uv`。缺真实原图与对比证据，不得标为 `VERIFIED`）
- **Write Scope**: 仅新增本回执 `nsh/migration/handoffs/20261231-r219b-hel-parity-following-suite.md`；未修改任何源码、`vendor/`、`flutter/`、`nsh/packages/` 或共享热点文件，未执行 `git commit`。

## 1. 较上一轮（r217j）变化

- `nsh/packages/venire-ui/src/i18n/dict_ingest.ts` 此前阻塞打包的 2 处反引号语法错误**已修复**：
  - 第 163 行：`"quick_review.undo": "Undo",`
  - 第 183 行：`"quick_review.reset_config": "Restore defaults",`
- 允许本机端口监听后，`nsh test --target macos --offline FollowingLightParity.test.tsx` 可正常启动 dev server 并进入 macOS host 连接阶段，不再报 `PARSE_ERROR`。

## 2. 执行命令、退出码与阻塞错误

| 通道 | 命令 | 退出码 | 输出/错误摘要 |
| --- | --- | --- | --- |
| Zeron status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron tool list | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1; echo "EXIT=$?"` | `0`（内层 `EXIT=1`） | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| uv 检查 | `uv run --no-project --with pillow python -c "..."` | `127` | `/bin/sh: uv: command not found` |
| Python 尺寸盘点 | `python3 - << 'EOF' ...`（托管 Python + `PIL.Image`） | `0` | 完成全部基线与历史四联图尺寸/模式/字节数核验 |
| NSH 截图（无网） | `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx` | `1` | `open("./FollowingLightDesktop.tsx"): cannot start a dev server: Operation not permitted (os error 1)`；`open("./FollowingLightMobile.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 2 failed`） |
| NSH 截图（有网） | 同上（`RequiresNetworkAccess: true`） | `9`（超时后终止） | `open("./FollowingLightDesktop.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice. / Error received in message reply handler: Connection invalid` |

## 3. 精确 Flutter 基线与现有 NSH 截图盘点（严禁跨尺寸/跨主题混比）

### Flutter 基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）
| 主题/端 | 文件路径 | 尺寸 | 模式 / 大小 | 备注 |
| --- | --- | --- | --- | --- |
| 暗色桌面 | `flutter_latest/ptilo/desktop/discover-following.png` | `1920×1209` | `RGBA` / `5799660 bytes` | 唯一推荐主基线 |
| 暗色桌面 | `flutter_latest/ptilo/desktop/tab-following.png` | `1920×1209` | `RGBA` / `2074372 bytes` | 顶栏/Tab 对照参考 |
| 暗色移动 | `flutter_latest/ptilo/mobile/discover-following.png` | `585×1209` | `RGBA` / `1511463 bytes` | 唯一推荐主基线 |
| 暗色移动 | `flutter_latest/ptilo/mobile/tab-following.png` | `585×1209` | `RGBA` / `568575 bytes` | 顶栏/Tab 对照参考 |
| 浅色桌面 | **缺失** | 目标 `1920×1209` | — | `flutter_latest/ptilo/desktop/` 下无浅色 following 基线 |
| 浅色移动 | **缺失** | 目标 `585×1209` | — | `flutter_latest/ptilo/mobile/` 下无浅色 following 基线 |

### 现有 NSH 截图与历史四联图
- `group_following_light_real/nsh/`: 空目录（0 文件），本轮未能产出新原始 NSH PNG。
- `group_following_light_real/compare/`: 仅存历史暗色合成图（无对应原始 NSH PNG，未重跑 `compare_parity.py`）：
  - `r216_following_dark_desktop_1920x1209_4panel.png`: `7740×1265` (`RGB`, `6402763 bytes`)
  - `r216_following_dark_mobile_585x1209_4panel.png`: `2400×1265` (`RGB`, `2282860 bytes`)
  - `r217_following_dark_desktop_1920x1209_4panel.png`: `7740×1265` (`RGB`, `6402751 bytes`)
  - `r217_following_dark_mobile_585x1209_4panel.png`: `2400×1265` (`RGB`, `2282813 bytes`)
- 现有 `FollowingLightParity.test.tsx` 视口尺寸：`width: 960, height: 604`（2× 为 `1920×1208`，高差 1px）与 `width: 293, height: 605`（2× 为 `586×1210`，各差 1px），解阻后重采前需对齐精确 `1920×1209` / `585×1209`。

### 4 套件完成状态
| 套件项 | 目标尺寸 | Flutter 基线 | NSH 原图 | 四联图 / MAE / Match(<=12) / Top 5 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `1920×1209` | 缺失 | 缺失（WindowServer 超时） | 未生成 | `BLOCKED` |
| 浅色移动 | `585×1209` | 缺失 | 缺失（WindowServer 超时） | 未生成 | `BLOCKED` |
| 暗色桌面 | `1920×1209` | `flutter_latest/ptilo/desktop/discover-following.png` | 缺失原始 NSH PNG | 仅存历史 `r216`/`r217` 合成图 | `BLOCKED` |
| 暗色移动 | `585×1209` | `flutter_latest/ptilo/mobile/discover-following.png` | 缺失原始 NSH PNG | 仅存历史 `r216`/`r217` 合成图 | `BLOCKED` |

## 4. `cards.*` 设置对瀑布流列数/间距/圆角生效核查（代码级）

**结论：代码接线完整生效（像素级复核待真实截图采集后完成）。**

- `nsh/workbench/src/freyaSharedStorePersistence.ts`：
  - `cardCornerRadiusDp()`（第 113–115、180、373–374 行）：读取 `cards.cardCornerRadiusDp` 并 clamp 到 `0..32` 写入 `cardDensityConfig().cornerRadiusDp`。
  - 其余 `cards.cardGridSpacingDp`、`cards.cardMinWidthDp`、`cards.densityOffset`、`cards.cardAspectMode`、`cards.cardInfoStyle`、`cards.cardShowTags`、`cards.cardShowAiBadge`、`cards.masonryMultiImageCarousel` 均在 `cardDensityConfig()` 汇总返回。
- `nsh/workbench/pages/PtiloFollowingPage.tsx`：
  - 第 80–87 行：响应式 `cardConfig()` 与 `layoutMode()`（读取 `cardConfig()?.layoutMode === "stream" ? "stream" : "masonry"`，支持异步 `hydrate()`）。
  - 第 249–258 行：定义 `gridSpacing`、`cornerRadius`、`cardMinWidth`、`densityOffset`、`aspectMode`、`infoStyle`、`showTags`、`showAiBadge`、`enableMultiCarousel`。
  - 第 387–419 行：全量透传至 `<FollowingFeedStream />`（第 370 行另读 `cards.recommendedArtistPreviewCount`，默认 `6`）。
- `nsh/workbench/pages/ptilo_following_page_feed.tsx`：
  - **列数**：第 87–94、337 行 — `resolvePtiloWaterfallColumns({ width: contentWidth(), layoutMode: "masonry", densityOffset: props.densityOffset(), cardMinWidthDp: props.cardMinWidth(), spacing: resolvedSpacing() })` → `<PtiloMasonryGrid columnCount={resolvedColumns()} ... />`。
  - **间距**：第 86、341 行 — `resolvePtiloGridSpacing(props.gridSpacing())` → `<PtiloMasonryGrid spacing={resolvedSpacing()} />`。
  - **圆角**：第 357 行 — `cornerRadius={props.cornerRadius()}` 直接传入 `<RecommendArtworkCard />`。
  - **高度下界**：第 348–351 行 — `Math.max(PTILO_MASONRY_MIN_CARD_HEIGHT, Math.round(geometry.width / ratio))`。

## 5. 剩余步骤

1. 在可连接 macOS WindowServer 的宿主机终端（或恢复 Zeron IPC `127.0.0.1:27654` 后）补齐暗色/浅色 4 组原始 NSH PNG（注意对齐精确 `1920×1209` 与 `585×1209`）：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_following_light_real
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingLightParity.test.tsx
   ```
2. 补齐 `flutter_latest/ptilo/desktop/`（`1920×1209`）与 `flutter_latest/ptilo/mobile/`（`585×1209`）的浅色 `discover-following` Flutter 基线。
3. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"`（缺 `uv` 时改用带 Pillow 的 `python3`）产出 4 组同尺寸同主题四联图，补全实测 `MAE`、`Match(<=12)`、Top 5 差异与 `cards.*` 像素级验证后再评估标为 `VERIFIED`。
