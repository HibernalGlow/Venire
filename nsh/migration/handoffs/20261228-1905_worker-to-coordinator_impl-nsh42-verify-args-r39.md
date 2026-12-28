# V28-IMPL-NSH42-VERIFY-ARGS-R39 Handoff

- **Task**: `NSH-42` `verify_android_nsh_apk.sh` macOS Homebrew Android SDK & OpenJDK 自动发现实作（R39）
- **Date**: 2026-12-28
- **Status**: `VERIFIED`（`--require-tools` 5/5 全项通过，`exit 0`）
- **Boundaries Respected**: 仅修改 `nsh/workbench/scripts/verify_android_nsh_apk.sh` 并新增本 handoff；未触碰 `App.tsx`、`package_android_nsh.sh`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；脚本纯只读、零密钥；未执行 `git commit`。

## 1. 代码改动（`nsh/workbench/scripts/verify_android_nsh_apk.sh`）

1. 扩展 `resolve_sdk_root()` 追加 `/opt/homebrew/share/android-commandlinetools` 与 `/usr/local/share/android-commandlinetools`。
2. 新增 `resolve_build_tool(tool)`：依次遍历 `ANDROID_HOME`、`ANDROID_SDK_ROOT`、`$HOME/Library/Android/sdk`、`/Users/glow/Library/Android/sdk`、`/opt/homebrew/share/android-commandlinetools`、`/usr/local/share/android-commandlinetools` 下的 `build-tools/*/`, 选取版本最新的可执行 `aapt2` / `apksigner`。
3. 新增 `resolve_java_home()`：当 `java` 不可用时自动探测 Homebrew `openjdk@21` / `openjdk@17` / `openjdk` 与 `/Library/Java/JavaVirtualMachines/openjdk-{21,17}.jdk/Contents/Home`，供 `apksigner` 执行只读签名校验。

## 2. 实跑验证结果（`--require-tools`，`exit 0`）

执行：
```bash
./nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk --require-tools
```

输出摘要：
- `bash_syntax_ok`
- `[1/5] OK`: `Found APK (76563459 bytes)`
- `[2/5] OK`: `Package name matches: io.github.hibernalglow.venire`（自动发现 `/opt/homebrew/share/android-commandlinetools/build-tools/*` 下的 `aapt2`）
- `[3/5] OK`: `lib/arm64-v8a/libnsh.so`（`32860240` bytes）、`lib/arm64-v8a/libptilo_uniffi.so`（`59467272` bytes，`ZIP_STORED`）
- `[4/5] OK`: `Zero Skwir entries in APK archive`
- `[5/5] OK`: `APK signature verified`
  - Signer DN: `CN=Breeze Release, OU=Breeze, O=HibernalGlow, C=US`
  - SHA-256 digest: `d0e198f57caa454a7e9424cc7595bfb434513f96c93a035c7b5f6d21e47e6ba1`
  - SHA-1 digest: `30e6ca03e3e045acc76edf054cf58dd8aa5d9283`
  - MD5 digest: `1a2f44771dc43efca989c5461f4a36d3`
