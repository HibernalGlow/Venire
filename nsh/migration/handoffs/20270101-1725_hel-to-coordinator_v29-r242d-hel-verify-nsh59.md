---
id: 20270101-1725_hel-to-coordinator_v29-r242d-hel-verify-nsh59
from: hel-r242d
to: coordinator
task: NSH-59
marker: V29-R242D-HEL-VERIFY-NSH59
type: handoff
status: open
created: 2027-01-01 17:25
---

# 20270101-1725_hel-to-coordinator_v29-r242d-hel-verify-nsh59

- **Unique Marker**: `[V29-R242D-HEL-VERIFY-NSH59]`
- **Card**: `backlog/tasks/nsh-59 - 全量功能完美移植持续巡检-扫描未移植与仅外观占位功能.md` (`status: To Do`, `priority: high`, `dependencies: []`, `labels: [nsh, audit, parity, continuous, p0]`)
- **Repo Baseline**: `ef3cd2bb` (`test(skwir-parity): archive R241H NSH-32 comparison screenshot`)；`vendor/ptilo` HEAD `ac43ba8b3`
- **Unified Build Target**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Status**: **AUDIT COMPLETE (READ-ONLY)** — **NOT `VERIFIED`**

## 摘要

在 `ef3cd2bb` 上完成 `NSH-59` 持续只读巡检：扫描 `nsh/workbench/App.tsx`、`nsh/workbench/src/`、`nsh/workbench/pages/` 与 `nsh/packages/venire-ui/src/` 共 **1,013** 个非测试/非 `.d.ts` TS/TSX 源码文件，复核 `r241k` 全部 P0/P1/P2 项，运行 `verify_nsh43_core_boundaries.py`、`build/nsh/nsh-latest/bin/nsh test --target macos --offline App.test.tsx` 及 `compare_parity.py` 四联对照图探针（输出隔离于 `/tmp/nsh59_r242d/`）。未修改任何业务源码、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`）、`vendor/` 或系统设置，未执行重型 Cargo 构建，未触碰原生 Telegram/Quill 会话。

## 1. 环境、磁盘与工具链基线

| 检查项 | 实测结果 |
| --- | --- |
| `df -h /Users/glow/Base/Code/Freya/Venire` | `/dev/disk3s5` `460Gi` 总量 / `427Gi` 已用 / **`4.3Gi` 可用**（100% 容量显示，未触发 `no space left on device`，但严禁触发大规模 Cargo 构建） |
| `/Users/glow/.local/zeron-cli/zeron status` | 退出码 `0`：`Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `build/nsh/nsh-latest/bin/nsh --version` | **`nsh 0.11.1 (9b9260c)`** |
| `/Users/glow/.nsh/bin/nsh --version` | 沙箱内报 `Operation not permitted`（上轮记录为 `0.12.0`） |
| `nsh/workbench/App.tsx` 行数 | **`711` 行**（超出 `AGENTS.md` `<= 600` 行红线 **+111 行**） |
| `nsh/workbench/nsh.json` (`nsh-m3`) | 指向 `github: H2Sxxa/nsh-m3`（`nsh-core` 要求 `nsh 0.12.0`） |
| `verify_nsh43_core_boundaries.py` | 退出码 `0`：`PASS: NSH-43 boundary contract verified across 16 core/ crates` |

## 2. 静态扫描量化结果（vs `r241k` / `fa9119c2`）

| 指标 | `r241k` | `r242d`（本轮） | 变化与说明 |
| --- | ---: | ---: | --- |
| 扫描源码文件数 | 1,013 | **1,013** | 持平（增量提交主要为 `r241h`~`r241j` 截图与局部样式修复） |
| `empty_ui_cb`（空 UI 回调） | 0 | **0** | 维持清零 |
| `empty_catch`（空 `catch {}`） | 6 | **6** | 持平（见 P2 明细） |
| `stub_marker`（`⟦` / `bulk_emit`） | 2 | **2** | 均为注释，无残留源码桩 |
| `console_log` / `console_warn` | 16 | **16** | 持平 |
| `alert_toast` / `todo_fixme` | 0 / 0 | **0 / 0** | 维持零命中 |
| `fixture_ref` | 11 | **11** | 持平（多为显式 `useFixtures` 门控或 showcase/只读 fixture） |
| `unwired_zh`（扩展正则） | 16 | **47** | 含大量合法「暂不支持 / 占位」提示与 i18n 文案；真实未接入项见下表 |
| 遗留 `*.gen.ts` / `*.gen.tsx` | 2 | **2** | `catalog.gen.ts`、`search.gen.ts` |
| `reader-feature-ledger.json` | 105（77/28/0） | **105（77 `NOT_STARTED` / 28 `PARTIAL` / 0 `VERIFIED`）** | 无变化 |

