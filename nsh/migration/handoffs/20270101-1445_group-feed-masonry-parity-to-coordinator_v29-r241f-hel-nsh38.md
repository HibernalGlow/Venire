# [V29-R241F-HEL-FEAT-NSH38] NSH-38 信息流与瀑布流细节对照及 R241F 四联图核验报告

- **任务卡**: `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比` (`ordinal: 38000`, `dependencies: []`)
- **状态**: `PARTIAL`（本轮完成隔离 harness `nsh-m3.shim.tsx` 导出补齐、6 组 R241F 四联图实测计算与视觉审阅；因当前会话中 Zeron 令牌归属冲突、Paseo CLI 受限且沙盒拦截 macOS `com.apple.hiservices-xpcservice`，无法在无沙盒宿主机上重采修改后的 `nsh-macos-host` 实图，严守证据门槛，禁止虚标 `VERIFIED`）
- **独立产物目录**: `nsh/migration/screenshots/r241f_hel_nsh38_feed_masonry/`（未覆盖 `r234_hel_nsh38_feed_masonry/`、`r237o_hel_nsh38_feed_masonry/` 或任何并行组目录）
- **认领边界确认**: 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未修改系统设置、未重启应用、未打开新标签、未触碰用户原生 Telegram 对话或远程浏览器/Quill 会话、未执行 `git commit`。

---

## 1. 本轮隔离修复与基线核对

1. **隔离目录与 Harness 修复**:
   - 由 `r234_hel_nsh38_feed_masonry` 复制生成独立目录 `nsh/migration/screenshots/r241f_hel_nsh38_feed_masonry/`，合并 R237O 的 `FeedCardsMobileParity.tsx` 修复（`accentFamily="yellow"`）。
   - 修复 `nsh/migration/screenshots/r241f_hel_nsh38_feed_masonry/nsh-m3.shim.tsx`：补齐此前触发 `[MISSING_EXPORT]` 的 3 个 shim 导出：
     - `LoadingIndicator`（供 `PtiloOverlayArtworkCard.tsx:21`）
     - `Carousel` 与 `CarouselItem`（供 `VenireExpressiveCarousel.tsx:3`）
   - 补齐后 `nsh test --target macos --offline` 编译零错误通过（不再报 `[MISSING_EXPORT]`）。

2. **磁盘与环境核验**:
   - `df -h / /Users/glow`：`/dev/disk3s5` 总容量 `460Gi`，已用 `420Gi`，可用 **`12Gi`**（使用率 `98%`）。
   - `/Users/glow/.local/zeron-cli/zeron status`：`exit 0`（`Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`）。

---

## 2. 执行命令、退出码与真实阻塞明细

| 步骤 | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 关联目录 | `client:connect_folders` | `0` | 已成功关联 `/Users/glow/Base/Code/Freya/Venire`、`~/.local/zeron-cli`、`~/.zeron` |
| 磁盘检查 | `df -h / /Users/glow` | `0` | `/dev/disk3s5` 可用 `12Gi`（无 `no space left on device`） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654` |
| Zeron 命令调用 | `zeron tool call run_command --stdin` | `0`（stderr/stdout 报错） | `Error: HTTP 403: bearer token belongs to a different agent process` |
| Paseo 工作区创建 | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace create ...` | `0`（stderr 阻断） | `/bin/sh: .../paseo: Operation not permitted` |
| 桌面测试（无网络权限） | `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline FeedCardsRealParity.test.tsx` | `0`（test failed） | 首轮暴露 `LoadingIndicator`/`Carousel`/`CarouselItem` `[MISSING_EXPORT]`；补齐 shim 后报 `cannot start a dev server: Operation not permitted (os error 1)` |
| 桌面测试（开启本地网络权限） | 同上 + `RequiresNetworkAccess: true` | timeout (`1m 0s`) | `nsh-macos-host` 启动但沙盒拦截 XPC：`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.`（移动端同理，已终止） |
| 四联图生成（`uv --offline`） | `uv run --offline --no-project --with pillow python ...` | `1` | 离线缓存缺失 `pillow`（`No solution found when resolving --with dependencies`） |
| 四联图生成（内置 `python3`） | `python3 nsh/migration/tools/compare_parity.py ...` | **`0`** | 6 组四联图全部成功生成并输出 `MAE` 与 `Match(<=12)` |

---

## 3. 四联图产物与实测指标（R241F 隔离目录）

产物目录：`nsh/migration/screenshots/r241f_hel_nsh38_feed_masonry/compare/`

