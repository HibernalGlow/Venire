# V28-R64-NSH42-APK-REBUILD-VERIFY Handoff (`NSH-42`)

- **任务**: `V28-R64-NSH42-APK-REBUILD-VERIFY`
- **关联卡片**: `backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`（`NSH-42`）
- **Git HEAD**: `b4390061`（`docs(nsh): archive R63 NSH-55 capture preset CRUD handoff`）
- **日期**: `2026-12-28`
- **状态**: `BLOCKED_PARTIAL_VERIFY`（源码四项关键核对、脚本自测 `12/12` 与现存 `Venire.apk` 只读校验全部通过；因当前 `client:run_command` 沙箱拦截 `/Users/glow/.nsh/bin` 与 `/Volumes/BOX/rossi-target` 且 `package_android_nsh.sh` 默认路径与签名凭证缺失，`nsh check --offline` 与 `SKIP_RUST_BUILD=1` APK 重编未完成；未采集 Flutter/NSH 四联图与真机 `adb` 验证，**不得标为 `VERIFIED`**）
- **Git 提交**: 按要求**未执行 `git commit`**；未修改 `vendor/`、业务源码或共享热点文件

## 1. 检查结论总览

| 检查项 | 状态 | 实测证据 / 退出码 |
| :--- | :--- | :--- |
| 精简后 `App.tsx` | **PASS** | `wc -l nsh/workbench/App.tsx` → `434` 行（`<= 600` 行目标线）；壳层已拆分至 `DesktopDetailSidebarHost`、`AppWorkspacePages`、`appBackendController`、`appBubblesController`、`appNavHelpers` |
| 隐藏 Skwir | **PASS** | `App.tsx:66-67` 使用 `!isMobileOs && sharedStore.boolValue("wulfperlBackend.skwirEnabled", false)`；`normalizeNavId` / `resolveDesktopDestinations` / `resolveMobileDockTabs` 均透传 `skwirEnabled()`；现存 APK `skwir_entries: []` |
| 气泡主题修复 | **PASS** | `VenireSidebarWorkspaceBubbles.tsx` 与 `VenireWorkspaceSwitcherPopover.tsx` 均接入 `useVenireExpressiveTheme()`，使用 `expressive().colors`（`surfaceContainerLow` / `surfaceContainerLowest` / `secondaryContainer` / `outlineVariant` / `onSurface`）而非写死背景色 |
| 安全区与预测性返回 | **PARTIAL** | `App.tsx:21` 引入 `resolvePredictiveBackStep`，`App.tsx:184-205` 实现 `handleRootBackPress`；**待跟进**：① `App.tsx:55-56` 仍为 `safeTop = () => (isMobileOs ? 32 : 0)`、`safeBottom = () => (isMobileOs ? 20 : 0)` 硬编码回退；② `App.tsx:210` 存在 `void handleRootBackPress;`（尚未挂接 Android 原生返回事件回调） |
| `verify_android_nsh_apk.sh` 自测 | **PASS (exit=0)** | `bash nsh/workbench/scripts/test_verify_android_nsh_apk.sh` → `SUMMARY: 12 passed, 0 failed` |
| 现存 `Venire.apk` 只读校验 | **PASS (exit=0)** | `bash nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk --abi arm64-v8a --require-tools --json` → `ok: true`、`failures: 0` |
| `nsh check --offline` 基线 | **BLOCKED (exit=127)** | 沙箱内 `ls /Users/glow/.nsh/bin/` 与 `/Users/glow/.local/bin/nsh` 均报 `Operation not permitted`，执行 `nsh check --offline` 返回 `nsh: command not found`（`exit_code=127`） |
| `SKIP_RUST_BUILD=1` APK 重编 | **BLOCKED** | `/Volumes/BOX/rossi-target/aarch64-linux-android/release/libptilo_uniffi.so` 沙箱 `Operation not permitted`；`/Volumes/BOX/nsh-target/aarch64-linux-android/release/libptilo_uniffi.so` 不存在；`/Users/glow/Library/Android/sdk` 不存在（实际 SDK 在 `/opt/homebrew/share/android-commandlinetools`）；默认 `vendor/ptilo/flutter/android/app/Breeze-key.keystore` 缺失；`infisical` 不在 PATH |

