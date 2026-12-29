# V29-R79-HEL-NSH42-ENV-CHECK Handoff (`NSH-42`)

- **任务**: `V29-R79-HEL-NSH42-ENV-CHECK`
- **关联卡片 / 前序审计**: `NSH-42`、`nsh/migration/handoffs/20261229-r77_hel-nsh42-shell-audit.md`
- **Git HEAD**: `a983c61f`（`2026-12-29 22:58:07 +0800 test(nsh): add R77 bubble, media controls, and tile planner tests`）
- **日期**: `2026-12-29`
- **执行模式**: 只读核查（**未修改** `nsh/workbench/scripts/package_android_nsh.sh`、任何源码、`vendor/` 或共享热点 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；**未执行** `git commit`；未写 `done_queue.jsonl`）

## 1. 只读核查结论

### 1.1 `package_android_nsh.sh` 环境变量缺口

核查 `nsh/workbench/scripts/package_android_nsh.sh` 第 55–105 行与第 110–120 行后，确认两处最小环境变量导出缺口：

1. **未导出 `ANDROID_HOME`（与 `ANDROID_SDK_ROOT`）**:
   - L55 `SDK_ROOT="$(resolve_sdk_root || true)"` 已按 `ANDROID_HOME` → `ANDROID_SDK_ROOT` → `$HOME/Library/Android/sdk` → `/Users/glow/Library/Android/sdk` → `/opt/homebrew/share/android-commandlinetools` → `/usr/local/share/android-commandlinetools` 解析出有效 SDK 路径。
   - **缺口**: 脚本后续仅用 `$SDK_ROOT` 查找 `build-tools` 与 `ndk`，**从未执行 `export ANDROID_HOME="$SDK_ROOT"`**（也未回退导出 `ANDROID_SDK_ROOT`）。当宿主 shell 未预设这些变量时，子进程 `cargo ndk`（L79）与 `nsh package --target android`（L117）无法继承已探测到的 `$SDK_ROOT`。
2. **`ANDROID_NDK_HOME` 回退仅局限于 `else` 分支且未 `export`**:
   - L89 `NDK_ROOT="${ANDROID_NDK_HOME:-$(find "$SDK_ROOT/ndk" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort -V | tail -n 1 || true)}"` 仅在无 `cargo-ndk` 的 `else` 分支内执行，且没有 `export ANDROID_NDK_HOME="$NDK_ROOT"`。
   - **缺口**: 若宿主机已安装 `cargo-ndk` 但未显式设置 `ANDROID_NDK_HOME`，或 `nsh package` / 下游 `build.rs` 读取 `ANDROID_NDK_HOME`，可能因环境变量缺失而失败或选错 NDK 版本。

### 1.2 本机环境实测快照（与缺口直接对应）

- `ANDROID_HOME` / `ANDROID_SDK_ROOT` / `ANDROID_NDK_HOME` 在当前 shell 均未设置（`<unset>`）。
- `/Users/glow/Library/Android/sdk` 不存在；**实际命中** `/opt/homebrew/share/android-commandlinetools`。
- `/opt/homebrew/share/android-commandlinetools` 含：
  - `build-tools`: `35.0.0`、`36.0.0`、`37.0.0`（`sort -V | tail -n 1` 选 `37.0.0`）
  - `ndk`: `28.2.13676358`、`29.0.14206865`（`sort -V | tail -n 1` 选 `29.0.14206865`）
  - `platform-tools`、`platforms`、`cmdline-tools`、`cmake`、`licenses`
- 既有 APK 产物在位：`nsh/workbench/.nsh/out-android/Venire.apk`（`77,153,283` B，`Dec 29 20:29`），对应 `r77` 已通过 `verify_android_nsh_apk.sh` 静态结构与签名校验（`ok: true`, `failures: 0`, `skwir_entries: []`, `signature_verified: true`）。

## 2. 最小建议 Diff（仅供审阅 / 后续应用，本轮未改动脚本）

> 目标：在 `SDK_ROOT` 校验通过后立即统一导出 `ANDROID_HOME`（兼容回退 `ANDROID_SDK_ROOT`）与 `ANDROID_NDK_HOME`（复用 `$SDK_ROOT/ndk` 下最高版本目录），并在 `SKIP_RUST_BUILD=0` 的 `else` 分支直接复用已解析的 `NDK_ROOT`。

