# V29-R77-HEL-NSH42-SHELL-AUDIT Handoff (`NSH-42`)

- **任务**: `V29-R77-HEL-NSH42-SHELL-AUDIT`
- **关联卡片**: `backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`（`NSH-42`，当前状态 `In Progress`）
- **Git HEAD**: `55b45d4f`（`2026-12-29 22:43:31 +0800 fix(nsh-android): add KEYSTORE_PATH fallback to rossi keystore`）
- **日期**: `2026-12-29`
- **审计模式**: 只读审计（未修改任何源码、脚本、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 或 `backlog/` 任务卡；未执行 `git commit`）
- **总体结论**: **`PARTIAL_EVIDENCE_NOT_VERIFIED`**（5 项 AC 中 **0 项可标为 `VERIFIED`**；代码接线、契约单测、无头截图与新版签名 APK 产物校验均已具备充分静态/主机证据，但全量仍缺 Android 真机安装后的交互测试、系统手势动画实拍与原生 `safeArea` / `filesDir` / SAF 真机闭环。）

## 1. 全量验收项（AC #1–#5）证据对照矩阵

| AC | 验收要求摘要（来自 `nsh-42`） | 卡片当前勾选 | 已有证据（代码 / 单测 / 产物 / 里程碑） | 仍缺证据（真机截图 / 交互 / 宿主复跑） | 审计判定 |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **#1** | Android / 无 Skwir 构建下，`mobileDockTabs()` 与 `desktopDestinations()` 均隐藏 `wulfperl` Tab；若上次会话记录为 `wulfperl`，启动自动回退 `recommend` 并有单测覆盖 | `[ ]` | **源码接线**: `App.tsx:63-64` 定义 `skwirEnabled = () => !isMobileOs && sharedStore.boolValue("wulfperlBackend.skwirEnabled", false)`；`App.tsx:67,99,101,136,160` 均向 `normalizeNavId` / `resolveDesktopDestinations` / `resolveMobileDockTabs` 透传 `skwirEnabled()`。<br>**Store 守卫**: `freyaSharedStore.ts:348` `resolveMobileDockTabs` 默认 `includeWulfperl = false` 且 L385 严格过滤；`appNavHelpers.ts:46-47` `normalizeNavId("wulfperl", false)` 回退 `"recommend"`。<br>**单测**: `FreyaSharedStore.test.tsx` 与 `Nsh42ShellContract.test.tsx` 已覆盖默认隐藏与历史 `"wulfperl"` 回退。<br>**APK 产物**: 本轮实测新版 `Venire.apk`（`77,153,283` B）`skwir_entries: []`。 | 1. **默认值缺口**: `freyaSharedStore.ts:273-275` 中 `resolveDesktopDestinations` 默认参数仍为 `includeWulfperl = true`；`freyaSharedStoreHelpers.ts:304-305` `workspaceAllowsTab(ws, "wulfperl")` 仍无条件返回 `true`。<br>2. **构建配置风险**: `nsh/workbench/nsh.json:10-14` 仍无条件声明 `venire-wulfperl-native` 与 `venire-skwir-native`。<br>3. **真机缺失**: 缺 Android 真机写入含 `"wulfperl"` 历史会话后冷启动回退 `"recommend"` 的截图与日志证据。 | **有源码与产物证据，待补真机验证**（**不标 `VERIFIED`**） |
| **#2** | 明确 Android 下 `ptilo-engine` 数据目录与登录态解析链路，完成 `filesDir` / `FREYA_HOME` 注入及 Freya 登录态迁移/登录方案设计或实现 | `[x]`（卡片备注：待宿主机与真机冒烟） | **原生实现**: `ext/venire-ptilo-native/src/lib.rs` 实现 `validate_android_abs_dir` / `build_android_freya_env_plan` / `apply_android_freya_env_if_unset`（`RwLock<Option<AndroidFreyaEnvPlan>>` + `OnceLock`）与 `storage_mode`（`private_sandbox` / `shared_authorized`）。<br>**TS/UI 实现**: `src/ptiloBackendAuth.ts`（`bootstrapAndroidFreyaPaths`）、`src/freyaAuthMigration.ts`（脱敏导入/导出 Schema + Base64 往返）、`FreyaAndroidAuthGuideDialog.tsx`、`src/app/main.tsx` 对齐 Flutter `_FreyaAndroidPermissionPrompt`。<br>**主机实测（r54）**: `cargo test --offline` `5/5 passed`；无头 `nsh test` `30/30 passed`；已落盘 5 张独立截图 `nsh/migration/screenshots/r54_neon_nsh42_android_freya/*.png`（含桌面/移动端，零明文泄露）。 | 1. **Flutter 基线缺失**: `flutter_latest/ptilo/` 无 Android 专属 `_FreyaAndroidPermissionPrompt` 原图，无法生成四联对比图与 `MAE` / `Match(<=12)`。<br>2. **宿主胶水与真机**: 缺 Android `Activity` 启动传入真实 `context.filesDir` 后，在真机验证 `private_sandbox` 落盘、`MANAGE_EXTERNAL_STORAGE` 授权升级、`shared_authorized` 与 SAF 文件选择器读写的交互截图及日志。<br>3. **共享出口待合入**: `FreyaAndroidAuthGuideDialog` 待 `coordinator` 合入 `venire-ui/src/index.ts`；390px 窄屏脱敏摘要单行截断待后续微调。 | **代码/单测/无头截图完备，缺真机 SAF 与基线图**（**不标 `VERIFIED`**） |
| **#3** | 详情页、工作区切换、搜索与设置子页接入 Predictive Back / `on_back_press` / `on_dismiss` / `on_cancel`，并补齐 `app.back()` 自动化测试 | `[ ]` | **壳层接线（r71）**: `App.tsx:21,181` 接入 `bindAppRootBackHandler(...)`（不再是 `void handleRootBackPress;`），调用 NSH 0.11.1 `BackHandler.on("press", ...)` 按「顶栏定制弹窗 → 工作区切换 Popover → 详情覆层 → 非推荐子 Tab → 返回 `false` 交回系统」逐级消费，且未挂空 `progress` 监听以保留 Android 14+ 预测性返回预览。<br>**组件适配（r25/r26）**: 详情页、设置页、工作区切换 Popover 及 `search_workspace/` 适配器已补齐 `onDismiss` / `onCancel` / `onBackPress`。<br>**单测**: `PredictiveBackShowcase.test.tsx`、`Nsh42ShellContract.test.tsx` 与 `src/appMobileShell.test.ts`（`r71` `bun test` `13/13 pass`）。 | 1. **宿主 `nsh test` 待复跑**: `src/appMobileShell.test.ts` 与 `app.back()` 端到端用例尚缺无沙箱宿主原生 `nsh test` 跑通记录。<br>2. **真机手势动画缺失**: 缺 Android 14+ 真机右滑/左滑边缘预测性返回（含取消滑动回弹、逐级退回 Popover→详情→子 Tab→桌面）的录屏/关键帧与交互测试。<br>3. **子页边界**: 搜索浮层/设置子页在真实 APK 内的层级返回顺序尚未在真机确认不会导致 JS/Rust 状态失步。 | **源码与契约单测已闭环，缺真机手势与 `app.back()` 实跑**（**不标 `VERIFIED`**） |
| **#4** | `App.tsx` 与移动端页面移除硬编码 `bottomInset={20}` / `pb-[88px]`，接入 `safe_area` insets 并在 `open({ safeArea: ... })` 测试下验证不遮挡 | `[ ]` | **硬编码清理**: 本轮 `grep -rnE "bottomInset=\{20\}|pb-\[88px\]" nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/mobile/` 返回 `NO_HARDCODED_20_OR_88`。<br>**动态安全区接线（r71）**: `App.tsx:55,266-269,280-283,288,297,411-412` 统一通过 `createAppMobileSafeArea()` 消费 `safeArea()` 与 `keyboardFrame()`，四边 inset 与软键盘弹出隐藏 Dock 均已接入；5 个移动端页面已重构为 `resolveMobileBottomPadding`。<br>**单测**: `Nsh42SafeArea.test.tsx`（含 `open({ platform: "android", safeArea: ... })`）与 `src/appMobileShell.test.ts` 已就绪。 | 1. **宿主 `nsh test` 复跑**: 缺在当前 `r71` + 新 APK 代码基线下无沙箱宿主复跑 `Nsh42SafeArea.test.tsx` 的完整通过输出。<br>2. **真机多形态截图缺失**: 缺 Android 真机在打孔屏/状态栏、手势导航条、三键导航栏、横屏刘海以及 IME 软键盘弹出/收起状态下的实拍截图（确认底部 Dock 不遮挡卡片且无重叠）。 | **硬编码已清零并接入真实 API，缺真机多形态实拍**（**不标 `VERIFIED`**） |
| **#5** | 新增 `.agents/skills/nsh-mobile-adaptation/SKILL.md` 且通过 `nsh check --offline` 零错 | `[ ]` | **规范文件**: 本轮 `ls -la` 确认 `.agents/skills/nsh-mobile-adaptation/SKILL.md` 存在（`5,078` B，`Dec 28 16:17`）。<br>**已实测里程碑（任务给定/前序宿主）**: `nsh check --offline` 报告 `ok:true, errors:0, warnings:0`。 | **本轮沙箱复跑受阻**: 本回合在沙箱内执行项目内置 `nsh` 受 `HOME`/`.rustup` 沙箱边界影响未能复现 `ok:true`（详见第 3 节），待宿主终端直接保留本次复跑归档日志后再勾选 AC #5。 | **文件已就绪 + 已有前序里程碑，本轮沙箱未复现**（**不标 `VERIFIED`**） |

