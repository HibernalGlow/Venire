#!/usr/bin/env bash
# Auto-sign venire_unified.app using (1) local Keychain cert or (2) Infisical
# (project: venire-macos-signing), preserving entitlements so macOS TCC retains
# folder/file permissions across rebuilds.
#
# Invoked automatically by Runner.xcscheme BuildAction PostActions, or manually:
#   bash tools/macos/sign_unified_app.sh [app_path] [entitlements_path]
#
# Environment overrides:
#   VENIRE_SKIP_POST_SIGN=1          Skip post-build signing
#   VENIRE_MACOS_SIGN_IDENTITY=...   Explicit Keychain signing identity name
#   VENIRE_USE_INFISICAL=0|auto|1    Control Infisical fallback (default: auto)
#   INFISICAL_MACOS_PROJECT_ID       Default: 2bb48c0b-d5ff-4e28-9048-d55905efd04b
#   INFISICAL_MACOS_ENV_SLUG         Default: prod
set -euo pipefail

if [[ "${VENIRE_SKIP_POST_SIGN:-0}" == "1" ]]; then
  exit 0
fi

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:${PATH:-}"

LOG_FILE="${VENIRE_SIGN_LOG:-/tmp/venire-unified-sign.log}"
mkdir -p "$(dirname "$LOG_FILE")"
: > "$LOG_FILE"
log() {
  local msg="[venire-sign $(date +%H:%M:%S)] $*"
  echo "$msg" >> "$LOG_FILE"
  if [[ -t 1 ]]; then
    echo "$msg"
  fi
}

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

APP_PATH="${1:-${TARGET_BUILD_DIR:+${TARGET_BUILD_DIR}/${FULL_PRODUCT_NAME:-venire_unified.app}}}"
if [[ -z "$APP_PATH" ]]; then
  APP_PATH="$REPO_ROOT/flutter/apps/unified/build/macos/Build/Products/Debug/venire_unified.app"
fi

if [[ ! -d "$APP_PATH" ]]; then
  log "App bundle not found: $APP_PATH (skipping)"
  exit 0
fi

# Resolve entitlements file so Flutter Debug JIT / get-task-allow / network stay intact.
ENTITLEMENTS="${2:-}"
if [[ -z "$ENTITLEMENTS" && -n "${PROJECT_DIR:-}" && -n "${CODE_SIGN_ENTITLEMENTS:-}" ]]; then
  ENTITLEMENTS="$PROJECT_DIR/$CODE_SIGN_ENTITLEMENTS"
fi
if [[ -z "$ENTITLEMENTS" || ! -f "$ENTITLEMENTS" ]]; then
  RUNNER_DIR="$REPO_ROOT/flutter/apps/unified/macos/Runner"
  case "${CONFIGURATION:-Debug}" in
    Release|release) ENTITLEMENTS="$RUNNER_DIR/Release.entitlements" ;;
    *) ENTITLEMENTS="$RUNNER_DIR/DebugProfile.entitlements" ;;
  esac
fi

# Skip if Xcode already signed with a non-adhoc certificate (e.g. via Signing.local.xcconfig).
if [[ "${VENIRE_FORCE_RESIGN:-0}" != "1" ]]; then
  SIG_INFO="$(codesign -dvv "$APP_PATH" 2>&1 || true)"
  if [[ "$SIG_INFO" != *"Signature=adhoc"* ]] && [[ "$SIG_INFO" == *"Identifier="* ]]; then
    log "Already signed with non-adhoc identity; skipping post-sign."
    exit 0
  fi
fi

