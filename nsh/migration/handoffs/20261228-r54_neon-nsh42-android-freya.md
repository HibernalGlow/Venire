# V28-NEON-NSH42-ANDROID-FREYA-R54 Handoff (`NSH-42`)

- **Task**: `V28-NEON-NSH42-ANDROID-FREYA-R54`
- **Backlog Card**: `NSH-42` (`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`)
- **Date**: 2026-12-28
- **Status**: `IMPLEMENTED_AND_HOST_TESTED`（宿主机 Rust + NSH 35/35 全绿、桌面/移动端无头截图已采集；Android 真机实测与 Flutter Android 弹窗基线四联图仍为阻塞项，**未标记 `VERIFIED`**）

## 1. 本轮交付源码清单（均符合 `<=1000` 行，未触碰 `App.tsx` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `vendor/` / `flutter/`）

| 文件 | 变更内容 |
| --- | --- |
| `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` | 将 Android 路径计划缓存由 `OnceLock` 升级为 `RwLock<Option<AndroidFreyaEnvPlan>>`（同时保留 `ANDROID_PROCESS_ENV_APPLIED: OnceLock<()>` 保证 Android 进程级 `std::env::set_var` 线程安全单次写入）；新增 `storage_mode`（`"private_sandbox"` \| `"shared_authorized"`）与 `PtiloBackend::android_path_status() -> String`；新增单测 `android_path_plan_upgrades_from_private_to_shared_and_reverts_cleanly`，覆盖未授权默认落私有 `filesDir`、授权后升级 `platformOverrideRoot` 与取消授权安全回退。 |
| `nsh/workbench/src/ptiloBackendAuth.ts` | 新增 `AndroidStorageMode` 类型；扩展 `AndroidPathInitResult`（`initialized` / `storageMode` / `xdgConfigHome` / `xdgDataHome`）；新增 `getAndroidBackendPathStatus()` 与 `bootstrapAndroidFreyaPaths(options)` 统一封装 Android `filesDir` / `FREYA_HOME` 注入。 |
| `nsh/workbench/src/freyaAuthMigration.ts` | 新增 QuickJS 安全的纯 JS UTF-8 `encodeFreyaAuthBase64(text)` 与 `exportFreyaAuthBundleBase64(input)`，与 `decodeFreyaAuthBase64` / `parseAndValidateFreyaAuthBundleBase64` 形成对称双向闭环。 |
| `nsh/workbench/src/app/main.tsx` | 将 `Tree__FreyaAndroidPermissionPromptState__checkPermission` 对齐 Flutter `_FreyaAndroidPermissionPrompt`（`vendor/ptilo/flutter/lib/main.dart:262-313`）：`FOLDER_OPEN` 图标、标题 `"需要「所有文件访问权限」"`、`freyaRoot` / `filesDir` 展示、`onOpenMigration` / `onDismiss` / `onCancel` 回调与 `暂不授予` / `授予权限` 按钮。 |
| `nsh/packages/venire-ui/src/components/settings/FreyaAndroidAuthGuideDialog.tsx` | 新增三标签安全合规引导弹窗（`目录授权` / `导入凭证包` / `导出凭证包`），复用 `nsh-m3@0.3.3`（`Card`, `Button`, `Chip`, `Divider`, `Icon`, `TextField`）与 `useVenireExpressiveTheme()` 动态语义色（0 硬编码色值、0 内联 `<svg>`），默认落私有 `filesDir`、不绕过 Android 沙盒，导入/导出预览仅展示脱敏掩码（零明文 token/cookie）。 |
| `nsh/workbench/FreyaAndroidAuthGuideShowcase.tsx` | 新增独立可挂载 Showcase（含 `mount()` 与 `safeArea()` 适配），覆盖桌面端与移动端 `PtiloSettingsMobileAuthCard` + `FreyaAndroidAuthGuideDialog` + `main.tsx` 权限弹窗切换。 |
| `nsh/workbench/FreyaAndroidAuthGuide.test.tsx` | 新增端到端单元测试与无头 UI/截图回归测试：覆盖 `bootstrapAndroidFreyaPaths` 私有默认与授权升级、Base64/JSON 往返与零明文泄露、损坏 Base64 中文报错、桌面端与移动端无头渲染交互与独立目录截图采集。 |

