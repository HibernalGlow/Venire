#!/bin/bash
# Local Lock Hash cache manager & launcher for CI-prebuilt NSH GPUI Host (macOS arm64).
#
# Subcommands:
#   hash      Print the current 16-char Lock Hash
#   path      Print the expected cached binary path for the current Lock Hash
#   status    Check whether a verified cached binary exists for the current Lock Hash
#   install   Verify (.sha256 + Mach-O + no Skwir dylib), strip quarantine, and cache an archive
#   fetch     Download matching archive + .sha256 from GitHub Release or Actions via `gh` and install
#   verify    Re-verify an installed cached binary (or explicit --binary path)
#   run       Launch `nsh dev --server-only` + cached GPUI Host binary for current Lock Hash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
WORKBENCH_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_ROOT="$(cd "$WORKBENCH_DIR/../.." && pwd)"

NSH_VERSION="${NSH_VERSION_TARGET:-0.12.0}"
ARCH="${NSH_HOST_ARCH:-arm64}"
CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$WORKBENCH_DIR/target}"
CACHE_ROOT="${NSH_GPUI_HOST_CACHE_DIR:-$CARGO_TARGET_DIR/gpui-host-cache}"
DEFAULT_REPO="${NSH_GPUI_HOST_REPO:-HibernalGlow/Venire}"

usage() {
  cat <<'EOF'
Usage: nsh_gpui_host_cache.sh <command> [options]

Commands:
  hash [--nsh-version <ver>] [--manifest]
      Print the 16-char Lock Hash (or full manifest).

  path [--nsh-version <ver>]
      Print the expected cached binary path for the current Lock Hash.

  status [--nsh-version <ver>]
      Verify whether a valid cached host binary exists for the current Lock Hash.

  install --archive <path.tar.gz> [--checksum <path.sha256>] [--expected-hash <hash>] [--source <label>]
      Verify SHA-256, unpack, validate Mach-O & no libvenire_skwir_view.dylib linkage,
      strip com.apple.quarantine, and atomically install into the Lock Hash cache.

  fetch [--release <tag>] [--run-id <id>] [--repo <owner/repo>] [--nsh-version <ver>]
      Download matching venire-nsh-gpui-host-macos-arm64-<hash>.tar.gz + .sha256 via `gh`
      and install it into the local Lock Hash cache.

  verify [--binary <path>] [--nsh-version <ver>]
      Verify cached host binary integrity, checksum, architecture, and Skwir dylib isolation.

  run [--entry <App.tsx>] [--port <8791>] [--nsh-version <ver>] [--allow-version-mismatch]
      Start `nsh dev --server-only` and launch the cached GPUI Host for the current Lock Hash.
EOF
}

sha256_file() {
  local file="$1"
  if command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$file" | awk '{print $1}'
  elif command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$file" | awk '{print $1}'
  else
    echo "error: neither shasum nor sha256sum is available" >&2
    exit 1
  fi
}

compute_hash() {
  bash "$SCRIPT_DIR/nsh_gpui_host_hash.sh" --nsh-version "$NSH_VERSION" --arch "$ARCH"
}

cache_entry_dir() {
  local hash="$1"
  printf '%s/macos-%s-%s\n' "$CACHE_ROOT" "$ARCH" "$hash"
}

resolve_nsh_bin() {
  if [[ -n "${NSH_BIN:-}" && -x "$NSH_BIN" ]]; then
    printf '%s\n' "$NSH_BIN"
  elif [[ -x "$REPO_ROOT/build/nsh/nsh-latest/bin/nsh" ]]; then
    printf '%s\n' "$REPO_ROOT/build/nsh/nsh-latest/bin/nsh"
  elif command -v nsh >/dev/null 2>&1; then
    command -v nsh
  elif [[ -x "$HOME/.local/bin/nsh" ]]; then
    printf '%s\n' "$HOME/.local/bin/nsh"
  elif [[ -x "$HOME/.nsh/bin/nsh" ]]; then
    printf '%s\n' "$HOME/.nsh/bin/nsh"
  else
    echo "error: nsh CLI not found (set NSH_BIN or install nsh $NSH_VERSION)" >&2
    exit 1
  fi
}

