---
id: NSH-42
title: 移动端适配：隐藏 Skwir Tab、打通 Android Freya 登录态与数据目录、接入 Predictive Back 与 Safe Area
status: In Progress
assignee: []
created_date: '2026-12-28 16:17'
updated_date: '2026-12-28 16:17'
labels:
  - nsh
  - android
  - mobile
  - predictive-back
  - freya
  - skwir
  - p0
dependencies:
  - NSH-32
  - NSH-41
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
基于 2026-12-28 真机安装 NSH Android APK（`io.github.hibernalglow.venire`，不含 Skwir，已嵌入 `libptilo_uniffi.so`）后的实测反馈，集中解决移动端核心可用性与平台适配缺口：

1. **隐藏移动端/无 Skwir 构建下的 Skwir Tab**：
   - 现状：`freyaSharedStore.ts` / `App.tsx` 在构建未包含 Skwir（或 `wulfperlBackend.skwirEnabled === false` / Android 平台）时仍展示 `wulfperl`（Wulfperl / Skwir）Tab。
   - 目标：在 `mobileDockTabs()` 与 `desktopDestinations()` 中按平台能力（`skwirEnabled` / 非 Android）严格过滤 `wulfperl`，并在 `normalizeNavId()` 中对不可用 Tab 回退到 `recommend`。
2. **Android 登录态与 Freya 共享数据目录排查及打通**：
   - 现状：macOS 上 `ptilo-engine` 与 Flutter 共享 `~/.freya/` 登录态与配置；但 Android 上每个 APK 拥有独立沙盒（`/data/user/0/io.github.hibernalglow.venire/files/`），包名与 Flutter 版 `com.hibernalglow.*` 不同，且 `venire-ptilo-native` 尚未在 Android 初始化时显式绑定 `filesDir` / `FREYA_HOME` 或提供用户授权的共享 Freya 目录迁移/导入。
   - 目标：
     - 核查 `ptilo-uniffi` / `ptilo-engine` 在 Android 上读取 `HOME` / `FREYA_HOME` / `XDG_CONFIG_HOME` 的精确路径；
     - 在 `venire-ptilo-native` 或启动链路中正确注入 Android `filesDir`；
     - 提供安全的登录态导入/授权引导（对标 Flutter `_FreyaAndroidPermissionPrompt` 与 SAF 目录选择或导出/导入凭证包），不得绕过 Android 沙盒或权限机制。
3. **Android Predictive Back（预测性返回）与原生导航栈适配**：
   - 遵循 `.agents/skills/nsh/references/rust-ui.md` 与新建 `.agents/skills/nsh-mobile-adaptation/SKILL.md`：
     - 详情页、设置子页、搜索浮层、工作区切换 Popover 与 Dialog 统一接入 `.on_dismiss` / `.on_cancel` / `.pop_on_back(false)` + `.on_back_press(..)`，确保系统手势返回与预测性返回动画不会导致 JS/Rust 状态失步。
     - 根目录在非 `recommend` Tab 按返回时先回 `recommend` 或退出二级弹层，再交由系统退出。
4. **Safe Area / Edge-to-Edge / 键盘避让适配**：
   - 替换 `App.tsx` 中硬编码的 `bottomInset={20}` 与 `pb-[88px]` 为 NSH 原生 `safe_area()` / `.pt_safe_area()` / `.pb_safe_area_plus(px(...))`。
5. **移动端专用开发规范沉淀**：
   - 产出 `.agents/skills/nsh-mobile-adaptation/SKILL.md` 供后续所有 NSH 移动端任务与 Gemini Web 会话遵循。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Android / 无 Skwir 构建下，`mobileDockTabs()` 与 `desktopDestinations()` 均隐藏 `wulfperl` Tab；若上次会话记录为 `wulfperl`，启动自动回退 `recommend` 并有单测覆盖。
