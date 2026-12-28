# V28-R58-NSH42-ANDROID-SCRIPT-CHECK Handoff (`NSH-42`)

- **Task**: `V28-R58-NSH42-ANDROID-SCRIPT-CHECK`
- **Backlog Card**: `NSH-42` (`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`)
- **Date**: 2026-12-28
- **Status**: `CHECKED_WITH_FINDINGS`（脚本语法、`test_verify_android_nsh_apk.sh` 7/7、`ZIP_STORED` 与 Skwir 拦截 dry-run、`App.tsx` 瘦身后导入完整性均已核查通过；但发现 **1 项高风险默认路径缺失**与 **2 项中风险脚本改进项**，且未执行真实 APK 打包/真机验证与 GitHub 上传，**不标 `VERIFIED`**）
- **Boundaries Respected**: 仅做脚本核查与 `/tmp` 合成 APK dry-run；未修改 `vendor/`、未修改业务源码与脚本、未上传 GitHub、未执行 `git commit`。

## 1. 核查结论总览

| 核查维度 | 结论 | 关键证据与发现 |
| --- | --- | --- |
| 脚本语法与权限 | **通过** | `bash -n package_android_nsh.sh verify_android_nsh_apk.sh test_verify_android_nsh_apk.sh` 退出码 `0`；三者均具备 `-rwxr-xr-x` |
| CLI 边界自检 | **通过 (7/7)** | `./nsh/workbench/scripts/test_verify_android_nsh_apk.sh` 退出码 `0`，`SUMMARY: 7 passed, 0 failed` |
| Skwir 完全排除 | **通过（附 1 项误报风险）** | `nsh.json` 含 `venire-skwir-native`，但其 `Cargo.toml` 所有 macOS 依赖均在 `[target.'cfg(target_os = "macos")'.dependencies]` 下，`src/lib.rs` 中 `mod macos` 与 `#[native_components(macos)]` 均用 `#[cfg(target_os = "macos")]` 隔离（非 macOS 返回 `false` / `""`）；`App.tsx` 第 64 行 `!isMobileOs && ...` 禁用移动端 Skwir Tab。**脚本缺陷**：`package_android_nsh.sh:129` 与 `verify_android_nsh_apk.sh:255` 使用 `unzip -l ... \| grep -i 'skwir'`，会连同 `Archive: <path>` 头行一起匹配（dry-run 已复现），若 APK 路径含 `skwir` 会误报；建议改为 `unzip -Z1` |
| Infisical 签名指引 | **部分通过（含 1 项阻塞）** | 本机 `/opt/homebrew/bin/infisical` (`0.45.21`) 已安装；`sign_with_infisical_or_env` 兼容直传环境变量与 `infisical run --env="${INFISICAL_ENV:-prod}"`，无明文密钥回显。**阻塞项**：默认 `KEYSTORE_PATH=$REPO_ROOT/vendor/ptilo/flutter/android/app/Breeze-key.keystore` **不存在**；仓内实际存在 `vendor/rossi/android/Breeze-key.keystore`、`flutter/apps/unified/android/.signing-backup/venire-release.keystore`、`vendor/ptilo/androidApp/keystore.jks`。另仓内根目录、`nsh/`、`nsh/workbench/` 均无 `.infisical.json` |
| `libptilo_uniffi.so` `ZIP_STORED` 校验 | **通过** | `package_android_nsh.sh` 使用 `zip -u -0` + `zipalign -p -f 4`；`verify_android_nsh_apk.sh` 使用 Python `zipfile` 精确断言 `info.compress_type == 0`。合成 APK dry-run 验证通过（正常 `ZIP_STORED` 通过该项、`ZIP_DEFLATED=8` 被准确拦截） |
| `App.tsx` 瘦身后打包路径 | **通过** | `nsh/workbench/App.tsx` 共 **421 行**（<= 600 行要求）；`App.tsx` 及 `nsh/workbench/src/*.ts*` 共 **23 个文件**相对导入检查 **`Missing relative imports: []`**；`nsh.json` 包名 `io.github.hibernalglow.venire` 与 `verify_android_nsh_apk.sh` 默认 `EXPECTED_PKG` 一致；`vendor/ptilo/rust/Cargo.toml` 存在 |

