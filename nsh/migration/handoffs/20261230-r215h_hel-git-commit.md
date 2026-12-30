# 20261230-r215h_hel-git-commit 回执

## 状态
- **结论**: `BLOCKED`（未执行 `git commit` / `git push`，工作区未改动、未暂存）
- **分支 / HEAD**: `feat/nsh-ui-migration` @ `e08289e0` (`docs(nsh): archive R215C NSH-89 CI audit receipt`)

## 阻塞原因与证据
1. **Git 身份配置在当前沙箱不可读**：
   - `git config user.name && git config user.email` → 退出码 `1`（无输出）。
   - `HOME=/Users/glow/.gemini/users/user1`，`git config --list --show-origin` 仅读取 `/opt/homebrew/etc/gitconfig` 与 `.git/config`，不包含 `user.name` / `user.email`。
   - `HOME=/Users/glow git config user.name && HOME=/Users/glow git config user.email` → 退出码 `128`，`fatal: unable to access '/Users/glow/.gitconfig': Operation not permitted`。
   - 依据 `AGENTS.md` 与 `.agents/skills/venire-dev/references/git-and-submodules.md` 硬红线：禁止改写 `git config`，禁止使用 `--author` / `--committer` / `GIT_AUTHOR_*` / `GIT_COMMITTER_*` / `git -c user.*` 绕过身份缺失，发现身份缺失必须停下交给用户/非沙箱环境处理。
2. **Zeron IPC 未监听**：
   - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`：
     - `Data dir: /Users/glow/.zeron`
     - `Mode: synced`
     - `Engine: running (pid 695)`
     - `IPC: not listening on 127.0.0.1:27654`
   - 因此当前无法通过 Zeron MCP/IPC 代理到宿主环境读取 `/Users/glow/.gitconfig` 并执行提交。
3. **并行任务仍在实时写入**：
   - 采样时以下文件在 `14s~44s` 内刚被修改，已排除在本次拟提交清单外，避免混入半成品改动：
     - `nsh/migration/handoffs/20261230-r215g_hel-parity-following-dark.md`
     - `nsh/migration/handoffs/20261230-r215f_hel-parity-bookmark-light.md`
     - `nsh/migration/handoffs/20261230-r215h_hel-clean-settings.md`
     - `nsh/migration/handoffs/20261230-r215g_hel-parity-me-dark.md`
     - `nsh/packages/venire-ui/src/components/settings/SettingsLiveScene.tsx`
     - `nsh/workbench/src/AppWorkspacePages.tsx`
     - `nsh/workbench/pages/ptilo_recommend_page_cards.tsx`
     - `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
     - `nsh/workbench/pages/ptilo_settings_page_visuals.tsx`
     - `nsh/workbench/src/ConfiguredArtworkCard.tsx`
     - `nsh/migration/screenshots/group_library_shell_real/compare/library_shell_dark_4panel.png`

## 明确排除的禁碰路径
- `vendor/ptilo`（`?`）、`vendor/rossi`（`m`）
- 本轮未出现变更的禁碰路径：`.nsh/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`

## 拟拆分的原子提交清单（待非沙箱 shell 读取 `HibernalGlow <3090253564@qq.com>` 后执行）
1. `feat(state-core): bundle Ptilo widget defaults and tag control helper`
   - `core/venire_state_core/src/domain/widget_board.rs`
   - `core/venire_state_core/src/domain/widget_defaults.json`
   - `core/venire_state_core/src/domain/widget_settings.rs`
2. `feat(nsh-state-nshm): expose widget board defaults catalog and tag_control op`
   - `nsh/workbench/ext/venire-state-nshm/src/widget_board.rs`
   - `nsh/workbench/src/widgetBoardBridge.ts`
   - `nsh/workbench/src/WidgetTagControl.tsx`
   - `nsh/workbench/src/SettingWidgets.tsx`
