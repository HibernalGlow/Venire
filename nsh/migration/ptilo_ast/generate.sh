#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root="$(git -C ../../../ rev-parse --show-toplevel)"
dart_tool=(dart --packages="$root/.dart_tool/package_config.json")
case "${1:-}" in
  --cached) ;;
  ""|--strict) "${dart_tool[@]}" scan.dart ;;
  *) echo "Usage: ./generate.sh [--cached|--strict]" >&2; exit 64 ;;
esac
python3 verify_mapping.py
"${dart_tool[@]}" codegen.dart
"${dart_tool[@]}" emit.dart
python3 bulk_emit.py
python3 rpc_catalog.py
if [[ "${1:-}" == --strict ]]; then
  python3 -c 'import json,sys; sys.exit(2 if any(json.loads(line)["errors"] for line in open("out/scan.jsonl")) else 0)'
fi