## 2. 新版签名 `Venire.apk` 里程碑现场复核（本轮只读实测）

- **文件路径**: `nsh/workbench/.nsh/out-android/Venire.apk`
- **体积与时间**: `77,153,283` B（`Dec 29 20:29`，已更新覆盖 `r75` 记录的 `Dec 28 16:01` 旧包 `76,563,459` B）
- **校验结果**（`verify_android_nsh_apk.sh --abi arm64-v8a --require-tools --json`，exit `0`）:
  - `ok`: `true`，`failures`: `0`
  - `expected_package` / `actual_package`: `io.github.hibernalglow.venire`
  - `abi`: `arm64-v8a`
  - `native_libs`: `["lib/arm64-v8a/libnsh.so", "lib/arm64-v8a/libptilo_uniffi.so"]`
  - `required_so_present`: `true`，`required_so_stored`: `true`（`ZIP_STORED`），`required_so_size_bytes`: `59,467,272`
  - `skwir_entries`: `[]`（零 Skwir 残留）
  - `signature_verified`: `true`（`VERIFY_RC=0`）
  - `signer_dn`: `CN=Breeze Release, OU=Breeze, O=HibernalGlow, C=US`
  - `cert_sha256`: `d0e198f57caa454a7e9424cc7595bfb434513f96c93a035c7b5f6d21e47e6ba1`

