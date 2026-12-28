# V28-MOB-NSH42-FREYA-R25 Handoff：`NSH-42` Android Freya 登录态与数据目录排查

- **时间**：2026-12-28T00:22-08:00
- **任务卡**：`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`
- **本轮性质**：只读审计 + 最小改动方案沉淀（未修改任何源码、`vendor/`、`flutter/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git commit`）

## 1. 审计范围与退出码

- `client:view_file` 读取 `.agents/skills/nsh-mobile-adaptation/SKILL.md`（全文）
- `client:view_file` 读取 `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`（284 行，全文）
- `client:view_file` 读取 `nsh/workbench/src/app/main.gen.tsx`（65 行，全文）
- `client:view_file` 读取 `nsh/workbench/src/ptiloBackend.ts`（981 行；重点复核 `280–340`、`515–585`）
- `client:view_file` 读取 `vendor/ptilo/rust/crates/ptilo-engine/src/freya_desktop_storage.rs`（`1–410` 行，只读）
- 前置 `python3` 扫描（`vendor/ptilo/rust/` 路径与 env 根变量扫描）：退出码 `0`
- 说明：当前沙箱无 `~/.cargo/bin/cargo`，未执行 `nsh check` / `nsh test` / Android APK 打包。

## 2. 根因定位：为什么 Android NSH APK 读不到 Freya 登录态

1. **Android 包沙盒隔离**：NSH APK 包名（`io.github.hibernalglow.venire`）与 Flutter 应用（`com.hibernalglow.{venire,ptilo,rossi}`）位于不同的 `/data/user/0/<applicationId>/files/` 沙盒，不能直接读取对方私有目录，也不能假定 `~/.freya/` 存在。
2. **`ptilo-engine` 在 Android 上主动跳过 `$HOME/.freya`**：
   - `vendor/ptilo/rust/crates/ptilo-engine/src/freya_desktop_storage.rs:42-44` 明确判断：
     ```rust
     if matches!(platform, FreyaPlatform::Android | FreyaPlatform::Ios) {
         return Ok(None);
     }
     ```
   - Android 路径解析入口为 `resolve_android_init_path(db_path)`（第 `206–257` 行），期望接收 `freya-init:{...}` JSON spec（`AndroidFreyaInitSpec`，第 `173–187` 行）：`platformOverrideRoot`、`appPrivateRoot`、`fallbackDbPath`、`legacyDbPaths`、`hasStoragePermission`、`registerVenire`。
   - `hasStoragePermission == false` 时仅返回应用私有 `fallbackDbPath`，不会触碰共享目录；`private_database_path()`（第 `193–203` 行）也会把敏感键库（如 Telegram）锁定在沙盒私有库。
3. **`venire-ptilo-native/src/lib.rs` 缺少 Android 目录与环境变量注入**：
   - `candidate_lib_paths()`（第 `81–85` 行）在 `target_os = "android"` 下仅推入裸 soname `libptilo_uniffi.so`。
   - 全文件无 `FREYA_HOME` / `XDG_CONFIG_HOME` / `HOME` 注入，无 `std::env::set_var`，无 `ndk_context`/JNI 读取 `Context.getFilesDir()`，也未向 `ptilo-engine` 传递 `freya-init:{...}` 初始化参数。
   - `PtiloBackend` 目前仅暴露 `backend_status()`、`dispatch_json(method, params_json)`、`dispatch_json_sync(method, params_json)`，尚无初始化路径方法。
4. **`ptiloBackend.ts` 的游客兜底掩盖了未登录态**：
   - `fetchAuthStatus()`（第 `310–317` 行）调用 `auth.status` 返回 `{ authenticated, activeAccount, totalAccounts }`。
   - `fetchFeed()` 在 `following`（第 `526–533` 行）与 `discover`（第 `563–570` 行）失败或为空时，静默回退到 `feed.walkthrough`（`// Fallback when unauthenticated`、`// Fallback to guest walkthrough if not authenticated`），导致 Android 未登录态容易被误判为“游客浏览/数据正常”而非明确提示登录。
   - 此外，`ptiloBackend.ts` 尚无 `filesDir` / `FREYA_HOME` / SAF 导入的 RPC 封装。