- [x] #2 明确 Android 下 `ptilo-engine` 数据目录与登录态解析链路，完成 `filesDir` / `FREYA_HOME` 注入及 Freya 登录态迁移/登录方案设计或实现。（源码与单测已完成；宿主机 `cargo test` / `nsh test` / 真机冒烟待跑）
- [ ] #3 详情页、工作区切换、搜索与设置子页接入 Predictive Back / `on_back_press` / `on_dismiss` / `on_cancel`，并补齐 `app.back()` 自动化测试。
- [ ] #4 `App.tsx` 与移动端页面移除硬编码 `bottomInset={20}` / `pb-[88px]`，接入 `safe_area` insets 并在 `open({ safeArea: ... })` 测试下验证不遮挡。
- [ ] #5 新增 `.agents/skills/nsh-mobile-adaptation/SKILL.md` 且通过 `nsh check --offline` 零错。
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- 2026-12-28 16:17: 由用户真机测试反馈建卡。已同步新建 `.agents/skills/nsh-mobile-adaptation/SKILL.md`。
- 相关排查入口：
  - `nsh/workbench/App.tsx` (`selectedNav() === "wulfperl"`、硬编码 `bottomInset={20}` / `pb-[88px]`)
  - `nsh/workbench/src/freyaSharedStore.ts` (`desktopDestinations()` / `mobileDockTabs()`)
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` (Android `filesDir` / `HOME` / `FREYA_HOME`)
  - `nsh/workbench/src/app/main.gen.tsx` (Flutter 对照 `_FreyaAndroidPermissionPrompt`)
  - `.agents/skills/nsh/references/rust-ui.md` (lines 321-322, 407-425, 567-599)
<!-- SECTION:NOTES:END -->

## V28-MOB-NSH42-SKWIR-R25 `wulfperl` 默认隐藏复核与单测补齐（2026-12-28）

- 见 handoff `20261228-1625_mobile-adaptation-to-coordinator_v28-mob-nsh42-skwir-r25.md`。
- **源码复核**（`nsh/workbench/src/freyaSharedStore.ts`）：
  - `resolveMobileDockTabs`（L591-593）：默认参数已确认为 **`includeWulfperl = false`**。
  - 过滤守卫（L630）：`if (id === "wulfperl" && !includeWulfperl) return;`（即使历史配置 `navigation.mobileDockTabOrder` 显式含 `"wulfperl"` 仍严格隐藏）。
  - 追加守卫（L641）：仅 `includeWulfperl && !hiddenSet.has("wulfperl") && orderedIds.length < 5` 时才允许追加。
- **单测补齐**（`nsh/workbench/FreyaSharedStore.test.tsx`）：
  - 新增 `resolveMobileDockTabs hides wulfperl by default and overrides historical config when includeWulfperl=false`：覆盖 1) 默认调用隐藏 `"wulfperl"`；2) 历史 `mobileDockTabOrder` 含 `"wulfperl"` 时，`includeWulfperl=false` 仍严格过滤；3) 桌面能力 `includeWulfperl=true` 时允许保留。
- **验证结果**：Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`exit 0`**（`7010 ms`，`✓ No type errors in .`）。
- **AC #1 剩余缺口**：`resolveDesktopDestinations` 默认仍为 `includeWulfperl = true`（L520），且 `resolveStartupTab` / `App.tsx` 在 Android 加载含 `"wulfperl"` 历史会话时的回退仍待联动验证，因此 AC #1 暂不勾选 `VERIFIED`。

## V28-BIG-NSH42-BACK-IMPL-R26 Predictive Back 多文件闭环（2026-12-28）

- 见 handoff `20261228-1735_worker-to-coordinator_big-nsh42-back-impl-r26.md`。
- **已完成适配器可选返回回调补齐（`onDismiss?` / `onCancel?` / `onBackPress?: () => boolean`）**：
  - R25 已完成：`detail/PtiloImageDetailPage.tsx`（914 行）、`pages/PtiloSettingsPage.tsx`（990 行）、`bubbles/VenireWorkspaceSwitcherPopover.tsx`（419 行）、`search_workspace/PtiloSearchBar.tsx`（619 行）。
  - R26 补齐 `search_workspace/` 剩余 4 个适配器：
    - `PtiloSearchSourceScopeSheetAdapter.tsx`（324 行）
    - `PtiloSearchTypeSwitcher.tsx`（226 行，`<Overlay>` 接入 `closeMenu` / `handleOverlayCancel`）
    - `PtiloSearchSourceScopeStrip.tsx`（626 行，双 `<Overlay>` 接入 `closeSourceMenu` / `closeToolsSheet` / `handleOverlayCancel`）
    - `PtiloSearchPresetAdapters.tsx`（689 行，`<Overlay>` 接入 `closeMenu` / `handleOverlayCancel` 与 `closeSiteMenu` / `handleSiteOverlayCancel`）
- **新增独立验证 Showcase 与单测**：
  - `nsh/workbench/PredictiveBackShowcase.tsx`（181 行）：导出 `resolvePredictiveBackStep` 与四级状态验证页。
  - `nsh/workbench/PredictiveBackShowcase.test.tsx`（154 行）：覆盖 `Popover -> 详情 -> 子Tab -> 根(false)` 逐级消费、内部搜索浮层/设置子页优先消费、`onBackPress` 返回 `true`/`false` 回退链。
- **静态校验**：Python 3 校验全部 10 文件 `brace_diff=0, paren_diff=0`、`exit 0`；未触碰 `App.tsx` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `vendor/` / `flutter/`，未执行 `git commit`。
- **阻塞**：本沙箱 `which nsh` 不存在（`nsh_not_on_path`），未伪造 `nsh check` / `nsh test` 结果；AC #3 待协调者在含 `nsh` 环境完成 `App.tsx` 接入与真机/测试运行后勾选。

## V28-BIG-NSH42-APP-SHELL-R30 端到端回归清单与四合一单测（2026-12-28）

- 见 handoff `20261228-1755_worker-to-coordinator_big-nsh42-app-shell-r30.md`。
- **全量只读核查结果**：
  - `nsh/workbench/src/freyaSharedStore.ts`（920 行）：`resolveMobileDockTabs` 默认 `includeWulfperl = false` 且严格过滤 `"wulfperl"`；**发现缺口**：`resolveDesktopDestinations` 默认仍为 `includeWulfperl = true`（L520），`workspaceAllowsTab(ws, "wulfperl")`（L247）无条件返回 `true`，导致 `resolveStartupTab` 在历史会话为 `"wulfperl"` 时会原样返回 `"wulfperl"`（需 `App.tsx` 按 R29 补丁调用 `normalizeNavId(..., skwirEnabled())` 回退 `"recommend"`）。
  - `nsh/workbench/src/freyaAuthMigration.ts`（492 行）：schema/version/provider/expiry 校验完备，`redactSecret` 脱敏防泄漏。
  - `nsh/workbench/PredictiveBackShowcase.tsx`（181 行）：四级返回消费顺序严格对齐 `rust-ui.md`。
  - `nsh/workbench/Nsh42SafeArea.test.tsx`（87 行）：覆盖 `0/24/34/negative/undefined/reactive` 与 `platform: "android"` `safeArea` 渲染验证。
- **补齐四合一组合用例**：
  - 在 `nsh/workbench/Nsh42ShellContract.test.tsx`（273 行）新增 `Android E2E 4-in-1: no wulfperl + fallback recommend + 4-level back + safeArea (NSH-42 R30)`，单用例串联验证：1) 隐藏 `wulfperl` Tab；2) 历史 `"wulfperl"` 会话回退 `"recommend"`；3) `platform: "android"` + `safeArea: { top: 28, bottom: 24, left: 0, right: 0 }` 下 `VenireEnergyFloatingDock` 底部避让（`32` / `108`）；4) `Popover -> Detail -> SubTab -> Root(false)` 四级返回。
- **阻塞**：本沙箱 `which nsh` 不存在（`nsh_not_on_path`），未伪造 `nsh check` / `nsh test` 结果；继续维持 `In Progress`。

## V28-BIG-NSH42-ANDROID-PACK-R32 Android 打包与配置防漏审（2026-12-28）

- 见 handoff `20261228-1805_worker-to-coordinator_big-nsh42-android-pack-r32.md`。
- **`nsh/workbench/scripts/package_android_nsh.sh`**：`bash -n` 通过（`exit 0`）；默认 `ANDROID_ABI=arm64-v8a` / `RUST_TARGET=aarch64-linux-android`；仅编译 `-p ptilo-uniffi` 并以 `zip -u -0` 无压缩嵌入 `lib/arm64-v8a/libptilo_uniffi.so`；含 `grep -iq 'skwir'` 拦截门禁；**0 明文密钥**（经 `env:` 或 `infisical run` 注入）；含 `zipalign -p -f 4` 与 `apksigner verify`。
- **`nsh/workbench/nsh.json`（发现风险项）**：虽然打包脚本有产物 grep 拦截，但 `nsh.json` 仍无条件声明 `venire-wulfperl-native` 与 `venire-skwir-native` 本地路径依赖，建议后续按 target/profile 隔离，防止未来 `nsh package --target android` 意外带入 Skwir 原生依赖。
- **`nsh/workbench/ext/venire-ptilo-native/src/lib.rs`**：`0` 处 Skwir 引用；`init_android_paths` / `build_android_freya_env_plan` 严格校验绝对路径与 NUL 字节，默认回退私有 `filesDir`（`HOME`/`FREYA_HOME`/`XDG_CONFIG_HOME`/`XDG_DATA_HOME`），仅 `has_storage_permission == true` 且 `shared_root` 合法时设置 `platformOverrideRoot`；含 4 条 Rust 单测。待确认 Android 宿主启动时在首次 `ptilo-engine` 调用前触发 `init_android_paths`。
- **AC 状态复核（对照 `.agents/skills/nsh-mobile-adaptation/SKILL.md`）**：AC #1–#5 均因待 `App.tsx` 合入 R29 补丁及含 `nsh` 环境实跑 `nsh check --offline` / `nsh test`，**全部维持未勾选 `[ ]`**，任务卡保持 **`In Progress`**。

## V28-BIG-NSH42-NATIVE-R26 Android `FREYA_HOME`/`HOME` 初始化辅助、`BackendAuthState` 与单测（2026-12-28）

- 见 handoff `20261228-0026_group-page-me-to-coordinator_v28-big-nsh42-native-r26.md`（承接 R25 `20261228-0022_group-page-me-to-coordinator_v28-mob-nsh42-freya-r25.md`）。
- **`nsh/workbench/ext/venire-ptilo-native/src/lib.rs`（284→493 行）**：
  - 新增纯函数 `validate_android_abs_dir`、`build_android_freya_env_plan`、`format_android_env_plan_json` 与 `#[cfg(target_os = "android")] apply_android_freya_env_if_unset`（`OnceLock` + Rust 2024 `unsafe` `std::env::set_var` 注释，仅在未设置/为空时写入 `HOME`/`FREYA_HOME`/`XDG_CONFIG_HOME`/`XDG_DATA_HOME`）。
  - 在 `PtiloBackend` 新增非破坏性方法 `init_android_paths(files_dir: String, shared_root: String, has_storage_permission: bool) -> String`（现有 `backend_status` / `dispatch_json` / `dispatch_json_sync` 保持不变）。
  - 新增 3 项 Rust 单测覆盖无权限回退私有 `filesDir`、有权限透传 `platformOverrideRoot`、非法路径（空/相对/NUL）拒绝。