verify_binary_artifact() {
  local bin="$1"
  if [[ ! -f "$bin" || ! -x "$bin" ]]; then
    echo "error: host binary missing or not executable: $bin" >&2
    return 1
  fi

  if [[ "$(uname -s)" == "Darwin" ]]; then
    if command -v file >/dev/null 2>&1; then
      local fdesc
      fdesc="$(file -b "$bin")"
      if [[ "$fdesc" != *"Mach-O"* ]]; then
        echo "error: expected Mach-O executable, got: $fdesc ($bin)" >&2
        return 1
      fi
      if [[ "$ARCH" == "arm64" && "$fdesc" != *"arm64"* ]]; then
        echo "error: expected arm64 Mach-O binary, got: $fdesc ($bin)" >&2
        return 1
      fi
    fi

    if command -v otool >/dev/null 2>&1; then
      local deps
      deps="$(otool -L "$bin")"
      if printf '%s\n' "$deps" | grep -F "libvenire_skwir_view.dylib" >/dev/null; then
        echo "error: GPUI host must not link libvenire_skwir_view.dylib: $bin" >&2
        return 1
      fi
    fi

    if command -v xattr >/dev/null 2>&1; then
      if xattr -p com.apple.quarantine "$bin" >/dev/null 2>&1; then
        echo "error: com.apple.quarantine still set on $bin" >&2
        return 1
      fi
    fi
  fi
}

strip_quarantine() {
  local target="$1"
  if [[ "$(uname -s)" == "Darwin" ]] && command -v xattr >/dev/null 2>&1; then
    xattr -dr com.apple.quarantine "$target" 2>/dev/null || true
  fi
}

find_host_binary_in_dir() {
  local dir="$1"
  local candidate=""
  candidate="$(find "$dir" -maxdepth 3 -type f \( -name 'nsh-app-*-gpui-host' -o -name 'venire-gpui-host*' -o -name 'nsh-gpui-host*' \) | LC_ALL=C sort | head -n 1)"
  printf '%s\n' "$candidate"
}

read_manifest_field() {
  local manifest="$1"
  local field="$2"
  sed -n "s/^[[:space:]]*\"${field}\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" "$manifest" | head -n 1
}

cmd_hash() {
  bash "$SCRIPT_DIR/nsh_gpui_host_hash.sh" --nsh-version "$NSH_VERSION" --arch "$ARCH" "$@"
}

cmd_path() {
  local hash entry_dir manifest rel
  hash="$(compute_hash)"
  entry_dir="$(cache_entry_dir "$hash")"
  manifest="$entry_dir/manifest.json"
  if [[ -f "$manifest" ]]; then
    rel="$(read_manifest_field "$manifest" "binary_relpath")"
    if [[ -n "$rel" ]]; then
      printf '%s/%s\n' "$entry_dir" "$rel"
      return 0
    fi
  fi
  printf '%s/bin/venire-nsh-gpui-host\n' "$entry_dir"
}

cmd_verify() {
  local explicit_bin=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --binary)
        explicit_bin="${2:?missing value for --binary}"
        shift 2
        ;;
      --nsh-version)
        NSH_VERSION="${2:?missing value for --nsh-version}"
        shift 2
        ;;
      *)
        echo "error: unknown option for verify: $1" >&2
        exit 2
        ;;
    esac
  done

  if [[ -n "$explicit_bin" ]]; then
    verify_binary_artifact "$explicit_bin"
    echo "OK: verified binary $explicit_bin"
    return 0
  fi

  local hash entry_dir manifest rel bin expected_sha actual_sha recorded_hash
  hash="$(compute_hash)"
  entry_dir="$(cache_entry_dir "$hash")"
  manifest="$entry_dir/manifest.json"

  if [[ ! -f "$manifest" ]]; then
    echo "CACHE MISS: no cached GPUI host for lock hash $hash ($entry_dir)" >&2
    return 1
  fi

  recorded_hash="$(read_manifest_field "$manifest" "hash")"
  if [[ "$recorded_hash" != "$hash" ]]; then
    echo "error: manifest hash mismatch (expected $hash, got $recorded_hash)" >&2
    return 1
  fi

  rel="$(read_manifest_field "$manifest" "binary_relpath")"
  expected_sha="$(read_manifest_field "$manifest" "binary_sha256")"
  bin="$entry_dir/$rel"

  verify_binary_artifact "$bin"
  actual_sha="$(sha256_file "$bin")"
  if [[ -n "$expected_sha" && "$actual_sha" != "$expected_sha" ]]; then
    echo "error: cached binary SHA-256 mismatch (expected $expected_sha, got $actual_sha)" >&2
    return 1
  fi

  echo "CACHE HIT: hash=$hash binary=$bin sha256=$actual_sha"
}

