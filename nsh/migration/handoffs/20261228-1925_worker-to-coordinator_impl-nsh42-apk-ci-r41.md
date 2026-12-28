# V28-IMPL-NSH42-APK-CI-R41 Handoff

- **Task**: `NSH-42` / `NSH-41` 打包脚本末尾自动只读自检与校验命令补记（R41）
- **Date**: 2026-12-28
- **Status**: `VERIFIED`（语法校验通过、改动最小化且向后兼容；未重跑全量打包，未触碰签名密钥）
- **Boundaries Respected**: 仅修改 `nsh/workbench/scripts/package_android_nsh.sh`、`backlog/tasks/nsh-41 - 构建最新-Android-APK-不含-Skwir-并上传至-GitHub-Draft-Release.md` 并新增本 handoff；未触碰 `App.tsx`、热文件、签名密钥；未执行 `git commit`。

## 1. 改动清单

1. **`nsh/workbench/scripts/package_android_nsh.sh`**
   - 在签名与 `unzip -l` 之后、`echo "OK: $APK_PATH"` 之前新增自动调用：
     ```bash
     VERIFY_SCRIPT="$WORKBENCH_DIR/scripts/verify_android_nsh_apk.sh"
     if [[ "${SKIP_VERIFY:-0}" != "1" && -x "$VERIFY_SCRIPT" ]]; then
       echo "==> Running read-only APK self-check (verify_android_nsh_apk.sh)"
       "$VERIFY_SCRIPT" "$APK_PATH" --abi "$ANDROID_ABI" --require-tools
     fi
     ```
   - 向后兼容：支持 `SKIP_VERIFY=1` 跳过；若脚本不存在或无执行权限则自动跳过不阻断旧流程；零密钥输出。
   - 保持 `+x` 可执行权限，`bash -n` 通过。

2. **`backlog/tasks/nsh-41 - 构建最新-Android-APK-不含-Skwir-并上传至-GitHub-Draft-Release.md`**
   - 在不改动原有已完成 AC 勾选的前提下，追加 `## Post-Release Verification Command (NSH-42 R41)` 小节，记录人类可读（`--require-tools --adb`）与 CI 机器可读（`--require-tools --json`）两条独立校验命令。

## 2. 校验结果（`exit 0`）

- `bash -n nsh/workbench/scripts/package_android_nsh.sh` → `package_script_syntax_ok`
- `bash -n nsh/workbench/scripts/verify_android_nsh_apk.sh` → `verify_script_syntax_ok`
- （既定 APK 只读实测已在 R39/R40 验证 5/5 通过，`ok: true, failures: 0`。）
