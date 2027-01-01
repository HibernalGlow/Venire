#!/usr/bin/env bash
# Rerun the same desktop command only after an explicit request and clean exit.
# NSH 0.11.1's Application.restart() quits the AppKit dev host and is ignored
# by GPUI. A fresh dev server also picks up changes missed by its file watcher.
set -eu

host=
if [ "$1" = --gpui-host ]; then
  host=$2
  port=$3
  shift 3
fi

VENIRE_NSH_RELOAD_DIR=$(mktemp -d "${TMPDIR:-/tmp}/venire-nsh.XXXXXXXX")
export VENIRE_NSH_RELOAD_DIR
request="$VENIRE_NSH_RELOAD_DIR/reload"
server=
stop_server() {
  if [ -n "$server" ]; then
    kill "$server" 2>/dev/null || true
    wait "$server" 2>/dev/null || true
    server=
  fi
}
cleanup_session() {
  stop_server
  rm -f "$request"
  rmdir "$VENIRE_NSH_RELOAD_DIR"
}
trap cleanup_session EXIT

while true; do
  if [ -n "$host" ]; then
    "$@" &
    server=$!
    "$host" --dev-server "ws://127.0.0.1:$port/ws" --app-id io.github.hibernalglow.venire
    stop_server
  else
    "$@"
  fi
  [ -f "$request" ] || break
  rm "$request"
  echo "Venire · 重新加载桌面开发会话"
done
