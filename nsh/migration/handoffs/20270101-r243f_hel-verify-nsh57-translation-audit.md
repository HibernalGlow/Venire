# V29-R243F-HEL-VERIFY-NSH57 只读静态盘点报告

- **唯一标记**: `V29-R243F-HEL-VERIFY-NSH57`
- **任务卡**: `NSH-57`（`backlog/tasks/nsh-57 - 翻译功能完整闭环复原-路由编辑器-凭据安全与后端直连.md`）
- **状态**: `To Do`（优先级 `medium`，标签 `nsh`, `translation`, `security`, `parity`, `p1`；依赖 `NSH-48` 仍为 `To Do`）
- **本轮性质**: **纯只读静态盘点**；未修改任何源码、未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。
- **磁盘实测（`df -h /Users/glow/Base/Code/Freya/Venire`）**: `/dev/disk3s5` 总 `460Gi`、已用 `427Gi`、可用 **`4.8Gi`（99% 已用，< 5Gi）**。严格遵守指令：**未执行任何 Cargo / `nsh` 构建、测试或截图采样**；本轮不标 `VERIFIED`。

## 1. 关键发现：相对旧交接（r234 / r237q）的重大现状差异

此前 `20261231-r234_hel-nsh57-translation.md` 与 `20261231-r237q_hel-nsh57-translation.md` 均记录 `venire-state-nshm` / `venire-ptilo-native` 翻译 RPC 命中为 0。**经本轮逐文件核查，该结论已过期**：

1. **Rust Core（Crux 详情翻译切片）已落地**（文件修改时间 `2027-01-02`）：
   - `core/venire_state_core/src/domain/detail_panel/translation.rs`：实现字段路由解析 `routes()`（默认 `tag`: `dictionary → official → engine`，其他: `engine → official`）、跨站点词典查询归一化 `dictionary_query()`、去重分批（`MAX_PLAN_FIELDS = 256`）与结果合并。
   - `core/venire_state_core/src/domain/detail_panel/translation/session.rs`：实现跨票据 `Session` 续传与 `384 KiB` 上限缓存，支持 `originalOnly` / `translatedOnly` / `translatedAbove` / `translatedBelow`、单作品临时引擎覆盖 `Choice`（不污染全局设置）。
   - `core/venire_state_core/src/domain/detail_panel/translation/phases.rs`：实现以 `apple` 为排序边界的多阶段调度（`Phase::build`），未完成字段不提前越过 Apple 阶段。
   - `core/venire_state_core/tests/detail_translation.rs` 与 `nsh/workbench/ext/venire-state-nshm/tests/detail_translation.rs` 已有端到端 facade 测试用例（含 `dictionary → plan → partial → retry` 与 `apple` 失败回退 `baidu` + `useStoredCredentials: true`）。
2. **macOS 原生平台桥与 Keychain 凭据安全已落地**：
   - `nsh/workbench/ext/venire-ptilo-native/src/translation.rs`：已实现 `translation.capabilities`、`translation.credentials.set`、`translation.apple`、`translation.translate`（拦截 `useStoredCredentials: true` 并仅在 worker 线程注入闭合 provider 对象，经 `filtered_reply()` 过滤多余字段与自由错误文本）。
   - `nsh/workbench/ext/venire-ptilo-native/src/translation/macos.rs` + `Platform.swift`：已接入 macOS Data Protection Keychain（`kSecUseDataProtectionKeychain: true`、`kSecAttrAccessibleWhenUnlockedThisDeviceOnly`、`LAContext.interactionNotAllowed = true`、`kSecAttrSynchronizable: false`）与 macOS 26+ `TranslationSession`（60 秒超时、`notInstalled` 自动等待 300ms 重试一次）。
3. **AC #1（`.gen.tsx` 清零）已静态满足**：
   - `nsh/packages/venire-ui/src/components/detail/translation/` 目录下共 9 个文件（6 个 `.tsx` + 2 个 `.ts` + 1 个 `.test.tsx`），**无任何 `.gen.tsx` 文件**。

## 2. 四维对照盘点（Flutter 原版 / OpenSpec vs NSH 现状 vs Rust Core / nshm 下沉边界）