| 对比组 | Flutter 真实基线 | NSH 原图 | 四联图输出 | `MAE` | `Match(<=12)` |
| --- | --- | --- | --- | ---: | ---: |
| Recommend 桌面暗色 (`1920×1209`) | `flutter_latest/ptilo/desktop/tab-recommend.png` | `group_recommend_shell_real/nsh/recommend_desktop_dark.png` | `compare/r241f_recommend_desktop_dark_4panel.png` | `62.59` | `22.7%` |
| Recommend 移动暗色 (`585×1209`) | `flutter_latest/ptilo/mobile/tab-recommend.png` | `group_recommend_shell_real/nsh/recommend_mobile_dark.png` | `compare/r241f_recommend_mobile_dark_4panel.png` | `68.39` | `25.4%` |
| Following 信息流桌面暗色 (`1920×1209`) | `flutter_latest/ptilo/desktop/tab-following.png` | `r54_neon_nsh38_parity_pass/raw/following_desktop_dark.png` | `compare/r241f_following_desktop_dark_4panel.png` | `72.12` | `16.9%` |
| Following 信息流移动暗色 (`585×1209`) | `flutter_latest/ptilo/mobile/tab-following.png` | `r54_neon_nsh38_parity_pass/raw/following_mobile_dark.png` | `compare/r241f_following_mobile_dark_4panel.png` | `81.65` | `16.9%` |
| Discover 信息流桌面暗色 (`1920×1209`) | `flutter_latest/ptilo/desktop/tab-discover.png` | `r54_neon_nsh38_parity_pass/raw/discover_desktop_dark.png` | `compare/r241f_discover_desktop_dark_4panel.png` | `81.00` | `11.8%` |
| Discover 信息流移动暗色 (`585×1209`) | `flutter_latest/ptilo/mobile/tab-discover.png` | `r54_neon_nsh38_parity_pass/raw/discover_mobile_dark.png` | `compare/r241f_discover_mobile_dark_4panel.png` | `87.13` | `14.1%` |

---

## 4. 视觉审阅逐项差异结论

通过直接审阅四联图（`r241f_recommend_desktop_dark_4panel.png`、`r241f_recommend_mobile_dark_4panel.png`、`r241f_following_desktop_dark_4panel.png`）确认：

1. **Recommend 移动端暗色 (`585×1209`)**：
   - `今日排行榜` 区块结构与 `#1`/`#2`/`#3` 角标样式基本对齐，2 列瀑布流框架与 `[1/3P]` 多页角标位置已对齐。
   - **差异 1（顶栏垂直对齐与图标色）**：NSH 顶部 `Pixiv` 标识、左侧筛选胶囊及右侧操作图标较 Flutter 略偏上约半行高度，导致 4× diff 顶部整条高亮。
   - **差异 2（底部悬浮导航栏缺失）**：该历史 NSH 原图未包含 Flutter 底部的悬浮药丸导航栏（`推荐` / `发现` / `动态` / `我的`）。
   - **差异 3（卡片内边距与高度差）**：2 列瀑布流卡片底部标题/标签/画师行存在约 `4–12px` 垂直基线位移，叠加图面差异使 `MAE=68.39, Match=25.4%`。
2. **Recommend 桌面端暗色 (`1920×1209`)**：
   - 左侧 `NavigationRail` 与顶栏工具区对齐度较好；主要误差集中在排行榜卡片宽度/滚动偏移以及 5 列瀑布流图片高度与原版图面不同源（`MAE=62.59, Match=22.7%`）。
3. **Following 桌面端暗色 (`1920×1209`)**：
   - `r54` 历史 NSH 截图仍使用离线富士山/宝塔占位插图，且未还原右侧详情分栏，导致整屏图面差异显著（`MAE=72.12, Match=16.9%`）。

---

## 5. 剩余阻塞与调度者后续可执行步骤

本任务因以下三项明确环境阻塞无法在当前沙盒会话中完成**修改后的真实 `nsh-macos-host` 重采**，因此保持 **`PARTIAL`**，不标 `VERIFIED`：
1. `zeron tool call run_command --stdin` 返回 `HTTP 403: bearer token belongs to a different agent process`。
2. `paseo` CLI 返回 `/bin/sh: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted`。
3. 沙盒内 `nsh test --target macos --offline` 连接 WindowServer 被拦截：`Connection Invalid error for service com.apple.hiservices-xpcservice.`。

**待无沙盒宿主机/匹配 Zeron 会话直接执行（harness 已修好可直接跑）：**
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r241f_hel_nsh38_feed_masonry
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsRealParity.test.tsx
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FeedCardsMobileParity.test.tsx
```
重采后用 `python3 nsh/migration/tools/compare_parity.py` 刷新四联图，并继续由 `coordinator` 处理既有 `shared-file-request`（在 `VenireResolvedColors` 中补齐 `errorContainer` / `onErrorContainer`）。
