#!/bin/bash
# Test each full host without loading a user profile, plugins or remote media.
set -euo pipefail
cd "$(dirname "$0")/../../nsh/workbench"
name=${1:-venire-skwir-gpui-host}
case "$name" in
  venire-skwir-gpui-host|venire-gpui-host) host="$PWD/target/debug/$name"; test -x "$host" ;;
  macos) reader="$PWD/ext/venire-reader" ;;
  *) exit 2 ;;
esac
dir="$(mktemp -d "$PWD/target/venire-handoff.XXXXXXXX")"
trap 'if [[ $? -ne 0 ]]; then tail -35 "$dir"/*.log >&2; fi; if [[ -n ${pid:-} ]]; then kill "$pid" 2>/dev/null || true; fi; if [[ -n ${server:-} ]]; then kill "$server" 2>/dev/null || true; fi; wait 2>/dev/null || true; rm -rf "$dir"' EXIT
touch "$dir/host.log" "$dir/server.log"
mkdir "$dir/home"
cp ../../tools/nsh/playback_probe/{App.tsx,check.js} "$dir/"
export CARGO_TARGET_DIR="$PWD/target" RUSTUP_TOOLCHAIN=nightly SCCACHE_ALLOW_INCREMENTAL=1
cd "$dir"
ffmpeg -loglevel error -f lavfi -i 'testsrc=size=320x180:rate=24:decimals=2' -t 10 -pix_fmt yuv420p -c:v mpeg4 -movflags +faststart clock.mp4
python3 -c 'import pathlib,json;print("export const src="+json.dumps(pathlib.Path("clock.mp4").resolve().as_uri())+";")' >clip.ts
if [[ "$name" = macos ]]; then
  python3 -c 'import json,sys; print(json.dumps({"name":"PlaybackTest","id":"io.github.hibernalglow.venire.playbacktest","dependencies":{"venire-reader":{"path":sys.argv[1]}}}))' "$reader" >nsh.json
  FREYA_HOME="$dir/home/.freya" nsh test --offline --target macos --headless App.tsx <check.js >host.log 2>&1
  tail -12 host.log
  exit 0
fi
port=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
nsh dev --host 127.0.0.1 --offline --server-only --port "$port" App.tsx >server.log 2>&1 &
server=$!
wait_for() {
  local deadline=$((SECONDS+45))
  until grep -q "$1" server.log; do kill -0 "$2"; ((SECONDS<deadline)) || return 1; sleep .2; done
}
wait_for 'dev server ws://' "$server"
HOME="$dir/home" FREYA_HOME="$dir/home/.freya" QUILL_DATA_ROOT="$dir/quill" "$host" --headless --background \
  --dev-server "ws://127.0.0.1:$port/ws" --data-dir "$dir/data" --window-size 800x540 \
  --app-id io.github.hibernalglow.venire.playbacktest >host.log 2>&1 &
pid=$!
wait_for 'GPUI .* connected' "$pid"
python3 -c 'import subprocess,sys;sys.exit(subprocess.run(["nsh","test","--attach="+sys.argv[1]],timeout=45).returncode)' "$port" <check.js
