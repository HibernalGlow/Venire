#!/usr/bin/env bash
# macOS regression for the same-process Quill key interceptor. Build with
# task nsh NSH_TARGET=gpui-skwir NSH_QUILL=1 first, then run from any directory.
set -euo pipefail

cd "$(dirname "$0")/../../nsh/workbench"
host="$PWD/target/debug/venire-skwir-gpui-host"
if [[ ! -x "$host" || $("$host" --print-features) != *with-quill* ]]; then
  echo 'Build venire-skwir-gpui-host with --features with-full,with-quill first' >&2
  exit 1
fi
pid=""
server=""
tmp="$(mktemp -d "${TMPDIR:-/tmp}/venire-switch.XXXXXXXX")"
cleanup() {
  if [[ $? != 0 ]]; then tail -n 30 "$tmp/host.log" "$tmp/server.log" >&2; fi
  if [[ -n "${pid:-}" ]]; then kill "$pid" 2>/dev/null || true; fi
  if [[ -n "${server:-}" ]]; then kill "$server" 2>/dev/null || true; fi
  wait 2>/dev/null || true
  rm -rf "$tmp"
}
trap cleanup EXIT
touch "$tmp/host.log" "$tmp/server.log"
mkdir -p "$tmp/home/.freya" "$tmp/data"
# Attach from an empty client project so each step doesn't rebuild the workbench.
echo 'export {};' > "$tmp/App.tsx"
# app.keyboard.press uses the NSH router and skips GPUI's native interceptors.
cat > "$tmp/escape.swift" <<'SWIFT'
import CoreGraphics
import Foundation
guard CGPreflightPostEventAccess() else {
    FileHandle.standardError.write(Data("macOS denied native keyboard events\n".utf8))
    exit(1)
}
let pid = Int32(CommandLine.arguments[1])!
for down in [true, false] {
    let key = CGEvent(keyboardEventSource: nil, virtualKey: 53, keyDown: down)!
    key.postToPid(pid)
}
SWIFT
swiftc "$tmp/escape.swift" -o "$tmp/escape"

port="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')"
CARGO_TARGET_DIR="$PWD/target" RUSTUP_TOOLCHAIN=nightly COPYFILE_DISABLE=1 \
  nsh dev --server-only --offline --host 127.0.0.1 --port "$port" App.tsx > "$tmp/server.log" 2>&1 &
server=$!
wait_for_log() {
  local deadline=$((SECONDS + $3))
  until grep -q "$1" "$tmp/server.log"; do
    kill -0 "$2"
    if (( SECONDS >= deadline )); then return 1; fi
    sleep 0.2
  done
}
wait_for_log 'dev server ws://' "$server" 600
env -u QUILL_TDJSON_PATH HOME="$tmp/home" FREYA_HOME="$tmp/home/.freya" \
  QUILL_DATA_ROOT="$tmp/quill" RUST_BACKTRACE=1 \
  "$host" --headless --background --dev-server "ws://127.0.0.1:$port/ws" \
  --data-dir "$tmp/data" --app-id io.github.hibernalglow.venire.switchtest \
  --window-size 1300x825 > "$tmp/host.log" 2>&1 &
pid=$!
wait_for_log 'GPUI .* connected' "$pid" 30

# A stalled main loop must fail the test even if it never replies to waitFor.
attach() {
  (cd "$tmp" && python3 -c '
import subprocess, sys
sys.exit(subprocess.run(["nsh", "test", "--attach=" + sys.argv[1]], timeout=30).returncode)
' "$port")
}

switch_site() {
  attach <<JS
await app.waitFor("id:venire-sidebar");
if (!app.count("label:管理工作区")) await app.press("id:sidebar-toggle-expand");
await app.waitFor("label:管理工作区");
await app.press("label:管理工作区");
await app.waitFor("id:venire-ws-fullscreen-stage");
await app.press("label:切换到工作空间 $1");
await app.waitFor("id:$2", {timeout: 15000});
await app.waitFor("label:$3");
await app.wait(120);
if (app.count("id:$4") || app.count("id:venire-ws-fullscreen-stage")) {
  throw new Error("Previous workspace or switcher still mounted after selecting $1");
}
console.log("Switched to $1");
JS
  kill -0 "$pid"
  "$tmp/escape" "$pid"
  sleep 0.2
  kill -0 "$pid"
}

for round in 1 2 3; do
  echo "Round $round"
  switch_site Telegram telegram-quill-native 聊天 rossi-workspace-host
  switch_site Rossi rossi-discover-page 书架 telegram-quill-native
  attach <<'JS'
await app.press("label:书架");
await app.waitFor("id:rossi-bookshelf-page");
JS
done
echo 'Passed three Telegram → Rossi round trips with native Escape events'
