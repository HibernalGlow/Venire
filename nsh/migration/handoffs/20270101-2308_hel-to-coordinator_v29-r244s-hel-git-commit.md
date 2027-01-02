# V29-R244S-HEL-GIT-COMMIT · Venire 分类提交交接报告

- **任务标记**：`V29-R244S-HEL-GIT-COMMIT`
- **分支**：`feat/nsh-ui-migration`
- **提交身份**：`HibernalGlow <3090253564@qq.com>`（通过 `git -c user.name=... -c user.email=...` 复用仓库既有作者身份，未修改 `.git/config`，无任何 Agent/AI 署名）
- **基线 HEAD**：`eac729e2 docs(handoffs): archive V29-R244M git commit handoff report`
- **工作区盘点**：初始 `git status --short` 共 `156` 项（含 `.agents/skills/` 54 处删除、`vendor/` 2 处子模块及本地临时/截图目录）

## 一、已完成分类提交清单（16 笔功能与归档提交）

| # | Commit | 类别与说明 | 涉及范围 |
|---|--------|-----------|---------|
| 1 | `ea3e63c0` | `fix(venire-ui): remove duplicate import in detail_tokens` | `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`（-2） |
| 2 | `061bbdf6` | `refactor(theme-packs): rename lerpHexColor to lerpPackHexColor` | `nsh/packages/venire-ui/src/tokens/theme_packs.{ts,test.ts}`（+10/-10） |
| 3 | `1fce69b3` | `feat(venire-ui): refine detail drag toast and search drop hover hooks` | `nsh/packages/venire-ui/src/components/detail/ptilo_detail_bento_cards.tsx`、`src/core/ptilo_native_drag.tsx`（+25/-1） |
| 4 | `272d3aea` | `feat(media-core): add GLSL shader presets and HTTP header validation (NSH-74)` | `core/venire_media_core/src/{contracts,engine,lib,mpv_commands,mpv_ffi,shaders}.rs`、`backlog/tasks/nsh-74 - ...md`（+406/-23） |
| 5 | `740aa0ba` | `feat(breeze-sync): delegate sync config validation and endpoint redaction to state core` | `core/venire_state_core/src/domain/rossi_sync_config.rs`、`nsh/workbench/ext/venire-breeze-ffi/src/{sync_ops,tests}.rs`（+207/-1） |
| 6 | `e18d9f65` | `feat(mobile-adapt): sink Android Freya env plan and Crux mobile_adapt bridge` | `core/venire_state_core/src/domain/mobile_adapt.rs`、`venire-ptilo-native/src/lib.rs`、`venire-state-nshm/src/mobile_adapt.rs` 及 `facade.rs`/`lib.rs`（仅 `mobile_adapt` hunk，+273/-56） |
| 7 | `2db82414` | `feat(quick-review): add Rust Crux quick_review domain slice and TS bridge` | `core/venire_state_core/src/domain/quick_review.rs`、`mod.rs`（仅 `quick_review` hunk）、`venire-state-nshm/src/{quick_review,facade,lib}.rs`、`quickReviewCruxBridge.{ts,test.ts}`（+1721/-1） |
| 8 | `20532cbc` | `feat(reader-tile-budget): add tile budget slice and reader viewport/playback updates` | `core/venire_state_core/src/domain/reader_tile_budget.rs`、`mod.rs`、`venire-reader/src/{local_viewport,playback,playback_tests,session}.rs`（+1074/-28） |
| 9 | `759442c7` | `feat(reader-enhancement): add SR/colorize state slice and reader-kit controls` | `core/venire_state_core/src/reader_enhancement.rs`、`nsh/packages/reader-kit/src/rossi/...` 7 文件（+852/-5） |
| 10 | `285b16d5` | `feat(platform-services): delegate freya platform services and add TS contract` | `venire-freya-nshm/{Cargo.toml,src/platform_services.rs}`、`src/platformServicesContract.ts`、`PlatformServices.test.ts`（+606/-507） |
| 11 | `4c8355d2` | `feat(wulfperl-thumb-cache): expand thumb budget scheduler and cache controller` | `core/venire_state_core/src/domain/thumb_budget.rs`、`venire-wulfperl-native/src/{lib,thumb_pool/mod,thumb_pool/scheduler}.rs`、`wulfperlThumbCache*.ts`、`WulfperlThumbCacheController.test.ts`（+369/-4） |
| 12 | `a5c55c13` | `feat(skwir-matched-pages): propagate matchedPagesOnly through Skwir host and reader launch` | `venire-skwir-gpui-host/src/skwir_component.rs`、`WulfperlSkwirTabView.tsx`、`SkwirOpenContract.test.tsx`、`skwirOpenContract.ts`、`PtiloReaderHost.tsx`、`ptilo/readerLaunch.{ts,test.ts}`（+197/-42） |
| 13 | `c64b6345` | `feat(venire-ui): add RossiFollowCard component` | `nsh/packages/venire-ui/src/components/rossi/RossiFollowCard.tsx`（+214） |
| 14 | `fb7c10c4` | `feat(rossi-updates-plugins): add updates Crux slice, adapter, and pages/settings UI (NSH-95)` | `core/venire_state_core/src/domain/rossi_plugins{.rs,/updates.rs}`、`pages/rossi/...`、`Nsh95UpdatesShowcase.{tsx,test.tsx}`、`rossiBackend.ts`、`rossiContract.test.ts`、`rpcCache.ts`（+1483/-208） |
| 15 | `76d07d5f` | `test(theme-yoin): add YoinThemeShowcase and screenshot comparison script` | `nsh/workbench/YoinThemeShowcase.{tsx,test.tsx}`、`tools/compare_yoin_screenshots.py`（+422） |
| 16 | `f1550de9` | `docs(handoffs): archive V29-R244G..N handoff reports` | 12 份未追踪历史交接报告 `.md`（+759） |

## 二、刻意保留未提交项及原因

- `vendor/ptilo`、`vendor/rossi`：按规则不动 `vendor/` 未授权子模块改动。
- `.agents/skills/` 下 54 处删除（`egm-*` 与 `openspec*`）：疑似本地清理，保留待人工确认。
- `nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx`：末尾仍存在重复 `);` 语法错误，保留未提交以免污染仓库。
- 未追踪截图目录（合计约 23.8 MB）：`nsh70_r244n`、`nsh94_r244j`、`r244g_hel_nsh79_following_parity`、`r244j_hel_nsh67_detail`、`r244k_hel_nsh84_reader`、`r244n_hel_imp_nsh70a`、`r244n_nsh99_sr_colorize`、`yoin_theme`，保留不盲目入库。
- 本地临时/工具产物：`.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`venire-rust-target-mode`、`nsh/downloads_shell_*.png`。

## 三、验证状态

- 本轮为纯 Git 分类提交任务，未修改业务源码、未伪造截图或 `VERIFIED`。
- `zeron status`（退出码 `0`）：`Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`。
- 每笔提交前均逐次核对 `git diff --cached --stat`，`domain/mod.rs`、`facade.rs`、`lib.rs` 均按 hunk 拆分暂存；提交后复核 `git diff --cached --stat`（空）及 `git log -n 16 --format="%h | %an <%ae> | %s"`。
- 未执行 `git add .`、未触碰 `vendor/`、未修改 `.git/config` 或系统设置、未重启应用、未触碰 Telegram/Quill 会话、无任何 AI 署名。
