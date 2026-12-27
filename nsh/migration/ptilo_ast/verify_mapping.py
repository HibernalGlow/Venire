import hashlib
import json
from pathlib import Path

scan = [json.loads(line) for line in Path('out/scan.jsonl').read_text().splitlines()]
root = Path('../../..').resolve()
paths = {str(p.relative_to(root)) for base in ('vendor/ptilo/flutter/lib', 'bridges/ptilo_bridge/lib')
         for p in (root / base).rglob('*.dart') if p.is_file() and not p.is_symlink()}
actual = {row['file'] for row in scan}
assert len(scan) == len(actual) and paths == actual, paths ^ actual
assert sum(len(row['nodes']) for row in scan) > 0
assert sum(len(row['calls']) for row in scan) > 0
for row in scan:
    assert hashlib.sha256((root / row['file']).read_bytes()).hexdigest() == row['sha256'], row['file']
    ids = {node['id'] for node in row['nodes']}
    assert len(ids) == len(row['nodes']), row['file']
    for node in row['nodes']:
        if node['parent']:
            assert node['parent'] in ids, (row['file'], node['parent'])
        assert isinstance(node['start'], int) and node['end'] >= node['start']

api = Path('../../../vendor/ptilo/rust/bindings/ptilo-frb/src/api.rs').read_text()
ns = Path('preview/ext/ptilo-ast-native/src/lib.rs').read_text()
for name in (
    'init_storage_spec', 'dispatch_json', 'telegram', 'fetch_image_direct',
    'prefetch_images_direct', 'ping', 'recognize_gesture_json',
    'secondary_filter_json', 'plan_booru_query_json', 'inspect_sqlite_json',
):
    assert f'pub fn ptilo_frb_{name}' in api or f'pub async fn ptilo_frb_{name}' in api, name
    assert f'pub fn {name}' in ns or f'pub async fn {name}' in ns, name
print(f'PASS: {len(scan)} files, {sum(len(r["nodes"]) for r in scan)} widget nodes, {sum(len(r["calls"]) for r in scan)} call sites, 10/10 FRB exports')