> 注：以上校验仅证明 APK **静态包结构与签名合规**；尚未执行 `adb install` 与真机冷启动冒烟，因此不代表真机运行时 `VERIFIED`。

## 3. 本轮自主验证命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :---: | :--- |
| Zeron CLI 连接检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| 规则与产物盘点 | `ls -la .agents/skills/nsh-mobile-adaptation/SKILL.md nsh/workbench/.nsh/out-android/Venire.apk && wc -l nsh/workbench/App.tsx` | `0` | `SKILL.md` `5078` B；`Venire.apk` `77153283` B（`Dec 29 20:29`）；`App.tsx` `437` 行（`<= 600`） |
| 新版 APK 只读校验 | `bash nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk --abi arm64-v8a --require-tools --json` | `0` | `ok: true`, `failures: 0`, `skwir_entries: []`, `required_so_stored: true`, `signature_verified: true` |
| 硬编码安全区残留检查 | `grep -rnE "bottomInset=\{20\}|pb-\[88px\]" nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/mobile/ \|\| echo "NO_HARDCODED_20_OR_88"` | `0` | `NO_HARDCODED_20_OR_88` |
| `nsh` 路径探测与 `App.tsx` 接线 | `ls -la /Users/glow/.nsh/bin/nsh .../build/nsh/nsh-latest/bin/nsh; grep -nE "..." nsh/workbench/App.tsx` | `0` | `/Users/glow/.nsh/bin/nsh` 报 **`Operation not permitted`**（沙箱拦截）；内置 `build/nsh/nsh-latest/bin/nsh` 可读（`87965952` B）；`App.tsx` 所有安全区与 `bindAppRootBackHandler` 接线齐备 |
| `nsh check`（默认 PATH） | `PATH="$HOME/.nsh/bin:/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$PATH" nsh check --offline --format json` | `127` | `/bin/sh: nsh: command not found`（沙箱内 `$HOME` 非 `/Users/glow` 且 `/Users/glow/.nsh/bin/nsh` 被拦截） |
| `nsh check`（内置二进制，无 Cargo） | `.../build/nsh/nsh-latest/bin/nsh check --offline --format json` | `1` | `run cargo metadata: No such file or directory (os error 2)` |
| `nsh check`（内置二进制，带 Cargo） | `PATH="/Users/glow/.cargo/bin:..." RUSTUP_HOME="/Users/glow/.rustup" CARGO_HOME="/Users/glow/.cargo" .../nsh check --offline --format json` | `1` | `cargo cannot read /Users/glow/.gemini/users/user1/.nsh/nshms/nsh-m3/0.3.3/Cargo.toml: error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙箱边界，**待宿主终端复跑**） |
| Store 与 `nsh.json` 边界核查 | `grep -nE "workspaceAllowsTab\|wulfperl" .../freyaSharedStoreHelpers.ts; grep -nE "skwir\|wulfperl" nsh/workbench/nsh.json` | `0` | 确认 `workspaceAllowsTab(ws, "wulfperl")` 仍返回 `true`；`nsh.json:10-14` 仍无条件声明 `venire-wulfperl-native` 与 `venire-skwir-native` |
| 已有截图与单测盘点 | `ls -la nsh/migration/screenshots/r54_neon_nsh42_android_freya/` 及 `Nsh42*` 等测试文件 | `0` | 5 张 `r54` 无头截图存在（`Dec 28 19:31`）；7 个相关测试文件全部在位 |
| Git 状态与 HEAD 确认 | `git status -s && git log -1 --format="%h %ci %s"` | `0` | HEAD `55b45d4f`；工作区有并行任务既有修改，本审计未修改任何源码 |

## 4. 真机验收最小闭环清单（补齐后方可推进 `VERIFIED`）

1. **安装与冷启动（覆盖 #1 + APK 运行时）**：使用 `adb install -r nsh/workbench/.nsh/out-android/Venire.apk` 安装到 Android 真机，检查 `logcat` 零 `UnsatisfiedLinkError` / 零 Skwir 加载；写入含 `"wulfperl"` 的历史会话后冷启动，截图确认底栏无 `wulfperl` 且自动回退 `"recommend"`。
2. **Freya 目录与 SAF 登录态（覆盖 #2）**：截图确认默认落入 `/data/user/0/io.github.hibernalglow.venire/files/`（`private_sandbox`），点击授权引导与导入/导出脱敏凭证包，确认零明文泄露并验证账号状态切换；补齐 Flutter Android `_FreyaAndroidPermissionPrompt` 基线图（如需四联对比）。
3. **Predictive Back 手势实测（覆盖 #3）**：录屏/连续截图验证 Android 14+ 边缘滑返依次关闭「顶栏定制弹窗 → 工作区 Popover → 详情覆层 → 非推荐子 Tab → 退回桌面」，并验证半滑取消回弹时状态不失步。
4. **Safe Area 与软键盘（覆盖 #4）**：在竖屏打孔+手势条、三键导航栏、横屏刘海、以及搜索框弹出 IME 软键盘 4 种状态下截图，确认内容不被遮挡、软键盘弹出时底栏自动隐藏。
5. **宿主复跑补档（覆盖 #3/#4/#5）**：在无沙箱宿主终端保存 `nsh check --offline --format json` 与 `nsh test src/appMobileShell.test.ts Nsh42SafeArea.test.tsx Nsh42ShellContract.test.tsx PredictiveBackShowcase.test.tsx` 的原始通过输出。
