#!/usr/bin/env bash
set -euo pipefail

CERT_NAME="Wulfperl Local Codesign"
NAME_SET=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --name)
      if [[ $# -lt 2 ]]; then
        echo "Missing value for --name" >&2
        exit 1
      fi
      CERT_NAME="$2"
      NAME_SET=1
      shift 2
      ;;
    -h|--help)
      echo "Usage: $0 [--name <CN> | <CN>]"
      exit 0
      ;;
    -*)
      echo "Unknown option: $1" >&2
      echo "Usage: $0 [--name <CN> | <CN>]" >&2
      exit 1
      ;;
    *)
      if [[ "$NAME_SET" -eq 1 ]]; then
        echo "Unexpected extra argument: $1" >&2
        echo "Usage: $0 [--name <CN> | <CN>]" >&2
        exit 1
      fi
      CERT_NAME="$1"
      NAME_SET=1
      shift
      ;;
  esac
done

if [[ -z "$CERT_NAME" || "$CERT_NAME" == *'"'* || "$CERT_NAME" == *"'"* || "$CERT_NAME" == *$'\n'* || "$CERT_NAME" == *$'\r'* ]]; then
  echo "Invalid certificate name: must be non-empty and contain no quotes or newlines." >&2
  exit 1
fi

KEYCHAIN="$HOME/Library/Keychains/login.keychain-db"
TMP="$(mktemp -d /tmp/wulfperl-codesign.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT

find_identity() {
  local mode="$1"
  local target_name="$2"
  python3 - "$mode" "$target_name" << 'PY'
import re
import subprocess
import sys

mode = sys.argv[1]
target_name = sys.argv[2]
cmd = ["security", "find-identity"]
if mode == "valid":
    cmd.append("-v")
cmd.extend(["-p", "codesigning"])

try:
    out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL, text=True)
except (OSError, subprocess.CalledProcessError):
    sys.exit(0)

for sha, name in re.findall(r'^\s*\d+\)\s+([0-9A-Fa-f]{40})\s+"([^"]+)"', out, re.M):
    if name == target_name:
        print(f"{sha}\t{name}")
        break
PY
}

VALID_MATCH="$(find_identity valid "$CERT_NAME")"
if [[ -n "$VALID_MATCH" ]]; then
  VALID_SHA="${VALID_MATCH%%$'\t'*}"
  VALID_CN="${VALID_MATCH#*$'\t'}"
  echo "==> Valid trusted Code Signing identity already exists: $VALID_CN ($VALID_SHA)"
  exit 0
fi

EXISTING_MATCH="$(find_identity all "$CERT_NAME")"
if [[ -n "$EXISTING_MATCH" ]]; then
  EXISTING_SHA="${EXISTING_MATCH%%$'\t'*}"
  echo "==> Found existing untrusted identity: $CERT_NAME ($EXISTING_SHA)"
  python3 - "$KEYCHAIN" "$CERT_NAME" "$EXISTING_SHA" "$TMP/cert.pem" << 'PY'
import base64
import hashlib
from pathlib import Path
import re
import subprocess
import sys

keychain, cert_name, target_sha, out_path = sys.argv[1:]
pem_blob = subprocess.check_output(
    ["security", "find-certificate", "-a", "-c", cert_name, "-p", keychain],
    text=True,
)
blocks = re.findall(
    r"-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----",
    pem_blob,
    re.S,
)
for block in blocks:
    b64 = "".join(line.strip() for line in block.splitlines() if not line.startswith("-----"))
    der = base64.b64decode(b64)
    if hashlib.sha1(der).hexdigest().upper() == target_sha.upper():
        Path(out_path).write_text(block + "\n", encoding="utf-8")
        sys.exit(0)
sys.exit(f"Could not export certificate {target_sha} from {keychain}")
PY
else
  echo "==> Generating 10-year self-signed Code Signing certificate: $CERT_NAME"
  cat > "$TMP/openssl.cnf" << EOF
[ req ]
distinguished_name = dn
prompt = no
x509_extensions = v3_codesign

[ dn ]
CN = $CERT_NAME

[ v3_codesign ]
basicConstraints = critical,CA:FALSE
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,codeSigning
EOF
  /usr/bin/openssl req -x509 -newkey rsa:2048 -nodes -days 3650 \
    -config "$TMP/openssl.cnf" \
    -keyout "$TMP/key.pem" \
    -out "$TMP/cert.pem"
  P12_PASS="$(/usr/bin/openssl rand -hex 16)"
  /usr/bin/openssl pkcs12 -export \
    -in "$TMP/cert.pem" \
    -inkey "$TMP/key.pem" \
    -out "$TMP/identity.p12" \
    -passout "pass:$P12_PASS"
  echo "==> Importing identity into $KEYCHAIN"
  security import "$TMP/identity.p12" \
    -k "$KEYCHAIN" \
    -P "$P12_PASS" \
    -T /usr/bin/codesign \
    -T /usr/bin/security
fi

echo "==> Trusting certificate for Code Signing (macOS will prompt Touch ID / password once)"
security add-trusted-cert -r trustRoot -p codeSign -k "$KEYCHAIN" "$TMP/cert.pem"

VERIFIED_MATCH="$(find_identity valid "$CERT_NAME")"
if [[ -z "$VERIFIED_MATCH" ]]; then
  echo "Failed to verify '$CERT_NAME' as a valid Code Signing identity." >&2
  exit 1
fi
VERIFIED_SHA="${VERIFIED_MATCH%%$'\t'*}"
echo "==> Trusted Code Signing identity ready: $CERT_NAME ($VERIFIED_SHA)"
echo "==> Next steps:"
echo "    bash tools/skwir/package_standalone_dmg.sh --skip-build --install"
echo "    # Optional: clear stale ad-hoc permission records once if macOS keeps prompting:"
echo "    tccutil reset All org.venire.wulfperl"
