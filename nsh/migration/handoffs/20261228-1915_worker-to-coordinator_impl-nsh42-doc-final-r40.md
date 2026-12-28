# V28-IMPL-NSH42-DOC-FINAL-R40 Handoff

- **Task**: `NSH-42` `verify_android_nsh_apk.sh` 新增可选 `--json` 机器可读输出模式（R40）
- **Date**: 2026-12-28
- **Status**: `VERIFIED`（`--json --require-tools` 与默认模式均 `exit 0`，JSON 通过 `python3 -m json.tool` 校验）
- **Boundaries Respected**: 仅修改 `nsh/workbench/scripts/verify_android_nsh_apk.sh` 并新增本 handoff；未修改默认输出行为、未打印任何密钥、未触碰 `App.tsx` / `package_android_nsh.sh` / 热点文件；未执行 `git commit`。

## 1. 改动摘要

- `nsh/workbench/scripts/verify_android_nsh_apk.sh`（10501 bytes，`chmod +x`）：
  - 新增 `--json` 参数（默认 `JSON_MODE=0`，保持既有文本输出不变）。
  - `--json` 模式下通过 Python `json.dumps` 输出单一合法 JSON 对象，字段包含：`ok`、`failures`、`apk_path`、`apk_exists`、`apk_size_bytes`、`expected_package`、`actual_package`、`abi`、`required_so`、`required_so_present`、`required_so_stored`、`required_so_size_bytes`、`native_libs`、`skwir_entries`、`signature_verified`、`signer_dn`、`cert_sha256`、`messages`。
  - 退出码与 `failures` 严格一致（`0` 通过 / `1` 失败）。

## 2. 实跑验证（`exit 0`）

- `bash -n nsh/workbench/scripts/verify_android_nsh_apk.sh` → `bash_syntax_ok`
- `./nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk --require-tools --json` → `json_valid_ok`：
  - `ok: true`, `failures: 0`
  - `actual_package: "io.github.hibernalglow.venire"`
  - `native_libs: ["lib/arm64-v8a/libnsh.so", "lib/arm64-v8a/libptilo_uniffi.so"]`
  - `required_so_present: true`, `required_so_stored: true`, `required_so_size_bytes: 59467272`
  - `skwir_entries: []`
  - `signature_verified: true`, `cert_sha256: "d0e198f57caa454a7e9424cc7595bfb434513f96c93a035c7b5f6d21e47e6ba1"`
- 默认文本模式复跑 → `DONE: All read-only APK checks passed.`
