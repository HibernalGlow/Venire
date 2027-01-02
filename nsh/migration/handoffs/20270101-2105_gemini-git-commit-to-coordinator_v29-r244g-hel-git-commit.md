# Handoff: V29-R244G-HEL-GIT-COMMIT — Venire 工作区分类提交

- **Date**: 2027-01-01 21:05 PST
- **Unique Marker**: `[V29-R244G-HEL-GIT-COMMIT]`
- **Branch**: `feat/nsh-ui-migration`
- **Git Identity**: `HibernalGlow <3090253564@qq.com>`（沿用仓库既有提交作者身份；因沙箱环境 `~/.gitconfig` 未暴露 `user.*`，通过 `-c user.name` / `-c user.email` 显式对齐，未添加任何 Agent/AI 署名）
- **Disk Space (`df -h`)**:
  - `/dev/disk3s1s1` (`/`): 总量 `460Gi`，已用 `13Gi`，可用 `20Gi`（`39%`）
  - `/dev/disk3s5` (`/System/Volumes/Data`): 总量 `460Gi`，已用 `404Gi`，可用 `20Gi`（`96%`）
- **Zeron Status**: `Engine: running (pid 69143)`，`Mode: synced`，`Auth: signed in as 3090253564@qq.com`，`IPC: not listening on 127.0.0.1:27654`（使用已连接的本地文件夹通过 `client:run_command` 完成核对与 Git 分类提交）。

## 1. 本轮已提交清单（17 个最小内聚功能提交）

1. `8b679417` — `docs(nsh-125): document host execution, session registry and query contracts`（6 files, +35 / -2）
   - `.agents/skills/venire-dev/SKILL.md`
   - `.agents/skills/venire-dev/references/architecture-and-modules.md`
   - `.github/workflows/state-contracts.yml`
   - `AGENTS.md`
   - `docs/adr/0028-crux-framework-agnostic-rust-state-core.md`
   - `tools/state-contracts/contracts.test.ts`
2. `2f9f1d48` — `fix(breeze-ffi): harden data-only backup restore and preserve download queue`（2 files, +83 / -4）
   - `nsh/workbench/ext/venire-breeze-ffi/src/backup_ops.rs`
   - `nsh/workbench/ext/venire-state-nshm/tests/rossi_host.rs`
3. `3c32c162` — `feat(state-nshm): decouple facade locking and refine Rossi host execution`（5 files, +177 / -50）
   - `core/venire_state_core/src/effect.rs`
   - `core/venire_state_core/src/widget_protocol.rs`
   - `nsh/workbench/ext/venire-state-nshm/src/facade.rs`
   - `nsh/workbench/ext/venire-state-nshm/src/host.rs`
   - `nsh/workbench/ext/venire-state-nshm/src/rossi_pages.rs`
4. `9e757cf6` — `feat(sync-core): add Freya data root validator and credential privacy stripper`（5 files, +203 / -1）
   - `core/venire_sync_core/Cargo.toml`
   - `core/venire_sync_core/Cargo.lock`
   - `core/venire_sync_core/src/lib.rs`
   - `core/venire_sync_core/src/path.rs`
   - `core/venire_sync_core/src/privacy.rs`（新增）
5. `bfe5fb8a` — `fix(ptilo-bridge): map all X write methods to X_RESULT_UNKNOWN on transport errors`（2 files, +60 / -2）
   - `bridges/ptilo_bridge/lib/src/ptilo_rust_frb_transport.dart`
   - `bridges/ptilo_bridge/test/ptilo_x_frb_transport_test.dart`
6. `7b794cba` — `feat(state-core): add detail_panel tag_menu state slice`（2 files, +638）
   - `core/venire_state_core/src/domain/detail_panel/mod.rs`
   - `core/venire_state_core/src/domain/detail_panel/tag_menu.rs`（新增）
7. `80dd91fd` — `feat(state-core): add local_ranking domain module`（2 files, +1059，通过 `git apply --cached` 精确拆分 `domain/mod.rs` hunk）
   - `core/venire_state_core/src/domain/local_ranking.rs`（新增）
   - `core/venire_state_core/src/domain/mod.rs`（仅 `pub mod local_ranking;`）
8. `3e40305a` — `feat(state-core): add X workspace Crux slice and wire into app compose`（5 files, +571）
   - `core/venire_state_core/src/app.rs`
   - `core/venire_state_core/src/app/x_workspace.rs`（新增）
   - `core/venire_state_core/src/domain/mod.rs`（仅 `pub mod x_workspace;`）
   - `core/venire_state_core/src/domain/x_workspace.rs`（新增）
   - `core/venire_state_core/src/lib.rs`
9. `dac6739f` — `feat(state-core): expand download domain state machine and tests`（1 file, +279 / -5）
   - `core/venire_state_core/src/domain/download.rs`
10. `569fb063` — `feat(state-core): expand mobile_adapt domain helpers`（1 file, +86）
    - `core/venire_state_core/src/domain/mobile_adapt.rs`
11. `a42affcd` — `feat(state-core): expand rossi_detail_layout and rossi_pages domain logic`（3 files, +186 / -4）
    - `core/venire_state_core/src/domain/rossi_detail_layout.rs`
    - `core/venire_state_core/src/domain/rossi_pages.rs`
    - `core/venire_state_core/src/domain/rossi_pages/tests.rs`
