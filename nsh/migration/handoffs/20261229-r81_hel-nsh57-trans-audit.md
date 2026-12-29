---
id: 20261229-r81_hel-nsh57-trans-audit
from: helium-auditor
to: coordinator
task: NSH-57
type: handoff
status: open
created: 2026-12-29 07:17
---

# R81 只读审计：`NSH-57` 翻译功能剩余缺口与最小执行切片

- **任务标识**：`V29-R81-HEL-NSH57-TRANS-AUDIT`（Helium / `--neon-limited` / 只读核查，零源码改动、零 `git commit`、未写 `done_queue.jsonl`）
- **目标任务卡**：`backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`（依赖 `NSH-48`，状态 `To Do`）
- **当前判定**：`PARTIAL / NOT VERIFIED`（`.gen.tsx` 已清零；基础凭据掩码与零明文日志静态通过；但**路由编辑器参数/弹窗入口、UI 端点 loopback 校验、Crux/`nshm` 后端直连、导出收口**均未闭环，且 `~/.nsh/bin/nsh` 被沙箱拦截待宿主复跑）

## 1. 自主验证命令与退出码

| 命令 | 退出码 | 结果摘要 |
|---|---:|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Auth: signed in`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| `ls -la /Users/glow/.nsh/bin/ 2>&1; /Users/glow/.nsh/bin/nsh --version 2>&1; wc -l nsh/workbench/App.tsx` | `0`（子命令拦截） | `/Users/glow/.nsh/bin/` 与 `nsh --version` 均报 `Operation not permitted`（待宿主复跑 `nsh check --offline` 与 `nsh test`）；`nsh/workbench/App.tsx` 为 `437` 行（符合 `<= 600` 行目标与 `<= 1000` 行红线） |
| `git status --short nsh/packages/venire-ui/src/components/detail/translation core/venire_translation_core core/venire_state_core` | `0` | 翻译目录与 `core/venire_translation_core` 干净（无未提交修改；`core/venire_state_core` 存在其他任务改动 `library_guard.rs` 等，本次未触碰） |

## 2. 三大主题剩余缺口盘点（基于本轮直读源码）

### 2.1 路由编辑器与设置对话框
核查文件：`nsh/packages/venire-ui/src/components/detail/translation/ptilo_translation_route_editor.tsx`、`ptilo_detail_translation_settings.tsx`

- **死 prop / 未渲染策略**：`PtiloTranslationRouteEditorProps.activePolicy` 已声明但组件内未渲染、未参与逻辑。
- **与 Rust `TranslationPlan` 契约脱节**：UI 目前仅支持 `availableEngines`、`routeOrder` 启停、上/下移、移除与重置；对照 `core/venire_translation_core/src/plan.rs` 仍缺少以下配置项与校验边界：
  - `concurrency`（`1..=8`）
  - `segmentChars`（`0` 或 `64..=2000`）
  - `parallelProviders`（轮询主引擎集合）
  - 引擎专属参数：`IndexTranslate`（`model` / `enableThinking`）、`Gguf`（`modelId`）
- **缺少凭据与本地模型入口**：`PtiloTranslationSettingsDialog` 内没有任何按钮或回调打开 `PtiloCloudCredentialsDialog`（Baidu/Microsoft）或 `PtiloLocalModelDialog`（LocalModel）。
- **迁移遗留包装函数**：`Tree_PtiloTranslationPriorityList_build`、`Tree__RouteEditorState_build_action`、`Tree__RouteEditorState_build`、`Tree__TranslationSettingsDialogState_*`、`Tree__CloudCredentialsDialogState_build`、`Tree__LocalModelDialogState_build` 等历史 `Tree_*` 包装仍保留在导出中，可在收口时核查去留。
- **文案未接 `nsh-i18n`**：组件内中文文案均为硬编码字面量，尚未接入 `nsh-i18n`。
- **交互测试空白**：`translation_theme_and_credentials.test.tsx` 仅覆盖导出与安全/主题静态检查，缺少路由增删、上下移、重置与边界禁用状态（首项上移/末项下移）的行为测试。

### 2.2 凭据安全与端点校验
核查文件：`ptilo_detail_translation_credentials.tsx`、`ptilo_detail_translation_action.tsx`、`core/venire_translation_core/src/lib.rs`

- **已达标基线**：
  - `PtiloCloudCredentialsDialog` 使用 `secureTextEntry`、不接受 `initialSecret`/`initialKey`/`defaultSecret` props、提交与取消前均先调用 `clearEphemeralState()` 清空 `account`/`secret`/`errorText`。
  - `detail/translation/` 源码无明文日志、无 `localStorage`/`sessionStorage`/`writeFile`/`JSON.stringify`/`fetch`。
  - Rust `core/venire_translation_core/src/cloud.rs` 使用 `Secret`（`Debug` 输出 `[redacted]`）与 `set_sensitive(true)` 请求头。
- **剩余缺口**：
  1. **UI 与 Rust `local_endpoint()` 校验不一致**：
     - Rust `lib.rs::local_endpoint()` 严格要求：仅允许 `http` / `https`、无 username（即使不带 password）、无 password、无 query、无 fragment，且 host **必须是 loopback**（`localhost` 重写为 `127.0.0.1` 或 `IpAddr::is_loopback()`）。
     - TSX `PtiloLocalModelDialog.hasEmbeddedCredential()` 目前**漏拦**了：① 非 loopback 远程地址；② 仅含 username 无冒号密码的 URL（`user@host` 形式）；③ 任意非白名单 query / fragment。
  2. **安全存储通道未定义**：`PtiloCloudCredentialsDialog.onSubmit` 尚未对接 Keychain/Keyring 或单次 `nshm` RPC 写入接口，存在后续接线时被误传入普通设置 JSON 的风险。

### 2.3 后端直连、状态机与导出收口
核查文件：`core/venire_state_core/`、`nsh/workbench/ext/`、`nsh/packages/venire-ui/src/components/detail/index.ts`、`PtiloImageDetailPage.tsx`、`detail/PtiloDetailTranslateAction.tsx`

- **Crux 状态层零接入**：搜索 `core/venire_state_core` 命中 `translat` 为 **0**；`nsh/workbench/ext/` 现有 `venire-bubbles-nshm`、`venire-state-nshm`、`venire-novel-nshm`，尚无翻译域 `nshm` 桥接或 `venire-state-nshm` 翻译 facade。
- **Rust 核心能力缺口**（沿用 r63 结论，本轮未改代码）：`core/venire_translation_core` 是无状态执行器——**无**内存/磁盘翻译缓存，也**无**针对 `Error::Transport` / `Error::Http(5xx)` 的有界退避重试（仅做失败降级切换下一个 provider）。
- **组件导出与页面接线断裂**：
  - `detail/index.ts` 仅导出旧版 `detail/PtiloDetailTranslateAction.tsx`，**未导出** `detail/translation/` 下的任何组件。
  - `PtiloImageDetailPage.tsx` 搜索 `translation` 为 **0**，详情页未接入翻译触发与译文展示。
- **双份 `PtiloDetailTranslateAction` 并存且契约不一致**：
  - `detail/PtiloDetailTranslateAction.tsx`（已导出）：使用函数型信号 props（`active?: () => boolean`、`busy?: () => boolean`、`failed?: () => boolean`、`isDark: () => boolean`），支持 `failed` 重试态。
  - `detail/translation/ptilo_detail_translation_action.tsx`（未导出）：使用普通布尔 props（`active?: boolean`、`busy?: boolean`），无 `failed` 重试态，并同文件捆绑了 `PtiloLocalModelDialog`。

## 3. 最小执行切片建议（按依赖顺序，供 `coordinator` 派单）

| 切片 | 范围与改动边界（不碰热点 `theme.json` / `index.ts` / `ledger/`，除非由总控合入） | 验收标准 |
|---|---|---|
| **Slice 1：收口 `PtiloLocalModelDialog` 校验 + 补齐路由/设置入口（纯 TSX，低风险）** | ① 在 `detail/translation/ptilo_detail_translation_action.tsx` 将 `hasEmbeddedCredential` 对齐 Rust `local_endpoint()`（补拦非 loopback host、纯 `user@`、任意 query/fragment）；② 在 `ptilo_translation_route_editor.tsx` 消费或移除死 prop `activePolicy`；③ 在 `ptilo_detail_translation_settings.tsx` 增加云端凭据 / 本地模型配置入口回调；④ 在 `translation_theme_and_credentials.test.tsx` 补充上述边界单测与路由增删/上下移/重置断言。 | 宿主运行 `nsh test` 与 `nsh check --offline` 全绿；零明文日志/存储回归。 |
| **Slice 2：统一 `PtiloDetailTranslateAction` 单一真源 + 导出申请（总控协调）** | 以已导出的 `detail/PtiloDetailTranslateAction.tsx`（含 `failed` 重试态）为基准统一签名，将 `PtiloLocalModelDialog` 独立保留或导出，并向 `coordinator` 提交 `shared-file-request` 补齐 `detail/index.ts` 导出。 | 消除同名双份实现，`detail/translation/` 组件可经 `@venire/ui` 合法引用。 |
| **Slice 3：Rust 核心最小补齐（缓存 + 退避重试）** | 在 `core/venire_translation_core`（保持零 NSH 依赖）为 `TranslationPlan` 补齐有界退避重试（仅 `Transport` / `5xx`），并在 `core/venire_state_core`（Crux）定义翻译 `Event → Model → Effect → ViewModel`、去重/TTL 缓存键（`provider + source + target + text`）与**单次安全凭据写入 Effect 契约**（严禁入普通设置 JSON）。 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_translation_core/Cargo.toml` 与 `core/venire_state_core` 单测通过。 |
| **Slice 4：`nshm` 直连与详情页接入 + 视觉核验** | 通过 `venire-state-nshm` 暴露翻译 facade（无新增 `*.gen.ts`），接入 `PtiloImageDetailPage.tsx`（标题/简介/标签/评论切换与失败重试），并补采桌面/移动端四联对比图（`compare_parity.py`，`Match(<=12px) >= 95%`）后更新任务卡与账本。 | 实测 `nsh check --offline`、单测、后端单测与四联图门禁全过后再标 `VERIFIED`。 |

## 4. 待宿主补跑命令

```bash
/Users/glow/.nsh/bin/nsh --version
nsh test nsh/packages/venire-ui/src/components/detail/translation/translation_theme_and_credentials.test.tsx
nsh check --offline
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_translation_core/Cargo.toml
```

## 5. 约束遵守确认

- 未修改任何源码文件、`vendor/`、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- 未执行 `git commit`。
- 未写入 `done_queue.jsonl`。
