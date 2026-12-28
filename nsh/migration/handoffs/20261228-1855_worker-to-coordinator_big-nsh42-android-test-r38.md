# V28-BIG-NSH42-ANDROID-TEST-R38 Handoff

- **Task**: `NSH-42` Android `adb` 冒烟与只读 APK 校验脚本（R38）
- **Date**: 2026-12-28
- **Status**: `PASS_WITH_SANDBOX_WARN`（只读脚本创建并通过语法检查与真实 APK 实测；沙盒内无 `aapt2`/`apksigner`，包名与签名指纹待宿主机带 `--require-tools` 复核）
- **Boundaries Respected**: 未修改 `package_android_nsh.sh`（`git diff --stat` 为空）、未修改 `App.tsx`/`theme.json`/`venire-ui/src/index.ts`/`ledger/`/`vendor/`/`flutter/`；脚本**零密钥、纯只读**；未执行 `git commit`。

## 1. 新增只读检查脚本

- `nsh/workbench/scripts/verify_android_nsh_apk.sh`（6162 bytes，`chmod +x`，`bash -n` 通过）
  - **支持参数**：`[path/to/Venire.apk]`、`--abi <abi>`（默认 `arm64-v8a`）、`--pkg <id>`（默认 `io.github.hibernalglow.venire`）、`--adb`（只读设备连接/安装态检查与 logcat 命令提示）、`--require-tools`（缺少 `aapt2`/`apksigner` 时按失败退出，适合宿主机/CI 门禁）。
  - **五项只读检查**：
    1. APK 文件存在性与字节大小；
    2. `aapt2 dump badging` 校验包名等于 `io.github.hibernalglow.venire`；
    3. `unzip -l` 列出全部 `.so`，并使用 Python `zipfile` 断言 `lib/arm64-v8a/libptilo_uniffi.so` 存在且为 `ZIP_STORED`（`compress_type=0`，未压缩）；
    4. `unzip -l | grep -i 'skwir'` 断言 **0 个 Skwir 产物**；
    5. `apksigner verify --print-certs` 校验签名与打印 SHA-256 证书指纹。

## 2. 对现有真实 APK 的实测结果（`exit 0`）

执行：`./nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk`

- `[1/5]` **OK**：`Found APK (76563459 bytes)`
- `[2/5]` **WARN**：沙盒内未找到 `aapt2`，跳过包名解析（宿主机加 `--require-tools` 复核）
- `[3/5]` **OK**：仅含 2 个 `arm64-v8a` 原生库：
  - `lib/arm64-v8a/libnsh.so`（`32860240` bytes）
  - `lib/arm64-v8a/libptilo_uniffi.so`（`59467272` bytes，`ZIP_STORED` 无压缩）
- `[4/5]` **OK**：`Zero Skwir entries in APK archive`
- `[5/5]` **WARN**：沙盒内未找到 `apksigner`，跳过签名指纹校验（宿主机加 `--require-tools` 复核）

## 3. 宿主机完整门禁与 `adb` 冒烟命令

```bash
cd nsh/workbench && ./scripts/verify_android_nsh_apk.sh .nsh/out-android/Venire.apk --require-tools --adb
```
