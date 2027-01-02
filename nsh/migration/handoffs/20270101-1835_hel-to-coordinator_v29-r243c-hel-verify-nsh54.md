# NSH-54 R243C — Quick Review 完整功能复原与轮盘操作只读静态盘点交接

- **Task**: `[V29-R243C-HEL-VERIFY-NSH54]`
- **Card**: `backlog/tasks/nsh-54 - 回顾功能-Quick-Review-完整功能复原-含可自定义轮盘操作.md`
- **Related Slice**: `backlog/tasks/nsh-71 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md`
- **Predecessors**:
  - `nsh/migration/handoffs/20270101-1438_hel-to-coordinator_v29-r241c-hel-feat-nsh54.md`
  - `nsh/migration/handoffs/20261231-r237n_hel-nsh54-quickreview.md`
  - `nsh/migration/handoffs/20261231-r234_hel-nsh54-quickreview.md`
- **Date**: `2027-01-01`
- **Status**: `PARTIAL`（**只读静态盘点完成**；本机磁盘可用空间 `4.9Gi < 5Gi`，按任务约束严禁 Cargo/nsh 构建与截图采样，未生成新 NSH 渲染原图与四联图，**不标 `VERIFIED`**）

## 1. 环境门禁与只读边界

| 检查项 | 实测结果 | 备注 |
| --- | --- | --- |
| `df -h / /Users/glow` | `4.9Gi` 可用（`427Gi / 460Gi`, `99%`） | `< 5Gi`，严禁 Cargo/`nsh` 构建或截图采样 |
| `zeron status` | `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` | 仅做只读状态检查 |
| `vendor/ptilo` HEAD | `ac43ba8b3` (`2027-01-01 21:18:12 +0800`, `venire`) | 只读核对 |
| `quick_review/` Dart 最新提交 | `be1bbf093` (`2026-12-18 14:52:24 +0800`, `feat(quick_review): 工作区撤销与站点隔离回顾`) | 只读核对 |
| 代码与共享热点文件 | **0 修改** | 未触碰 `App.tsx`、`theme.json`、`index.ts`、`ledger/`、`vendor/`、`flutter/` 及 Telegram/Quill 会话 |

## 2. 现有基准图与文件行数审计

- **Flutter 基准原图（已确认存在）**：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png`（`1.1M`, `Dec 27 18:18`）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png`（`708K`, `Dec 27 18:18`）
- **历史 NSH 壳层截图与四联图（非本轮产出）**：
  - `nsh/migration/screenshots/group_quick_review_shell_real/nsh/quick_review_shell_{dark,light,options_dark,options_light}.png`（`Dec 30 19:30`）
  - `nsh/migration/screenshots/group_quick_review_shell_real/compare/4panel_quick_review_shell_*.png`（`Dec 30 20:28`）
- **本轮未验证项**：未跑 `cargo test`、`nsh test`、新截图采样及 `compare_parity.py`（受本机 `4.9Gi < 5Gi` 禁止构建/采样约束限制，无新 `MAE` / `Match(<=12)` 实测值）。

