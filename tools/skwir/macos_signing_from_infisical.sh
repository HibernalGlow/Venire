#!/usr/bin/env bash
set -euo pipefail

# macOS code-signing helper backed by Infisical (project: venire-macos-signing).
#
# Subcommands:
#   sign <app_path> [extra_binary ...]
#     Imports the .p12 from Infisical (or already-injected env vars) into an
#     ephemeral temporary keychain, signs extra binaries then <app_path>,
#     verifies the signature, and removes the temporary keychain on exit.
#
#   trust
#     Fetches only the public certificate PEM from Infisical and marks it
#     trusted for Code Signing in the user's login keychain (once per Mac,
#     so macOS TCC persists folder permissions across rebuilds).
#
# Environment overrides:
#   INFISICAL_MACOS_PROJECT_ID  (default: 2bb48c0b-d5ff-4e28-9048-d55905efd04b)
#   INFISICAL_MACOS_ENV_SLUG    (default: prod)
#   MACOS_CODESIGN_P12_B64, MACOS_CODESIGN_P12_PASSWORD,
#   MACOS_CODESIGN_CERT_NAME, MACOS_CODESIGN_CERT_PEM_B64
#     (when injected by CI or `infisical run`, the CLI is not called again)

PROJECT_ID="${INFISICAL_MACOS_PROJECT_ID:-2bb48c0b-d5ff-4e28-9048-d55905efd04b}"
ENV_SLUG="${INFISICAL_MACOS_ENV_SLUG:-prod}"

TMP="$(mktemp -d /tmp/venire-macos-sign.XXXXXX)"
chmod 700 "$TMP"
TMP_KC=""
cleanup() {
  if [[ -n "$TMP_KC" && -f "$TMP_KC" ]]; then
    security delete-keychain "$TMP_KC" >/dev/null 2>&1 || true
  fi
  rm -rf "$TMP"
}
trap cleanup EXIT

fetch_secret_json() {
  if ! command -v infisical >/dev/null 2>&1; then
    echo "infisical CLI not found. Install with: brew install infisical" >&2
    exit 1
  fi
  infisical secrets get \
    --projectId "$PROJECT_ID" \
    --env "$ENV_SLUG" \
    --output json \
    --silent \
    "$@"
}

load_signing_materials() {
  local need_private="$1"
  if [[ "$need_private" == "1" ]]; then
    if [[ -n "${MACOS_CODESIGN_P12_B64:-}" && -n "${MACOS_CODESIGN_P12_PASSWORD:-}" && -n "${MACOS_CODESIGN_CERT_NAME:-}" ]]; then
      python3 - "$TMP" << 'PY'
import base64, os, sys
from pathlib import Path
tmp = Path(sys.argv[1])
(tmp / "identity.p12").write_bytes(base64.b64decode(os.environ["MACOS_CODESIGN_P12_B64"].strip()))
(tmp / "p12.pass").write_text(os.environ["MACOS_CODESIGN_P12_PASSWORD"], encoding="utf-8")
(tmp / "cert.name").write_text(os.environ["MACOS_CODESIGN_CERT_NAME"].strip(), encoding="utf-8")
PY
      return 0
    fi
    fetch_secret_json MACOS_CODESIGN_P12_B64 MACOS_CODESIGN_P12_PASSWORD MACOS_CODESIGN_CERT_NAME > "$TMP/secrets.json"
    python3 - "$TMP" << 'PY'
import base64, json, sys
from pathlib import Path
tmp = Path(sys.argv[1])
items = json.loads((tmp / "secrets.json").read_text(encoding="utf-8"))
by_key = {item["secretKey"]: item["secretValue"] for item in items}
for k in ("MACOS_CODESIGN_P12_B64", "MACOS_CODESIGN_P12_PASSWORD", "MACOS_CODESIGN_CERT_NAME"):
    if not by_key.get(k):
        sys.exit(f"Missing Infisical secret: {k}")
(tmp / "identity.p12").write_bytes(base64.b64decode(by_key["MACOS_CODESIGN_P12_B64"].strip()))
(tmp / "p12.pass").write_text(by_key["MACOS_CODESIGN_P12_PASSWORD"], encoding="utf-8")
(tmp / "cert.name").write_text(by_key["MACOS_CODESIGN_CERT_NAME"].strip(), encoding="utf-8")
PY
  else
    if [[ -n "${MACOS_CODESIGN_CERT_PEM_B64:-}" && -n "${MACOS_CODESIGN_CERT_NAME:-}" ]]; then
      python3 - "$TMP" << 'PY'
import base64, os, sys
from pathlib import Path
tmp = Path(sys.argv[1])
(tmp / "cert.pem").write_bytes(base64.b64decode(os.environ["MACOS_CODESIGN_CERT_PEM_B64"].strip()))
(tmp / "cert.name").write_text(os.environ["MACOS_CODESIGN_CERT_NAME"].strip(), encoding="utf-8")
PY
      return 0
    fi
    fetch_secret_json MACOS_CODESIGN_CERT_PEM_B64 MACOS_CODESIGN_CERT_NAME > "$TMP/secrets.json"
    python3 - "$TMP" << 'PY'
import base64, json, sys
from pathlib import Path
tmp = Path(sys.argv[1])
items = json.loads((tmp / "secrets.json").read_text(encoding="utf-8"))
by_key = {item["secretKey"]: item["secretValue"] for item in items}
for k in ("MACOS_CODESIGN_CERT_PEM_B64", "MACOS_CODESIGN_CERT_NAME"):
    if not by_key.get(k):
        sys.exit(f"Missing Infisical secret: {k}")
(tmp / "cert.pem").write_bytes(base64.b64decode(by_key["MACOS_CODESIGN_CERT_PEM_B64"].strip()))
(tmp / "cert.name").write_text(by_key["MACOS_CODESIGN_CERT_NAME"].strip(), encoding="utf-8")
PY
  fi
}

