#!/usr/bin/env bash
# Run from nsh/workbench. target.sh pins Breeze, Cargo, profiles and rust-describe.
set -eu
variant=$1
shift
build_only=0
if [ "$1" = --build-only ]; then
  build_only=1
  shift
else
  nsh=$1
  entry=$2
  shift 2
fi
. ../../tools/nsh/target.sh
export PATH="/opt/homebrew/opt/rustup/bin:$PATH"
if [ "${NSH_SKIP_BREEZE:-0}" != 1 ]; then
  task -d "$root" build:breeze:nsh
fi

case "$variant" in
  slim)
    host=venire-gpui-host
    feats=${NSH_HOST_FEATURES-with-app-all}
    port=${NSH_PORT:-8791}
    case "$feats" in
      '') profile=minimal ;;
      with-app-all) profile=slim ;;
      *) profile=$(printf '%s' "$feats" | tr ',/ ' '---') ;;
    esac
    ;;
  skwir)
    host=venire-skwir-gpui-host
    feats=${NSH_HOST_FEATURES-with-full}
    port=${NSH_PORT:-8792}
    case "$feats" in
      '') profile=default ;;
      with-full) profile=full ;;
      *) profile=$(printf '%s' "$feats" | tr ',/ ' '---') ;;
    esac
    ;;
  *) exit 1 ;;
esac
# Keep gpui-minimal (empty features) minimal even with a global opt-in.
# Profile names must distinguish the two binaries when switching back and forth.
if [ "${NSH_QUILL:-0}" = 1 ] && [ -n "$feats" ]; then
  case ",${feats// /,}," in
    *,with-quill,*) ;;
    *) feats="$feats,with-quill"; profile="$profile-quill" ;;
  esac
fi
quill_config=
case ",${feats// /,}," in
  *,with-quill,*) quill_config="$root/tools/quill/dev.toml" ;;
esac
build_profile=${NSH_PROFILE:-debug}
profile_dir=${NSH_CARGO_PROFILE_DIR:-$build_profile}
cached_bin="$CARGO_TARGET_DIR/profiles/$host-$profile"
if [ "$build_profile" != debug ]; then
  cached_bin="$CARGO_TARGET_DIR/profiles/$build_profile/$host-$profile"
fi
needs_build() {
  # Explicit builds let Cargo check external Skwir and core changes too.
  if [ "$build_only" = 1 ] || [ "${NSH_REBUILD:-0}" = 1 ] || [ ! -x "$cached_bin" ]; then
    return 0
  fi
  if [ ext/venire-state-nshm/src/dev_launcher.rs -nt "$cached_bin" ]; then
    return 0
  fi
  # Both hosts import this component from the slim host's source tree.
  if [ -n "$quill_config" ] && { [ "$quill_config" -nt "$cached_bin" ] ||
      [ hosts/venire-gpui-host/src/quill_component.rs -nt "$cached_bin" ]; }; then
    return 0
  fi
  if [ "$variant" = skwir ]; then
    [ -n "$(find "hosts/$host" ext -maxdepth 4 -not -path '*/target/*' \
      \( -name '*.rs' -o -name 'Cargo.toml' \) -newer "$cached_bin" -print -quit)" ]
  else
    [ "hosts/$host/Cargo.toml" -nt "$cached_bin" ] || [ "hosts/$host/src/main.rs" -nt "$cached_bin" ]
  fi
}

if needs_build; then
  args=(build --manifest-path "hosts/$host/Cargo.toml")
  if [ "${CARGO_QUIET:-0}" = 1 ]; then
    args+=(--quiet)
  elif [ "${NSH_VERBOSE:-0}" = 1 ]; then
    export CARGO_TERM_PROGRESS_WHEN=never
  fi
  if [ -n "$feats" ]; then args+=(--features "$feats"); fi
  if [ -n "$quill_config" ]; then args+=(--config "$quill_config"); fi
  if [ "$build_profile" = release ]; then args+=(--release); fi
  # Scope the host's rustflags to Cargo to preserve the rust-describe cache.
  # Release builds enable native CPU tuning without dev generics sharing.
  if [ "$build_profile" = debug ]; then
    RUSTFLAGS="-Z share-generics=y" cargo "${args[@]}"
  else
    RUSTFLAGS="${RUSTFLAGS:+$RUSTFLAGS }-C target-cpu=native" cargo "${args[@]}"
  fi
  mkdir -p "$(dirname "$cached_bin")"
  cp -c "$CARGO_TARGET_DIR/$profile_dir/$host" "$cached_bin" 2>/dev/null ||
    cp "$CARGO_TARGET_DIR/$profile_dir/$host" "$cached_bin"
else
  echo "✓ 复用缓存宿主: ${host}-${profile}（${build_profile}；改了外部依赖 Rust 请加 NSH_REBUILD=1）"
fi

if [ "$build_only" = 1 ]; then
  echo "已编译 $cached_bin"
  exit 0
fi

args=(dev)
if [ "${NSH_VERBOSE:-0}" = 1 ]; then
  export CARGO_TERM_PROGRESS_WHEN=never
  args+=(-v)
fi
if [ "$variant" = skwir ]; then
  for wdir in "$root"/build/{dist/Wulfperl,dist/Skwir,SkwirSmoke}.app/Contents/MacOS; do
    if [ -x "$wdir/skwir-archive-worker" ]; then
      export PATH="$wdir:$PATH"
      export SKWIR_ARCHIVE_WORKER="${SKWIR_ARCHIVE_WORKER:-$wdir/skwir-archive-worker}"
      break
    fi
  done
fi
exec bash "$root/tools/nsh/dev_session.sh" --gpui-host "$cached_bin" "$port" \
  "$nsh" "${args[@]}" --server-only --port "$port" "$entry"
