# 20261230-r184_hel-git-diff-prep

- **任务**：`V29-R184-HEL-GIT-DIFF-PREP`（只读预案，零 commit/push/add/rm，零编译，未写 `done_queue.jsonl`）
- **基线**：`eb84416f`（`HibernalGlow <3090253564@qq.com>`）；`git config user.name/email` 均 `UNSET`（勿改配置/勿加 `--author`/零 AI 署名）。
- **盘点**：`git diff --stat -- . ':!vendor/'` = `27 files changed, 724(+), 3142(-)`；`20261230-r184_*.md` 尚无其他回执（本文件为首份）。

## R183+R184 分类提交预案（逐路径暂存，禁 `git add .` / `git add -A`）

1. **`feat(nsh-parity-fushi): port module_fushi reader panels and preferences`**
   - `nsh/workbench/src/flutter_parity/module_fushi/fushi_panels.tsx` (460L)
   - `nsh/workbench/src/flutter_parity/module_fushi/fushi_reader_preferences.ts` (168L)
2. **`feat(nsh-parity-media): port venire_media_player contracts and transports`**
   - `nsh/packages/venire-ui/src/components/media/media_player_contracts_parity.ts` (312L)
   - `nsh/packages/venire-ui/src/components/media/media_player_kind_parity.ts` (211L)
   - `nsh/packages/venire-ui/src/components/media/media_player_web_source_parity.ts` (426L)
   - `nsh/packages/venire-ui/src/components/media/media_player_subtitle_parity.ts` (168L)
   - `nsh/packages/venire-ui/src/components/media/media_player_controllers_parity.ts` (59L)
   - `nsh/packages/venire-ui/src/components/media/media_player_mpv_transport_parity.ts` (526L)
   - `nsh/packages/venire-ui/src/components/media/media_player_reader_controller_parity.ts` (545L)
   - `nsh/packages/venire-ui/src/components/media/media_player_webview_transport_parity.ts` (274L)
3. **`feat(nsh-parity-novel): port venire_novel_reader models, chrome and panels`**
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/models_and_typography.ts` (352L)
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/novel_typography_prefs.ts` (458L)
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/night_reader_bridge.ts` (368L)
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/chrome_and_overlays.tsx` (556L)
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/controller_and_view.tsx` (544L)
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/panels_and_settings.tsx` (**523L**，较 R183 的 697L 已降至 <=580L)
4. **`feat(nsh-parity-sources): port venire_source_contracts models and plugin bridges`**
   - `nsh/workbench/src/flutter_parity/venire_source_contracts/source_models.ts` (441L)
   - `nsh/workbench/src/flutter_parity/venire_source_contracts/source_models_and_registry.ts` (225L)
   - `nsh/workbench/src/flutter_parity/venire_source_contracts/creator_catalog.ts` (291L)
   - `nsh/workbench/src/flutter_parity/venire_source_contracts/breeze_plugin_bridge.ts` (455L)
   - `nsh/workbench/src/flutter_parity/venire_source_contracts/qjs_plugin_host.ts` (513L)
   - `nsh/workbench/src/flutter_parity/venire_source_contracts/plugin_bridges.ts` (10L)
5. **`refactor(nsh-split): split bento detail surfaces and notifications core`**
   - `nsh/packages/venire-ui/src/components/detail/bento_detail_surfaces_parity.tsx` (497L)
   - `nsh/packages/venire-ui/src/components/detail/bento_bookmark_cue_parity.tsx` (374L)
   - `nsh/workbench/src/flutter_parity/venire_notifications_core.ts` (549L)
   - `nsh/workbench/src/flutter_parity/venire_notifications_types.ts` (500L)
6. **`docs(handoffs): append R183 and R184 git-diff prep receipts`**
   - `nsh/migration/handoffs/20261230-r183_*.md`（13 份）及本文件 `20261230-r184_hel-git-diff-prep.md`

## 排除项与硬规核验

- **严格排除**：`venire_swimlane/`（R182 存量 2 文件）、`venire_telegram_ui`（NSH-88，磁盘不存在）、`vendor/`（`? vendor/ptilo`、`? vendor/rossi`）、`nsh/workbench/src/appStartupCache.ts`（并行会话）、热点 `theme.json`/`venire-ui/src/index.ts`/`ledger/`（零改动）、`done_queue.jsonl`，及 R179–R182 存量改动。
- **体量与禁项**：`App.tsx` = **448L** (`<=600`)；R183 全部 26 份代码文件均 `<=556L` (`<=580` 软上限、`<=1000` 硬上限)；禁项 grep 仅命中领域属性/面板键名 `outline`（`chrome_and_overlays.tsx`、`controller_and_view.tsx`），无禁用的 UI/a11y/色板 token。
- **命令与退出码**：`zeron status` → `0`（Engine pid 695, synced, IPC not listening on 127.0.0.1:27654）；`git status -s` / `git status -s -uall` / `git diff --stat -- . ':!vendor/'` / `git log -n 3` / `wc -l` / `grep -rnE` → `0`；`ls ... venire_telegram_ui/` → `1`（目录不存在）。