cmd_install() {
  local archive=""
  local checksum_file=""
  local expected_hash=""
  local source_label="local-archive"

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --archive)
        archive="${2:?missing value for --archive}"
        shift 2
        ;;
      --checksum)
        checksum_file="${2:?missing value for --checksum}"
        shift 2
        ;;
      --expected-hash)
        expected_hash="${2:?missing value for --expected-hash}"
        shift 2
        ;;
      --source)
        source_label="${2:?missing value for --source}"
        shift 2
        ;;
      --nsh-version)
        NSH_VERSION="${2:?missing value for --nsh-version}"
        shift 2
        ;;
      *)
        echo "error: unknown option for install: $1" >&2
        exit 2
        ;;
    esac
  done

  if [[ -z "$archive" || ! -f "$archive" ]]; then
    echo "error: --archive file not found: ${archive:-<empty>}" >&2
    exit 1
  fi

  if [[ -z "$checksum_file" && -f "${archive}.sha256" ]]; then
    checksum_file="${archive}.sha256"
  fi

  local archive_sha
  archive_sha="$(sha256_file "$archive")"
  if [[ -n "$checksum_file" ]]; then
    if [[ ! -f "$checksum_file" ]]; then
      echo "error: checksum file not found: $checksum_file" >&2
      exit 1
    fi
    local expected_archive_sha
    expected_archive_sha="$(awk 'NF>=1 {print $1; exit}' "$checksum_file")"
    if [[ "$archive_sha" != "$expected_archive_sha" ]]; then
      echo "error: archive SHA-256 mismatch for $archive (expected $expected_archive_sha, got $archive_sha)" >&2
      exit 1
    fi
  fi

  local hash
  hash="${expected_hash:-$(compute_hash)}"
  local entry_dir
  entry_dir="$(cache_entry_dir "$hash")"

  local stage_dir
  stage_dir="$(mktemp -d "${TMPDIR:-/tmp}/nsh-gpui-host-stage.XXXXXX")"
  trap 'rm -rf "$stage_dir"' RETURN

  tar -xzf "$archive" -C "$stage_dir"
  strip_quarantine "$stage_dir"

  local found_bin
  found_bin="$(find_host_binary_in_dir "$stage_dir")"
  if [[ -z "$found_bin" ]]; then
    echo "error: no GPUI host executable (nsh-app-*-gpui-host / venire-gpui-host*) found in $archive" >&2
    exit 1
  fi

  chmod 755 "$found_bin"
  strip_quarantine "$found_bin"
  verify_binary_artifact "$found_bin"

  local bin_name bin_sha installed_rel
  bin_name="$(basename "$found_bin")"
  bin_sha="$(sha256_file "$found_bin")"
  installed_rel="bin/$bin_name"

  mkdir -p "$CACHE_ROOT"
  local tmp_target="${entry_dir}.tmp.$$"
  rm -rf "$tmp_target"
  mkdir -p "$tmp_target/bin"
  cp -p "$found_bin" "$tmp_target/$installed_rel"
  if [[ -f "$stage_dir/host-manifest.json" ]]; then
    cp -p "$stage_dir/host-manifest.json" "$tmp_target/host-manifest.json"
  fi
  strip_quarantine "$tmp_target"

  cat > "$tmp_target/manifest.json" <<EOF
{
  "hash": "$hash",
  "nsh_version": "$NSH_VERSION",
  "arch": "$ARCH",
  "source": "$source_label",
  "archive_sha256": "$archive_sha",
  "binary_relpath": "$installed_rel",
  "binary_sha256": "$bin_sha",
  "installed_at": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
}
EOF

  rm -rf "$entry_dir"
  mv "$tmp_target" "$entry_dir"
  echo "OK: cached GPUI host hash=$hash at $entry_dir/$installed_rel"
}