```diff
--- a/nsh/workbench/scripts/package_android_nsh.sh
+++ b/nsh/workbench/scripts/package_android_nsh.sh
@@ -57,6 +57,15 @@ if [[ -z "$SDK_ROOT" ]]; then
   echo "error: Android SDK not found. Set ANDROID_HOME or ANDROID_SDK_ROOT (checked \$HOME/Library/Android/sdk, /Users/glow/Library/Android/sdk, /opt/homebrew/share/android-commandlinetools, /usr/local/share/android-commandlinetools)." >&2
   exit 1
 fi
+export ANDROID_HOME="$SDK_ROOT"
+export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$SDK_ROOT}"
+
+NDK_ROOT="${ANDROID_NDK_HOME:-}"
+if [[ -z "$NDK_ROOT" || ! -d "$NDK_ROOT" ]]; then
+  NDK_ROOT="$(find "$SDK_ROOT/ndk" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort -V | tail -n 1 || true)"
+fi
+if [[ -n "$NDK_ROOT" && -d "$NDK_ROOT" ]]; then
+  export ANDROID_NDK_HOME="$NDK_ROOT"
+fi
 
 BUILD_TOOLS_DIR="$(find "$SDK_ROOT/build-tools" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort -V | tail -n 1 || true)"
 ZIPALIGN="${ZIPALIGN:-${BUILD_TOOLS_DIR:+$BUILD_TOOLS_DIR/zipalign}}"
@@ -86,7 +95,6 @@ if [[ "${SKIP_RUST_BUILD:-0}" != "1" ]]; then
       --release
     SO_SRC="$OUT_DIR/jniLibs/$ANDROID_ABI/libptilo_uniffi.so"
   else
-    NDK_ROOT="${ANDROID_NDK_HOME:-$(find "$SDK_ROOT/ndk" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort -V | tail -n 1 || true)}"
     if [[ -z "$NDK_ROOT" || ! -d "$NDK_ROOT" ]]; then
       echo "error: neither cargo-ndk nor ANDROID_NDK_HOME found under $SDK_ROOT/ndk. Set ANDROID_NDK_HOME or install cargo-ndk." >&2
       exit 1
```

**变更影响面评估**：
- 仅增 10 行、删 1 行；不改变 `SDK_ROOT` / `BUILD_TOOLS_DIR` / `KEYSTORE_PATH` 解析顺序。
- 若调用方已显式传入合法 `ANDROID_HOME` / `ANDROID_SDK_ROOT` / `ANDROID_NDK_HOME`，保持原值；仅在缺失或目录无效时回退至 `$SDK_ROOT` 与 `$SDK_ROOT/ndk` 最新目录。
- 若宿主机需锁定 NDK 28（如 `28.2.13676358`）而非最新 `29.0.14206865`，只需在调用前显式传 `ANDROID_NDK_HOME=/opt/homebrew/share/android-commandlinetools/ndk/28.2.13676358`，上述逻辑会优先保留。

## 3. Android 真机 / 模拟器安装与验收清单（对齐 `r77` AC #1–#5）

请在**宿主终端**（无沙箱）连接真机或启动 API 34+ 模拟器后按序执行并保留截图与日志：

### 3.1 环境与安装前准备
- [ ] 设置 `export PATH="/opt/homebrew/share/android-commandlinetools/platform-tools:$HOME/.nsh/bin:$PATH"`
- [ ] `adb devices -l` 确认至少 1 台设备状态为 `device`
- [ ] 复核 APK：`bash nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk --abi arm64-v8a --require-tools --json`（预期 `ok: true`, `failures: 0`, `skwir_entries: []`, `signature_verified: true`）
- [ ] 安装签名包：`adb install -r nsh/workbench/.nsh/out-android/Venire.apk`（若曾安装不同签名包，先 `adb uninstall io.github.hibernalglow.venire`）

### 3.2 冷启动与 `AC #1`（隐藏 Skwir / `wulfperl` Tab 回退）
- [ ] 清空日志并启动：`adb logcat -c && adb shell am start -n io.github.hibernalglow.venire/.MainActivity`（或从桌面图标启动）
- [ ] 采集启动日志：`adb logcat -d | grep -iE "UnsatisfiedLinkError|skwir|libptilo_uniffi|FATAL EXCEPTION"`，确认零崩溃、零 `UnsatisfiedLinkError`、零 Skwir 加载
- [ ] 截图确认底部 Dock 无 `wulfperl` Tab
- [ ] 写入含 `"wulfperl"` 的历史会话后强制停止并冷启动（`adb shell am force-stop io.github.hibernalglow.venire`），截图确认自动回退 `recommend`
- [ ] *备注（来自 `r77`）*：`freyaSharedStore.ts:273-275` `resolveDesktopDestinations` 默认 `includeWulfperl = true` 与 `nsh/workbench/nsh.json:10-14` 无条件声明 `venire-wulfperl-native`/`venire-skwir-native` 属于后续代码收口项，需持续跟踪

