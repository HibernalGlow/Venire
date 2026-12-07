#!/bin/sh
# Run both Rossi source builds through a temporary HOME; no installed app is opened.
set -eu

if [ "$(uname -s)" != Darwin ]; then
    printf '%s\n' 'Freya storage QA requires macOS' >&2
    exit 2
fi
if [ "$#" -ne 1 ] || [ ! -f "$1/libwindcore.dylib" ]; then
    printf '%s\n' 'Usage: tools/freya/verify_rossi_storage.sh /absolute/path/to/windcore-lib-dir' >&2
    exit 2
fi
native_dir=$(cd "$1" && pwd -P)
venire=$(cd "$(dirname "$0")/../.." && pwd -P)
source_rossi=$(cd "$venire/../rossi" && pwd -P)
pub_cache=${PUB_CACHE:-"$HOME/.pub-cache"}
qa=$(mktemp -d "${TMPDIR:-/tmp}/freya-shared-XXXXXXXX")
export FLUTTER_SUPPRESS_ANALYTICS=true CI=true
trap 'rm -rf -- "$qa"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
qa=$(cd "$qa" && pwd -P)
root="$qa/Library/Application Support/Freya"
mkdir -p "$root/data/rossi/db" "$root/metadata"
printf 'temporary' > "$qa/.freya-storage-smoke"
printf 'rossi-v1\n' > "$root/metadata/rossi.active"
# The marker rejects a missing DB. Initialize a real empty SQLite file.
python3 - "$root/data/rossi/db/breeze_db.sqlite3" <<'PY'
import sqlite3
import sys
from contextlib import closing

with closing(sqlite3.connect(sys.argv[1])) as db:
    db.execute('VACUUM')
PY

# A test host without native hooks: use each checkout's resolved package
# config and load the supplied, ABI-checked FRB library directly. This does not
# modify either checkout or test native-asset packaging.
harness="$qa/test-host"
mkdir -p "$harness/.dart_tool"
printf 'name: freya_storage_probe\nenvironment:\n  sdk: ">=3.13.0 <4.0.0"\n' > "$harness/pubspec.yaml"
# Plugin registration needs a project graph even though this probe needs no
# Flutter plugins: it mocks paths and injects the native library explicitly.
cat > "$harness/.dart_tool/package_graph.json" <<'JSON'
{"configVersion":1,"roots":["freya_storage_probe"],"packages":[{"name":"freya_storage_probe","version":"0.0.0","dependencies":[],"devDependencies":[]}]}
JSON
phase() (
    printf '\n[FREYA QA] %s (%s)\n' "$1" "$3"
    python3 - "$2/.dart_tool/package_config.json" "$harness/.dart_tool/package_config.json" "$3" <<'PYCONFIG'
import json
from pathlib import Path
import sys
from urllib.parse import unquote, urljoin, urlsplit

source, target, rossi = map(Path, sys.argv[1:])
packages = json.loads(source.read_text())
for package in packages['packages']:
    package['rootUri'] = urljoin(source.resolve().as_uri(), package['rootUri'])
zephyr = next(package for package in packages['packages'] if package['name'] == 'zephyr')
if Path(unquote(urlsplit(zephyr['rootUri']).path)).resolve() != rossi.resolve():
    sys.exit(f'{source}: zephyr does not resolve to {rossi.resolve()}')
packages['packages'].append({
    'name': 'freya_storage_probe',
    'rootUri': '../',
    'packageUri': 'lib/',
    'languageVersion': '3.13',
})
target.write_text(json.dumps(packages))
PYCONFIG
    cd "$harness"
    phase_name=$1
    rossi_test_dir="$3/test"
    set -- "$rossi_test_dir/download/freya_shared_storage_smoke_test.dart"
    if [ "$phase_name" != check ]; then
        set -- "$@" "$rossi_test_dir/service/app_identity/data_migration_test.dart"
    fi
    HOME="$qa" PUB_CACHE="$pub_cache" ROSSI_FREYA_QA_PHASE="$phase_name" \
        FRB_DART_LOAD_EXTERNAL_LIBRARY_NATIVE_LIB_DIR="$native_dir" \
        flutter test --no-pub --no-test-assets --concurrency=1 --reporter expanded "$@"
)

phase seed "$venire" "$venire/vendor/rossi"
phase resume "$source_rossi" "$source_rossi"
phase check "$venire" "$venire/vendor/rossi"
printf '\nFREYA_STORAGE_SMOKE_OK\n'
