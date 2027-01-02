---
id: 20270101-1510_hel-to-coordinator_v29-r241k-hel-feat-nsh59
from: hel-r241k
to: coordinator
task: NSH-59
marker: V29-R241K-HEL-FEAT-NSH59
type: handoff
status: open
created: 2027-01-01 15:10
---

# 20270101-1510_hel-to-coordinator_v29-r241k-hel-feat-nsh59

- **Unique Marker**: `[V29-R241K-HEL-FEAT-NSH59]`
- **Card**: `backlog/tasks/nsh-59 - 全量功能完美移植持续巡检-扫描未移植与仅外观占位功能.md` (`status: To Do`, `priority: high`, `dependencies: []`, `labels: [nsh, audit, parity, continuous, p0]`)
- **Repo Baseline**: `fa9119c2` (`docs(handoffs): archive R241C/R241G/R241H/R241I/R241J handoff records`)；`vendor/ptilo` HEAD `ac43ba8b3`
- **Unified Build Target**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Status**: **AUDIT COMPLETE (READ-ONLY)** — **NOT `VERIFIED`**

## 摘要

在 `fa9119c2` 上完成 `NSH-59` 持续巡检（只读扫描 `nsh/workbench/App.tsx`、`nsh/workbench/src/`、`nsh/workbench/pages/` 与 `nsh/packages/venire-ui/src/` 共 **1,013** 个非测试/非 `.d.ts` TS/TSX 文件，较 `r237r` 增加 142 个），并对照上一轮 `r237r` 发现逐项复核修复状态，同步在独立 Paseo 终端（工作区 `V29-R241K NSH-59 持续巡检` / 终端 `nsh59-verify`）实测 `nsh test` 与本地 `compare_parity.py`。未修改任何业务源码、共享热点文件、`vendor/`、`backlog/tasks/` 或系统设置，未触碰原生 Telegram/Quill 会话。

## 1. 较上一轮基线（`r237r` / `1d303c0e`）的量化变化

| 指标 | `r237r` | `r241k`（本轮） | 变化 |
| --- | ---: | ---: | --- |
| 扫描源码文件数 | 871 | **1,013** | +142 |
| `empty_ui_cb`（空 UI 回调） | 1 | **0** | **已清零** |
| `empty_catch`（空 `catch {}`） | 54 | **6** | **大幅下降 -48** |
| `fixture_ref` | 19 | **11** | -8 |
| `stub_marker`（`⟦` / `bulk_emit`） | 2 | **2** | 均为注释，无残留源码桩 |
| `unwired_zh`（中文未接入文案） | 13 | **16** | +3（多为合法降级提示与 i18n 文案） |
| `console_log` / `console_warn` | 13 | **16** | +3（均为错误/降级告警） |
| `alert_toast` / `todo_fixme` | 0 / 0 | **0 / 0** | 维持零命中 |
| 遗留 `*.gen.ts` / `*.gen.tsx` | 2 | **2** | `catalog.gen.ts`, `search.gen.ts` |
| `nsh/workbench/App.tsx` 行数 | 555 | **711** | **超 `<= 600` 红线 +111 行** |
| `nsh-m3` 锁定版本（`nsh.lock`） | `0.3.3` 口径 | **`0.4.3`** | 版本漂移（`7ded0adf...`） |
| `reader-feature-ledger.json` | 105（77/28/0） | **105（77 `NOT_STARTED` / 28 `PARTIAL` / 0 `VERIFIED`）** | 无变化 |
| `verify_nsh43_core_boundaries.py` | PASS (16 crates) | **PASS (16 crates)** | 保持通过 |

### 已确认修复（相对 `r237r`）
- **Rossi 书架文件夹筛选空回调**：`nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:316,321` 现已绑定 `folder.set("")` / `folder.set(String(f.syncId))`，不再是 `onPress={() => {}}`。
- **壳层顶栏死代码**：`nsh/workbench/App.tsx` 中原 `void topBarOverflowOpen; void pageTitle; void actions;` 已移除。

## 2. 未移植 / 仅外观占位 / 待闭环清单（按优先级可派发）

### P0（阻塞核心闭环，建议优先拆派）

