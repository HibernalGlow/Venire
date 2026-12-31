---
id: 20261231-0912_hel-to-coordinator_v29-r237r-nsh59-feature-audit
from: hel-r237r
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-31 09:12
---

# 20261231-0912_hel-to-coordinator_v29-r237r-nsh59-feature-audit

- **Unique Marker**: `[V29-R237R-HEL-NSH-59]`
- **Card**: `backlog/tasks/nsh-59 - 全量功能完美移植持续巡检-扫描未移植与仅外观占位功能.md` (`status: To Do`, `priority: high`, `dependencies: []`, `labels: [nsh, audit, parity, continuous, p0]`)
- **Repo Baseline**: `1d303c0e` (`docs(nsh): archive stable R234-R237 handoff receipts`)
- **Unified Build Target**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Status**: **AUDIT COMPLETE (READ-ONLY)** — **NOT `VERIFIED`**

## 摘要

在 `1d303c0e` 上完成只读全量功能持续巡检（扫描 `nsh/workbench/App.tsx`、`nsh/workbench/src/`、`nsh/workbench/pages/` 与 `nsh/packages/venire-ui/src/` 共 **871** 个非测试/非 `.d.ts` TS/TSX 源码文件），并与上一轮 `r226` 交接及 `reader-feature-ledger.json` 对照。未修改任何业务源码、未碰共享热点文件、未改系统设置、未执行 `git commit`。

## 1. 扫描统计与基线变化（vs `r226` / `d49b5afc`）

- **`nsh/workbench/App.tsx` 行数**：**555 行**（符合 `<= 600` 行目标，硬上限 `<= 1000`）。
- **扫描源码规模**：**871** 个（较 `r226` 的 864 增加 7 个）。
- **遗留 `*.gen.ts` / `*.gen.tsx`**：**2** 个：
  - `nsh/workbench/src/ptilo/catalog.gen.ts`
  - `nsh/workbench/src/ptilo/search.gen.ts`
- **静态扫描命中**（产物：`/tmp/nsh59_r237r_scan.json`）：
  - `empty_ui_cb`: **1**
  - `stub_marker` (`⟦`): **2**（均为历史清理注释，无残留源码桩）
  - `console_log` / `console_warn`: **13**（均在错误处理/降级告警路径）
  - `alert_toast`: **0**
  - `todo_fixme`: **0**
  - `empty_catch`: **54**（较 `r226` 的 35 升高，主要分布在 `venire_diagnostics_core.ts`(4)、`venire_browser/extensions_core.ts`(3)、`venire_shell_ui/layout_and_viewport.tsx`(3)、`shared_download_parity.ts`(3)）
  - `unwired_zh`: **13**（含 `recommendFeedState.ts:6` 注释、合法文案与真实未接入提示）
  - `fixture_ref`: **19**（含 `PtiloLibraryPage` 受控 fixtures、小说排版预览示例、轮播 showcase 示例、`XDmMessageRow.tsx:2` 只读 fixtures 等）
- **阅读器功能台账** (`nsh/migration/handoffs/reader-feature-ledger.json`)：共 **105** 项，`NOT_STARTED`: **77**、`PARTIAL`: **28**、`VERIFIED`: **0**。
- **核心边界校验**：`verify_nsh43_core_boundaries.py` 退出码 `0`（`PASS: NSH-43 boundary contract verified across 16 core/ crates`）。

## 2. 未移植 / 外观占位 / 部分接线清单与优先级

### P0（阻塞核心闭环，建议优先拆回修复）

| 模块 | NSH 文件:行号 | 问题与证据 | 建议归属卡 |
| --- | --- | --- | --- |
| Rossi 书架文件夹筛选 | `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:107-111` | 唯一命中的真实 UI 空回调：`onPress={() => {}}`，点击收藏文件夹无筛选效果 | `NSH-95` |
| Rossi 云收藏数据源 | `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:36-37` | `case "cloud": return [];`，未接 Breeze 插件云端收藏夹 | `NSH-95` |
| 本地排行 (`ranking`) 路由缺失 | `nsh/workbench/src/AppWorkspacePages.tsx:429`、`nsh/workbench/App.tsx:425` | `onOpenRanking` 与气泡 `localRanking` 均跳转 `"ranking"`，但 `AppWorkspacePages.tsx` 无 `selectedNav() === "ranking"` 分支，实际回退至 `PtiloRecommendPage` | `NSH-55` |
| 我的（Me）浏览历史 | `nsh/workbench/src/AppWorkspacePages.tsx:327` | `historyItems={props.artworks().slice(0, 8)}`，仍用当前信息流前 8 项冒充历史记录 | `NSH-48` / `NSH-49` |
| 下载中心历史与单条重试 | `nsh/workbench/src/AppWorkspacePages.tsx:360,369` | `history={() => []}` 硬编码空历史；单条重试 `onRetry={() => retryFailedDownloads()}` 实际重试全部失败任务 | `NSH-48` |

