# V29-R213E-HEL-NSH57-TRANSLATION 交接回执

- **任务卡**: `NSH-57`（`backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`）
- **依赖**: `NSH-48`（当前状态仍为 `To Do`）
- **状态**: 部分完成（**未标记 `VERIFIED`**，原因见下方验证证据与阻塞项）
- **Git**: 未执行 `git add` 或提交；未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`、`App.tsx`

## 1. 现状盘点与本轮新增闭环

### 1.1 AC #1：`detail/translation/` `.gen.tsx` 清零核查
- `find_by_name *.gen.tsx` 在 `nsh/packages/venire-ui/src/components/detail/translation/` 返回 **0 个匹配**。
- 既有 6 个真实 `.tsx` 组件均已在位且均 `<= 1000` 行：
  - `ptilo_content_translation.tsx`（119 行）
  - `ptilo_detail_translation_action.tsx`（299 行）
  - `ptilo_detail_translation_credentials.tsx`（148 行）
  - `ptilo_detail_translation_scope.tsx`（133 行）
  - `ptilo_detail_translation_settings.tsx`（386 行）
  - `ptilo_translation_route_editor.tsx`（295 行）
- 既有契约/传输模块与单测：
  - `venire_translation_parity.ts`（568 行）
  - `translation_theme_and_credentials.test.tsx`（133 行）

### 1.2 AC #2：补齐翻译偏好/路由/缓存/重试与凭据安全状态模块
新增 `nsh/packages/venire-ui/src/components/detail/translation/venire_translation_state.ts`（583 行），1:1 对齐 Flutter `ptilo_detail_translation_preferences.dart`、`ptilo_translation_routes.dart`、`ptilo_detail_translation_cache.dart`：
- **Schema 对齐 (`~/.freya/` 兼容)**: 复用键名 `ptiloExtensions.detailTranslation`，完整支持 `automatic`、`display`、`routes`（含空数组禁用单字段）、`preferredEngines`、`engine`、`model`、`fallbacks`、`parallel`、`concurrency`、`segmentChars`、`localUrl`、`localModel`。
- **路由优先级与等待屏障**: `lookupTranslationSource()` 严格遵循 `dictionary -> official -> engine`（tag 默认）及 `engine -> official`（其余字段默认），前置候选 `pending` 时等待，跳过空白或与原文相同的译文。
- **LRU 缓存与按需重试状态机**: `BoundedLruMap` + `TranslationSessionCache.resolveBatch()`，仅请求未缓存文本，失败项独立记录且保留已成功缓存，支持 `retryFailed: true` 精确重试。
- **凭据安全**: `decodeTranslationPreferences()` / `serializeTranslationPreferences()` 采用白名单字段，显式丢弃误混入的 `apiKey`、`secret`、`appId`、`key`、`token`、`password`；`hasEmbeddedCredentialInUrl()` 拦截 URL 内嵌 `user:pass@` 与 `api_key` / `access_token` / `token` / `secret` / `password` 查询参数。

新增可独立执行的 workbench 单元测试：
- `nsh/workbench/Nsh57TranslationLoop.test.ts`（343 行），覆盖 schema 往返、凭据清洗与 URL 拦截、路由优先级、显示模式与单字段引擎覆盖、LRU 批量缓存与失败重试、`RustTextTranslator` wire payload 及错误格式化。

## 2. 实际执行命令与退出码

| 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :--- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 695`), Auth signed in (`synced`), IPC `not listening on 127.0.0.1:27654` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo .../nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo .../nsh check --offline` (cwd `nsh/workbench`) | `0`（注：日志含失败） | `venire-novel-nshm` (1.6s)、`venire-ptilo-native` (1.2s)、`venire-quill-native` (5m 10s) 通过；`venire-reader` 因离线模式无法更新 `Wulfperl.git` 依赖 `local-adjust-core` 报错（与本卡无关） |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo .../nsh test --offline --target macos .../Nsh57TranslationLoop.test.ts` | `9`（超时终止） | 长时间编译/等待无输出，手动终止 |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --offline` (cwd `core/venire_translation_core`) | `0`（注：日志含失败） | `failed to download aws-lc-rs v1.19.0`（离线缓存缺失） |
| `/opt/homebrew/bin/bun -e '...'`（直接导入 `venire_translation_parity.ts` 与 `venire_translation_state.ts` 执行 6 组运行时断言） | `0` | `PASS: 6/6 NSH-57 runtime assertions succeeded` |
| `grep -rnE "console\.|localStorage|sessionStorage|indexedDB|writeFile|appendFile|fs\." detail/translation/` | `0` | 除 `prefs.` 误匹配正则 `fs.` 及测试文件中禁止列表字面量外，业务源码 **0 命中** |

## 3. 未完成项与剩余风险

1. **`nsh check --offline` 全量零报错门禁未完全绿灯**: 阻塞于无关扩展 `venire-reader` 的离线 git 依赖 `local-adjust-core`（`Wulfperl.git`）；需要联网或补齐离线缓存后复跑。
2. **`nsh test --offline --target macos` 实跑待补**: `Nsh57TranslationLoop.test.ts` 在当前会话因 Rust 扩展重编耗时过长被终止；`translation_theme_and_credentials.test.tsx` 因位于 `nsh/packages/venire-ui/` 无 `nsh.json` 无法直接作为 standalone test 目标运行。
3. **UI 四联图 (`compare_parity.py`) 未采集**: 本轮无 Flutter 与 NSH 翻译弹窗/路由编辑器的同尺寸同主题截图与 `MAE` / `Match(<=12)` 数值，故不标 `VERIFIED`。
4. **Rust 后端直连与宿主 `nshm` 绑定**: `venire_translation_core` 在 `--offline` 下缺少 `aws-lc-rs v1.19.0`；`NSH-48` 依赖仍为 `To Do`，`detail/translation/` 尚未在 `App.tsx` 主流程中挂载真实宿主 RPC 通道。
5. **Zeron MCP IPC**: `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，因此本轮改由本地 `client:run_command` 在 `glow-air` 上直接执行验证。

## 4. 新增文件清单

- `nsh/packages/venire-ui/src/components/detail/translation/venire_translation_state.ts`
- `nsh/workbench/Nsh57TranslationLoop.test.ts`
- `nsh/migration/handoffs/20261230-r213e_hel-nsh57-translation.md`