## 2. 本机工具链与执行命令记录

| 命令 / 检查项 | 退出码 | 输出要点 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `bash -n nsh/workbench/scripts/*.sh`（Android 三脚本） | `0` | `SYNTAX_ALL_OK`；`App.tsx` 行数 `421` |
| `./nsh/workbench/scripts/test_verify_android_nsh_apk.sh` | `0` | `SUMMARY: 7 passed, 0 failed` |
| Python 合成 APK dry-run（3 用例） | `0` | `stored_clean`: `required_so_present=true`, `required_so_stored=true`, `skwir_entries=[]`；`deflated_so`: 捕获 `compress_type=8 (expected ZIP_STORED=0)`；`skwir_leak`: 捕获 `lib/arm64-v8a/libvenire_skwir_view.so` 及 `Archive: .../skwir_leak.apk` 头行误匹配 |
| 相对导入与路径探测 | `0` | `Checked files: 23`, `Missing relative imports: []`；`build/nsh/nsh-latest/bin/nsh` 存在；`cargo-ndk` 未安装（走 NDK clang 回退分支）；Homebrew Android SDK 位于 `/opt/homebrew/share/android-commandlinetools`（含 `build-tools/35.0.0,36.0.0,37.0.0` 与 `ndk/28.2.13676358,29.0.14206865`） |

## 3. 发现的问题与建议修复（供后续认领组处理）

1. **[高] `package_android_nsh.sh:26` 默认 keystore 路径失效**
   - 现状：`KEYSTORE_PATH="${KEYSTORE_PATH:-$REPO_ROOT/vendor/ptilo/flutter/android/app/Breeze-key.keystore}"`（文件不存在）。
   - 建议：与维护者确认正式签名文件后更新默认值（例如 `vendor/rossi/android/Breeze-key.keystore` 或 `flutter/apps/unified/android/.signing-backup/venire-release.keystore`），并在运行时通过 `KEYSTORE_PATH` 显式覆写。
2. **[中] `package_android_nsh.sh:31-42` `resolve_sdk_root()` 缺少 Homebrew SDK 候选路径**
   - 现状：仅查找 `$ANDROID_HOME`、`$ANDROID_SDK_ROOT`、`$HOME/Library/Android/sdk`、`/Users/glow/Library/Android/sdk`；而 `verify_android_nsh_apk.sh` 已支持 `/opt/homebrew/share/android-commandlinetools` 与 `/usr/local/share/android-commandlinetools`。
   - 建议：同步补齐上述两个候选路径，避免在本机未设置 `ANDROID_HOME` 时报错退出。
3. **[中] Skwir 拦截使用 `unzip -l` 存在路径名误报风险**
   - 现状：`package_android_nsh.sh:129` 与 `verify_android_nsh_apk.sh:255` 会把 `Archive: /path/containing/skwir/...` 也算作命中。
   - 建议：改为 `unzip -Z1 "$APK_PATH" | grep -i 'skwir'`，仅检查压缩包内部条目名。
4. **[低] 打包环境 `nsh` 与 `.infisical.json` 提示**
   - `package_android_nsh.sh:109` 直接调用 `nsh`，建议在未入 `PATH` 时回退到 `$REPO_ROOT/build/nsh/nsh-latest/bin/nsh`。
   - 当前仓库无 `.infisical.json`，使用 `infisical run` 时需确保在已 `infisical init` 的目录或显式传入 `--projectId`。

## 4. 阻塞项与未标 `VERIFIED` 说明

- 本轮按任务要求仅做脚本核查与 `/tmp` 合成 APK dry-run，未生成真实签名 APK、未在 Android 设备上实测、未上传 GitHub，也未生成 Flutter/NSH 四联图对比；因此不标为 `VERIFIED`。
- `nsh/workbench/scripts/package_android_nsh.sh` 在修复默认 `KEYSTORE_PATH` 与 `resolve_sdk_root()` 后即可进入正式端到端打包验证。