## 2. 关键实测命令与输出

### 2.1 Zeron CLI 状态
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
- 退出码：`0`
- 输出要点：`Engine: running (pid 47117)`、`IPC: listening on 127.0.0.1:27654`、`Mode: synced`
- 补充：`/Users/glow/.local/zeron-cli/zeron tool list` → `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`（未读取 `~/.zeron` 私密数据）

### 2.2 APK 校验脚本自测
- 命令：`bash nsh/workbench/scripts/test_verify_android_nsh_apk.sh`
- 退出码：`0`
- 输出：`SUMMARY: 12 passed, 0 failed`

### 2.3 现存 `Venire.apk` 只读校验
- 命令：`bash nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk --abi arm64-v8a --require-tools --json`
- 退出码：`0`
- 产物：`nsh/workbench/.nsh/out-android/Venire.apk`（`76563459` bytes，`Dec 28 16:01`）
- 关键结果：
  - `expected_package` / `actual_package`: `io.github.hibernalglow.venire`
  - `abi`: `arm64-v8a`
  - `native_libs`: `["lib/arm64-v8a/libnsh.so", "lib/arm64-v8a/libptilo_uniffi.so"]`
  - `required_so_present`: `true`、`required_so_stored`: `true`（`ZIP_STORED=0`）、`required_so_size_bytes`: `59467272`
  - `skwir_entries`: `[]`
  - `signature_verified`: `true`
  - `signer_dn`: `CN=Breeze Release, OU=Breeze, O=HibernalGlow, C=US`
  - `cert_sha256`: `d0e198f57caa454a7e9424cc7595bfb434513f96c93a035c7b5f6d21e47e6ba1`

### 2.4 源码与签名环境探测
- `git status -s nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/bubbles/`：干净（无未提交改动）
- Keystore 实测：
  - `vendor/ptilo/flutter/android/app/Breeze-key.keystore`：不存在
  - `vendor/rossi/android/Breeze-key.keystore`：存在（`2712` bytes）
  - `flutter/apps/unified/android/.signing-backup/venire-release.keystore`：存在（`4456` bytes）
- 截图与四联图：本轮为 APK 重编校验任务，且无真机/无沙箱 NSH 跑道，未生成原图与 `compare_parity.py` 四联图（`MAE` / `Match(<=12)`：N/A）。

## 3. 阻塞项与剩余步骤（建议在无沙箱 Zeron 终端执行）

1. 在无沙箱本地终端执行基线检查：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   PATH="$HOME/.nsh/bin:/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$PATH" nsh check --offline
   ```
2. 补齐 `package_android_nsh.sh` 的 SDK 回退路径（`/opt/homebrew/share/android-commandlinetools`）并确认正式签名 Keystore 与凭据来源（`ANDROID_STORE_PASSWORD` / `ANDROID_KEY_PASSWORD` / `ANDROID_KEY_ALIAS` 或已登录 `infisical`）。
3. 确认 `/Volumes/BOX/rossi-target/aarch64-linux-android/release/libptilo_uniffi.so` 可读（若缺失则先以 `SKIP_RUST_BUILD=0` 编译一次 `ptilo-uniffi`），然后执行：
   ```bash
   ANDROID_HOME=/opt/homebrew/share/android-commandlinetools \
   KEYSTORE_PATH=/Users/glow/Base/Code/Freya/Venire/vendor/rossi/android/Breeze-key.keystore \
   SKIP_RUST_BUILD=1 \
   bash nsh/workbench/scripts/package_android_nsh.sh
   ```
4. 重编后再次运行 `verify_android_nsh_apk.sh --abi arm64-v8a --require-tools --json`，并在有设备连接时补跑 `--adb` 与 `App.tsx` 的原生 safe-area / back-press 挂接。