### 3.3 `AC #2`（Android `filesDir` / `FREYA_HOME` 与 SAF 登录态）
- [ ] 确认首次冷启动默认落盘 `/data/user/0/io.github.hibernalglow.venire/files/`（`private_sandbox`）
- [ ] 点击权限/登录态引导弹窗，截图确认脱敏导入/导出摘要无明文凭证泄露
- [ ] 验证 SAF 文件选择器读写或 `MANAGE_EXTERNAL_STORAGE` 授权升级路径，确认账号状态切换正常
- [ ] （可选补齐）如后续需四联对比图，补采 Flutter Android `_FreyaAndroidPermissionPrompt` 基线图

### 3.4 `AC #3`（Predictive Back 手势与层级消费）
- [ ] 在 Android 14+ 设备/模拟器开启手势导航，录屏或连续截图验证右/左滑边缘返回依次关闭：
  `顶栏定制弹窗 → 工作区切换 Popover → 详情覆层 → 非推荐子 Tab → 退回桌面`
- [ ] 验证半滑取消回弹时 UI 与状态不失步
- [ ] 宿主补跑：`nsh test src/appMobileShell.test.ts PredictiveBackShowcase.test.tsx Nsh42ShellContract.test.tsx`

### 3.5 `AC #4`（动态 Safe Area 与 IME 软键盘）
- [ ] 在以下 4 种形态下分别截图，确认底部 Dock 与卡片内容无遮挡、无重叠：
  1. 竖屏打孔屏 + 手势导航条
  2. 竖屏三键导航栏
  3. 横屏刘海 / 挖孔
  4. 搜索框聚焦弹出 IME 软键盘（确认底栏自动隐藏）
- [ ] 宿主补跑：`nsh test Nsh42SafeArea.test.tsx src/appMobileShell.test.ts`

### 3.6 `AC #5`（宿主 `nsh check` 归档）
- [ ] 宿主无沙箱终端执行并归档输出：
  ```bash
  PATH="$HOME/.nsh/bin:/opt/homebrew/bin:/opt/homebrew/opt/rustup/bin:$PATH" \
    nsh check --offline --format json
  ```
  确认 `ok: true, errors: 0, warnings: 0`

## 4. 本轮自主验证记录

| 检查项 | 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :---: | :--- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| Git HEAD 与约束 | `git log -1 --format="%h %ci %s"`、`wc -l nsh/workbench/App.tsx` | `0` | HEAD `a983c61f`；`App.tsx` `437` 行（`<= 600`） |
| 脚本语法只读检查 | `bash -n nsh/workbench/scripts/package_android_nsh.sh` | `0` | `SYNTAX_OK` |
| 产物与校验脚本盘点 | `ls -la nsh/workbench/scripts/verify_android_nsh_apk.sh nsh/workbench/.nsh/out-android/Venire.apk` | `0` | `Venire.apk` `77,153,283` B（`Dec 29 20:29`）；`verify_android_nsh_apk.sh` `11,495` B（可执行） |
| SDK / NDK / `nsh` 探测 | 检查 `ANDROID_HOME`/`ANDROID_SDK_ROOT`/`ANDROID_NDK_HOME`、候选 SDK 目录及 `/Users/glow/.nsh/bin/nsh` | `0` | 三个 env 均 `<unset>`；命中 `/opt/homebrew/share/android-commandlinetools`（`build-tools`: `35.0.0/36.0.0/37.0.0`、`ndk`: `28.2.13676358/29.0.14206865`）；`/Users/glow/.nsh/bin/nsh` 报 **`Operation not permitted`**（**沙箱拦截，待宿主复跑**） |
| `adb devices` 探测 | `/opt/homebrew/share/android-commandlinetools/platform-tools/adb devices -l` | `0`（命令内 `|| true`） | 沙箱拦截 daemon socket：`could not install *smartsocket* listener: Operation not permitted`（**待宿主复跑**） |