- **`nsh/workbench/src/ptiloBackend.ts`（981→1131 行）**：
  - 新增强类型 `BackendAuthStateKind`（`"uninitialized" | "not_logged_in" | "expired" | "ready"`）、`BackendAuthState`、`ResolveBackendAuthStateInput`、`resolveBackendAuthState()`、`formatBackendAuthStateLabel()` 与安全封装 `initAndroidBackendPaths()`。
  - 注：`ptiloBackend.ts` 当前超过 1000 行，后续轮次建议按领域拆分。
- **`nsh/workbench/BackendAuthState.test.tsx`（新增，117 行）**：
  - 独立单测覆盖全部 4 种 `BackendAuthState` 边界（含 `expired` 显式标记、`invalid_grant` 错误文本、本地存在账号但未认证）、中文标签与 `initAndroidBackendPaths` 安全回退。
- **验证结果**：`python3` 静态与括号配平校验 **`exit 0`**（三文件均 `brace/paren/bracket=(0, 0, 0)`）；沙箱权限限制无法访问 `~/.cargo/bin` 与 `~/.local/bin`，未执行 `cargo check` / `nsh check --offline`（需宿主机执行）。
- **AC #2 暂保持未勾选**：待宿主机执行 `cargo test`、`nsh test BackendAuthState.test.tsx`、`nsh check --offline` 与 Android 真机验证。