> **对 `r241k` 的重要修正（实读源码确认）**：`nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:130-132` 虽在 `page()` computed 中对 `activeTab() === "cloud"` 返回 `{ rows: [], count: 0, failed: false }`，但 JSX 第 **322–331** 行在 `activeTab() === "cloud"` 时实际渲染 `<RossiDiscoverPage cloud ... />`（已接入插件源侧栏与 `loadPluginHome`）。因此该项并非“云收藏硬编码空白页”，应由 P0 降级为 P2（死分支清理）。

## 3. 未移植 / 仅外观占位 / 待闭环任务清单（可派发）

### P0（阻塞核心闭环，优先拆派）

| 模块 | NSH 文件:行号 | 原版依据 / OpenSpec | NSH 现状与证据 | 建议归属卡 |
| --- | --- | --- | --- | --- |
| 本地排行 (`ranking`) 路由缺失 | `nsh/workbench/src/AppWorkspacePages.tsx:511` | `backlog/docs/specs/navigation.md` | `onOpenRanking={() => props.onSelectNav("ranking")}`，但 `AppWorkspacePages.tsx` 无 `selectedNav() === "ranking"` 分支，点击后落入 `else` 回退至 `PtiloRecommendPage` | `NSH-55` |
| 我的（Me）浏览历史假数据 | `nsh/workbench/src/AppWorkspacePages.tsx:423` | `vendor/ptilo/flutter/lib/features/me/` | `historyItems={props.artworks().slice(0, 8)}`，仍以当前信息流前 8 项冒充真实浏览历史 | `NSH-48` / `NSH-49` |
| 推荐页画师跳转丢参 | `nsh/workbench/src/AppWorkspacePages.tsx:509` | `backlog/docs/specs/navigation.md` / `ptilo-artist-workspace.md` | `onOpenArtist={props.onBubbleArtist ?? (() => props.onSelectNav("search"))}` 在无气泡回调时丢弃画师名参数（对比同文件 `L334`/`L355`/`L387`/`L485` 已传 `searchFor(name)`） | `NSH-56` |

### P1（数据源未接入 / 适配器缺口 / 未闭合台账）

| 模块 | NSH 文件:行号 | 原版依据 / OpenSpec | NSH 现状与证据 | 建议归属卡 |
| --- | --- | --- | --- | --- |
| 阅读器多入口适配层未全接线 | `nsh/workbench/src/ptilo/reader_entry/index.ts:141-190` | `vendor/ptilo/flutter/lib/features/reader/ptilo_reader_handoff.dart` | `following`、`search`、`library`、`downloads_center`、`quick_review` 共 5 个入口仍为 `adapter_ready`（其中 `L175` 注明 `PtiloDownloadsViewAdapter` 待接入 completed 任务打开回调） | `NSH-48` / `NSH-86` |
| X 工作区用户搜索与次级视图 | `nsh/workbench/src/XWorkspaceHost.tsx:158,365-391`、`ptilo_x_page.tsx:516-540`、`XDmMessageRow.tsx:2` | `vendor/ptilo/flutter/lib/` (X workspace) | 用户搜索提示「用户搜索暂未接入远端接口」；`notifications` / `lists` / `dm` 仍传 `items={[]}` / `lists={[]}` / `rooms={[]}`；`XDmMessageRow.tsx` 为 `Offline read-only fixtures only` | `NSH-29` / `NSH-47` |
| 小说外部打开适配器 | `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx:206,326,360` | `core/venire_novel_core` | 缺省返回「未接入正文读取接口 / 未接入网页打开能力 / 未接入程序选择能力」 | `NSH-46` |
| Web Media / Otoban 扩展 | `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx:58,145` | `backlog/docs/specs/module-integration.md` | 宿主默认未接入 Otoban WebView 扩展，仅降级卡片与外部浏览器打开 | `NSH-32` |
| 阅读器功能台账 | `nsh/migration/ledger/reader-feature-ledger.json` | `backlog/docs/specs/ptilo-reader-auto-save.md` | 共 **105** 项：`NOT_STARTED`: **77**，`PARTIAL`: **28**，`VERIFIED`: **0** | `NSH-83`~`NSH-86` |

### P2（死代码 / 遗留 `.gen.ts` / 吞错收敛 / 红线治理）

