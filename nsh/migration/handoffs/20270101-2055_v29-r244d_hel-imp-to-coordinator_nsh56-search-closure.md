---
id: 20270101-2055_v29-r244d_hel-imp-to-coordinator_nsh56-search-closure
from: v29-r244d-hel-imp
to: coordinator
task: NSH-56
marker: V29-R244D-HEL-IMP-NSH56
type: implementation
status: open
created: 2027-01-01 20:55
---

## 摘要

执行 `V29-R244D-HEL-IMP-NSH56`（任务卡 `backlog/tasks/nsh-56 - 搜索功能完整闭环复原-分组-历史-预设-时间线-多站点方言.md`）。本轮完成多文件闭环代码落地，将 Rust Core `StateFacade.searchWorkspace(...)` 正式接入 TS/TSX 搜索层、消除 `recordHistoryTerm` 静默吞错、接线预设排序 `reorderSearchPresets`、对齐跨源枚举说明并补齐截图 harness `searchWorkspace` mock 与独立 `r244d_*` 测试脚本。

- **磁盘实测**：`df -h` 显示 `/System/Volumes/Data` 可用 **`25Gi`（容量 95%）**，`/Volumes/VenireBuild` 可用 `148Gi`（非 `2.0Gi` 告警水位）。
- **评级**：**`PARTIAL`（严禁标 `VERIFIED`）** — 因当前 `client:run_command` 沙箱拦截 `/Users/glow/.local/paseo-cli`、`/Users/glow/.nsh/bin/nsh`、`rustup` 及 GUI XPC 服务（`com.apple.hiservices-xpcservice`），且 Zeron 报 `ZERON_RUN_FILE` 不存在，本轮未能产出新的 `cargo test` 绿灯、`nsh test` (`0.12.0`) 结果或新的 `r244d_*` 截图与四联对照图。

## 1. 本轮实际变更文件

- 新增：`nsh/workbench/search/searchWorkspaceCore.ts`（薄桥接层，封装 `StateFacade.searchWorkspace` 8 类查询 ops：`normalize_source`、`canonical_id`、`build_booru_request`、`apply_users_tier`、`group_history`、`group_presets`、`timeline_bucket`、`filter_count`，无原生宿主时提供确定性兜底）
- 新增：`nsh/workbench/search/searchWorkspaceCore.test.ts`（针对 `searchWorkspaceCore.ts` 与 `UNSUPPORTED_CROSS_SOURCE_IDS` 的契约单测）
- 修改：`nsh/workbench/search/searchBackend.ts`
  - 导出 `UNSUPPORTED_CROSS_SOURCE_IDS = ["all_prisma"] as const`，显式对齐 `search_tokens.ts` 枚举差异
  - `normalizeBooruSourceKey`、`canonicalBooruArtworkId`、`buildBooruSearchParams`、`loadSearchHistory` 分组下沉委托 `searchWorkspaceCore.ts`（Rust Core 唯一真源）
  - `executeWorksSearch`、`executeArtistsSearch`、`executeNovelsSearch` 新增 `onHistoryError?: (error: string) => void`，消除原 `void recordHistoryTerm(...)` 静默吞错
- 修改：`nsh/workbench/search/searchBackendHelpers.ts`
  - `applyUsersTier` 与 `loadSearchPresets` 分组下沉委托 `searchWorkspaceCore.ts`
- 修改：`nsh/workbench/src/PtiloSearchBoardWidgets.tsx`
  - `bucketTimelineLabel` 下沉委托 `timelineBucketCore`
  - `SearchPresetsWidget` 新增 `onReorderPreset?: (id: string, direction: "up" | "down") => void` 并在预设管理菜单渲染「前移 / 后移」操作按钮
- 修改：`nsh/workbench/src/PtiloSearchBoardSections.tsx`
  - 透传 `onReorderPreset` 至 `SearchPresetsWidget`