3. `chore(nsh-i18n): add board tag control labels`
   - `nsh/packages/venire-ui/src/i18n/dict_settings.ts`
4. `fix(nsh-local-ranking): match Rust list_query and collection_runs response shapes`
   - `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.ts`
   - `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRpcAdapter.test.ts`
5. `refactor(nsh-breeze-native): use blocking helper and format FFI lookup`
   - `nsh/workbench/ext/venire-breeze-native/src/lib.rs`
6. `chore(nsh-deps): update Cargo.lock files with wulfperl dependency`
   - `nsh/workbench/ext/venire-reader/Cargo.lock`
   - `nsh/workbench/hosts/venire-skwir-gpui-host/Cargo.lock`
7. `refactor(nsh-detail): update translation action, settings, and route editor`
   - `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_action.tsx`
   - `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_settings.tsx`
   - `nsh/packages/venire-ui/src/components/detail/translation/ptilo_translation_route_editor.tsx`
8. `refactor(nsh-sidebar): split navigation workspace models and widget`
   - `nsh/packages/venire-ui/src/components/sidebar/navigation_workspace_parity.tsx`
   - `nsh/packages/venire-ui/src/components/sidebar/navigation_workspace_models.tsx`
   - `nsh/packages/venire-ui/src/components/sidebar/navigation_workspace_widget.tsx`
9. `refactor(nsh-workbench): wire discover widget sources and bubbles controller`
   - `nsh/workbench/pages/PtiloDiscoverPage.tsx`
   - `nsh/workbench/pages/ptilo_discover_page_shared.tsx`
   - `nsh/workbench/PtiloSearchBoardView.tsx`
   - `nsh/workbench/src/discoverWidgetSources.ts`
   - `nsh/workbench/src/appBackendController.ts`
   - `nsh/workbench/src/appBubblesController.ts`
10. `test(nsh-parity): update group parity harnesses and 4-panel screenshots`
    - `nsh/migration/screenshots/group_c_topbar_real/compare/ptilo_real_topbar_recommend_4panel.png`
    - `nsh/migration/screenshots/group_library_shell_real/compare/library_shell_light_4panel.png`
    - `nsh/migration/screenshots/group_library_shell_real/nsh-m3.shim.tsx`
    - `nsh/migration/screenshots/group_library_shell_real/nsh.json`
    - `nsh/migration/screenshots/group_library_shell_real/LibraryShellRealMobileParity.test.tsx`
    - `nsh/migration/screenshots/group_library_shell_real/LibraryShellRealMobileParity.tsx`
    - `nsh/migration/screenshots/group_library_shell_real/venire-state-nshm.mock.ts`
    - `nsh/migration/screenshots/group_me_shell_real/nsh-m3.shim.tsx`
    - `nsh/migration/screenshots/group_me_shell_real/MeDarkExactParity.test.tsx`
    - `nsh/migration/screenshots/group_me_shell_real/MeDarkExactParity.tsx`
    - `nsh/migration/screenshots/group_me_shell_real/compare/me_dark_desktop_existing_4panel.png`
    - `nsh/migration/screenshots/group_history_real/App.tsx`
    - `nsh/migration/screenshots/group_history_real/HistoryLightRealParity.test.tsx`
    - `nsh/migration/screenshots/group_history_real/HistoryLightRealParity.tsx`
    - `nsh/migration/screenshots/group_history_real/nsh-m3-icons.shim.ts`
    - `nsh/migration/screenshots/group_history_real/nsh-m3.shim.tsx`
    - `nsh/migration/screenshots/group_history_real/nsh.json`
    - `nsh/migration/screenshots/group_history_real/venire-ptilo-native.mock.ts`
    - `nsh/migration/screenshots/group_history_real/venire-state-nshm.mock.ts`
    - `nsh/migration/screenshots/group_detail_shell_real/compare/r215g_detail_energy_light_780x1654_4panel.png`
    - `nsh/migration/screenshots/group_following_shell_real/compare/r215g_following_dark_desktop_1920x1209_4panel.png`
    - `nsh/migration/screenshots/group_following_shell_real/compare/r215g_following_dark_mobile_585x1209_4panel.png`
    - `nsh/migration/screenshots/group_g_search_real/compare/r215e_g_search_desktop_4panel.png`
    - `nsh/migration/screenshots/group_g_search_real/compare/r215e_g_search_mobile_4panel.png`
    - `nsh/migration/screenshots/group_g_search_real/compare/r215e_search_energy_light_4panel.png`
    - `nsh/migration/screenshots/group_g_search_real/compare/r215f_g_search_desktop_4panel.png`
    - `nsh/migration/screenshots/group_g_search_real/compare/r215f_g_search_mobile_4panel.png`
    - `nsh/migration/screenshots/compare/r215d_nsh55_local_ranking_light_compare.png`
    - `nsh/migration/screenshots/compare/r215d_nsh55_local_ranking_dark_compare.png`
    - `nsh/migration/screenshots/r215c_hel_nsh7_spotlight/flutter/spotlight_desktop_card_crop.png`
