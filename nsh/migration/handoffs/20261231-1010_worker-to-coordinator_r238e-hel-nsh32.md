# Handoff: [V29-R238E-HEL-NSH-32] NSH-32 复核（共享配置直连 Rust 后端 / 推荐页自动刷新 / Tab 配置）

- **From**: `worker`
- **To**: `coordinator`
- **Task**: `NSH-32`（`[修复][配置共享] 直连原版 Rust 后端实时读写 ~/.freya/ 共享配置，禁止自建第二套配置并修复推荐页自动刷新与 Tab 配置`，ordinal `32000`，status `Done`，依赖 `NSH-13`）
- **Unique Marker**: `V29-R238E-HEL-NSH-32`
- **Timestamp**: `2026-12-31T10:10+09:00`
- **Verdict**: **AUDIT PASS / RUNTIME BLOCKED（未标 `VERIFIED`）**

## 1. 复核范围与写入边界
- 仅只读核对：`nsh/workbench/App.tsx`（555 行，≤600 行合规）、`nsh/workbench/src/ptiloBackend.ts`（604 行）、`nsh/workbench/src/freyaSharedStore.ts`（576 行）、`nsh/workbench/src/appBackendController.ts`、`nsh/packages/venire-ui/src/tokens/freya_defaults.ts`（302 行）、`nsh/workbench/FreyaSharedStore.test.tsx`、`backlog/tasks/nsh-32 - 修复-配置共享-直连原版-Rust-后端实时读写-freya-共享配置并修复推荐页自动刷新与-Tab-配置.md`。
- 新建产物（严格隔离、只追加）：
  - `nsh/migration/screenshots/compare_r238e_nsh32/recommend_desktop_r238e_4panel.png`
  - `nsh/migration/screenshots/compare_r238e_nsh32/recommend_mobile_r238e_4panel.png`
  - `nsh/migration/handoffs/20261231-1010_worker-to-coordinator_r238e-hel-nsh32.md`（本文件）
- 未触碰任何共享热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）；未执行 `git commit`。

## 2. 源码审计结论（无回退、无平行配置副本）
1. **无平行配置副本**：`nsh/workbench/src/` 与 `App.tsx` 中 `grep localStorage` 命中 0 处；`App.tsx` 中无硬编码 `DESTINATIONS`、`MOBILE_DOCK_TABS`、`TOP_TABS`、`SIDEBAR_WORKSPACES`、`POPOVER_WORKSPACES`。
2. **直连原版 Rust 后端 RPC（`ptiloBackend.ts`）**：
   - `settings.get` (L532)、`settings.set` (L542)、`settings.export` (L549，剥离 `ptiloAccount`)
   - `workspace.list` (L567)、`workspace.active` (L572)、`workspace.switch` (L584)、`workspace.session.get` (L590)、`workspace.session.save` (L603)
3. **`freya_defaults.ts` 角色正确**：仅作为无后端/缺失键时的静态兜底被 `freyaSharedStore.ts` / `freyaSharedStoreHelpers.ts` / `freyaSharedStorePersistence.ts` / `freyaStoreResets.ts` 及单测引用，并非线上独立配置源。
4. **推荐页自动刷新与历史批次链路**：
   - `ptiloBackend.ts` `fetchFeed("recommend")`（L285）直连 `recommendation_history.feed`，传递 `accountId`、`refresh`、`onEnter`、`restore`、`batchId`、`offset`、`continueHistory`。
   - `appBackendController.ts` 在 `loadFeed` 中按 `Boolean(opts?.onEnter) && deps.sharedStore.recommendRefreshOnEnter()` 控制自动刷新，并在 `following` Tab 按 `recommendedArtistsRefreshOnEnter()` 调用 `fetchAuxiliaryRecommendations("artist", ...)`。
5. **Tab / Dock / TopBar / 启动 Tab 动态驱动**：全部通过 `sharedStore.resolveDesktopDestinations`、`resolveMobileDockTabs`、`resolveTopBarTabs`、`resolveTopBarConfigForPage`、`resolveStartupTab` 实时解析。

## 3. 命令、退出码与阻塞
| 命令 | 退出码 | 结果/阻塞 |
|---|---:|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `0`（stderr 报错） | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../bin/nsh test --target macos --offline FreyaSharedStore.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（沙箱内 `/Users/glow/.cargo` `Operation not permitted`，`cargo: command not found`） |
| `.../nsh test --target macos --offline FreyaSharedStore.extra.test.tsx` | `1` | 同上 |
| `.../nsh test --target macos --offline RecommendShowcase.test.tsx` | `1` | 同上 |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `127` | `/bin/sh: uv: command not found`，已改用本地托管 `python3`（含 Pillow）成功执行 |
| `python3 nsh/migration/tools/compare_parity.py`（桌面 + 移动） | `0` | 见下表 |

## 4. 四联图对比（MAE / Match<=12）
| 视图 | Flutter 原图 | NSH 原图 | 四联图输出 | MAE | Match(<=12) | 主要差异 |
|---|---|---|---|---:|---:|---|
| Desktop (`1920x1209`) | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/discover-recommend.png` | `nsh/migration/screenshots/group_page_recommend/nsh/recommend_desktop.png` | `nsh/migration/screenshots/compare_r238e_nsh32/recommend_desktop_r238e_4panel.png` | `72.48` | `8.1%` | NSH 离线截图使用渐变占位卡片，缺少真实作品封面；布局骨架、顶栏、排行榜与瀑布流分列对齐，侧栏展开态与图标样式存在基线差异 |
| Mobile (`585x1209`) | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-recommend.png` | `nsh/migration/screenshots/group_page_recommend/nsh/recommend_mobile.png` | `nsh/migration/screenshots/compare_r238e_nsh32/recommend_mobile_r238e_4panel.png` | `68.16` | `19.3%` | 同上：主要误差来自占位封面 vs 真实封面；顶栏、排行榜、瀑布流及底部浮坞对齐良好 |

## 5. 待宿主侧补齐步骤（解锁 `VERIFIED`）
1. 在具备 `cargo` 与 `ZERON_RUN_FILE`/IPC 权限的宿主终端执行：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FreyaSharedStore.test.tsx`
   - 同上运行 `FreyaSharedStore.extra.test.tsx` 与 `RecommendShowcase.test.tsx`
2. 确认带真实封面的实时 NSH 桌面/移动端推荐页截图，复跑 `compare_parity.py` 校验 `Match(<=12) >= 95%` 后再升级为 `VERIFIED`。