| 模块 | NSH 文件:行号 | 现状与证据 | 建议归属卡 |
| --- | --- | --- | --- |
| Rossi 云收藏数据源 | `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:130-132` | `activeTab() === "cloud" ? { rows: [], count: 0, failed: false } : loadRossiShelf(...)`，云端收藏夹仍硬编码空结果 | `NSH-95` |
| 本地排行 (`ranking`) 路由缺失 | `nsh/workbench/src/AppWorkspacePages.tsx:511` | `onOpenRanking={() => props.onSelectNav("ranking")}`，但 `AppWorkspacePages.tsx` 无 `selectedNav() === "ranking"` 分支，点击后落入 `else` 分支回退至 `PtiloRecommendPage` | `NSH-55` |
| 我的（Me）浏览历史假数据 | `nsh/workbench/src/AppWorkspacePages.tsx:423` | `historyItems={props.artworks().slice(0, 8)}`，仍以当前信息流前 8 项冒充真实浏览历史 | `NSH-48` / `NSH-49` |
| 推荐页画师跳转丢参 | `nsh/workbench/src/AppWorkspacePages.tsx:509` | `onOpenArtist={props.onBubbleArtist ?? (() => props.onSelectNav("search"))}` 在无气泡回调时丢弃画师名参数（对比同文件 `L334`/`L355`/`L387`/`L485` 已传 `searchFor(name)`） | `NSH-56` |

### P1（数据源未接入 / 适配器缺口 / 未闭合台账）

| 模块 | NSH 文件:行号 | 现状与证据 | 建议归属卡 |
| --- | --- | --- | --- |
| 下载完成任务直开 Reader | `nsh/workbench/src/ptilo/reader_entry/index.ts:175` | `notes: "PtiloDownloadsViewAdapter 待接入 completed 任务打开回调至 downloadReaderLaunch。"` | `NSH-48` / `NSH-116` |
| X 工作区与用户搜索 | `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx:516-540`、`nsh/workbench/src/XWorkspaceHost.tsx:158`、`XDmMessageRow.tsx:2` | `isUnwired` 分支展示「未接入数据源 / 待接入数据源」；用户搜索提示「暂未接入远端接口」；`XDmMessageRow.tsx` 为 `Offline read-only fixtures only` | `NSH-29` / `NSH-47` |
| 小说外部打开适配器 | `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx:206,326,360` | 缺省返回「未接入正文读取接口 / 未接入网页打开能力 / 未接入程序选择能力」 | `NSH-46` |
| Web Media / Otoban 扩展 | `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx:58,145` | 宿主默认未接入 Otoban WebView 扩展，仅降级卡片与外部浏览器打开 | `NSH-32` |
| `RossiBookshelfPage` 死引用 | `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:156-157` | `void resolveMenuActions; void dispatchRossiDomainEvent;` 规划了 Crux 上下文菜单但尚未接 UI 事件 | `NSH-95` / `NSH-110` |
| 阅读器功能台账 | `nsh/migration/ledger/reader-feature-ledger.json` | 共 **105** 项：`NOT_STARTED`: **77**，`PARTIAL`: **28**，`VERIFIED`: **0** | `NSH-83`~`NSH-86` |

### P2（遗留 `.gen.ts` / 吞错收敛 / 架构红线治理）

| 模块 | NSH 文件:行号 | 现状与证据 | 建议归属卡 |
| --- | --- | --- | --- |
| `App.tsx` 行数超限 | `nsh/workbench/App.tsx` | **711 行**，超出 `AGENTS.md` `<= 600` 行红线 111 行 | `coordinator` |
| 遗留 `.gen.ts` 桥接 | `nsh/workbench/src/ptilo/catalog.gen.ts`、`search.gen.ts` | 仍未退役为手写薄适配器 / `nshm` 原生契约 | `NSH-43` / `NSH-60` |
| 剩余 6 处空 `catch {}` | `shared_download_parity.ts:586,609,725`、`detailTranslation.ts:35`、`detailTranslationTransport.ts:66`、`browser_host_and_page.tsx:196` | 建议补充显式错误分类或降级日志 | `NSH-48` / `NSH-57` |

## 3. 实测命令、退出码、阻塞与四联图探针

