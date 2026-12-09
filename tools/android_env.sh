#!/bin/sh
# 由 Taskfile 的 Android 构建任务 source，统一解析 Android SDK 并导出环境变量。
#
# 为什么要这一步：`vendor/rossi/hook/build.dart` 的 native assets hook 只读环境变量
# （ANDROID_NDK_HOME / ANDROID_SDK_ROOT / ANDROID_HOME），**不读** android/local.properties；
# 而 Gradle 恰好相反，只读 local.properties。于是在没手动导出 ANDROID_HOME 的 shell 里，
# `task build:ptilo:apk` 会在 Rust 交叉编译前 Hard-fail：
#   Bad state: Cannot find Android NDK. Set ANDROID_NDK_HOME or ANDROID_HOME environment variable.
#
# 用法（在 Taskfile 任务里，先 source 再调 flutter build apk）：
#   . "{{.ROOT_DIR}}/tools/android_env.sh"            # 默认取 $PWD 下的 android/local.properties
#   . "{{.ROOT_DIR}}/tools/android_env.sh" <app_dir>  # 指定 Flutter 应用目录
#
# 解析顺序：已有 ANDROID_HOME → ANDROID_SDK_ROOT → <app_dir>/android/local.properties 的 sdk.dir
#          → ~/Library/Android/sdk → Homebrew 的 android-commandlinetools。

_venire_app_dir="${1:-$PWD}"

_venire_sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[ -d "$_venire_sdk" ] || _venire_sdk=""

if [ -z "$_venire_sdk" ]; then
  _venire_props="$_venire_app_dir/android/local.properties"
  if [ -f "$_venire_props" ]; then
    _venire_sdk=$(sed -n 's/^[[:space:]]*sdk\.dir[[:space:]]*=[[:space:]]*//p' "$_venire_props" | tail -1)
    # local.properties 里允许写转义路径（sdk.dir=C\:\\Android\\Sdk），macOS/CI 上是普通路径。
    [ -d "$_venire_sdk" ] || _venire_sdk=""
  fi
fi

if [ -z "$_venire_sdk" ]; then
  for _venire_cand in \
    "$HOME/Library/Android/sdk" \
    /opt/homebrew/share/android-commandlinetools \
    /usr/local/share/android-commandlinetools; do
    if [ -d "$_venire_cand" ]; then
      _venire_sdk="$_venire_cand"
      break
    fi
  done
fi

if [ -z "$_venire_sdk" ]; then
  echo "❌ 未找到 Android SDK：请安装 SDK 或在 $PWD/android/local.properties 写 sdk.dir=..." >&2
  exit 1
fi

export ANDROID_HOME="$_venire_sdk"
export ANDROID_SDK_ROOT="$_venire_sdk"

# native assets hook 会用 Gradle 里写的 ndkVersion 去 $ANDROID_HOME/ndk/<version> 找工具链；
# 版本对不上时报错信息很绕，这里提前说清楚。
_venire_ndk_version=$(sed -n 's/^[[:space:]]*ndkVersion[[:space:]]*=[[:space:]]*"\([^"]*\)".*/\1/p' \
  "$_venire_app_dir/android/app/build.gradle.kts" 2>/dev/null | tail -1)
if [ -n "${_venire_ndk_version:-}" ]; then
  if [ -d "$ANDROID_HOME/ndk/$_venire_ndk_version" ]; then
    export ANDROID_NDK_HOME="$ANDROID_HOME/ndk/$_venire_ndk_version"
  else
    echo "⚠️  gradle 要求 NDK $_venire_ndk_version，但 $ANDROID_HOME/ndk 下没有：" \
      "$(ls "$ANDROID_HOME/ndk" 2>/dev/null | tr '\n' ' ')" >&2
    echo "    sdkmanager --install \"ndk;$_venire_ndk_version\"" >&2
  fi
fi

echo "🤖 Android SDK: $ANDROID_HOME${ANDROID_NDK_HOME:+（NDK: $ANDROID_NDK_HOME）}"

unset _venire_app_dir _venire_sdk _venire_props _venire_cand _venire_ndk_version