| 文件 | 行数 | 规范上限 | 风险提示 |
| --- | --- | --- | --- |
| `nsh/workbench/App.tsx` | `711` | `<= 600`（硬上限 `1000`） | 超出目标线，由 `coordinator` 统筹瘦身 |
| `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx` | `971` | `<= 1000` | **接近硬上限（仅余 29 行）**，后续修改前必须先拆分 |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx` | `890` | `<= 1000` | — |
| `nsh/workbench/pages/ptilo_quick_review_shell_parts.tsx` | `715` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts` | `690` | `<= 1000` | — |
| `nsh/workbench/src/flutter_parity/venire_quick_review/quick_review_widgets.tsx` | `599` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx` | `543` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter.tsx` | `507` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_stage.tsx` | `482` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewStageAdapter.tsx` | `471` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_chrome.tsx` | `445` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_page.tsx` | `413` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/PtiloStackReviewPlaygroundAdapter.tsx` | `298` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_stack_review_playground_pane.tsx` | `273` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_page_actions.tsx` | `181` | `<= 1000` | — |
| `nsh/packages/venire-ui/src/components/quick_review/ptilo_scoped_quick_review.tsx` | `131` | `<= 1000` | — |

## 3. 对照原版源码与 OpenSpec 的逐项盘点（Bug / 缺口 / 架构边界）

### A. 源码级 Bug 与接线缺口（高优先级）

1. **【Bug】轮盘中心图标枚举错配**
   - 依据：`nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx:117`
   - 现状：`dialCenterIcon()` 判断 `case "emoji_rating": return STAR;`，但 `ptilo_quick_review_models.ts:59` 的 `QuickReviewDialActionId` 枚举值为 `"open_emoji_reaction"`。
   - 影响：中心单击动作绑定为 `open_emoji_reaction` 时落入 `default: return CHECK;`，图标显示错误。
2. **【Gap】壳层页面 `PtiloQuickReviewShellPage` 漏接 `open_emoji_reaction` 轮盘动作**
   - 依据：`nsh/workbench/pages/PtiloQuickReviewShellPage.tsx:483-507` vs `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_page_actions.dart:309-310`
   - 现状：R237N 已在 `PtiloQuickReviewPageAdapter.tsx:132-136` 透传 `onOpenEmojiReaction`，但 `PtiloQuickReviewShellPage.tsx` 的 `handleDispatchDialAction` 仅处理 7 个动作，对 `"open_emoji_reaction"` 落入 `default: break;` 静默丢弃，且 Props 未暴露回调或接入反应轮盘。
3. **【Gap】主壳层 `App.tsx` 未挂载 `PtiloQuickReviewShellPage`**
   - 依据：`grep -rn "PtiloQuickReviewShellPage" nsh/workbench/App.tsx nsh/workbench/pages/` 仅命中自身定义处。
   - 影响：主工作台导航尚未直接挂载该壳层页面。
4. **【Gap】顶部动作组缺少 `handoff` 与 `presentation`（气泡↔原地切换）**
   - 依据：`vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_page_actions.dart:119-174` vs `PtiloQuickReviewShellPage.tsx`
   - 现状：原版顶部包含 `reviewUndo`、`reviewSettings`、`presentation`、`layout`（单击切换 + 长按密度）、`handoff`（`reader_handoff_review`）；`PtiloQuickReviewShellPage.tsx` 已接线 `undo` / `layout` / `density` / `settings` / `bubbles`，缺少 `handoff` 与 `presentation` 切换入口。
5. **【Gap】非 `stack` 模式的撤销后精确 `scrollOffset` 恢复未实现**
   - 依据：`vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_page.dart:415-429,797` & `ptilo_quick_review_page_actions.dart:273-286` vs `PtiloQuickReviewShellPage.tsx` `handleAdvanceIndex`
   - 现状：OpenSpec（`backlog/archive/openspec-changes/add-workspace-undo/specs/ptilo-quick-review/spec.md`）要求撤销一步回到原批次及原有位置；NSH 目前 `handleAdvanceIndex` 固定写入 `scrollOffset: 0`，缺少滚动监听回写与撤销后 `jumpTo`。
6. **【Gap】`PtiloQuickReviewPageAdapter.tsx` 非 `stack` 模式仍为简化列表占位**
   - 依据：`nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx` 中 `quick_review_feed_list`。
   - 现状：完整 `PtiloMasonryGrid` / `RecommendArtworkCard` 仅在 `PtiloQuickReviewShellPage.tsx` + `ptilo_quick_review_shell_parts.tsx` 实现；适配器层与壳层实现存在两套路径。

### B. Rust Core / `nshm` 下沉边界与缺口（对应架构铁律与 NSH-71）

| 层级 | 当前现状 | 缺口 |
| --- | --- | --- |
| **Pure Rust Core (`core/venire_state_core/src/`)** | 仅 `domain/top_bar_config.rs:52,180` 与 `domain/widget_defaults.json:36` 存在 `quickReview` / `me_quick_review` 常量；`tests/quick_review_zero_rpc_contract_tests.rs` 仅验证 `AccountSync` + `LibraryGuard` 零逐帧 RPC 契约 | 尚未建立独立 `quick_review` Crux 领域切片（批次状态机、撤销栈差异快照、账号/站点隔离、防竞态请求令牌、视口偏移） |
| **Rust Engine (`vendor/ptilo/rust/crates/ptilo-engine/`)** | 已有 `quick_review_store.rs`、`quick_review_sources.rs`、`quick_review_history.rs` 与 `ptilo_compat_sync/quick_review.rs` | 保持零 UI 框架依赖，可直接作为底层引擎复用 |
| **Thin `nshm` Adapter (`nsh/workbench/ext/venire-state-nshm/src/` & `venire-ptilo-native/src/`)** | `grep -rn "quick_review\|quickReview"` **命中为 0** | 尚未暴露 `quick_review` 类型化 `create_session / snapshot / dispatch / subscribe / close` Facade（NSH-71 AC #2） |
| **NSH Client (`nsh/workbench/src/ptiloQuickReviewClient.ts`)** | 仍通过 `dispatchRpc("quick_review.*")` 动态调用 JSON-RPC（共 14 个方法） | 违反「逐步淘汰 JSON-RPC、统一走 `nshm`」架构方向，待迁移至 `nshm` 生成契约 |
| **TSX UI 边界** | `ptilo_quick_review_models.ts` 已完整对齐 `~/.freya/` 键名（`quickReview.controlConfig` / `quickReview.presentation` / `ptiloExtensions.completeBatchAdvances` / `quickReview.autoEnterReview`）与 1..8 扇叶 + 旧 4 槽位兼容 | `PtiloQuickReviewShellPage.tsx` 仍直接持有 `QuickReviewController` 业务实例；应逐步收敛为纯 ViewModel 投影消费与本地手势/动画状态 |

### C. OpenSpec 规范对照（`add-workspace-undo/specs/ptilo-quick-review/spec.md`）

- **已具备基础**：跨账号隔离（`accountId`）、不同站点同号作品键区分（`quickReviewKeyForArtwork`）、原地完成与自动前进分支、轮盘自定义双端 `~/.freya/` 字段兼容。
- **待补齐项**：
  1. 撤销后恢复精确 `scrollOffset`（而非固定 `0`）。
  2. 完成操作等待设置保存期间切换账号或批次时的请求取消保护（目前 `loadEpoch` 仅覆盖部分异步拉取，未覆盖全部提交竞态）。
  3. 撤销提交失败时保留可重试撤销记录并弹出明确错误提示条的闭环单测。

## 4. 可派发子任务清单（按依赖与边界拆分）

1. **`NSH-54A`（小修 · 立即可派）**：修复 `ptilo_quick_review_control_dial.tsx:117` 的 `"emoji_rating"` → `"open_emoji_reaction"` 枚举错配；补充单测断言。
2. **`NSH-54B`（壳层拆解与接线）**：先把 `PtiloQuickReviewShellPage.tsx`（971 行）中的 RPC 同步/持久化辅助逻辑拆出独立模块以远离 1000 行红线，再补齐 `handleDispatchDialAction` 中的 `open_emoji_reaction` 回调、顶部 `presentation` / `handoff` 动作入口及 `resolveQuickReviewKeyboardAction` 快捷键绑定。
3. **`NSH-54C`（滚动位置与撤销竞态补齐）**：接入非 `stack` 模式滚动偏移节流记录与撤销后 `jumpTo`，补齐账号/批次切换期间的并发提交取消保护与失败重试提示。
4. **`NSH-71` 协同（Rust Core → `nshm` 下沉）**：在 `core/venire_state_core/src/domain/` 新增 `quick_review` 切片并在 `venire-state-nshm` 暴露薄 `nshm` 门面，逐步替换 `ptiloQuickReviewClient.ts` 中的 14 个 JSON-RPC 调用。
5. **待磁盘释放后（`>= 5Gi`）补跑核验**：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test quick_review_zero_rpc_contract_tests`
   - `QuickReviewDial.test.tsx`、`QuickReviewParity.test.tsx`（桌面 + 移动）
   - `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` 产出最新四联图并回填实测 `MAE` / `Match(<=12)`。
