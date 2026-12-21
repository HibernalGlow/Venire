#!/usr/bin/env bash
# Shared by Task and GitHub Actions. Install only the ABI consumed by windcore.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
sysroot="$root/vendor/rossi/third_party/android_sysroot"
target=aarch64-linux-android
prefix="$sysroot/$target"
ndk=${ANDROID_NDK_HOME:?Set ANDROID_NDK_HOME before preparing dav1d}
revision=$(awk '/^Pkg.Revision / {print $3}' "$ndk/source.properties")
test -n "$revision"
for bin in "$ndk"/toolchains/llvm/prebuilt/*/bin; do
  [[ -x "$bin/llvm-readelf" ]] && break
done
test -x "$bin/llvm-readelf"
version=1.5.0
commit=32cf02af50f32af108a3b281c452788dccdac648
tag="dav1d-$version-ndk$revision"
base=${DAV1D_PREBUILT_BASE:-https://github.com/HibernalGlow/dav1d-prebuilt/releases/download}
digest=22befb4925ace3d754422cbf38435fc6d7e1ae7fb5707ca4a0dc813f15f48383

if [[ -L "$sysroot" || -L "$prefix" ]]; then
  echo "Remove the legacy sysroot symlink before building: $sysroot" >&2
  exit 1
fi
mkdir -p "$sysroot"
stage=$(mktemp -d "$sysroot/.dav1d.XXXXXX")
trap 'rm -rf "$stage"' EXIT

validate_dav1d() {
  local dir=$1
  [[ -s "$dir/include/dav1d/dav1d.h" && -s "$dir/lib/libdav1d.a" ]] || return 1
  grep -Fx 'INPUT(-lc)' "$dir/lib/libpthread.so" >/dev/null || return 1
  grep -Fx "prefix=\${pcfiledir}/../.." "$dir/lib/pkgconfig/dav1d.pc" >/dev/null || return 1
  PKG_CONFIG_PATH="" PKG_CONFIG_LIBDIR="$dir/lib/pkgconfig" pkg-config --exact-version="$version" dav1d || return 1
  "$bin/llvm-readelf" -h "$dir/lib/libdav1d.a" |
    awk '/Machine:/ { count++; if ($2 != "AArch64") bad=1 } END { exit (!count || bad) }'
}

if [[ -f "$prefix/.venire-dav1d" ]] &&
   [[ $(cat "$prefix/.venire-dav1d") == "$tag $digest" ]] &&
   (cd "$prefix" && shasum -a 256 -c .checksums >/dev/null) &&
   validate_dav1d "$prefix"; then
  echo "dav1d cache hit: $tag ($target)"
  exit 0
fi

build_dav1d() {
  echo "Building dav1d $version for $target (NDK $revision)"
  if [[ ${GITHUB_ACTIONS:-} == true ]]; then
    sudo apt-get update -qq
    sudo apt-get install -y -qq meson ninja-build
  fi
  git clone --depth 1 -b "$version" https://code.videolan.org/videolan/dav1d.git "$stage/src"
  [[ $(git -C "$stage/src" rev-parse HEAD) == "$commit" ]]
  cat > "$stage/cross.ini" <<EOF
[binaries]
c = '$bin/${target}21-clang'
cpp = '$bin/${target}21-clang++'
ar = '$bin/llvm-ar'
strip = '$bin/llvm-strip'
ranlib = '$bin/llvm-ranlib'
[properties]
sys_root = '$bin/../sysroot'
needs_exe_wrapper = true
[host_machine]
system = 'android'
cpu_family = 'aarch64'
cpu = 'aarch64'
endian = 'little'
EOF
  meson setup "$stage/build" "$stage/src" --cross-file "$stage/cross.ini" \
    --prefix "$stage/$target" --libdir lib --default-library=static \
    -Denable_tests=false -Denable_examples=false -Denable_tools=false -Dbitdepths="['8', '16']"
  ninja -C "$stage/build" install
  # Android bionic provides pthread via libc.
  printf 'INPUT(-lc)\n' > "$stage/$target/lib/libpthread.so"
  sed -i.bak "s|^prefix=.*|prefix=\${pcfiledir}/../..|" "$stage/$target/lib/pkgconfig/dav1d.pc"
  rm "$stage/$target/lib/pkgconfig/dav1d.pc.bak"
}

if [[ $revision == 29.0.14206865 ]] &&
   curl -fsSL --retry 2 --max-time 60 -o "$stage/dav1d.tar.gz" \
     "$base/${DAV1D_PREBUILT_TAG:-$tag}/dav1d-android-arm64.tar.gz" &&
   (cd "$stage" && echo "$digest  dav1d.tar.gz" | shasum -a 256 -c -); then
  tar -xzf "$stage/dav1d.tar.gz" -C "$stage"
  echo "dav1d prebuilt: $tag"
else
  build_dav1d
fi

validate_dav1d "$stage/$target"
(
  cd "$stage/$target"
  shasum -a 256 lib/libdav1d.a lib/libpthread.so lib/pkgconfig/dav1d.pc include/dav1d/*.h > .checksums
  echo "$tag $digest" > .venire-dav1d
)
if [[ -d "$prefix" ]]; then
  mv "$prefix" "$stage/previous"
fi
mv "$stage/$target" "$prefix" || { mv "$stage/previous" "$prefix"; exit 1; }
