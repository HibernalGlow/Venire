# Handoff: V28-BIG-NSH42-ANDROID-PACK-R32 (`NSH-42` Android 打包与配置防漏审)

- **时间**: 2026-12-28 18:05
- **方向**: worker → coordinator
- **任务**: `V28-BIG-NSH42-ANDROID-PACK-R32`（`NSH-42` Android 打包与配置防漏审）
- **状态**: `PARTIAL`（打包脚本、依赖清单、`lib.rs` 与 `SKILL.md`/AC 全量审计完成；无代码越界修改，无 `git commit`）

## 1. 审计结果总表

| 对象 | 结论 | 关键证据 |
|---|---|---|
| `nsh/workbench/scripts/package_android_nsh.sh` | **PASS** | `bash -n` 通过；`ANDROID_ABI="${ANDROID_ABI:-arm64-v8a}"`、`RUST_TARGET="${RUST_TARGET:-aarch64-linux-android}"`、`nsh package --target android --abi "$ANDROID_ABI" --offline`；仅构建 `-p ptilo-uniffi` 并 `zip -u -0` 嵌入 `lib/arm64-v8a/libptilo_uniffi.so`；含 `unzip -l "$WORK_APK" \| grep -iq 'skwir'` 拦截门禁；**0 明文密钥**（走 `env:` 或 `infisical run --env="${INFISICAL_ENV:-prod}"`）；含 `zipalign -p -f 4` 与 `apksigner verify --print-certs` |
| `nsh/workbench/nsh.json` | **WARN** | 包名 `io.github.hibernalglow.venire`，`nsh-m3: "0.3.3"`；但依赖列表仍**无条件声明** `venire-wulfperl-native` 与 `venire-skwir-native`，虽有 APK 打包期 grep 兜底，仍建议后续按平台 target/profile 裁剪，避免未来误打入 Skwir |
| `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` | **PASS（附接入提示）** | `lib_rs_skwir_hits = 0`；`init_android_paths` 严格校验绝对路径与 NUL 字节，默认设置私有 `filesDir`（`HOME`/`FREYA_HOME`/`XDG_CONFIG_HOME`/`XDG_DATA_HOME`）与 `fallback_db_path = {files_dir}/ptilo_rust.db`，仅在 `has_storage_permission == true` 且 `shared_root` 合法时设置 `platformOverrideRoot`；Android 下 `dlopen` 优先裸 soname `libptilo_uniffi.so`；含 4 条 Rust 单测。待确认 Android 宿主启动时在首次 `dispatch_json` 前调用 `init_android_paths` |
| `.agents/skills/nsh-mobile-adaptation/SKILL.md` | **PASS** | 完整覆盖 5 大规范章（平台能力裁剪 / Freya 数据目录与登录态 / Predictive Back / Safe Area / 验证要求），与 `nsh-42` AC #1–#5 一一对齐 |

## 2. `backlog/tasks/nsh-42*.md` AC 勾选核对

- AC #1（隐藏 `wulfperl` + 回退 `recommend` + 单测）：`[ ]` — `FreyaSharedStore.test.tsx` / `Nsh42ShellContract.test.tsx` 已就绪，待 `App.tsx` 合入 R29 补丁与 `nsh test` 实跑。
- AC #2（Android `ptilo-engine` 数据目录与登录方案）：`[ ]` — `lib.rs` `init_android_paths` 与 `freyaAuthMigration.ts` 已就绪，待宿主启动接线与授权 UI。
- AC #3（Predictive Back + `app.back()` 测试）：`[ ]` — R25/R26/R29/R30 已就绪，待 `App.tsx` 接线与 `nsh test` 实跑。
- AC #4（Safe Area + `open({ safeArea })` 测试）：`[ ]` — `Nsh42SafeArea.test.tsx` 与 R30 四合一单测已就绪，待 `App.tsx` 合入 R29 补丁。
- AC #5（`SKILL.md` + `nsh check --offline` 零错）：`[ ]` — `SKILL.md` 已就绪，待含 `nsh` 环境实跑 `nsh check --offline`。

## 3. 命令退出码与阻塞

- `bash -n nsh/workbench/scripts/package_android_nsh.sh` + `python3` 防漏审 + `which nsh` + 禁改边界检查 → **`exit 0`**
  - `script_hardcoded_secrets: 0`
  - `script_abi_arm64: True`
  - `script_skwir_guard: True`
  - `script_infisical: True`
  - `nsh_json_has_skwir_dep: True`（已记为 **WARN**）
  - `nsh_json_has_wulfperl_dep: True`（已记为 **WARN**）
  - `lib_rs_skwir_hits: 0`
  - `lib_rs_has_init_android_paths: True`
  - `lib_rs_has_freya_home: True`
- 禁改边界：`git status` 仅见任务前已有的 `M nsh/workbench/App.tsx` 与 `? vendor/ptilo`，未修改 `App.tsx` / `vendor/` / `flutter/`，未执行 `git commit`。
- **阻塞**：当前沙箱无 `nsh` CLI（`nsh_not_on_path`），未运行 `nsh check` / `nsh package`。
