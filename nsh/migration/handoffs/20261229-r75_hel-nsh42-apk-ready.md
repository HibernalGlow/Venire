# V29-R75-HEL-NSH42-APK-CHECK Handoff (`NSH-42`)

- **任务**: `V29-R75-HEL-NSH42-APK-CHECK`
- **关联卡片**: `NSH-42`（前置核查：`nsh/migration/handoffs/20261229-r71_neon-nsh42-app-back.md`）
- **Git HEAD**: `9d5aa7dd`（注：`r71` 记录时为 `2c556bc4`）
- **日期**: `2026-12-29`
- **状态**: `BLOCKED_HOST_REBUILD`（**不得标为 `VERIFIED`**；已完成只读脚本核查、`test_verify_android_nsh_apk.sh` 全量通过及旧版 `Venire.apk` 只读校验，但重建包含 `r71` 接线的新版 `Venire.apk` 仍存在明确工具链缺项、默认 keystore 路径错配与沙箱 `~/.nsh/bin` 拦截）
- **Git 提交 / 改动边界**: 按要求**未执行 `git commit`**；未修改任何源码、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，仅新增本 handoff 文件。

## 1. 只读核查摘要

### 1.1 `nsh/workbench/scripts/package_android_nsh.sh`（9,038 B，`-rwxr-xr-x`）
- 语法检查：`bash -n` 通过（exit `0`）。
- 流程完整：交叉编译 `ptilo-uniffi`（`aarch64-linux-android`，API 24，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）→ `nsh package --target android --abi arm64-v8a --offline -o "$OUT_DIR"` → 剔除旧 `META-INF/*` 并以 `zip -u -0`（`ZIP_STORED` 未压缩）注入 `lib/arm64-v8a/libptilo_uniffi.so` → 零 Skwir 校验 → `zipalign -p -f 4` → `apksigner sign`（环境变量或 `infisical run --env=${INFISICAL_ENV:-prod}`）→ `apksigner verify` + `unzip -l` + 自动调用 `verify_android_nsh_apk.sh --require-tools`。
- **发现的脚本默认路径缺口（第 25 行）**：默认 `KEYSTORE_PATH` 指向 `$REPO_ROOT/vendor/ptilo/flutter/android/app/Breeze-key.keystore`，**实际不存在（`FILE_MISSING`）**；仓库中真实存在的签名文件为 `vendor/rossi/android/Breeze-key.keystore`（2.6K，Dec 28 15:08）。宿主重建时必须显式传入 `KEYSTORE_PATH`（或后续单独立项修正默认值）。

### 1.2 `nsh/workbench/scripts/verify_android_nsh_apk.sh`（11,495 B，`-rwxr-xr-x`）
- 语法检查：`bash -n` 通过（exit `0`）。
- 严格只读、零密钥、支持 `--abi` / `--pkg` / `--adb` / `--require-tools` / `--json`。
- 可自动解析 `/opt/homebrew/share/android-commandlinetools/build-tools/{35.0.0,36.0.0,37.0.0}` 下的 `aapt2`、`apksigner`、`zipalign`。

### 1.3 `nsh/migration/handoffs/20261229-r71_neon-nsh42-app-back.md` 与当前源码状态
- 行数核查：`nsh/workbench/App.tsx` = `437` 行（`<= 460` 目标线，`<= 600` 红线）；`src/appMobileShell.ts` = `189` 行；`src/appMobileShell.test.ts` = `232` 行。
- `r71` 当前状态为 `READY_FOR_HOST_NSH_VERIFY`（**非 `VERIFIED`**）：`bun` 转译与 `13/13` 契约单测已通过，但宿主 `nsh check --offline --format json` 与 `nsh test` 仍待无沙箱终端复跑。

### 1.4 现有 `nsh/workbench/.nsh/out-android/Venire.apk`（76,563,459 B / 73M，Dec 28 16:01）
- 只读运行 `verify_android_nsh_apk.sh --json`：**exit `0`**，`ok: true`，`failures: 0`。
  - `actual_package`: `io.github.hibernalglow.venire`（匹配）
  - `native_libs`: `lib/arm64-v8a/libnsh.so`, `lib/arm64-v8a/libptilo_uniffi.so`
  - `required_so_stored`: `true`（`59,467,272` bytes，`ZIP_STORED`）
  - `skwir_entries`: `[]`（零 Skwir 残留）
  - `signature_verified`: `true`
  - `signer_dn`: `CN=Breeze Release, OU=Breeze, O=HibernalGlow, C=US`
  - `cert_sha256`: `d0e198f57caa454a7e9424cc7595bfb434513f96c93a035c7b5f6d21e47e6ba1`
- **时效说明**：该 APK 构建于 `Dec 28 16:01`，**不包含 `2026-12-29` `r71` 接入的真实 `safeArea` / `BackHandler` 改动**，需重建。