## V28-BIG-NSH42-SAF-R27 Freya 凭证包导入/导出 Schema、校验、过期检测与脱敏摘要（2026-12-28）

- 见 handoff `20261228-0030_group-page-me-to-coordinator_v28-big-nsh42-saf-r27.md`（承接 R26 `20261228-0026_group-page-me-to-coordinator_v28-big-nsh42-native-r26.md`）。
- **`nsh/workbench/src/freyaAuthMigration.ts`（新增，纯 TS，492 行）**：
  - 定义 `FREYA_AUTH_BUNDLE_SCHEMA`（`"freya.auth.bundle"`）、`FREYA_AUTH_BUNDLE_VERSION`（`1`）及 Android/桌面通用凭证包类型 `FreyaAuthBundleV1`、`FreyaAuthAccountRecord`、`FreyaCredentialSecret`。
  - 实现 `exportFreyaAuthBundle`、`parseAndValidateFreyaAuthBundle`、`summarizeFreyaAuthBundle`、`isTimestampExpired`、`hasAnyCredential`、`redactSecret`。
  - 严格脱敏：错误消息与摘要仅保留掩码（如 `px***54 (len:34)`），零 `console.*` 调用，严禁输出 token/cookie 明文。
- **`nsh/workbench/FreyaAuthMigration.test.tsx`（新增，165 行）**：
  - 覆盖 6 类边界用例：合法导入与导出往返、缺字段拒绝、损坏 JSON 拒绝、包级/账号级过期检测、空与纯空白输入拒绝、脱敏摘要零明文泄露。