12. `c38cdf95` — `feat(workbench-search): add searchWorkspaceCore and update search board & ranking pane`（10 files, +618 / -45）
    - `nsh/workbench/search/searchWorkspaceCore.ts`（新增）
    - `nsh/workbench/search/searchWorkspaceCore.test.ts`（新增）
    - `nsh/workbench/search/LocalRankingBoardPane.tsx`
    - `nsh/workbench/search/searchBackend.ts`
    - `nsh/workbench/search/searchBackendHelpers.ts`
    - `nsh/workbench/search/searchBackendTypes.ts`
    - `nsh/workbench/PtiloSearchBoardView.tsx`
    - `nsh/workbench/src/PtiloSearchBoardSections.tsx`
    - `nsh/workbench/src/PtiloSearchBoardWidgets.tsx`
    - `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_external_controls_bar.tsx`
13. `9860fcbe` — `feat(workbench-store): sync Freya shared store, Rossi Crux bridge and contract tests`（9 files, +305 / -60）
    - `nsh/workbench/FreyaSharedStore.test.tsx`
    - `nsh/workbench/Nsh44CruxStateContract.test.ts`
    - `nsh/workbench/Nsh58SyncFieldParity.test.ts`
    - `nsh/workbench/src/freyaSharedStore.ts`
    - `nsh/workbench/src/freyaSharedStoreHelpers.ts`
    - `nsh/workbench/src/rossiCruxBridge.ts`
    - `nsh/workbench/src/rossiDetailLayouts.ts`
    - `nsh/workbench/src/syncCompatHelpers.ts`
    - `nsh/workbench/src/venireStateClient.ts`
14. `78365a89` — `feat(venire-ui): refine bubbles, detail, me and Rossi Breeze scheme components`（6 files, +63 / -19）
    - `nsh/packages/venire-ui/src/components/bubbles/BubbleDrag.tsx`
    - `nsh/packages/venire-ui/src/components/detail/RossiDetailSettings.tsx`
    - `nsh/packages/venire-ui/src/components/detail/rossi_detail_layout.ts`
    - `nsh/packages/venire-ui/src/components/detail_real/PtiloRealDetailTopToolbar.tsx`
    - `nsh/packages/venire-ui/src/components/me/PtiloMeControlWidgets.tsx`
    - `nsh/packages/venire-ui/src/components/rossi/BreezeSchemeRenderer.tsx`
15. `b700a866` — `feat(workbench-rossi): update RossiPageRail and rossiPages route wiring`（2 files, +34 / -23）
    - `nsh/workbench/pages/rossi/RossiPageRail.tsx`
    - `nsh/workbench/pages/rossi/rossiPages.ts`
16. `2f7e742e` — `test(migration-screenshots): update search suite and NSH-117 detail parity shims`（4 files, +88 / -10）
    - `nsh/migration/screenshots/group_g_search_real/SearchSuiteDesktop.test.tsx`
    - `nsh/migration/screenshots/group_g_search_real/SearchSuiteMobile.test.tsx`
    - `nsh/migration/screenshots/group_g_search_real/venire-state-nshm.mock.ts`
    - `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh-m3.shim.tsx`
17. `84c98ba9` — `docs(handoffs): archive pending V29-R243..R244 handoff reports`（12 files, +1008）

## 2. 明确排除 / 未提交项（保持原状）

- **`vendor/ptilo`（`m`）、`vendor/rossi`（`m`）**：未授权 `vendor/` 子模块改动，保持原状不动。
- **`nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx`**：第 150–152 行在 `</ThemeProvider>` 后仍存在重复的 `);` 语法错误，未修改亦未提交。
- **`.agents/skills/` 下 54 个删除项**（`egm-*`、`openspec*`、`.openspec-target`）：未在本次任务中擅自提交，保留原状待调度确认。
- **并行 worker 期间新出现的在途改动（未混入本轮提交）**：
  - `M core/venire_state_core/tests/effect_router_tests.rs`
  - `M nsh/workbench/src/appBackendController.ts`
  - `?? nsh/migration/handoffs/20270101-2055_v29-r244d_hel-imp-to-coordinator_nsh56-search-closure.md`
- **环境/临时与并行产物（未暂存）**：
  - `.workbuddy/`
  - `.zeron-message-forks-4083173a7066.md`
  - `venire-rust-target-mode`
  - `nsh/downloads_shell_dark.png`、`nsh/downloads_shell_dark_template.png`、`nsh/downloads_shell_light.png`、`nsh/downloads_shell_light_template.png`
  - `nsh/migration/screenshots/group_downloads_center_r244d/`
  - `nsh/migration/screenshots/group_local_ranking_real/compare/v29_r244d_nsh55_fullpage_4panel.png`
  - `nsh/migration/screenshots/r242a_hel_nsh67_detail/`
  - `nsh/migration/screenshots/r244d_hel_nsh115/`
  - `nsh/migration/screenshots/r244e_hel_imp_nsh42/`
  - `nsh/migration/screenshots/r244e_hel_nsh40/`

## 3. 未验证项说明

- 本任务为纯 Git 分类提交任务（`[V29-R244G-HEL-GIT-COMMIT]`），未改动任何业务逻辑代码，未运行 `cargo test`、`nsh test` 或 `compare_parity.py`，未生成新的截图或四联图，不标为 `VERIFIED`。
- 最终 `git diff --cached --stat` 为空，无暂存区堆积。

## 4. 变更与交接文件路径

- **新增交接文件**：`nsh/migration/handoffs/20270101-2105_gemini-git-commit-to-coordinator_v29-r244g-hel-git-commit.md`
- **截图文件路径**：无（本任务为 Git 分类提交）
- **任务唯一标记**：`[V29-R244G-HEL-GIT-COMMIT]`
