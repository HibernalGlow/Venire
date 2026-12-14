#!/usr/bin/env bash
# One Go shared library per requested ABI. Android does not support c-archive.
set -euo pipefail
repo=$(cd "$(dirname "$0")/../.." && pwd)
case $1 in
  arm64-v8a) export GOARCH=arm64 ;;
  armeabi-v7a) export GOARCH=arm GOARM=7 ;;
  x86_64) export GOARCH=amd64 ;;
  *) echo "Unsupported xsh ABI: $1" >&2; exit 1 ;;
esac
export CC=$2 CGO_ENABLED=1 GOOS=android
mkdir -p "$3"
dest=$(cd "$3" && pwd)
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cd "$repo/vendor/xsh"
go build -mod=readonly -trimpath -buildmode=c-shared \
  -ldflags='-s -w -extldflags=-Wl,-soname,libvenire_xsh.so,-z,max-page-size=16384' \
  -o "$stage/libvenire_xsh.so" ./venire
cp "$stage/libvenire_xsh.so" "$dest/"