## 3. `_FreyaAndroidPermissionPrompt` 对照行为

- `nsh/workbench/src/app/main.gen.tsx` 中 `Tree_buildStandalonePtiloApp` 在 `VenireApp` 外层包裹 `n6 L131 builder:_FreyaAndroidPermissionPrompt`。
- `Tree__FreyaAndroidPermissionPromptState__checkPermission`（第 `48–64` 行）渲染 `VenireDialogShell` 弹窗，包含提示文本（`n23`）和两个操作按钮：
  - `TextButton`：`"暂不授予"`（`n19`）
  - `FilledButton`：`"授予权限"`（`n21`）
- 对齐结论：NSH 端应复用 `nsh-m3@0.3.3` `Dialog` 复刻该授权/跳过心智，并在未授权时明确落入应用私有 `filesDir`（不阻断启动、不伪造已登录状态）。

## 4. 最小改动方案（不改 `vendor/`、`flutter/`、`App.tsx`）

### 4.1 `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`
1. 新增 Android 路径初始化函数（如 `init_android_paths(files_dir: String, shared_root: Option<String>, has_storage_permission: bool)`）：
   - 校验 `files_dir` 为非空绝对路径；仅在未设置时设置 `HOME` / `FREYA_HOME`（以及 `XDG_CONFIG_HOME` / `XDG_DATA_HOME`）指向应用私有 `filesDir`（避免 `local_store/support.rs`、`booru_download_and_diag.rs` 等读取 `HOME` 时落入不可写路径）。
   - 在首次 `dispatch_blocking` 或后端加载前，构造符合 `AndroidFreyaInitSpec` 的 `freya-init:{...}` JSON（`fallbackDbPath = <filesDir>/ptilo_rust.db`，`appPrivateRoot = <filesDir>`，`hasStoragePermission` 默认 `false`，仅用户授权后传 `true` 与合规 `platformOverrideRoot`）。
2. 如 NSH Android 宿主已接入 `ndk_context`，可在 `init_backend()` 前自动读取 `Context.getFilesDir()` 兜底；否则由 JS 启动前显式调用一次 `PtiloBackend.initAndroidPaths(...)`。

### 4.2 `nsh/workbench/src/ptiloBackend.ts`
1. 新增显式认证与后端状态区分类型（区分 `backend_unavailable` / `unauthenticated` / `session_expired` / `authenticated`），供 UI 精准提示。
2. 移除或显式标记 `fetchFeed("following" | "discover")` 对 `feed.walkthrough` 的静默兜底（至少在返回值中透传 `authFallback: true` 或抛给 UI 显示登录引导条，不以假数据掩盖未登录）。
3. 预留合规导入包装（如 `importSettingsBundle()` / 透传 `settings.import` 或对应 `auth.*` RPC），避免直接跨包访问其他 App 沙盒。

### 4.3 NSH 侧授权与登录引导 UI（复用 `nsh-m3@0.3.3`）
1. 参考 `_FreyaAndroidPermissionPrompt`：首次在 Android 启动且未登录时，弹出 `nsh-m3` `Dialog` 提供：
   - `"暂不授予"`（留在应用私有 `filesDir`，可游客浏览并提示未登录）
   - `"授予权限"` / `"导入配置"`（合规 SAF 目录选择或用户手动导入 JSON/凭证包）
   - `"应用内登录"`（直接在 NSH Android 完成 Pixiv / Booru 登录，凭证写入本应用私有 `filesDir`）
2. 不得绕过 Android 沙盒读取 `com.hibernalglow.*` 私有目录。

## 5. 宿主机验证命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh
nsh check --offline
# Android 构建与安装验证（需在具备 Cargo/NDK/ADB 的宿主机执行）
# bash scripts/package_android_nsh.sh --abi arm64-v8a
```

## 6. 变更与约束核对

- 新增文件：`nsh/migration/handoffs/20261228-0022_group-page-me-to-coordinator_v28-mob-nsh42-freya-r25.md`
- 未改动：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 及任何业务源码
- 未执行：`git commit`
- 阻塞项：沙箱环境无 `cargo` / Android NDK / 连接真机，需在宿主机落地代码并运行 `nsh check --offline` 与 Android APK 实机回归。
