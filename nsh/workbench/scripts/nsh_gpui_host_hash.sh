#!/bin/bash
# Single-source-of-truth Lock Hash generator for Venire's custom NSH GPUI Host.
# Used identically by `.github/workflows/nsh-gpui-host.yml` and local cache reuse
# (`nsh/workbench/scripts/nsh_gpui_host_cache.sh`) so cloud artifacts and local
# cache keys never drift.
#
# Output:
#   default:    16-char lowercase hex SHA-256 hash on stdout
#   --manifest: prints each hashed input line followed by `host_hash=<hash>`
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
WORKBENCH_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_ROOT="$(cd "$WORKBENCH_DIR/../.." && pwd)"

NSH_VERSION="${NSH_VERSION_TARGET:-0.12.0}"
ARCH="${NSH_HOST_ARCH:-arm64}"
SHOW_MANIFEST=0

usage() {
  cat <<'EOF'
Usage: nsh_gpui_host_hash.sh [OPTIONS]

Options:
  --nsh-version <ver>  NSH CLI version (default: $NSH_VERSION_TARGET or 0.12.0)
  --arch <arch>        Target arch label (default: $NSH_HOST_ARCH or arm64)
  --manifest           Print all hashed inputs and per-file SHA-256 before host_hash
  -h, --help           Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --nsh-version)
      NSH_VERSION="${2:?missing value for --nsh-version}"
      shift 2
      ;;
    --arch)
      ARCH="${2:?missing value for --arch}"
      shift 2
      ;;
    --manifest)
      SHOW_MANIFEST=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "error: unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

hash_stdin() {
  if command -v shasum >/dev/null 2>&1; then
    shasum -a 256 | awk '{print $1}'
  elif command -v sha256sum >/dev/null 2>&1; then
    sha256sum | awk '{print $1}'
  else
    echo "error: neither shasum nor sha256sum is available" >&2
    exit 1
  fi
}

hash_file() {
  local rel="$1"
  local full="$REPO_ROOT/$rel"
  if [[ ! -f "$full" ]]; then
    echo "error: required hash input missing: $rel" >&2
    exit 1
  fi
  local digest
  if command -v shasum >/dev/null 2>&1; then
    digest="$(shasum -a 256 "$full" | awk '{print $1}')"
  else
    digest="$(sha256sum "$full" | awk '{print $1}')"
  fi
  printf '%s  %s\n' "$digest" "$rel"
}

build_manifest() {
  printf 'nsh=%s\n' "$NSH_VERSION"
  printf 'arch=%s\n' "$ARCH"

  # Core lock/config files that affect custom GPUI Host compilation.
  # Pure TSX edits are intentionally excluded so UI changes never invalidate the host.
  local fixed_files=(
    "nsh/workbench/nsh.json"
    "nsh/workbench/nsh.lock"
    "nsh/rust-toolchain.toml"
    "nsh/.cargo/config.toml"
  )
  local rel
  for rel in "${fixed_files[@]}"; do
    hash_file "$rel"
  done

  # Native extension Rust manifests, lockfiles, and sources (strictly excluding target/ & .nsh/).
  local ext_file
  while IFS= read -r ext_file; do
    [[ -n "$ext_file" ]] || continue
    hash_file "$ext_file"
  done < <(
    cd "$REPO_ROOT"
    LC_ALL=C find nsh/workbench/ext \
      -type f \
      ! -path '*/target/*' \
      ! -path '*/.nsh/*' \
      \( -name 'Cargo.toml' -o -name 'Cargo.lock' -o -name '*.rs' \) \
      | LC_ALL=C sort
  )
}

MANIFEST="$(build_manifest)"
HASH="$(printf '%s\n' "$MANIFEST" | hash_stdin | cut -c1-16)"

if [[ "$SHOW_MANIFEST" -eq 1 ]]; then
  printf '%s\n' "$MANIFEST"
  printf 'host_hash=%s\n' "$HASH"
else
  printf '%s\n' "$HASH"
fi
