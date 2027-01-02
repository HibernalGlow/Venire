# V29-R244D-HEL-IMP-NSH57 交接回执

- **唯一标记**: `V29-R244D-HEL-IMP-NSH57`
- **任务卡**: `NSH-57`（`backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`）
- **依赖**: `NSH-48`（状态 `To Do`）
- **状态**: **已完成多文件闭环代码改动并跑通 `6/6` NSH 单测 + `13/13` Bun 传输层/字典单测；未标记 `VERIFIED`**（沙箱拦截 Rust toolchain、`zeron run_command` 与 `paseo` 启动，导致 `cargo test`、GUI 截图采样与 `compare_parity.py` 四联图未能在本轮完成）
- **磁盘实测**: `df -h / /Users/glow/Base/Code/Freya/Venire` → `/dev/disk3s5` 总 `460Gi`、已用 `408Gi`、可用 **`19Gi`（96%）**，未触发 `no space left on device`。
- **边界遵守**: 未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git add` / `git commit`；未触碰 Telegram / Quill。

## 1. 本轮实际代码改动（4 文件，`+82 / -8`）

1. **`nsh/packages/venire-ui/src/i18n/dict_detail_translation.ts`**（`+6`）
   - 新增中英文 `detail.translation.enableThinking`、`detail.translation.enableThinkingHint` 与 `detail.translation.openRouteEditor`。
2. **`nsh/packages/venire-ui/src/components/detail/DetailTranslationMenu.tsx`**（`+4`）
   - 在 `TranslationEditor` 的 `indexModel` 下拉框下方补齐 `enableThinking` 开关（`testID="ptilo_translation_enable_thinking"`），直接绑定 `draft().enableThinking === true` → `edit({enableThinking: e.checked})`，打通 UI → `detailTranslation.ts` → `detailTranslationTransport.ts` → `core/venire_state_core/src/domain/detail_panel/translation.rs:61` → `session.rs:126` 端到端链路。
3. **`nsh/packages/venire-ui/src/components/settings/ptilo_settings_ai_translate_live_stage.tsx`**（`+48 / -8`）
   - 抽取 `StageModelMirror`、`StageDisplayMode` 类型；为 `Tree__PtiloAiTranslateLiveStageState_build` 新增可选受控 props（`displayMode`/`onDisplayModeChange`、`excludeAi`/`onExcludeAiChange`、`modelMirror`/`onModelMirrorChange`、`dictChipLabel`、`totalPresets`、`onOpenRouteEditor`）。
   - 当传入 `onOpenRouteEditor` 时渲染「配置翻译路由」按钮（`testID="ptilo_settings_ai_translate_open_route_editor"`）；无 props 独立挂载时仍保留本地回退 signal，保持向后兼容。
4. **`core/venire_state_core/tests/detail_translation.rs`**（`+24`）
   - 追加 `index_translate_enable_thinking_is_forwarded_and_invalidates_cache` 单测，验证 `enableThinking: true` 透传至 `providers[0]["enableThinking"]`，以及切换为 `false` 后会失效缓存并重新下发请求。

## 2. 实际核查结论（修正旧审计误差）

- 此前 `20270101-r243f_hel-verify-nsh57-translation-audit.md` 记录「`venire-ui/src` 中 `translation.capabilities` / `translation.credentials.set` 引用为 0」，本轮核查确认**生产宿主接线已在 `nsh/workbench/src/` 完成**：
  - `nsh/workbench/src/detailTranslationTransport.ts` 已完整实现 `readCapabilities`、`saveTranslationCredential`、`sendDetailTranslation`（对接 `translation.capabilities`、`translation.credentials.set`、`translation.apple`、`translation.translate`）。
  - `nsh/workbench/src/detailTranslation.ts` 已完成序列化写入、`FreyaSharedStore` 失败回滚、跨阶段续传票据管理与 `dictionary` RPC 调度。
- 安全边界保持完整：`ptilo_detail_translation_credentials.tsx`、`DetailTranslationMenu.tsx` 均只在内存信号中持有密钥并立即清空，凭据不进 `ptiloExtensions.detailTranslation` JSON 或日志。

## 3. 执行命令、退出码与实测结果

| 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :--- |
| `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/dev/disk3s5` 可用 `19Gi`（96%） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine `running (pid 69143)`，IPC `listening on 127.0.0.1:27654`，Auth `signed in` |
| `nsh test --target macos --offline .../r237q_hel_nsh57_translation/Nsh57TranslationLoop.test.ts` | `0` | **6/6 passed, 0 failed (355ms)** |
| `bun test src/detailTranslationTransport.test.ts src/cardTranslation.test.ts`（cwd `nsh/workbench`） | `1` | `detailTranslationTransport.test.ts` **13/13 passed（164 expect()）**（含新加字典 key 对齐校验）；`cardTranslation.test.ts` 因依赖 `nsh/test` 在 Bun 下报 `Cannot find module 'nsh/test'` |
| `git diff --stat ...` | `0` | `4 files changed, 82 insertions(+), 8 deletions(-)` |
| `zeron tool call run_command --stdin`（跑全部 Rust 单测 / Bun） | `1` | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| `paseo --host 127.0.0.1:6767 workspace create ...` | `126` / `0` (stderr) | `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |
| `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test detail_translation` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（且 `ls /Users/glow/.rustup/toolchains/` 返回 `Operation not permitted`） |
| `nsh test --target macos --offline .../translation_theme_and_credentials.test.tsx`（cwd `nsh/packages/venire-ui`） | `1` | `no app around it (an App.tsx or nsh.json)` |

## 4. 基线截图与四联图状态

- 已确认存在 Flutter 原版基线：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-aiTranslate.png`（`363992` bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-aiTranslate.png`（`154663` bytes）
- 现有隔离 harness 目录 `nsh/migration/screenshots/r237q_hel_nsh57_translation/compare/` 为空（0 文件）。
- 本轮因沙箱内 `zeron run_command`（缺 `ZERON_RUN_FILE`）与 `paseo`（`Operation not permitted`）均被拦截，**未产出新 NSH 截图与 `compare_parity.py` 四联图，无 `MAE` / `Match(<=12)` 数值，严禁标记 `VERIFIED`**。

## 5. 宿主侧一键补跑命令（解除沙箱后即可收尾）

```bash
cd /Users/glow/Base/Code/Freya/Venire
export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target

# 1. Rust Core / Native 全量翻译单测
cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test detail_translation
cargo test --offline --manifest-path core/venire_translation_core/Cargo.toml
cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --test detail_translation
cargo test --offline --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml --lib translation::tests

# 2. GUI 截图采样与四联图对比
cd nsh/migration/screenshots/r237q_hel_nsh57_translation
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TranslationParity.test.tsx
cd /Users/glow/Base/Code/Freya/Venire
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-aiTranslate.png \
  nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh/nsh57_settings_desktop.png \
  nsh/migration/screenshots/r237q_hel_nsh57_translation/compare/desktop_settings.png \
  "NSH-57 Settings Desktop"
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-aiTranslate.png \
  nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh/nsh57_settings_mobile.png \
  nsh/migration/screenshots/r237q_hel_nsh57_translation/compare/mobile_settings.png \
  "NSH-57 Settings Mobile"
```
