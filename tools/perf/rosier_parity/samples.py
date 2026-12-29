"""Representative transitions for the pinned Rosier diagnostic archive."""
import hashlib
from pathlib import Path
import re
import struct
import subprocess
import tempfile
import zipfile


MIXED = [(1024, 768), (4096, 3072), (1024, 768)]


def page_names(archive):
    names = [name for name in archive.namelist() if name.lower().endswith(".avif")]
    return sorted(names, key=lambda s: [int(t) if t.isdigit() else t.lower()
                                       for t in re.split(r"([0-9]+)", s)])


def dimensions(book):
    # Both pinned inputs have a single ispe extent and no rotation property.
    with zipfile.ZipFile(book) as archive:
        sizes = []
        for name in page_names(archive):
            with archive.open(name) as page:
                header = page.read(4096)
            if header.count(b"ispe") != 1 or b"irot" in header:
                raise ValueError("Unsupported AVIF metadata")
            sizes.append(struct.unpack_from(">II", header, header.index(b"ispe") + 8))
        return sizes


def cases(sizes):
    rows = []
    for i, (w, h) in enumerate(sizes):
        shape = "landscape" if w > h else "portrait"
        if not i:
            name = "first"
        else:
            x, y = sizes[i-1]
            if w*h != x*y:
                name = "resolution.up" if w*h > x*y else "resolution.down"
            else:
                name = ("landscape" if x > y else "portrait") + "." + shape
        rows.append(dict(page=i+1, width=w, height=h, operation=name))
    return rows


def resolution_book(cache):
    cache.mkdir(parents=True, exist_ok=True)
    path = cache / "resolution-v1.cbz"
    if not path.exists():
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            temp = Path(tmp) / path.name
            with zipfile.ZipFile(temp, "x") as archive:
                for i, (w, h) in enumerate(MIXED):
                    image = Path(tmp) / f"{i+1}.avif"
                    subprocess.run([
                        "ffmpeg", "-v", "error", "-f", "lavfi", "-i",
                        f"testsrc2=size={w}x{h}:rate=1", "-frames:v", "1",
                        "-vf", f"hue=h={i*60}", "-c:v", "libsvtav1", "-preset", "12",
                        "-svtav1-params", "lp=2", str(image)
                    ], check=True, timeout=45, stderr=subprocess.PIPE)
                    archive.writestr(zipfile.ZipInfo(image.name), image.read_bytes())
            temp.replace(path)
    if dimensions(path) != MIXED:
        raise ValueError("Wrong resolution fixture")
    return path, dict(sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                      path=str(path), cases=cases(MIXED))