# 1) Try local Keychain identity first (fast, offline).
pick_local_identity() {
  if [[ -n "${VENIRE_MACOS_SIGN_IDENTITY:-}" && "${VENIRE_MACOS_SIGN_IDENTITY}" != "-" ]]; then
    echo "$VENIRE_MACOS_SIGN_IDENTITY"
    return 0
  fi
  python3 - << 'PY'
import re, subprocess

PRIORITY_EXACT = ("Venire Local Codesign", "Wulfperl Local Codesign")
PRIORITY_PREFIX = ("Developer ID Application:", "Apple Development:")

try:
    out = subprocess.check_output(
        ["security", "find-identity", "-v", "-p", "codesigning"],
        stderr=subprocess.DEVNULL,
        text=True,
    )
except Exception:
    raise SystemExit(0)

names = re.findall(r'"([^"]+)"', out)
for exact in PRIORITY_EXACT:
    if exact in names:
        print(exact)
        raise SystemExit(0)
for prefix in PRIORITY_PREFIX:
    for n in names:
        if n.startswith(prefix):
            print(n)
            raise SystemExit(0)
PY
}

sign_bundle_with_identity() {
  local cert_name="$1"
  local keychain_path="${2:-}"
  local base_args=(--force --sign "$cert_name")
  if [[ -n "$keychain_path" ]]; then
    base_args=(--keychain "$keychain_path" "${base_args[@]}")
  fi
  if [[ "$cert_name" != "Developer ID Application:"* ]]; then
    base_args+=(--timestamp=none)
  fi

  local main_exec
  main_exec="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$APP_PATH/Contents/Info.plist" 2>/dev/null || basename "$APP_PATH" .app)"

  # Sign nested dylibs, helper executables, and frameworks bottom-up.
  if [[ -d "$APP_PATH/Contents/Frameworks" ]]; then
    while IFS= read -r -d '' item; do
      codesign "${base_args[@]}" "$item" >> "$LOG_FILE" 2>&1
    done < <(find "$APP_PATH/Contents/Frameworks" -maxdepth 1 \( -name "*.dylib" -o -name "*.framework" \) -print0)
  fi

  if [[ -d "$APP_PATH/Contents/MacOS" ]]; then
    while IFS= read -r -d '' bin; do
      [[ "$(basename "$bin")" == "$main_exec" ]] && continue
      codesign "${base_args[@]}" "$bin" >> "$LOG_FILE" 2>&1
    done < <(find "$APP_PATH/Contents/MacOS" -maxdepth 1 -type f -perm +111 -print0)
  fi

  local app_args=("${base_args[@]}")
  if [[ -f "$ENTITLEMENTS" ]]; then
    app_args+=(--entitlements "$ENTITLEMENTS")
  fi
  codesign "${app_args[@]}" "$APP_PATH" >> "$LOG_FILE" 2>&1
  codesign --verify --deep --strict "$APP_PATH" >> "$LOG_FILE" 2>&1

  local dr
  dr="$(codesign -d -r- "$APP_PATH" 2>&1 | sed -n 's/^designated => //p' || true)"
  log "Signed $APP_PATH with '$cert_name' (entitlements: $(basename "$ENTITLEMENTS"))"
  log "Designated requirement: ${dr:-<unknown>}"
}

LOCAL_ID="$(pick_local_identity || true)"
if [[ -n "$LOCAL_ID" ]]; then
  log "Using local Keychain identity: $LOCAL_ID"
  sign_bundle_with_identity "$LOCAL_ID"
  exit 0
fi

# 2) Fallback to Infisical (project: venire-macos-signing) via ephemeral keychain.
if [[ "${VENIRE_USE_INFISICAL:-auto}" != "0" ]]; then
  PROJECT_ID="${INFISICAL_MACOS_PROJECT_ID:-2bb48c0b-d5ff-4e28-9048-d55905efd04b}"
  ENV_SLUG="${INFISICAL_MACOS_ENV_SLUG:-prod}"
  HAS_ENV_SECRETS=0
  if [[ -n "${MACOS_CODESIGN_P12_B64:-}" && -n "${MACOS_CODESIGN_P12_PASSWORD:-}" && -n "${MACOS_CODESIGN_CERT_NAME:-}" ]]; then
    HAS_ENV_SECRETS=1
  fi

  if [[ "$HAS_ENV_SECRETS" -eq 1 ]] || command -v infisical >/dev/null 2>&1; then
    TMP="$(mktemp -d /tmp/venire-unified-sign.XXXXXX)"
    chmod 700 "$TMP"
    TMP_KC=""
    cleanup() {
      if [[ -n "$TMP_KC" && -f "$TMP_KC" ]]; then
        security delete-keychain "$TMP_KC" >/dev/null 2>&1 || true
      fi
      rm -rf "$TMP"
    }
    trap cleanup EXIT

    FETCH_OK=0
    if [[ "$HAS_ENV_SECRETS" -eq 1 ]]; then
      python3 - "$TMP" << 'PY' && FETCH_OK=1