11. `docs(nsh): archive R185-R215H completed handoff receipts`
    - `nsh/migration/handoffs/20261230-r185_hel-port-nav-a.md`
    - `nsh/migration/handoffs/20261230-r187_hel-wire-bubbles.md`
    - `nsh/migration/handoffs/20261230-r197_hel-real-discover-harn.md`
    - `nsh/migration/handoffs/20261230-r212b_hel-TRANSLATION.md`
    - `nsh/migration/handoffs/20261230-r212b_neon-nsh90-design.md`
    - `nsh/migration/handoffs/20261230-r215c_hel-nsh7-spotlight.md`
    - `nsh/migration/handoffs/20261230-r215d_hel-nsh55-local-ranking.md`
    - `nsh/migration/handoffs/20261230-r215d_hel-nsh57-translation.md`
    - `nsh/migration/handoffs/20261230-r215d_hel-parity-danbooru.md`
    - `nsh/migration/handoffs/20261230-r215d_hel-parity-novel.md`
    - `nsh/migration/handoffs/20261230-r215d_hel-parity-rule34.md`
    - `nsh/migration/handoffs/20261230-r215e_hel-parity-cards-mobile.md`
    - `nsh/migration/handoffs/20261230-r215e_hel-parity-downloads-light.md`
    - `nsh/migration/handoffs/20261230-r215e_hel-parity-search-light.md`
    - `nsh/migration/handoffs/20261230-r215e_hel-parity-topbar-mobile.md`
    - `nsh/migration/handoffs/20261230-r215f_hel-parity-history-light.md`
    - `nsh/migration/handoffs/20261230-r215f_hel-parity-search-dark.md`
    - `nsh/migration/handoffs/20261230-r215g_hel-parity-detail-light.md`
    - `nsh/migration/handoffs/20261230-r215h_hel-parity-downloads-dark.md`
    - `nsh/migration/handoffs/20261230-r215h_hel-parity-topbar-desktop.md`
    - `nsh/migration/handoffs/20261230-r215h_hel-git-commit.md`

（注：`nsh/.widget-test/*`、`nsh/packages/venire-ui/src/components/settings/settings_kit_preview_parity.tsx` 与 `backlog/tasks/nsh-92 - ...md` 建议提交前单独复核 diff，确认不与并行任务冲突。）

## 下一步
在可读取 `/Users/glow/.gitconfig` 的宿主终端（或开启 IPC 的 Zeron 会话）中确认 `git config user.name` / `git config user.email` 为 `HibernalGlow <3090253564@qq.com>` 后，按以上 11 组逐文件显式 `git add`、`git commit`（不加 Agent/AI 署名）、每次提交后 `git show --stat -1`，最后 `git push` 到 `origin/feat/nsh-ui-migration`（不推 `main`、不强推）。