## 2. 实测命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| Zeron CLI 连接检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| 校验脚本自测 | `bash /Users/glow/Base/Code/Freya/Venire/nsh/workbench/scripts/test_verify_android_nsh_apk.sh` | `0` | `SUMMARY: 12 passed, 0 failed` |
| 脚本语法与环境盘点 | `bash -n` + SDK/NDK/二进制/文件/环境变量只读检查 | `0` | 见第 3 节完整清单 |
| `nsh` 目录访问检查 | `ls -la /Users/glow/.nsh/bin` | `1` | **沙箱拦截**：`Operation not permitted` |
| 现有 APK 只读自检 | `bash nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk --json` | `0` | `ok: true`, `failures: 0`, `skwir_entries: []`, `signature_verified: true` |

## 3. 重建 `Venire.apk` 完整就绪度清单与缺项

| 项目 | 状态 | 实测详情 |
| :--- | :--- | :--- |
| `package_android_nsh.sh` / `verify_android_nsh_apk.sh` 权限与语法 | **READY** | 均 `-rwxr-xr-x`，`bash -n` OK |
| `test_verify_android_nsh_apk.sh` 自测 | **READY** | `12 passed, 0 failed`（exit `0`） |
| Android SDK & build-tools | **READY** | `/opt/homebrew/share/android-commandlinetools/build-tools/{35.0.0,36.0.0,37.0.0}`，含 `aapt2` / `apksigner` / `zipalign` |
| Android NDK | **READY** | `/opt/homebrew/share/android-commandlinetools/ndk/{28.2.13676358,29.0.14206865}`（注：`ANDROID_NDK_HOME` 未设置） |
| 基础工具链 (`cargo`, `rustup`, `infisical`, `zip`, `unzip`, `python3`, `java`, `adb`) | **READY** | 均在 `PATH` 可用 |
| `vendor/ptilo/rust/Cargo.toml` | **READY** | 存在（1.7K） |
| 签名 Keystore 文件 | **PARTIAL / 路径错配** | 脚本默认 `vendor/ptilo/flutter/android/app/Breeze-key.keystore` 不存在；实际位于 `vendor/rossi/android/Breeze-key.keystore`（2.6K） |
| `nsh` CLI（打包 & 类型检查） | **BLOCKED (沙箱)** | `/Users/glow/.nsh/bin` 返回 `Operation not permitted`，待宿主终端执行 |
| `r71` `nsh check` / `nsh test` | **PENDING (宿主)** | 未在宿主原生 `nsh` runner 复跑 |
| Rust `aarch64-linux-android` target | **MISSING** | `rustup target list --installed \| grep -i android` 返回 `NO_ANDROID_RUST_TARGET` |
| `cargo-ndk` | **MISSING (有回退)** | 未安装；脚本可回退使用 `ANDROID_NDK_HOME` LLVM clang 交叉编译 |
| 预编译 `libptilo_uniffi.so` | **MISSING** | `/Volumes/BOX/rossi-target/aarch64-linux-android/release/libptilo_uniffi.so` 与 `nsh/workbench/.nsh/out-android/jniLibs/arm64-v8a/libptilo_uniffi.so` 均不存在（若复用旧 APK 内 `59,467,272` B `.so` 仅可临时验证，完整重建需 Rust 产出） |
| 签名环境变量 / Infisical 会话 | **MISSING / 未核验** | `ANDROID_STORE_PASSWORD`、`ANDROID_KEY_PASSWORD`、`ANDROID_KEY_ALIAS` 均未设置；`infisical` 命令存在但未验证登录态 |
| 当前 `Venire.apk` 时效性 | **STALE** | `Dec 28 16:01` 旧包，不含 `r71` 改动 |

## 4. 宿主重建建议命令（待无沙箱终端执行）

```bash
cd /Users/glow/Base/Code/Freya/Venire

# 1. 先完成 r71 宿主验证
(cd nsh/workbench && PATH="$HOME/.nsh/bin:/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$PATH" nsh check --offline --format json)
(cd nsh/workbench && PATH="$HOME/.nsh/bin:/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$PATH" nsh test src/appMobileShell.test.ts Nsh42SafeArea.test.tsx Nsh42ShellContract.test.tsx PredictiveBackShowcase.test.tsx)

# 2. 若需完整交叉编译 ptilo-uniffi
rustup target add aarch64-linux-android

# 3. 执行打包与重签（显式指定真实 keystore 与 NDK）
ANDROID_HOME=/opt/homebrew/share/android-commandlinetools \
ANDROID_NDK_HOME=/opt/homebrew/share/android-commandlinetools/ndk/28.2.13676358 \
KEYSTORE_PATH=/Users/glow/Base/Code/Freya/Venire/vendor/rossi/android/Breeze-key.keystore \
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target \
PATH="$HOME/.nsh/bin:/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$PATH" \
bash nsh/workbench/scripts/package_android_nsh.sh
```