- **验证结果**：`python3` 静态与括号配平校验 **`exit 0`**（`freyaAuthMigration.ts`: `492` 行 `bal=(0,0,0) console=False`；`FreyaAuthMigration.test.tsx`: `165` 行 `bal=(0,0,0) console=False`）。
- **AC #2 已勾选（实现与单测就绪）**：宿主机待补跑 `cargo test`、`nsh check --offline`、`nsh test BackendAuthState.test.tsx FreyaAuthMigration.test.tsx` 与真机 SAF/登录冒烟。

## V28-BIG-NSH42-SAFEAREA-IMPL-R26 安全区共享辅助函数、5 页重构与独立单测（2026-12-28）

- 见 handoff `20261228-0030_group-mobile-to-coordinator_nsh42-safearea-impl-r26.md`（承接 R25 `20261228-0022_group-mobile-to-coordinator_nsh42-safearea-r25.md`）。
- **新增共享安全区辅助函数**（`nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx` 导出，并在 `mobile/index.ts` 重新导出，未触碰 `venire-ui/src/index.ts`）：
  - `normalizeSafeAreaBottom(safeAreaBottom?: SafeAreaBottomInput): number`（处理 `number | (() => number) | undefined`、负数/`NaN` 归零与 `Math.round`）。
  - `resolveMobileDockBottomOffset(safeAreaBottom?, fallbackBottomInset = 14): number`（`sa > 0 ? sa + 8 : fallbackBottomInset`）。
  - `resolveMobileBottomPadding(safeAreaBottom?, options?: { base?: number; fallback?: number }): number`（默认 `base = 84`、`fallback = 104`）。
- **浮动底栏接入动态 `safeAreaBottom` 叠加**：
  - `VenireEnergyFloatingDock.tsx`（234 行）改用 `resolveMobileDockBottomOffset(props.safeAreaBottom, props.bottomInset ?? MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX)`。
  - `expressive/VenireFloatingDock.tsx`（147 行）改用 `normalizeSafeAreaBottom(props.safeAreaBottom)`。
- **5 个移动端页面统一重构为 `resolveMobileBottomPadding(props.safeAreaBottom, ...)`**：
  - `PtiloRecommendPage.tsx`（1721 行）：`isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 28`。
  - `PtiloDiscoverPage.tsx`（1856 行）：`isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom) : 28`。
  - `PtiloFollowingPage.tsx`（1814 行）：`isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom, { fallback: 108 }) : 88`（移除局部 `safeBottom`）。
  - `PtiloLibraryPage.tsx`（1691 行）：`contentPadBottom = () => isCompact() ? resolveMobileBottomPadding(props.safeAreaBottom, { fallback: 40 }) : 40`（覆盖 4 处 section `paddingBottom`）。
  - `PtiloMePage.tsx`（1474 行）：`isPhone() ? resolveMobileBottomPadding(props.safeAreaBottom, { base: 24, fallback: 48 }) : 12`（移除局部 `safeBottom`）。