| 模块 | NSH 文件:行号 | 现状与证据 | 建议归属卡 |
| --- | --- | --- | --- |
| `App.tsx` 行数超限 | `nsh/workbench/App.tsx` | **711 行**，超出 `AGENTS.md` `<= 600` 行红线 111 行 | `coordinator` |
| `RossiBookshelfPage` 死分支与死引用 | `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:130-132,156-157` | `cloud` Tab 实际渲染 `<RossiDiscoverPage cloud />`，`page()` 中 `cloud` 返回空对象为死分支；`void resolveMenuActions; void dispatchRossiDomainEvent;` 尚未接上下文菜单 UI 事件 | `NSH-95` / `NSH-110` |
| 遗留 `.gen.ts` 桥接 | `nsh/workbench/src/ptilo/catalog.gen.ts`、`search.gen.ts` | 仍未退役为手写薄适配器 / `nshm` 原生契约 | `NSH-43` / `NSH-60` |
| 剩余 6 处空 `catch {}` | `shared_download_parity.ts:586,609,725`、`detailTranslation.ts:35`、`detailTranslationTransport.ts:66`、`browser_host_and_page.tsx:196` | 建议补充显式错误分类或降级日志 | `NSH-48` / `NSH-57` |
| `nsh-m3` 版本口径漂移 | `nsh/workbench/nsh.json` | 指向 `github: H2Sxxa/nsh-m3`，与 `build/nsh/nsh-latest/bin/nsh` (`0.11.1`) 存在 `nsh-core requires nsh 0.12.0` 错配 | `coordinator` |

## 4. 实测命令、退出码与四联对照图

| 命令 | 退出码 | 关键输出 / 产物 |
| --- | :-: | --- |
| `df -h /Users/glow/Base/Code/Freya/Venire` | `0` | `/dev/disk3s5` 可用 **`4.3Gi`** |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` | `0` | `PASS: NSH-43 boundary contract verified across 16 core/ crates` |
| `python3` 全量静态扫描（1,013 个 TS/TSX） | `0` | `/tmp/nsh59_r242d_scan.json` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../build/nsh/nsh-latest/bin/nsh test --target macos --offline App.test.tsx` | **`1`** | **`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`** |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` (Bubbles Dark) | `0` | **`MAE=4.32, Match(<=12)=94.5%`** -> `/tmp/nsh59_r242d/nsh59_r242d_bubbles_dark_4panel.png` |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` (Bubbles Light) | `0` | **`MAE=4.30, Match(<=12)=95.5%`** -> `/tmp/nsh59_r242d/nsh59_r242d_bubbles_light_4panel.png` |

> 四联图探针输入（既有真实 Flutter 基线与 NSH 隔离采样图，仅用于验证 `compare_parity.py` 链路可执行且不覆盖并行目录，不代表本轮新采集的全量 `App.tsx` 截图）：
> - Dark：`nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_dark.png` vs `nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_isolated_dark.png`
> - Light：`nsh/migration/screenshots/group_b_bubbles_real/flutter/sidebar_bubbles_real_light.png` vs `nsh/migration/screenshots/group_b_bubbles_real/nsh/sidebar_bubbles_isolated_light.png`

## 5. 变更文件与阻塞事项

- 新增（唯一仓库变更）：`nsh/migration/handoffs/20270101-1725_hel-to-coordinator_v29-r242d-hel-verify-nsh59.md`
- 隔离临时产物：`/tmp/nsh59_r242d_scan.json`、`/tmp/nsh59_r242d/nsh59_r242d_bubbles_dark_4panel.png`、`/tmp/nsh59_r242d/nsh59_r242d_bubbles_light_4panel.png`

### 待 `coordinator` 处理的阻塞
- [ ] **工具链阻塞**：同步更新 `build/nsh/nsh-latest/bin/nsh`（当前 `0.11.1`）至 `0.12.0` 以匹配 `nsh-m3`/`nsh-core` 要求；当前本机可用磁盘仅 **`4.3Gi`**，需清理缓存后再放开全量 Rust/NSH 离线构建与整页截图重采。
- [ ] **架构红线**：拆解 `nsh/workbench/App.tsx`（**711 行** → `<= 600` 行）。
- [ ] **按优先级拆派**：`NSH-55`（补齐 `ranking` 路由分支）→ `NSH-48`/`NSH-49`（`Me` 真实历史 & 下载完成直开 Reader）→ `NSH-56`（推荐页画师跳转透传 `searchFor(name)`）→ `NSH-29`/`NSH-47`（X `users` 搜索与 `notifications`/`lists`/`dm` 真实数据源）。
- [ ] **未标 `VERIFIED`**：本轮为只读持续巡检，且 `nsh test --target macos --offline` 受 `nsh 0.11.1` vs `0.12.0` 版本错配阻塞，严禁将本卡或未实采模块标为 `VERIFIED`。

唯一标记：`V29-R242D-HEL-VERIFY-NSH59`