## 2. 本机自主验证结果（经 Zeron CLI `glow-air` 执行）

1. **Zeron 状态检查**
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`（`Engine: running`, `IPC: listening on 127.0.0.1:27654`）

2. **Rust 原生桥接单元测试（外接 SSD target 隔离）**
   - 命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-ptilo-native && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target-r54 COPYFILE_DISABLE=1 cargo test --offline`
   - 退出码：`0`
   - 结果：**5 passed, 0 failed**（含 `loads_original_rust_backend_and_pings` 与 `android_path_plan_upgrades_from_private_to_shared_and_reverts_cleanly`）

3. **NSH 类型检查（过滤 R54 全部修改/新增文件）**
   - 命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && (/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline 2>&1 || true) | grep -E 'FreyaAndroidAuthGuide|ptiloBackendAuth|freyaAuthMigration|src/app/main\.tsx' || echo 'ZERO_R54_TS_ERRORS'`
   - 退出码：`0`
   - 结果：`ZERO_R54_TS_ERRORS`（说明：仓库内 `quick_review/*.tsx`、`PtiloQuickReviewShellPage.tsx`、`src/AppWorkspacePages.tsx` 存在并行组的既有 TS 报错，本轮未触碰）

4. **NSH 单元测试 + 无头桌面/移动端 UI 交互测试**
   - 命令：`cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless BackendAuthState.test.tsx FreyaAuthMigration.test.tsx FreyaAndroidAuthGuide.test.tsx Nsh42SafeArea.test.tsx PredictiveBackShowcase.test.tsx`
   - 退出码：`0`
   - 结果：**30 tests: 30 passed, 0 failed (17.3s)**

## 3. 独立截图产物与视觉自检

输出目录（独立隔离，未覆盖并行组）：`nsh/migration/screenshots/r54_neon_nsh42_android_freya/`

- `nsh_desktop_permission_dark.png` (109 KB, 1200×800)
- `nsh_desktop_main_prompt_dark.png` (92 KB, 1200×800)
- `nsh_mobile_permission_dark.png` (89 KB, 390×844, `safeArea={top:47, bottom:34}`)
- `nsh_mobile_import_dark.png` (94 KB, 390×844)
- `nsh_mobile_export_dark.png` (90 KB, 390×844)

**目视检查结论**：
- 桌面端与移动端 Expressive Dark 语义层级、圆角卡片、图标徽章、按钮层级、中文文案与脱敏掩码显示正常，零明文 token/cookie 泄露。
- 细微优化点：390px 窄屏下导入脱敏摘要单行 `flex-row` 右侧多掩码串联略微截断（`Token px***66 (len:35) · Refresh...`），后续可改为纵向两行排布。

## 4. 阻塞项与未标 `VERIFIED` 说明

1. **无 Flutter Android 启动权限弹窗基线 PNG**：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 为 macOS 实机采集，不含 Android 专属的 `_FreyaAndroidPermissionPrompt` 弹窗原图，因此本轮未运行 `compare_parity.py` 生成四联图（不伪造 MAE / Match(<=12) 指标，不标 `VERIFIED`）。
2. **Android 真机/模拟器闭环**：尚待在 Android 宿主入口（`App.tsx` / Android `Activity` 胶水层）将 `context.filesDir` 传入 `bootstrapAndroidFreyaPaths()`，并在真机验证 `MANAGE_EXTERNAL_STORAGE` 授权回调与 SAF 文件选择器读写。
3. **`nsh/packages/venire-ui/src/index.ts` 共享热点**：按规则未修改共享出口文件，待协调者统一合入 `FreyaAndroidAuthGuideDialog` 导出。
