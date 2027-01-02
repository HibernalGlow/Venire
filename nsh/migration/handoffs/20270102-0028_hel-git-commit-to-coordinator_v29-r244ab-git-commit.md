# [V29-R244AB-HEL-GIT-COMMIT] Venire 工作区分批分类 Git 提交报告

- **Date**: 2027-01-02
- **From**: `hel-git-commit`
- **To**: `coordinator`
- **Task**: `[V29-R244AB-HEL-GIT-COMMIT]`
- **Branch**: `feat/nsh-ui-migration`
- **Author / Committer**: `HibernalGlow <3090253564@qq.com>`（无 Agent/AI 署名）
- **Status**: `DONE`（已完成 9 笔功能/文档内聚提交 + 本交接文件提交；未触碰 `vendor/`、并行任务在途改动与存在语法错误的 `RealTopBarShim.tsx`）

---

## 1. 提交清单（按最小内聚功能类别拆分）

| # | Hash | 类别与提交说明 | 文件数 / 统计 |
| --- | --- | --- | --- |
| 1 | `660b05c7` | `chore(skills): remove deprecated openspec and egm skill directories` | 54 files, `-5407` |
| 2 | `f6a95985` | `feat(state-core): add connected_group Crux domain slice` | 2 files (`connected_group.rs`, `domain/mod.rs`), `+1014` |
| 3 | `20b2effe` | `fix(state-nshm): remove stray unwrap_or_default calls in mobile_adapt` | 1 file (`mobile_adapt.rs`), `+3 / -6` |
| 4 | `c521e4be` | `feat(theme): calibrate Yoin SPEC_2025 roles and pin appearance overrides` | 7 files (`venire_theme.ts`, `theme_packs.ts`, `theme_packs.test.ts`, `theme_base.ts`, `yoin_theme_pack.ts`, `venire_theme_provider.tsx`, `VenireSettingsToggleList.tsx`), `+344 / -69` |
| 5 | `9ef8c3b2` | `refactor(theme-gallery): split gallery pages and extract media/player/scrapbook widgets` | 8 files (`VenireMediaArtwork.tsx`, `VenirePlayerWidgets.tsx`, `VenireScrapbookWidgets.tsx`, `VenireThemeGalleryPages12.tsx`, `VenireThemeGalleryPages34.tsx`, `VenireThemeGallery.tsx`, `theme/index.ts`, `src/index.ts`), `+2825 / -529` |
| 6 | `63fe1a8d` | `test(theme-gallery): update Yoin gallery and theme parity captures` | 13 PNG files (`yoin_gallery/*.png`, `yoin_theme/*.png`) |
| 7 | `f2ffbb50` | `test(connected-group): add r244 connected button group test` | 1 file (`ConnectedGroup.r244.test.tsx`), `+218` |
| 8 | `a421a2b1` | `docs(backlog): update NSH-126 status to VERIFIED_GALLERY` | 1 file (`nsh-126 - Yoin-主题包与共享主题包基底.md`), `+25 / -24` |
| 9 | `5ba3a43a` | `docs(handoffs): archive V29-R244N search reader wiring handoff` | 1 file (`20270101-2240_hel-nsh86-to-coordinator_v29-r244n-search-reader-wiring.md`), `+70` |

注：第 10 笔提交为本交接文件归档（`docs(handoffs): archive V29-R244AB git commit handoff report`）。

---

## 2. 验证证据与检查项

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）。
- **TS 单元测试**：`node --experimental-strip-types --test nsh/packages/venire-ui/src/tokens/theme_packs.test.ts` → `exit_code: 0`（**6 passed, 0 failed**, `380ms`）。
- **静态签名核验**：`nsh/workbench/ext/venire-state-nshm/src/sessions.rs` 中 `SessionRegistry::dispatch` 返回类型为 `String`（非 `Option<String>`），确认 `20b2effe` 移除多余 `.unwrap_or_default()` 正确。
- **未在当前沙箱完成的检查（如实列出，未标 VERIFIED）**：
  - `cargo test`（`connected_group`）与 `cargo check`（`venire-state-nshm`）：本会话沙箱内 `cargo` / `rustup` 访问 `/Users/glow/.rustup` 返回 `Operation not permitted` / `os error 17`，未能在当前终端直接完成 Rust 编译测试。
  - `nsh test --target macos --offline src/tokens/theme_packs.test.ts`：在 `nsh/packages/venire-ui` 目录下报 `no app around it (an App.tsx or nsh.json)`，已改用 `node --experimental-strip-types --test` 执行并通过 6/6。
  - 截图/四联图：本任务为纯 Git 分类提交任务，未修改 UI 渲染代码，未重新采样或生成四联图。
- **Git LFS 提示**：`git commit` 钩子输出 `git-lfs was not found on your path`（不影响提交本身，退出码均为 `0`）。

---

## 3. 刻意保留未提交项（严禁盲目 `git add .`）

1. **存在语法错误**：`nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx`（第 151–152 行存在重复 `);`），未擅自修改他人 harness 文件，保留未暂存。
2. **并行任务在途改动（执行期间新出现，未触碰）**：
   - `nsh/packages/venire-ui/src/components/chrome/chrome_tokens.ts`
   - `nsh/workbench/Nsh35IntegrationContracts.test.tsx`
   - `nsh/workbench/src/freyaSharedStore.ts`
   - `nsh/workbench/src/freyaSharedStoreHelpers.ts`
   - `nsh/migration/screenshots/group_integration/r244z_hel_imp_nsh35/`
3. **临时/散落截图**：`nsh/downloads_shell_{dark,light}{,_template}.png`（位于 `nsh/` 根目录，非 `nsh/migration/screenshots/`）。
4. **子模块（禁动）**：`vendor/ptilo`、`vendor/rossi`。
5. **本机运行态/杂项**：`.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`nsh/workbench/target`（指向 `/Volumes/VenireBuild/workbench-target` 的软链）、`venire-rust-target-mode`。

---

`[V29-R244AB-HEL-GIT-COMMIT]`
