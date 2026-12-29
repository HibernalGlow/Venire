# 【V29-R78-HEL-NSH45-BUBBLES-FACADE】`BubblesFacade` ↔ `appBubblesController` 契约测试落地

- **Task**: `NSH-45`（承接 `20261229-r75_hel-nsh45-bubbles.md` §3）
- **From**: `worker (r78-hel)`
- **To**: `coordinator`
- **Date**: `2026-12-29`
- **Status**: `PARTIAL`（独立契约测试 `nsh/workbench/BubblesFacadeContract.test.ts` 已新增并完成静态核对；沙箱拦截 `/Users/glow/.nsh/bin/nsh`，待宿主环境复跑）
- **Constraints Check**:
  - 仅新增 `nsh/workbench/BubblesFacadeContract.test.ts` 与本 handoff，未修改任何现有源码、未执行 `git commit`。
  - 未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
  - `nsh/workbench/App.tsx` 实测 `437` 行（满足 `<= 600` 行）。

## 1. 新增契约测试与核对范围

- **文件**: `nsh/workbench/BubblesFacadeContract.test.ts`
- **只读核对源**:
  - `core/venire_bubbles_core/src/model.rs`（`BubbleBarVisualState`、`WorkspaceBubbleItem`、`BubbleEngineSnapshot`）
  - `core/venire_bubbles_core/src/ffi.rs`（`EngineCommand` JSON op 与 `DispatchResponse`）
  - `core/venire_bubbles_core/src/engine.rs`（`open_artist`、`select_workspace`、`dismiss_workspace`、`open_local_detail`、`navigate_back_in_workspace`、`set_bar_state`）
  - `core/venire_bubbles_core/src/engine_persistence.rs` & `retention.rs`（`trim_under_memory_pressure`、`DEFAULT_HIGH_MEMORY_RATIO = 0.80` / live `3`、`DEFAULT_CRITICAL_MEMORY_RATIO = 0.90` / live `1`）
  - `nsh/workbench/ext/venire-bubbles-nshm/src/lib.rs`（`BubblesFacade` 句柄生命周期与错误 JSON 契约）
  - `nsh/workbench/src/appBubblesController.ts` & `nsh/packages/venire-ui/src/components/bubbles/types.ts`

### 覆盖的 4 条契约测试（`nsh/test`）

1. **`handle lifecycle, openArtist dedup, forceNew, and fallback title`**
   - 校验 `engine_create` → `engine_dispatch` → `engine_snapshot` → `engine_dispose`（dispose 后快照返回 `{}`、继续 dispatch 返回 `{ ok: false, error: "invalid engine handle" }`）。
   - 校验 `openArtist` 同一 `artistId` 去重聚焦、`forceNew: true` 新建实例 `ws-2`、空名称回退 `画师 #<artistId>`。
2. **`selectWorkspace, openLocalDetail, and navigateBackInWorkspace ordering`**
   - 校验未知 `workspaceId` 调用 `selectWorkspace` / `openLocalDetail` 返回 `false` 且不篡改选中态。
   - 校验 `openLocalDetail` 去重并置顶 `localDetailStack`。
   - 校验 `navigateBackInWorkspace` 4 级回退顺序：`localDetailStack.pop()` → 非固定工作区自动 `dismiss` → `focusStack` 前驱 → `collapseToFeed()`（折叠后再次返回 `false`）。
3. **`dismissWorkspace, setBarState('stashed'), and trimUnderMemoryPressure`**
   - 校验 `setBarState("stashed")` 保留 `"stashed"` 并收起 `overflowOpen`。
   - 校验 `trimUnderMemoryPressure`：高压（`0.85 >= 0.80`）保留 3 个存活工作区并保护 `selectedWorkspaceId`；危急（`0.95 >= 0.90`）保留 1 个；重新 `selectWorkspace` 唤醒休眠项并写入 `lastWakeupMessage`。
   - 校验 `dismissWorkspace` 未知 ID 返回 `false`，删除当前聚焦项后沿 `focusStack` 回退。
4. **`appBubblesController vs BubblesFacade current mapping and known contract gaps`**
   - 直接实例化 `createAppBubblesController`（只读调用）验证现状缺口：
     - **Gap #1 (r75 §2 P1)**：`bubbles.load` 返回 `barState: "stashed"` 时，当前 `appBubblesController` 窄化为 `"collapsed" | "expanded"` 并回落到 `"collapsed"`。
     - **Aligned**：`dismiss` 删除当前激活气泡后正确回退至 `focusStack` 前驱。
     - **Gap #2 (r75 §2 P0)**：当前返回句柄仅暴露 `select` / `dismiss` / `openOrFocus` / `toggleBarExpanded`，尚未暴露由 Rust 快照驱动的 `openArtist` / `openLocalDetail` / `navigateBackInWorkspace` / `setBarState` / `trimUnderMemoryPressure`。

## 2. 本轮验证结果

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` | `0` | `PASS: NSH-43 boundary contract verified across 15 core/ crates` |
| `wc -l nsh/workbench/App.tsx` | `0` | `437` 行（满足 `<= 600` 行） |
| `cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test BubblesFacadeContract.test.ts` | `126` | 沙箱拦截：`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（待宿主复跑） |

## 3. 待宿主复跑清单

- [ ] `cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test BubblesFacadeContract.test.ts`
- [ ] `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target cargo test --manifest-path nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml`
- [ ] 后续 P0 将 `appBubblesController.ts` 接入 `venire-bubbles-nshm` 后，把本测试第 4 条中的 Gap #1 / Gap #2 断言翻转为正向契约断言。
