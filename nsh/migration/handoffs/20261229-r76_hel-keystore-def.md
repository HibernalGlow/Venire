# V29-R76-HEL-NSH42-KEYSTORE-DEFAULT Handoff (`NSH-42`)

- **任务**: `V29-R76-HEL-NSH42-KEYSTORE-DEFAULT`
- **关联卡片**: `NSH-42`（前置核查：`nsh/migration/handoffs/20261229-r75_hel-nsh42-apk-ready.md`）
- **Git HEAD**: `9d5aa7dd`
- **日期**: `2026-12-29`
- **状态**: `DONE`（仅针对本任务 `KEYSTORE_PATH` 默认探测逻辑修正、`bash -n` 与 `test_verify_android_nsh_apk.sh` 自测；完整 APK 重建仍需宿主补齐 `r75` 记录的 Rust Android target / `nsh` CLI / 签名凭据）
- **Git 提交 / 改动边界**: 按要求**未执行 `git commit`**；仅修改 `nsh/workbench/scripts/package_android_nsh.sh`（恢复 `-rwxr-xr-x`）并新增本 handoff 文件。未改动 `nsh/workbench/App.tsx`（`437` 行 `<= 600`）、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

## 1. 改动内容

修正 `nsh/workbench/scripts/package_android_nsh.sh` 第 25 行默认 `KEYSTORE_PATH` 探测逻辑，保留显式环境变量优先：

```bash
if [[ -z "${KEYSTORE_PATH:-}" ]]; then
  if [[ -f "$REPO_ROOT/vendor/ptilo/flutter/android/app/Breeze-key.keystore" ]]; then
    KEYSTORE_PATH="$REPO_ROOT/vendor/ptilo/flutter/android/app/Breeze-key.keystore"
  elif [[ -f "$REPO_ROOT/vendor/rossi/android/Breeze-key.keystore" ]]; then
    KEYSTORE_PATH="$REPO_ROOT/vendor/rossi/android/Breeze-key.keystore"
  else
    KEYSTORE_PATH="$REPO_ROOT/vendor/ptilo/flutter/android/app/Breeze-key.keystore"
  fi
fi
```

- 实测仓库文件：
  - `vendor/ptilo/flutter/android/app/Breeze-key.keystore`：不存在（`No such file or directory`）
  - `vendor/rossi/android/Breeze-key.keystore`：存在（`2712` bytes，`Dec 28 15:08`）
- 逻辑优先级：显式 `KEYSTORE_PATH` 环境变量 > `vendor/ptilo/flutter/android/app/Breeze-key.keystore` > `vendor/rossi/android/Breeze-key.keystore` > 回退默认路径供缺失报错。
- 权限修复：编辑工具曾将脚本权限改为 `100644`，已通过 `chmod +x` 恢复为 `100755`。

## 2. 实测命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果 |
| :--- | :--- | :--- | :--- |
| Zeron CLI 连接检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| 仓库 keystore 存在性 | `ls -la "$PWD/vendor/ptilo/flutter/android/app/Breeze-key.keystore" "$PWD/vendor/rossi/android/Breeze-key.keystore"` | `0` | `ptilo` 缺失；`rossi` 存在（`2712` B） |
| 打包脚本语法检查 | `bash -n nsh/workbench/scripts/package_android_nsh.sh` | `0` | `SYNTAX_OK` |
| 校验脚本自测 | `bash nsh/workbench/scripts/test_verify_android_nsh_apk.sh` | `0` | `SUMMARY: 12 passed, 0 failed` |
| `KEYSTORE_PATH` 4 用例探测验证 | 内联 Python `subprocess` 执行同款 bash 逻辑 | `0` | `ALL_4_CASES_PASS`（未设→`rossi`；显式 env→保留；双存在→优先 `ptilo`；双缺失→默认 `ptilo`） |
| 权限恢复 | `chmod +x nsh/workbench/scripts/package_android_nsh.sh` | `0` | 已恢复 `-rwxr-xr-x` |
| 行数红线检查 | `wc -l nsh/workbench/App.tsx` | `0` | `437` 行（`<= 600`） |

## 3. 未完成 / 待宿主复跑项

- 未执行真实 Android APK 重建与重签（`r75` 中记录的 Rust `aarch64-linux-android` target 缺失、签名凭据/Infisical 未核验、以及宿主 `nsh check` / `nsh test` 仍待宿主环境执行）。
- `git commit` 按要求未执行。