| 检查项 | 执行环境 | 退出码 | 关键输出 / 产物 |
| --- | --- | :-: | --- |
| `df -h / /Users/glow` | 本地终端 | `0` | `/System/Volumes/Data` 可用 **`8.5Gi`**（99% 已用，未触发 `no space left on device`） |
| `/Users/glow/.local/zeron-cli/zeron status` | 本地终端 | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654`（故改用 Paseo 独立终端执行 `nsh test`） |
| Python 全量静态扫描（1,013 个 TS/TSX） | 本地终端 | `0` | `/tmp/nsh59_r241k_scan.json` |
| `verify_nsh43_core_boundaries.py` | 本地终端 | `0` | `PASS: NSH-43 boundary contract verified across 16 core/ crates` |
| `build/nsh/nsh-latest/bin/nsh test --target macos --offline App.test.tsx` | Paseo `nsh59-verify` | **`1`** | **`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`** |
| `~/.nsh/bin/nsh --version` | Paseo `nsh59-verify` | `0` | `nsh 0.12.0 (7b4d3a7)`（`build/nsh/nsh-latest/bin/nsh` 仍为 `0.11.1 (9b9260c)`） |
| `~/.nsh/bin/nsh test --target macos --offline App.test.tsx` | Paseo `nsh59-verify` | **`1`** | **`ort-sys` 离线链接失败**：`Undefined symbols for architecture arm64: "_OrtGetApiBase"`（未配置 `ORT_LIB_PATH` / `libonnxruntime`） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` (Bubbles Dark) | 本地终端 | `0` | **`MAE=4.32, Match(<=12)=94.5%`** -> `/tmp/nsh59_r241k/nsh59_r241k_bubbles_dark_4panel.png` |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` (Bubbles Light) | 本地终端 | `0` | **`MAE=4.30, Match(<=12)=95.5%`** -> `/tmp/nsh59_r241k/nsh59_r241k_bubbles_light_4panel.png` |

> 四联图探针输入（既有真实 Flutter 基线与 NSH 采样图，用于验证 `compare_parity.py` 链路可执行且结果隔离于 `/tmp/nsh59_r241k/`，不代表本轮新采集的全量 `App.tsx` 截图）：
> - Dark：`nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png` vs `.../nsh/sidebar_bubbles_isolated_dark.png`
> - Light：`nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_light.png` vs `.../nsh/sidebar_bubbles_isolated_light.png`

## 4. 变更文件与需要 `coordinator` 处理的阻塞事项

- 新增（唯一仓库变更）：`nsh/migration/handoffs/20270101-1510_hel-to-coordinator_v29-r241k-hel-feat-nsh59.md`
- 隔离临时产物：`/tmp/nsh59_r241k_scan.json`、`/tmp/nsh59_r241k/nsh59_r241k_bubbles_{dark,light}_4panel.png`

### 待处理事项
- [ ] **工具链阻塞**：同步更新 `build/nsh/nsh-latest/bin/nsh`（当前 `0.11.1`）至 `0.12.0` 或统一指向 `~/.nsh/bin/nsh`，并在离线构建环境提供 `ORT_LIB_PATH` / `libonnxruntime` 以解除 `ort-sys` 链接错误。
- [ ] **红线与口径**：拆解 `nsh/workbench/App.tsx`（当前 **711 行** → `<= 600` 行）；统一 `nsh-m3` 版本口径（当前 `nsh.lock` 为 **`0.4.3`**，提示基线为 `0.3.3`）。
- [ ] **按优先级拆派**：`NSH-95`（云收藏数据源 & `resolveMenuActions` 接线）→ `NSH-55`（补齐 `ranking` 路由分支）→ `NSH-48`/`NSH-49`（`Me` 真实历史 & 下载完成直开 Reader）→ `NSH-56`（推荐页画师跳转透传 `searchFor(name)`）。
- [ ] **未标 `VERIFIED`**：因本轮为只读巡检且 `nsh test --target macos --offline` 受 `nsh 0.11.1`/`ort-sys` 阻塞无法实时重采 NSH 整页截图，严禁将本卡或相关模块标为 `VERIFIED`。

唯一标记：`V29-R241K-HEL-FEAT-NSH59`