import base64, os, sys
from pathlib import Path
tmp = Path(sys.argv[1])
(tmp / "identity.p12").write_bytes(base64.b64decode(os.environ["MACOS_CODESIGN_P12_B64"].strip()))
(tmp / "p12.pass").write_text(os.environ["MACOS_CODESIGN_P12_PASSWORD"], encoding="utf-8")
(tmp / "cert.name").write_text(os.environ["MACOS_CODESIGN_CERT_NAME"].strip(), encoding="utf-8")
PY
    else
      if infisical secrets get \
        --projectId "$PROJECT_ID" \
        --env "$ENV_SLUG" \
        --output json \
        --silent \
        MACOS_CODESIGN_P12_B64 MACOS_CODESIGN_P12_PASSWORD MACOS_CODESIGN_CERT_NAME \
        > "$TMP/secrets.json" 2>> "$LOG_FILE"; then
        python3 - "$TMP" << 'PY' && FETCH_OK=1
import base64, json, sys
from pathlib import Path
tmp = Path(sys.argv[1])
items = json.loads((tmp / "secrets.json").read_text(encoding="utf-8"))
by_key = {item["secretKey"]: item["secretValue"] for item in items}
for k in ("MACOS_CODESIGN_P12_B64", "MACOS_CODESIGN_P12_PASSWORD", "MACOS_CODESIGN_CERT_NAME"):
    if not by_key.get(k):
        sys.exit(1)
(tmp / "identity.p12").write_bytes(base64.b64decode(by_key["MACOS_CODESIGN_P12_B64"].strip()))
(tmp / "p12.pass").write_text(by_key["MACOS_CODESIGN_P12_PASSWORD"], encoding="utf-8")
(tmp / "cert.name").write_text(by_key["MACOS_CODESIGN_CERT_NAME"].strip(), encoding="utf-8")
PY
      fi
    fi

    if [[ "$FETCH_OK" -eq 1 ]]; then
      CERT_NAME="$(cat "$TMP/cert.name")"
      P12_PASS="$(cat "$TMP/p12.pass")"
      KC_PASS="$(/usr/bin/openssl rand -hex 24)"
      TMP_KC="$TMP/build.keychain-db"
      security create-keychain -p "$KC_PASS" "$TMP_KC"
      security set-keychain-settings -lut 3600 "$TMP_KC"
      security unlock-keychain -p "$KC_PASS" "$TMP_KC"
      security import "$TMP/identity.p12" \
        -k "$TMP_KC" \
        -P "$P12_PASS" \
        -A \
        -T /usr/bin/codesign \
        -T /usr/bin/security >/dev/null
      security set-key-partition-list \
        -S apple-tool:,apple: \
        -s \
        -k "$KC_PASS" \
        "$TMP_KC" >/dev/null

      log "Using Infisical identity: $CERT_NAME (ephemeral keychain)"
      sign_bundle_with_identity "$CERT_NAME" "$TMP_KC"
      exit 0
    elif [[ "${VENIRE_USE_INFISICAL:-auto}" == "1" ]]; then
      log "ERROR: Infisical signing required (VENIRE_USE_INFISICAL=1) but failed."
      exit 1
    fi
  fi
fi

log "No local Keychain or Infisical identity found; keeping ad-hoc signature."
log "Run 'bash tools/skwir/macos_signing_from_infisical.sh install-local' once to enable persistent TCC permissions."
exit 0
