"""Compare the actual output PNGs from translated_hd_ab_macos_probe.dart.

Run with Pillow and NumPy: python compare_rasters.py REALCUGAN_DIR WAIFU2X_DIR
Optional --contact-sheets writes local crops alongside the private input pages.
Neither text contrast nor periodic texture proxies constitute visual ground truth.
"""

import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


def image(path):
    with Image.open(path) as png:
        return np.asarray(png.convert('RGB'))


def luma(rgb):
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def bounds(layer, width, height):
    x_scale, y_scale = width / layer['w'], height / layer['h']
    for box in layer['boxes']:
        q = box['q']
        yield (
            max(0, math.floor(min(q[::2]) * x_scale) - 2),
            max(0, math.floor(min(q[1::2]) * y_scale) - 2),
            min(width, math.ceil(max(q[::2]) * x_scale) + 2),
            min(height, math.ceil(max(q[1::2]) * y_scale) + 2),
        )


def crop(raster, rect):
    x0, y0, x1, y1 = rect
    return raster[y0:y1, x0:x1]


def fine_text(a, b, clean, rectangles):
    samples = []
    for index, rect in enumerate(rectangles):
        a_y, b_y, clean_y = (luma(crop(img, rect)) for img in (a, b, clean))
        # On light local background, mark strongly contrasting pixels. B is
        # the reference rendering, not a ground-truth legibility label.
        b_core = (clean_y > 205) & (clean_y - b_y > 100)
        a_core = (clean_y > 205) & (clean_y - a_y > 100)
        n = int(b_core.sum())
        if n < 25:
            continue
        x0, y0, x1, y1 = rect
        samples.append({
            'box': index,
            'bounds': rect,
            'min_side': min(x1 - x0, y1 - y0),
            'b_core_pixels': n,
            'a_below_b_core_contrast_fraction': round(float((b_core & ~a_core).sum()) / n, 4),
            'a_extra_core_fraction_vs_b': round(float((a_core & ~b_core).sum()) / n, 4),
        })
    return sorted(samples, key=lambda sample: sample['min_side'])[:5]


def periodicity(patch):
    centered = patch - patch.mean()
    energy = (centered * centered).mean()
    if energy < 6:
        return 0
    return max(float((centered[k:] * centered[:-k]).mean() / energy) for k in range(3, 10))


def textures(a, b, clean, text_mask):
    clean_y = luma(clean)
    height, width = clean_y.shape
    side = 64
    ranked = []
    for y in range(0, height - side, 48):
        for x in range(0, width - side, 48):
            if text_mask[max(0, y - 12):y + side + 12, max(0, x - 12):x + side + 12].any():
                continue
            patch = clean_y[y:y + side, x:x + side]
            if not (75 < patch.mean() < 242 and 4 < patch.std() < 63):
                continue
            score = min(periodicity(patch), periodicity(patch.T))
            ranked.append((score, x, y))
    samples = []
    for score, x, y in sorted(ranked, reverse=True):
        if any(abs(x - r['bounds'][0]) < 112 and abs(y - r['bounds'][1]) < 112 for r in samples):
            continue
        rect = (x, y, x + side, y + side)
        a_rgb, b_rgb = crop(a, rect), crop(b, rect)
        samples.append({
            'bounds': rect,
            'periodic_score': round(score, 4),
            'a_b_luma_mae': round(float(np.abs(luma(a_rgb) - luma(b_rgb)).mean()), 4),
            'a_b_exact_rgb_fraction': round(float((a_rgb == b_rgb).all(axis=2).mean()), 4),
        })
        if len(samples) == 3:
            break
    return samples


def compare(page, edit_box, make_sheet):
    layer = json.loads((page / 'layer.json').read_text())
    a, b, clean = (image(page / f'{stem}.png') for stem in ('A-hd', 'B-hd', 'B-clean-hd'))
    assert a.shape == b.shape == clean.shape
    edited = image(page / 'B-edit-hd.png')
    assert edited.shape == b.shape
    height, width, _ = a.shape
    rectangles = list(bounds(layer, width, height))
    mask = np.zeros((height, width), dtype=bool)
    for rect in rectangles:
        crop(mask, rect)[:] = True
    same_ordinary = bool(np.array_equal(image(page / 'A-ordinary.png'), image(page / 'B-ordinary.png')))
    assert same_ordinary, f'{page}: A/B ordinary RGB mismatch'
    changed = (b != clean).any(axis=2)
    outside = int(np.count_nonzero(changed & ~mask))
    assert outside == 0, f'{page}: lettering changed {outside} pixels outside OCR boxes'
    edit_difference = (edited != b).any(axis=2)
    in_edit = int(np.count_nonzero(crop(edit_difference, rectangles[edit_box])))
    edit_outside = int(np.count_nonzero(edit_difference)) - in_edit
    assert in_edit > 0 and edit_outside == 0, f'{page}: edited the wrong pixels'
    text = fine_text(a, b, clean, rectangles)
    tone = textures(a, b, clean, mask)
    if make_sheet:
        rows = [(f"Text box {r['box']}", r['bounds']) for r in text[:4]]
        rows += [(f'Texture sample {i + 1}', r['bounds']) for i, r in enumerate(tone)]
        sheet = Image.new('RGB', (840, len(rows) * 210 + 32), '#e5e5e5')
        draw = ImageDraw.Draw(sheet)
        for i, label in enumerate(('A: letter then SR', 'B: clean SR then letter', 'B: clean SR before lettering')):
            draw.text((8 + i * 280, 8), label, fill='black')
        for row, (label, rect) in enumerate(rows):
            top = 32 + row * 210
            draw.text((8, top), label, fill='black')
            for i, raster in enumerate((a, b, clean)):
                x0, y0, x1, y1 = rect
                padded = max(0, x0 - 8), max(0, y0 - 8), min(width, x1 + 8), min(height, y1 + 8)
                detail = Image.fromarray(crop(raster, padded))
                if detail.width <= 128 and detail.height <= 90:
                    detail = detail.resize((2 * detail.width, 2 * detail.height), Image.Resampling.NEAREST)
                detail.thumbnail((260, 180))
                sheet.paste(detail, (8 + i * 280, top + 20))
        sheet.save(page / 'ab-detail-crops.png')
    return {
        'size': [width, height],
        'same_ordinary_rgb': same_ordinary,
        'b_pixels_changed_from_clean': int(np.count_nonzero(changed)),
        'b_pixels_changed_outside_boxes': outside,
        'edit_box': edit_box,
        'b_pixels_changed_by_edit_inside_box': in_edit,
        'b_pixels_changed_by_edit_outside_box': edit_outside,
        'fine_text': text,
        'texture_proxies': tone,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model_dirs', nargs='+', type=Path)
    parser.add_argument('--contact-sheets', action='store_true')
    args = parser.parse_args()
    for model in args.model_dirs:
        raw = model.with_suffix('.log').read_text().splitlines()
        if 'PASS paired Metal probe' not in raw:
            raise ValueError(f'Probe did not finish: {model.name}')
        records = (json.loads(line[3:]) for line in raw if line.startswith('AB '))
        for record in records:
            if record.get('arm') != 'B' or record['stage'] != 'cache':
                continue
            page = model / f"round-{record['round']}" / f"page-{record['page']}"
            result = compare(page, record['edited_box'], args.contact_sheets and record['round'] == 0)
            print(json.dumps({'model': model.name, 'page': record['page'], 'round': record['round'], **result}))


if __name__ == '__main__':
    main()