| 维度 | Flutter 原版 / 最新 OpenSpec 要求 | NSH / Rust 现状与源码依据 | 下沉边界判定与缺口 |
| :--- | :--- | :--- | :--- |
| **路由编辑器与菜单 UI** | OpenSpec `ptilo-feed-content/spec.md`：标题/作者/标签/正文四类独立来源顺序、首选引擎与回退、连线舞台与详情页打开同一编辑器 | 存在**两套并行 UI**：(1) 新版 `DetailTranslationMenu.tsx`（已接入 `VenireDetailIdentityActionCard.tsx:488`）；(2) 旧版 `detail/translation/ptilo_translation_route_editor.tsx`（仅被 `ptilo_detail_translation_settings.tsx:208` 引用） | **缺口 / 冲突**：`ptilo_settings_ai_translate_live_stage.tsx` 仍使用局部 `signal()` 假状态（`mirror`/`hideAi`/`displayMode`），未复用同一路由编辑器，也未读写 `~/.freya/` 或 Rust Core |
| **业务状态机与缓存** | 铁律：合并/过滤/排序/缓存/重试/状态机一律下沉纯 Rust Crux，TSX 仅绘制 | Rust 已有 `detail_panel/translation{.rs,/session.rs,/phases.rs}`；但 TSX 仍保留 `venire_translation_state.ts`（含 `TranslationSessionCache`、`BoundedLruMap`、`lookupTranslationSource`、`formatTranslationDisplay`）与 `venire_translation_parity.ts` | **架构缺口**：需收敛并退役 TSX 侧平行业务状态机，统一走 `StateFacade::detail_panel` 切片；`translation_theme_and_credentials.test.tsx` 的源码扫描约束保留 |
| **凭据安全存储** | API Key / App ID 仅走安全存储或单次 RPC，严禁明文落盘/日志 | Rust `venire-ptilo-native/src/translation/Platform.swift` 已用 macOS Data Protection Keychain；`DetailTranslationMenu.tsx` 内置 `CloudCredentials`（提交后立即 `secret.set("")`）；旧版 `PtiloCloudCredentialsDialog` 仅在测试中被引用 | **缺口**：`nsh/packages/venire-ui/src/` 中 `translation.capabilities` 与 `translation.credentials.set` 引用均为 **0**；非 macOS（Android/Linux/Windows）在 `translation.rs:146-162` 均返回 `StoreUnavailable` |
| **后端直连与 Provider** | `venire_translation_core` 支持 `Google`、`Baidu`、`IndexTranslate`（2B/9B/35B-A3B）、`Microsoft`、`LocalModel`、`Gguf` | `core/venire_translation_core/src/{lib,cloud,plan,gguf}.rs` 实现完整；`venire-ptilo-native` 通过 `dispatch_blocking_raw` 转发；`nsh/workbench/ext/` 对 `venire_translation_core` 直接依赖 grep 为 **0** | **缺口**：(1) `DetailTranslationMenu.tsx` 未提供 `enableThinking` 开关（后端 `translation.rs:58` 已支持）；(2) `gguf` 尚未接入 `detail_panel/translation.rs` 的 `provider()` 与 `phases.rs` 枚举 |
| **列表与详情共享偏好** | OpenSpec 要求瀑布流、信息流与详情共用 `ptiloExtensions.detailTranslation` 显示方式与翻译配置 | `core/venire_state_core/src/domain/detail_panel/translation.rs` 仅服务详情切片；`detail_translation.ts` 仅定义 `DetailTranslation` 接口 | **缺口**：需要确认/补齐列表（瀑布流/信息流）与设置舞台共用的 Rust 配置投影与 `dispatchJson` 接线 |

## 3. 现有基线截图核对（未执行新采样）

- 已确认存在 Flutter 原版基线：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-aiTranslate.png`（`1920×1209`，`363992` bytes）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-aiTranslate.png`（`585×1209`，`154663` bytes）
- NSH 同尺寸截图与 `compare_parity.py` 四联图：**本轮因磁盘 `4.8Gi < 5Gi` 禁令未采样**，无 `MAE` / `Match(<=12)` 数值，故**不标记 `VERIFIED`**。

## 4. 可派发任务清单（按优先级与并发安全拆分）

1. **[P1 · 接线核验] `NSH-57-WIRE-RPC`（宿主层 `PtiloBackend.dispatchJson` 直连）**
   - 范围：在 app/workbench 适配层把 `DetailTranslation`（`detail_translation.ts`）接入 `venire-ptilo-native` 已有的 `translation.capabilities`、`translation.credentials.set`、`translation.apple`、`translation.translate`，并在非 macOS 分支保持清晰降级文案。
   - 依据：`nsh/workbench/ext/venire-ptilo-native/src/translation.rs`、`nsh/packages/venire-ui/src/components/detail/detail_translation.ts`。
2. **[P1 · 规范收敛] `NSH-57-STAGE-EDITOR`（翻译与 AI 设置舞台复用统一路由编辑器）**
   - 范围：重构 `nsh/packages/venire-ui/src/components/settings/ptilo_settings_ai_translate_live_stage.tsx`，去掉局部 mock `signal()`，改为读取 Rust 持久化翻译配置，并支持直接打开与详情页相同的路由编辑器；同时决定旧版 `detail/translation/ptilo_detail_translation_settings.tsx` 与 `PtiloCloudCredentialsDialog` 是复用合并还是归档。
   - 依据：`backlog/archive/openspec-changes/add-ptilo-feed-translation-and-follow/specs/ptilo-feed-content/spec.md`、`DetailTranslationMenu.tsx`。
3. **[P2 · 架构下沉] `NSH-57-DROP-TSX-STATE`（退役 TSX 平行业务状态机）**
   - 范围：迁移或移除 `nsh/packages/venire-ui/src/components/detail/translation/venire_translation_state.ts` 中的 `TranslationSessionCache` / `BoundedLruMap` / `lookupTranslationSource` 等业务状态逻辑，统一以 `core/venire_state_core/src/domain/detail_panel/translation{.rs,/session.rs,/phases.rs}` 为唯一真相源。
4. **[P2 · Provider 补齐] `NSH-57-THINKING-AND-GGUF`**
   - 范围：在 `DetailTranslationMenu.tsx` 暴露 `enableThinking` 开关；在 `core/venire_state_core/src/domain/detail_panel/translation.rs`、`phases.rs` 与 `venire-ptilo-native` 按需接入 `Provider::Gguf`（依赖 `NSH-48` 宿主注入模型目录）。
5. **[P2 · 跨平台安全存储] `NSH-57-ANDROID-KEYSTORE`**
   - 范围：在 `venire-ptilo-native/src/translation.rs` 的 `#[cfg(not(target_os = "macos"))]` 分支补齐 Android Keystore / Linux Secret Service / Windows Credential Manager，避免非 macOS 端恒返 `TRANSLATION_STORAGE_UNAVAILABLE`。
6. **[待磁盘释放后执行] 实跑验证与四联图**
   - 释放磁盘至 `>= 10Gi` 后，使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 复跑：
     - `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test detail_translation`
     - `cargo test --offline --manifest-path core/venire_translation_core/Cargo.toml`
     - `cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --test detail_translation`
     - `nsh test --target macos --offline` 页面级 harness（对齐 `settings-aiTranslate.png` `1920×1209` / `585×1209`）+ `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`。
