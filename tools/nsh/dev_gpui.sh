#!/usr/bin/env bash
# Run from nsh/workbench. target.sh pins Breeze, Cargo, profiles and rust-describe.
set -eu
variant=$1
nsh=$2
entry=$3
shift 3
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
cached_bin="$CARGO_TARGET_DIR/profiles/$host-$profile"
needs_build() {
  if [ "${NSH_REBUILD:-0}" = 1 ] || [ ! -x "$cached_bin" ]; then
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
  # Scope the host's rustflags to Cargo to preserve the rust-describe cache.
  RUSTFLAGS="-Z share-generics=y" cargo "${args[@]}"
  mkdir -p "$CARGO_TARGET_DIR/profiles"
  cp -c "$CARGO_TARGET_DIR/debug/$host" "$cached_bin" 2>/dev/null || cp "$CARGO_TARGET_DIR/debug/$host" "$cached_bin"
else
  echo "✓ 复用缓存宿主: ${host}-${profile}（改了外部依赖 Rust 请加 NSH_REBUILD=1）"
fi

args=(dev)
if [ "${NSH_VERBOSE:-0}" = 1 ]; then
  export CARGO_TERM_PROGRESS_WHEN=never
  args+=(-v)
fi
"$nsh" "${args[@]}" --server-only --port "$port" "$entry" &
srv=$!
trap 'kill "$srv" 2>/dev/null || true' EXIT
if [ "$variant" = skwir ]; then
  for wdir in "$root"/build/{dist/Wulfperl,dist/Skwir,SkwirSmoke}.app/Contents/MacOS; do
    if [ -x "$wdir/skwir-archive-worker" ]; then
      export PATH="$wdir:$PATH"
      export SKWIR_ARCHIVE_WORKER="${SKWIR_ARCHIVE_WORKER:-$wdir/skwir-archive-worker}"
      break
    fi
  done
fi
"$cached_bin" --dev-server "ws://127.0.0.1:$port/ws" --app-id io.github.hibernalglow.venire
