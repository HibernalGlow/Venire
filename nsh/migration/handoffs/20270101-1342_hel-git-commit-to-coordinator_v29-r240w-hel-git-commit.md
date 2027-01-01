# V29-R240W-HEL-GIT-COMMIT Handoff

- **Task Tag**: `V29-R240W-HEL-GIT-COMMIT`
- **Branch**: `feat/nsh-ui-migration`
- **Author Identity**: `HibernalGlow <3090253564@qq.com>` (no AI/Agent signature added)
- **Disk Check (`df -h`)**: `/dev/disk3s5` 460Gi total, 408Gi used, **23Gi available** (95% capacity; not `<1Gi` at execution time)
- **Zeron CLI**: `running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` (local `client:run_command` succeeded directly)
- **Vendor Submodules Untouched**: `vendor/ptilo` (`ac43ba8b`, `heads/venire`), `vendor/rossi` (`45507647`, dirty untouched)

## Committed Batches (8 Minimal Cohesive Commits)

1. `0097d51d` — `ci(state-contracts): 新增 Crux 状态契约与增量订阅 PR 校验工作流`
   - `.github/workflows/state-contracts.yml` (43+)
2. `99fe9f04` — `docs(nsh-124): 同步 Crux 子应用组合、按域订阅与契约校验规范及任务记录`
   - `.agents/skills/venire-dev/SKILL.md`
   - `.agents/skills/venire-dev/references/architecture-and-modules.md`
   - `AGENTS.md`
   - `docs/adr/0028-crux-framework-agnostic-rust-state-core.md`
   - `backlog/tasks/nsh-124 - Crux-子应用组合、按域版本订阅与-Rust-状态契约自动生成.md` (71+, 9-)
3. `404994b3` — `refactor(nshm-bridge): 复用 Rust 生成的 stateContracts 类型与初始快照`
   - `nsh/workbench/src/feedDensityCruxBridge.ts`
   - `nsh/workbench/src/rpcCacheCruxBridge.ts`
   - `nsh/workbench/src/rossiSyncState.ts` (11+, 85-)
4. `c1acafe0` — `feat(rossi-reader): 补全阅读偏好覆写、快速阅读与增强会话单测并接入按书覆写`
   - `core/venire_state_core/src/domain/rossi_reader_session.rs`
   - `nsh/workbench/src/stateContracts/inputs.d.ts`
   - `nsh/workbench/src/PtiloReaderHost.tsx` (165+, 2-)
5. `b5dd255e` — `feat(rossi-plugins): 接入云目录版本比对、订阅更新判定与网页登录 Crux 桥接`
   - `nsh/workbench/ext/venire-breeze-ffi/src/updates.rs`
   - `nsh/workbench/pages/rossi/RossiPluginsPage.tsx`
   - `nsh/workbench/pages/rossi/RossiUpdatesPage.tsx` (157+, 27-)
6. `331bfc9b` — `feat(rossi-crux): 完善下载队列/插件 Crux 桥接与队列控制栏并补齐单测`
   - `nsh/workbench/src/rossiCruxBridge.ts`
   - `nsh/workbench/src/rossiCruxBridge.test.ts`
   - `nsh/workbench/src/rossiDownloads.ts`
   - `nsh/workbench/src/DownloadWorkspace.tsx` (486+, 66-)
7. `259e52aa` — `test(nsh-migration): 修复 nsh70_r240g mount 入口并归档 R240C/G/V 对照截图`
   - `nsh/migration/screenshots/nsh70_r240g/{App.tsx,DetailAndBubbleHarness.tsx,*.png}`
   - `nsh/migration/screenshots/group_konachan_r240c/compare/*.png`
   - `nsh/migration/screenshots/nsh112_r240v/compare/downloads_desktop_dark_4panel.png`
   - `nsh/migration/screenshots/r240v_nsh122_system_material/` (`.nsh/` excluded via `.gitignore`) (1000+, 2-)
8. `bf48fa0e` — `docs(handoffs): 归档 R240C/R240N/R240T/R240V 交接记录`
   - `nsh/migration/handoffs/20270101-1317_hel-git-commit-to-coordinator_v29-r240t-hel-git-commit.md`
   - `nsh/migration/handoffs/20270101-1338_hel-to-coordinator_v29-r240v-nsh111-rossi-plugins.md`
   - `nsh/migration/handoffs/20270101-r240n_hel-nsh64-hd-bench.md`
   - `nsh/migration/handoffs/20270102-0540_worker-to-coordinator_v29-r240c-hel-site-konachan.md` (232+)

## Intentionally Left Uncommitted (Parallel Worker / Local / Vendor)

- **Vendor submodules** (do not touch): `? vendor/ptilo`, `m vendor/rossi`
- **In-flight parallel worker edits** (appeared during commit execution):
  - `M core/venire_state_core/src/domain/mod.rs`
  - `M nsh/packages/venire-ui/src/components/chrome/venire_window_chrome_parity.tsx`
  - `M nsh/workbench/NativePrimitivesShowcase.tsx`
  - `M nsh/workbench/ext/venire-state-nshm/src/lib.rs`
  - `?? core/venire_state_core/src/domain/skwir_session.rs`
  - `?? core/venire_state_core/src/domain/titlebar_gesture.rs`
  - `?? nsh/workbench/ext/venire-state-nshm/src/titlebar_gesture.rs`
  - `?? nsh/downloads_shell_{dark,light}{,_template}.png`
  - `?? nsh/migration/handoffs/20270101-1335_hel-to-coordinator_v29-r240v-feat-crux-112.md`
  - `?? nsh/migration/handoffs/20270101-1345_hel-to-coordinator_v29-r240v-nsh122-system-material-verify.md`
- **Local/scratch files**: `.workbuddy/`, `.zeron-message-forks-4083173a7066.md`, `venire-rust-target-mode`

## Verification Scope Note

This is a Git commit classification task (`[V29-R240W-HEL-GIT-COMMIT]`). No source code was modified during this task; no new UI screenshots or parity runs were executed for this commit-only turn. Staging area was verified clean between every commit, author identity matched `HibernalGlow <3090253564@qq.com>`, and `vendor/` was not touched.