cmd_sign() {
  if [[ $# -lt 1 ]]; then
    echo "Usage: $0 sign <app_path> [extra_binary ...]" >&2
    exit 1
  fi
  local app_path="$1"
  shift
  local extras=("$@")

  load_signing_materials 1
  local cert_name
  cert_name="$(cat "$TMP/cert.name")"
  local p12_pass
  p12_pass="$(cat "$TMP/p12.pass")"

  local kc_pass
  kc_pass="$(/usr/bin/openssl rand -hex 24)"
  TMP_KC="$TMP/build.keychain-db"

  security create-keychain -p "$kc_pass" "$TMP_KC"
  security set-keychain-settings -lut 3600 "$TMP_KC"
  security unlock-keychain -p "$kc_pass" "$TMP_KC"
  security import "$TMP/identity.p12" \
    -k "$TMP_KC" \
    -P "$p12_pass" \
    -A \
    -T /usr/bin/codesign \
    -T /usr/bin/security >/dev/null
  security set-key-partition-list \
    -S apple-tool:,apple: \
    -s \
    -k "$kc_pass" \
    "$TMP_KC" >/dev/null

  local sign_args=(--keychain "$TMP_KC" --force --sign "$cert_name")
  if [[ "$cert_name" != "Developer ID Application:"* ]]; then
    sign_args+=(--timestamp=none)
  fi

  echo "==> Code signing with Infisical identity: $cert_name (ephemeral keychain)"
  if [[ ${#extras[@]} -gt 0 ]]; then
    for bin in "${extras[@]}"; do
      codesign "${sign_args[@]}" "$bin"
    done
  fi
  codesign "${sign_args[@]}" "$app_path"
  codesign --verify --deep --strict "$app_path"
  codesign -d -r- "$app_path" 2>&1 | sed -n 's/^designated => /==> Designated requirement: /p' || true
}

cmd_trust() {
  load_signing_materials 0
  local cert_name
  cert_name="$(cat "$TMP/cert.name")"
  local keychain="$HOME/Library/Keychains/login.keychain-db"
  local fp
  fp="$(/usr/bin/openssl x509 -in "$TMP/cert.pem" -noout -fingerprint -sha1 | cut -d= -f2)"
  echo "==> Trusting public certificate '$cert_name' (SHA1: $fp) in $keychain"
  echo "    (macOS will prompt Touch ID / login password once)"
  security add-trusted-cert -r trustRoot -p codeSign -k "$keychain" "$TMP/cert.pem"
  echo "==> Done! Verify with:"
  echo "    security verify-cert -c /dev/null 2>/dev/null || security find-certificate -c \"$cert_name\" \"$keychain\" | head -n 5"
}

cmd_install_local() {
  load_signing_materials 1
  load_signing_materials 0
  local cert_name
  cert_name="$(cat "$TMP/cert.name")"
  local p12_pass
  p12_pass="$(cat "$TMP/p12.pass")"
  local keychain="$HOME/Library/Keychains/login.keychain-db"

  echo "==> Installing '$cert_name' into $keychain and trusting for Code Signing"
  security import "$TMP/identity.p12" \
    -k "$keychain" \
    -P "$p12_pass" \
    -T /usr/bin/codesign \
    -T /usr/bin/security >/dev/null
  security add-trusted-cert -r trustRoot -p codeSign -k "$keychain" "$TMP/cert.pem"

  local repo_root
  repo_root="$(cd "$(dirname "$0")/../.." && pwd)"
  local local_xcconfig="$repo_root/flutter/apps/unified/macos/Runner/Configs/Signing.local.xcconfig"
  local extra_flags=""
  if [[ "$cert_name" != "Developer ID Application:"* ]]; then
    extra_flags="OTHER_CODE_SIGN_FLAGS = --timestamp=none"
  fi
  cat > "$local_xcconfig" <<EOF
// Auto-generated by tools/skwir/macos_signing_from_infisical.sh install-local (gitignored).
CODE_SIGN_STYLE = Manual
CODE_SIGN_IDENTITY = $cert_name
$extra_flags
EOF
  echo "==> Wrote $local_xcconfig"
  echo "==> Done! Xcode / flutter run will now sign venire_unified.app natively with '$cert_name'."
}

case "${1:-}" in
  sign)
    shift
    cmd_sign "$@"
    ;;
  trust)
    shift
    cmd_trust "$@"
    ;;
  install-local)
    shift
    cmd_install_local "$@"
    ;;
  *)
    echo "Usage: $0 {sign <app_path> [extra_binary ...]|trust|install-local}" >&2
    exit 1
    ;;
esac
