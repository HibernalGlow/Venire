# Source from Task or Actions. The native-assets child inherits PATH even when
# other environment variables are filtered. Cargo itself also honors RUSTC.
venire_rust_channel() {
  sed -n 's/^[[:space:]]*channel[[:space:]]*=[[:space:]]*"\([^"]*\)".*/\1/p' "$1/vendor/rossi/rust/rust-toolchain.toml"
}

venire_android_rust() {
  RUSTUP_TOOLCHAIN=$(venire_rust_channel "$1")
  test -n "$RUSTUP_TOOLCHAIN" || { echo 'Missing Rossi Rust channel' >&2; return 1; }
  export RUSTUP_TOOLCHAIN
  RUSTC=$(rustup which --toolchain "$RUSTUP_TOOLCHAIN" rustc) || return 1
  export RUSTC
  PATH="$(dirname "$RUSTC"):$PATH"
  if ! rustup target list --installed --toolchain "$RUSTUP_TOOLCHAIN" | grep -Fx aarch64-linux-android >/dev/null; then
    echo "Run rustup target add --toolchain $RUSTUP_TOOLCHAIN aarch64-linux-android" >&2
    return 1
  fi
  echo "Android Rust: $RUSTC"
}