cmd_fetch() {
  local release_tag=""
  local run_id=""
  local repo="$DEFAULT_REPO"

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --release)
        release_tag="${2:?missing value for --release}"
        shift 2
        ;;
      --run-id)
        run_id="${2:?missing value for --run-id}"
        shift 2
        ;;
      --repo)
        repo="${2:?missing value for --repo}"
        shift 2
        ;;
      --nsh-version)
        NSH_VERSION="${2:?missing value for --nsh-version}"
        shift 2
        ;;
      *)
        echo "error: unknown option for fetch: $1" >&2
        exit 2
        ;;
    esac
  done

  if ! command -v gh >/dev/null 2>&1; then
    echo "error: GitHub CLI (gh) is required for fetch; install gh or use 'install --archive <tar.gz>'" >&2
    exit 1
  fi

  local hash artifact_name archive_name dl_dir
  hash="$(compute_hash)"
  artifact_name="venire-nsh-gpui-host-macos-${ARCH}-${hash}"
  archive_name="${artifact_name}.tar.gz"
  dl_dir="$(mktemp -d "${TMPDIR:-/tmp}/nsh-gpui-host-dl.XXXXXX")"
  trap 'rm -rf "$dl_dir"' RETURN

  if [[ -n "$release_tag" ]]; then
    echo "==> Downloading $archive_name from GitHub Release $release_tag ($repo)"
    gh release download "$release_tag" \
      --repo "$repo" \
      --dir "$dl_dir" \
      --pattern "$archive_name" \
      --pattern "${archive_name}.sha256"
    cmd_install \
      --archive "$dl_dir/$archive_name" \
      --checksum "$dl_dir/${archive_name}.sha256" \
      --expected-hash "$hash" \
      --source "gh-release:$repo@$release_tag"
  else
    if [[ -z "$run_id" ]]; then
      echo "==> Discovering latest successful NSH GPUI Host CI run on $repo"
      run_id="$(gh run list --repo "$repo" --workflow nsh-gpui-host.yml --status success --limit 10 --json databaseId --jq '.[0].databaseId' || true)"
      if [[ -z "$run_id" ]]; then
        echo "error: no successful nsh-gpui-host.yml run found in $repo (pass --run-id or --release)" >&2
        exit 1
      fi
    fi
    echo "==> Downloading artifact $artifact_name from CI run $run_id ($repo)"
    gh run download "$run_id" \
      --repo "$repo" \
      --name "$artifact_name" \
      --dir "$dl_dir"
    cmd_install \
      --archive "$dl_dir/$archive_name" \
      --checksum "$dl_dir/${archive_name}.sha256" \
      --expected-hash "$hash" \
      --source "gh-run:$repo#$run_id"
  fi
}

cmd_run() {
  local entry="App.tsx"
  local port="${NSH_PORT:-8791}"
  local allow_mismatch="${NSH_ALLOW_VERSION_MISMATCH:-0}"

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --entry)
        entry="${2:?missing value for --entry}"
        shift 2
        ;;
      --port)
        port="${2:?missing value for --port}"
        shift 2
        ;;
      --nsh-version)
        NSH_VERSION="${2:?missing value for --nsh-version}"
        shift 2
        ;;
      --allow-version-mismatch)
        allow_mismatch="1"
        shift
        ;;
      *)
        echo "error: unknown option for run: $1" >&2
        exit 2
        ;;
    esac
  done

  cmd_verify >/dev/null
  local bin nsh_bin detected_ver
  bin="$(cmd_path)"
  nsh_bin="$(resolve_nsh_bin)"
  detected_ver="$("$nsh_bin" --version 2>/dev/null | awk '{print $2}' || true)"
  if [[ -n "$detected_ver" && "$detected_ver" != "$NSH_VERSION" && "$allow_mismatch" != "1" ]]; then
    echo "error: local nsh CLI version ($detected_ver) does not match target host version ($NSH_VERSION)" >&2
    echo "       upgrade nsh, pass --nsh-version $detected_ver, or pass --allow-version-mismatch" >&2
    return 1
  fi

  echo "==> Launching cached GPUI Host: $bin"
  (
    cd "$WORKBENCH_DIR"
    CARGO_TARGET_DIR="$CARGO_TARGET_DIR" bash "$REPO_ROOT/tools/nsh/dev_session.sh" \
      --gpui-host "$bin" "$port" "$nsh_bin" dev --server-only --port "$port" "$entry"
  )
}

SUBCMD="${1:-}"
if [[ -z "$SUBCMD" || "$SUBCMD" == "-h" || "$SUBCMD" == "--help" ]]; then
  usage
  exit 0
fi
shift

case "$SUBCMD" in
  hash) cmd_hash "$@" ;;
  path) cmd_path "$@" ;;
  status) cmd_verify "$@" ;;
  verify) cmd_verify "$@" ;;
  install) cmd_install "$@" ;;
  fetch) cmd_fetch "$@" ;;
  run) cmd_run "$@" ;;
  *)
    echo "error: unknown subcommand: $SUBCMD" >&2
    usage >&2
    exit 2
    ;;
esac