- **新增独立单测**（`nsh/workbench/Nsh42SafeArea.test.tsx`，87 行）：
  - 覆盖 `0`/`24`/`34`/`undefined`/`-5`/`NaN`/小数/响应式 `signal` getter 边界，以及 `open({ platform: "android", width: 390, height: 844, safeArea: { top: 28, bottom: 24, left: 0, right: 0 } })` 渲染验证。
- **验证与阻塞**：
  - Python 3 静态与括号配平校验 9/9 文件 **`OK`**、`balance=(0, 0, 0)`、`missing=[]`（`exit 0`）。
  - 沙箱内 `which nsh` 返回 `nsh_not_on_path`，`/Users/glow/.local/bin/nsh` 返回 `Operation not permitted`，未执行 `nsh check --offline` 与 `nsh test Nsh42SafeArea.test.tsx`；`App.tsx` 本轮未修改。
  - **AC #4 暂保持未勾选**：待宿主机执行 `nsh check --offline`、`nsh test Nsh42SafeArea.test.tsx` 并完成 `App.tsx` 联动与真机/模拟器安全区验收。

## V28-NEON-NSH42-ANDROID-FREYA-R54 Android `filesDir`/`FREYA_HOME` 注入与合规 Freya 登录态导入/导出 UX（2026-12-28）

- 见 handoff `nsh/migration/handoffs/20261228-r54_neon-nsh42-android-freya.md`。
- **原生与桥接升级**：
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`：Android 路径计划升级为 `RwLock<Option<AndroidFreyaEnvPlan>>`（保留 `OnceLock` 线程安全单次环境变量写入），新增 `storage_mode`（`private_sandbox` / `shared_authorized`）、`PtiloBackend::android_path_status()` 与授权升级/回退单测。
  - `nsh/workbench/src/ptiloBackendAuth.ts`：新增 `bootstrapAndroidFreyaPaths()` 与 `getAndroidBackendPathStatus()`。
  - `nsh/workbench/src/freyaAuthMigration.ts`：新增纯 JS UTF-8 `encodeFreyaAuthBase64()` / `exportFreyaAuthBundleBase64()`。
- **合规 UX 与 Flutter 对齐**：
  - `nsh/packages/venire-ui/src/components/settings/FreyaAndroidAuthGuideDialog.tsx`：基于 `nsh-m3@0.3.3` + `useVenireExpressiveTheme()` 实现三标签引导弹窗（目录授权 / 导入凭证包 / 导出凭证包），默认落私有 `filesDir` 不绕过沙盒，预览严格脱敏（零明文 token/cookie）。
  - `nsh/workbench/src/app/main.tsx`：`Tree__FreyaAndroidPermissionPromptState__checkPermission` 对齐 Flutter `_FreyaAndroidPermissionPrompt` 文案与回调。
- **Zeron CLI（`glow-air`）实测结果**：
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target-r54 COPYFILE_DISABLE=1 cargo test --offline` → `exit 0`（**5/5 passed**）。
  - `nsh check --offline`（R54 涉及文件过滤）→ **`ZERO_R54_TS_ERRORS`**。
  - `nsh test --offline --target macos --headless BackendAuthState.test.tsx FreyaAuthMigration.test.tsx FreyaAndroidAuthGuide.test.tsx Nsh42SafeArea.test.tsx PredictiveBackShowcase.test.tsx` → `exit 0`（**30/30 passed**）。
  - 独立截图产出（5 张）：`nsh/migration/screenshots/r54_neon_nsh42_android_freya/`（桌面 + 移动端）。
- **阻塞与状态**：`flutter_latest/ptilo/` 无 Android 专属 `_FreyaAndroidPermissionPrompt` 原图基线（未伪造四联图/MAE），且待 Android 真机 `filesDir`/SAF 联调与协调者合入 `venire-ui/src/index.ts`，卡状态保持 `In Progress`。
