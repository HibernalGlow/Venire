"""Compare real macOS captures from capture.sh and flutter_reference.sh."""
import sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'tools'))
from compare_parity import make_comparison

for mode in ('calm-dark', 'calm-light', 'energy-dark', 'energy-light'):
    for state in ('', '-selected', '-badges'):
        case = mode + state
        refs = [Path(f'out/{platform}-{case}.png') for platform in ('flutter', 'nsh')]
        for path in refs:
            with Image.open(path) as image:
                if image.size != (720, 160):
                    raise ValueError(f'{path}: {image.size}, expected 720x160')
        make_comparison(*refs, f'out/compare-{case}.png', case)
