# Hand-off: `[V28-ANDROID-RUST-R2]` — Android `target_os` 动态库加载修复与 `package_android_nsh.sh`

- **From**: `@worker`
- **To**: `@coordinator`
- **Timestamp**: `2026-12-28T23:31:00-08:00`
- **Task**: `V28-ANDROID-RUST-R2`
- **Status**: `CODE_READY`（宿主机需实跑 `package_android_nsh.sh` 完成交叉编译、嵌入与重签）

## 1. 改动文件

仅修改指定 2 个 `lib.rs` 并新增 `package_android_nsh.sh`，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`：

1. `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`
   - `dylib_filename()`：`#[cfg(target_os = "linux")]` 扩展为 `#[cfg(any(target_os = "linux", target_os = "android"))]`，Android 返回 `"libptilo_uniffi.so"`（不再落入 `.dll` 分支）。
   - `candidate_lib_paths()`：新增 `#[cfg(target_os = "android")]` 优先追加裸 soname `PathBuf::from(dylib_filename())`（即 `"libptilo_uniffi.so"`），保留 `PTILO_NATIVE_LIB` 显式覆盖；桌面路径以 `#[cfg(not(target_os = "android"))]` 隔离。
   - `init_backend()`：关键修复 — Android 裸 soname（`path.components().count() == 1`）跳过 `!path.is_file()` 拦截，直接交给 bionic 链接器命名空间解析 APK `lib/<abi>/libptilo_uniffi.so`。
2. `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`
   - 同构修复 `dylib_filename()`（Android 返回 `"libvenire_wulfperl_ffi.so"`）、`candidate_lib_paths()` 与 `init_ffi()` 裸 soname `is_file()` 跳过逻辑。
3. `nsh/workbench/scripts/package_android_nsh.sh`（已 `chmod +x`）
   - 交叉编译 `vendor/ptilo/rust` 下 `-p ptilo-uniffi`（`aarch64-linux-android` / `arm64-v8a`，`release`，默认 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`，**不含 Skwir**；兼容 `cargo-ndk` 与直接 `NDK clang` 回退）。
   - 打包/复用 `Venire.apk`，清理旧 `META-INF/*.SF|RSA|DSA|MANIFEST.MF`，以 `-u -0`（未压缩）嵌入 `lib/arm64-v8a/libptilo_uniffi.so`（兼容 `extractNativeLibs=false`），并断言 APK 内无任何 `skwir` 产物。
   - `zipalign -p -f 4` 对齐后，通过 `infisical run`（或环境变量 `ANDROID_STORE_PASSWORD`/`ANDROID_KEY_PASSWORD`/`ANDROID_KEY_ALIAS`）使用 `Breeze-key.keystore` 重签名。
   - 签名后执行 `apksigner verify --print-certs` 与 `unzip -l "$APK_PATH" "lib/$ANDROID_ABI/*.so"` 校验。

## 2. 命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `chmod +x nsh/workbench/scripts/package_android_nsh.sh && bash -n ...` | `0` | `SCRIPT_SYNTAX_OK` |
| `unzip -l nsh/workbench/.nsh/out-android/Venire.apk "lib/*/*.so"` | `0` | 仅含 `lib/arm64-v8a/libnsh.so`（`32,862,752` bytes），证实缺少 `libptilo_uniffi.so` |
| `ls -la /Volumes/BOX/rossi-target/aarch64-linux-android/release/libptilo_uniffi.so` | `0`（stderr 报 `Operation not permitted`） | 沙盒受限，无法直接读取外置构建目录或调用宿主机 `rustup`/Android SDK |

## 3. 阻塞与宿主机执行命令

当前执行沙盒无 `rustup`、`infisical`、Android SDK/NDK 可见路径，且 `/Volumes/BOX/rossi-target` 返回 `Operation not permitted`，因此**未在本回合实际重打 APK**。请在宿主机终端（或有完整权限的 runner）直接执行：

```bash
bash nsh/workbench/scripts/package_android_nsh.sh
# 若已有最新 Venire.apk 仅需编入并重签：
SKIP_NSH_PACKAGE=1 bash nsh/workbench/scripts/package_android_nsh.sh
```