### P1（交互缺口 / 偏好未完整落盘 / 数据源未接入）

| 模块 | NSH 文件:行号 | 问题与证据 | 建议归属卡 |
| --- | --- | --- | --- |
| 推荐页画师跳转丢参 | `nsh/workbench/src/AppWorkspacePages.tsx:427` | `onOpenArtist={() => props.onSelectNav("search")}` 丢弃画师名参数（对比同文件 `L274`/`L291` 已传 `searchFor(name)`） | `NSH-56` |
| 快速回顾偏好落盘与重置 | `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx:108-116,271-279,425-441` | `reviewPreferences` 初始值为硬编码默认；`onSave` 仅把 `layout` 映射为 `presentation` 落盘，其余 6 项未持久化；`handleResetRead` 仅重置内存态 | `NSH-54` |
| X 工作区 / 私信行 | `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx:407,420-421,426,431`、`XDmMessageRow.tsx:2` | `isUnwired` 分支直接展示「未接入数据源 / 待接入数据源」；`XDmMessageRow.tsx` 为 `Offline read-only fixtures only` | `NSH-29` / `NSH-47` |
| 小说外部打开适配器 | `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx:206,326,360` | 缺省返回「未接入正文读取接口 / 未接入网页打开能力 / 未接入程序选择能力」 | `NSH-46` |
| Web Media / Otoban 扩展 | `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx:58,145` | 宿主默认未接入 Otoban WebView 扩展，仅降级卡片与外部浏览器打开 | `NSH-32` |
| 阅读器 Rust 引擎与渲染层 | `nsh/migration/handoffs/reader-feature-ledger.json` | 105 项功能中仍有 77 项 `NOT_STARTED`、28 项 `PARTIAL`（0 项 `VERIFIED`） | `NSH-83`~`NSH-86` |

### P2（死代码 / 遗留生成文件 / 吞错治理）

| 模块 | NSH 文件:行号 | 问题与证据 | 建议归属卡 |
| --- | --- | --- | --- |
| 壳层顶栏死代码 | `nsh/workbench/App.tsx:264-266` | `void topBarOverflowOpen; void pageTitle; void actions;` 计算但未渲染 | `NSH-34` / `NSH-39` |
| 遗留 `.gen.ts` 桥接 | `nsh/workbench/src/ptilo/catalog.gen.ts`、`search.gen.ts` | 仍未退役为手写薄适配器 / `nshm` 原生契约 | `NSH-43` / `NSH-60` |
| 静默空 `catch` 增长 | `venire_diagnostics_core.ts`(4)、`extensions_core.ts`(3)、`layout_and_viewport.tsx`(3)、`shared_download_parity.ts`(3)、`ptiloBackend.ts`(2)、`media_player_fushi_transport.ts`(2)、`media_player_webview_transport_parity.ts`(2) 等 | 本轮扫描共命中 **54** 处（较 `r226` 增加 19 处） | `NSH-48` / `NSH-74` |

## 3. 执行命令、退出码与产物路径

| 命令 | 退出码 | 关键输出 / 产物 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`Mode: synced`；`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| `python3` 全量静态扫描（871 个 TS/TSX） | `0` | `/tmp/nsh59_r237r_scan.json` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` | `0` | `PASS: NSH-43 boundary contract verified across 16 core/ crates` |
| `PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=... /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline App.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（根目录与 `nsh/workbench` 均同错） |

## 4. 阻塞与未标 `VERIFIED` 说明

1. 本任务为只读巡检，不修改业务源码、不改台账、不提交。
2. `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，且当前执行环境未注入 `ZERON_RUN_FILE` / `ZERON_MCP_URL`；`nsh test --target macos --offline` 因环境无法调用 `cargo` 报 `error run cargo metadata: No such file or directory (os error 2)`。因此本轮未能实时采集 NSH 截图或生成 `compare_parity.py` 四联图（真实 Flutter 基线 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 已确认存在，可作后续截图波次输入）。
3. **缺真实测试与截图证据，不得标为 `VERIFIED`。**
4. **建议下一步**：
   - 在已注入 Zeron 会话 / `cargo` 可用的终端补跑 `nsh test --target macos --offline` 与 `compare_parity.py` 四联图（按卡覆盖桌面与移动端）。
   - 按 `P0` (`NSH-95` 书架文件夹筛选/云收藏 → `NSH-55` `ranking` 路由 → `NSH-48`/`NSH-49` 真实历史与单条重试) → `P1` (`NSH-56` → `NSH-54` → `NSH-29`/`NSH-46`/`NSH-32`) → `P2` 顺序拆派修复。
