"""Generate only missing Rossi parts. Preserve local router and generated edits."""
from pathlib import Path
import os
import re
import subprocess
import sys

repo = Path(__file__).resolve().parents[2]
os.chdir(repo / 'vendor/rossi')
offline = ['--offline'] if os.environ.get('OFFLINE') == '1' else []
subprocess.run(['flutter', 'pub', 'get', *offline], check=True)
missing = sorted({
    source.parent / name
    for source in Path('lib').rglob('*.dart')
    for name in re.findall(r"""^part ['"]([^'"]+\.(?:freezed|g)\.dart)['"];""",
                           source.read_text(), re.M)
    if not (source.parent / name).is_file()
})
if missing:
    # build_runner may invalidate other outputs when its cache is first built.
    tracked = subprocess.check_output(
        ['git', 'ls-files', '-z', 'lib/*.g.dart', 'lib/*.freezed.dart', 'lib/*.gr.dart']
    ).decode().split('\0')
    files = {Path(p): Path(p).read_bytes() for p in tracked if p and Path(p).is_file()}
    print('Missing parts:', len(missing), flush=True)
    try:
        subprocess.run(['flutter', 'pub', 'run', 'build_runner', 'build',
                        *(f'--build-filter={p}' for p in missing)], check=True)
    finally:
        for path, original in files.items():
            if not path.exists():
                path.write_bytes(original)
            elif path.read_bytes() != original:
                sys.exit(f'unexpected change in {path}, inspect before proceeding')
    if any(not p.is_file() for p in missing):
        sys.exit('missing generated parts after build_runner')
subprocess.run(['flutter', 'pub', 'get', *offline], cwd=repo, check=True)
