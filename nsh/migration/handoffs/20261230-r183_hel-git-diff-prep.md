# 20261230-r183_hel-git-diff-prep

- **任务**：`V29-R183-HEL-GIT-DIFF-PREP`（只读预案，零暂存/零提交/零编译，未写 `done_queue.jsonl`）
- **参考**：`20261230-r182_hel-git-diff-prep.md`、`AGENTS.md` 及 11 份 `20261230-r183_*.md` 回执
- **身份核实**：近期提交均为 `HibernalGlow <3090253564@qq.com>`（`git config user.name/email` 未设，exit 1）；宿主机勿改 config/勿加 `--author`/零 AI/`Co-Authored-By` 署名。

## R183 分类提交顺序（逐路径暂存，禁 `git add .` / `git add -A`）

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
3. **`feat(nsh-parity-novel): port venire_novel_reader models, chrome and controller`**
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/models_and_typography.ts` (352L)
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/novel_typography_prefs.ts` (458L)
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/night_reader_bridge.ts` (368L)
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/chrome_and_overlays.tsx` (556L)
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/controller_and_view.tsx` (544L)
   - ⚠️ `panels_and_settings.tsx` (697L)：超 580L 软上限（未超 1000L 硬上限），建议拆分后再入本笔或单列复核。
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
6. **`docs(handoffs): append R183 parity, split and git prep receipts`**
   - `nsh/migration/handoffs/20261230-r183_*.md`（共 12 份含本文件）

## 排除项与硬规核验

- **显式排除**：`venire_swimlane`（`nsh/workbench/src/flutter_parity/venire_swimlane/`，R182 存量）、`venire_telegram_ui`（NSH-88）、`vendor/`（`? vendor/ptilo`、`? vendor/rossi`）、共享热点（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、`done_queue.jsonl`，以及其余 R179–R182 未核实改动。
- **体量与扫描**：`App.tsx` = **448L** (`<=600`)；R183 其余文件均 `<=556L`（仅 `panels_and_settings.tsx` 697L 需留意）；禁项 grep 中 `chrome_and_overlays.tsx:347` 仅误中 `props.outline.length`、`media_player_controls_contract.ts:40` 为既有非 R183 文件；其余 R183 文件零命中。
- **实际运行命令与退出码**：`/Users/glow/.local/zeron-cli/zeron status` → `0`（Engine running pid 695, synced）；`git status --short && git log ...` → `1`（`git config user.name/email` 未设）；`git log -n 3` / `wc -l` / `grep` / `git diff --stat -- . ':!vendor/'` → `0`。