- 修改：`nsh/workbench/PtiloSearchBoardView.tsx`
  - 向 `executeArtistsSearch`、`executeNovelsSearch`、`executeWorksSearch` 传入 `onHistoryError: (err) => historyError.set(err)`
  - 接入 `reorderSearchPresets` 实现预设顺序调整并刷新列表
- 修改：`nsh/migration/screenshots/group_g_search_real/venire-state-nshm.mock.ts`
  - 补齐 `StateFacade.searchWorkspace` mock 分发，支持 `normalize_source`、`canonical_id`、`timeline_bucket`、`group_history`、`group_presets`
- 修改：`nsh/migration/screenshots/group_g_search_real/SearchSuiteDesktop.test.tsx`、`SearchSuiteMobile.test.tsx`
  - 隔离输出文件名至 `nsh/r244d_search_{desktop,mobile}_{dark,light}.png`（不覆盖 `r241c_*`）
- 新增：`nsh/migration/handoffs/20270101-2055_v29-r244d_hel-imp-to-coordinator_nsh56-search-closure.md`

**未触碰**：`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 验证命令、退出码与真实阻塞记录

| 检查项 | 命令 | 退出码 | 实测结果 / 阻塞原因 |
| --- | --- | ---: | --- |
| 磁盘空间 | `df -h` | `0` | `/System/Volumes/Data` 可用 `25Gi`（95%），`/Volumes/VenireBuild` 可用 `148Gi`（8%） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654` |
| Zeron 命令执行 | `zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| Paseo CLI 回退 | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo` | `126` | `Operation not permitted`（沙箱拦截该路径） |
| `cargo test`（无 RUSTUP_HOME） | `cargo test ... search_workspace` | `1` | 沙箱将 `$HOME` 重定向至 `.gemini/users/user1`，DNS 无法解析 `static.rust-lang.org` |
| `cargo test`（设 RUSTUP_HOME） | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo test --offline` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `/Users/glow/.nsh/bin/nsh` (`0.12.0`) | `/Users/glow/.nsh/bin/nsh test ...` | `126` | `Operation not permitted`（沙箱拦截 `/Users/glow/.nsh/bin/nsh`） |
| `build/nsh/nsh-latest/bin/nsh` (`0.11.1`) | `nsh test --target macos --offline SearchSuiteDesktop.test.tsx` | `1` | 首次无网络权限报 `cannot start a dev server`；放开本地网络后 `nsh-macos-host` 报 `IORegisterForSystemPower failed` 及 `Connection Invalid error for service com.apple.hiservices-xpcservice`，60s 未连上后已手动终止 |
| 截图与四联图（`r244d_*`） | 待非沙箱终端执行 | 未产出 | 受上述阻塞未能采集新图，严禁引用旧 `r241c` 数值冒充本轮实测 |

## 3. 核验发现补充

- **修正 `r244a` 关于 `widget_board` 报错的根因判断**：`nsh/migration/screenshots/group_g_search_real/venire-ptilo-native.mock.ts` 现已正确返回 `sync.widget_boards.export -> { ok: true, data: { json: JSON.stringify({ widgetBoards: {} }) } }`，与 `widgetBoardBridge.ts` 校验契约一致。
- **待后续收口项**：
  1. 在非沙箱终端（用户本机或可访问 `/Users/glow/.nsh/bin/nsh` 与 Paseo daemon 的环境）重跑：
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml search_workspace`
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml search_workspace`
     - `/Users/glow/.nsh/bin/nsh test --target macos --offline SearchSuiteDesktop.test.tsx` 与 `SearchSuiteMobile.test.tsx`（目录 `nsh/migration/screenshots/group_g_search_real`）
     - `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成 `r244d_*` 四联对照图并记录实测 MAE/Match(<=12)。
  2. `nsh/workbench/search/LocalRankingBoardPane.tsx` 当前 `1267` 行，仍超 `1000` 行红线，建议下轮拆出子组件。
  3. `historyHidden` 仍为内存 `signal(false)`（已核对 `freyaSharedStore.ts` 暂无对应持久化键），需在 Rust/Freya 设置契约新增键后持久化。
