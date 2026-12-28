# V28-IMPL-NSH42-SCRIPTS-TEST-R43 Handoff

- **Task**: `NSH-42` `verify_android_nsh_apk.sh` CLI 参数校验加固与无依赖自检脚本（R43）
- **Date**: 2026-12-28
- **Status**: `VERIFIED`（7/7 边界用例全部通过，`exit 0`）
- **Boundaries Respected**: 仅修改 `nsh/workbench/scripts/verify_android_nsh_apk.sh`、新建 `nsh/workbench/scripts/test_verify_android_nsh_apk.sh` 并新增本 handoff；未触碰 `App.tsx`、`package_android_nsh.sh` 等文件；未执行 `git commit`。

## 1. 修复与新增内容

1. **`nsh/workbench/scripts/verify_android_nsh_apk.sh`**
   - `--abi` 与 `--pkg` 缺失参数值或误接下一个 `-*` 选项时，输出清晰的中英文错误提示并以 **`exit 2`** 退出（避免 `set -u` 抛出 `unbound variable`）。
   - 未知 `-*` 参数不再静默当成 `APK_PATH`，而是输出清晰中英文提示并以 **`exit 2`** 退出。
   - 不存在的 APK 路径在文本模式与 `--json` 模式下均稳定返回 **`exit 1`**（`--json` 输出合法 JSON，`ok: false, apk_exists: false`）。

2. **`nsh/workbench/scripts/test_verify_android_nsh_apk.sh`**（新增，2879 bytes，`chmod +x`）
   - 纯无依赖自检脚本（无需 Android SDK、`adb`、真实 APK 或签名密钥），覆盖 7 项 CLI 边界用例。

## 2. 实跑验证结果（`exit 0`）

执行 `./nsh/workbench/scripts/test_verify_android_nsh_apk.sh`：

- `verify_syntax_ok`
- `selftest_syntax_ok`
- `PASS [help]: exit=0, contains='Usage:'`
- `PASS [missing_abi_value]: exit=2, contains='--abi requires a value'`
- `PASS [abi_flag_as_value]: exit=2, contains='--abi requires a value'`
- `PASS [missing_pkg_value]: exit=2, contains='--pkg requires a value'`
- `PASS [unknown_option]: exit=2, contains='Unknown option'`
- `PASS [missing_apk_text]: exit=1, contains='APK not found'`
- `PASS [missing_apk_json]: exit=1, valid JSON with ok=false & apk_exists=false`
- `SUMMARY: 7 passed, 0 failed`
