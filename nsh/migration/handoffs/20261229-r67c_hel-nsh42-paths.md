# V28-R67C-HEL-NSH42-PACKAGE-PATHS Handoff (`NSH-42`)

- **任务**: `V28-R67C-HEL-NSH42-PACKAGE-PATHS`
- **依据**: `nsh/migration/handoffs/20261228-r64_nsh42-apk-rebuild.md`
- **关联卡片**: `NSH-42`
- **日期**: `2026-12-28`（文件名按任务要求为 `20261229-r67c_hel-nsh42-paths.md`）
- **状态**: `PARTIAL_DONE_NOT_VERIFIED`（`package_android_nsh.sh` 的 Android SDK 默认探测路径与缺失环境变量提示已完善并通过语法校验、路径探测实测及 `test_verify_android_nsh_apk.sh` `12/12` 自测；完整 APK 重编、签名与真机 `adb` 校验仍待宿主提供签名凭据与构建产物后复跑，**不得标为 `VERIFIED`**）
- **Git 提交**: 按要求**未执行 `git commit`**；未修改 `vendor/` 与 `nsh/workbench/App.tsx`（实测 `436` 行，`<= 600` 行）

## 1. 修改内容

仅修改 `nsh/workbench/scripts/package_android_nsh.sh`（保持可执行权限 `100755`）：

1. **Android SDK 默认探测路径扩展（`resolve_sdk_root`）**
   - 在 `$ANDROID_HOME`、`$ANDROID_SDK_ROOT`、`$HOME/Library/Android/sdk`、`/Users/glow/Library/Android/sdk` 之后追加：
     - `/opt/homebrew/share/android-commandlinetools`
     - `/usr/local/share/android-commandlinetools`
   - 未找到 SDK 时，错误提示列出已检查的默认路径并提示设置 `ANDROID_HOME` 或 `ANDROID_SDK_ROOT`。
2. **`build-tools` / `ndk` 安全查找与工具缺失提示**
   - `BUILD_TOOLS_DIR` 与 `NDK_ROOT` 的 `find` 管道补充 `|| true`，避免在 `set -euo pipefail` 下于可读错误输出前静默退出。
   - `ZIPALIGN` / `APKSIGNER` 使用 `${BUILD_TOOLS_DIR:+$BUILD_TOOLS_DIR/...}`，缺失或不可执行时提示检查 `$SDK_ROOT` 下的 `build-tools` 或显式设置 `ZIPALIGN` / `APKSIGNER`。
   - 缺失 `NDK_ROOT` 时提示设置 `ANDROID_NDK_HOME` 或安装 `cargo-ndk`。
3. **缺失产物与环境变量提示完善**
   - `SO_SRC` 缺失时提示设置 `PTILO_UNIFFI_SO`、`CARGO_TARGET_DIR` 或使用 `SKIP_RUST_BUILD=0`。
   - `SKIP_NSH_PACKAGE != 1` 时先检查 `command -v nsh`，缺失时提示将 `$HOME/.nsh/bin` 加入 `PATH` 或使用 `SKIP_NSH_PACKAGE=1`。
   - `APK_PATH` 缺失时提示设置 `APK_PATH`、`OUT_DIR` 或使用 `SKIP_NSH_PACKAGE=0`。
   - `sign_with_infisical_or_env()` 精确列出缺失的环境变量（`ANDROID_STORE_PASSWORD` / `ANDROID_KEY_PASSWORD` / `ANDROID_KEY_ALIAS`）及 `INFISICAL_ENV`。
   - `KEYSTORE_PATH` 缺失时提示设置 `KEYSTORE_PATH`，并标注仓库内候选路径 `vendor/rossi/android/Breeze-key.keystore`（未擅自变更默认 keystore）。

## 2. 实测命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :---: | :--- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| 规则与 SDK 核查 | `wc -l nsh/workbench/App.tsx && git status -s && ls -la /opt/homebrew/share/android-commandlinetools` | `0` | `App.tsx` 为 `436` 行（`<= 600`）；`/opt/homebrew/share/android-commandlinetools` 存在且含 `build-tools`、`ndk`、`platform-tools`、`platforms` |
| 语法与自测 | `chmod +x nsh/workbench/scripts/package_android_nsh.sh && bash -n nsh/workbench/scripts/package_android_nsh.sh && echo "SYNTAX_OK" && bash nsh/workbench/scripts/test_verify_android_nsh_apk.sh` | `0` | `SYNTAX_OK`；`SUMMARY: 12 passed, 0 failed` |
| 无 `ANDROID_HOME` 探测实测 | `env -u ANDROID_HOME -u ANDROID_SDK_ROOT -u ANDROID_STORE_PASSWORD -u ANDROID_KEY_PASSWORD -u ANDROID_KEY_ALIAS SKIP_RUST_BUILD=1 PTILO_UNIFFI_SO=/tmp/__nonexistent_libptilo_uniffi.so bash nsh/workbench/scripts/package_android_nsh.sh` | `1`（预期） | 自动命中 `/opt/homebrew/share/android-commandlinetools` 并通过 `zipalign`/`apksigner` 检查，随后输出：`error: missing libptilo_uniffi.so at /tmp/__nonexistent_libptilo_uniffi.so. Set PTILO_UNIFFI_SO or CARGO_TARGET_DIR (or run with SKIP_RUST_BUILD=0).` |

## 3. 待宿主复跑项（本轮未标记 VERIFIED）

1. 在宿主终端确认 `$HOME/.nsh/bin`、`nsh check --offline` 与 `/Volumes/BOX/rossi-target/aarch64-linux-android/release/libptilo_uniffi.so` 可访问。
2. 确认正式签名 keystore（`KEYSTORE_PATH`）与凭据来源（`ANDROID_STORE_PASSWORD` / `ANDROID_KEY_PASSWORD` / `ANDROID_KEY_ALIAS` 或已登录 `infisical`）。
3. 执行完整重编与校验：
   ```bash
   KEYSTORE_PATH=/Users/glow/Base/Code/Freya/Venire/vendor/rossi/android/Breeze-key.keystore \
   SKIP_RUST_BUILD=1 \
   bash nsh/workbench/scripts/package_android_nsh.sh
   ```
   重编完成后复跑 `verify_android_nsh_apk.sh --abi arm64-v8a --require-tools --json`，并在有设备连接时补跑真机 `adb` 验证。
