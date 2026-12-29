"""Background Rosier decode diagnostics. No viewer launch or presentation claims."""
import argparse
from datetime import datetime
import hashlib
import json
import math
import os
from pathlib import Path
import subprocess as sp
import re
import tempfile
import zipfile

from samples import cases, dimensions, page_names, resolution_book

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
REF = ROOT / "vendor/rossi/vendor/rosier"
REV = "8ff696f9ab24761576d13aa001ff5197d699ebb1"
BOOK = Path("/Volumes/BOX/1Hub/EH/艾西-刻晴.zip")
DIGEST = "7e562d812102ed8d61bd645e905eaeda7dfd164b9c90ae90b891f6f50296f64f"
PERF = ROOT / "build/perf"
TARGET = PERF / "rosier-ref"



def save(path, data):
    path.write_text(json.dumps(data, indent=2) + "\n")


def clean():
    if sp.check_output(["git", "rev-parse", "HEAD"], cwd=REF, text=True).strip() != REV:
        raise RuntimeError("Wrong reference revision")
    if sp.check_output(["git", "status", "--porcelain"], cwd=REF):
        raise RuntimeError("Dirty reference")


def manifest():
    with BOOK.open("rb") as f:
        digest = hashlib.sha256()
        for block in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(block)
        if digest.hexdigest() != DIGEST:
            raise RuntimeError("Unexpected dataset A digest")
        with zipfile.ZipFile(f) as book:
            entries = [dict(size=i.file_size, type=Path(i.filename).suffix.lower(), crc=i.CRC)
                       for i in book.infolist()]
            if len(entries) != 41 or sum(e["type"] == ".avif" for e in entries) != 40:
                raise RuntimeError("Unexpected inventory")
    return dict(path=str(BOOK), sha256=digest.hexdigest(), bytes=BOOK.stat().st_size, entries=entries)


def parse_event(line, seq, prefix):
    event = json.loads(line)
    if (set(event) != {"input", "ms", "seq", "t"} or type(event["seq"]) is not int
            or event["seq"] != seq or not isinstance(event["input"], str)
            or (event["input"] != prefix if prefix == "startup"
                else not event["input"].startswith(prefix))):
        raise ValueError(f"Unexpected optrace event at seq {seq}")
    for key in ["ms", "t"]:
        x = event[key]
        if type(x) not in (int, float) or not math.isfinite(x) or x < 0:
            raise ValueError(f"Invalid {key}")
    if event["ms"] == 0:
        raise ValueError("Zero latency")
    return event


def build(features):
    build_env = os.environ.copy()
    jpeg = Path("/opt/homebrew/opt/jpeg-turbo/lib")
    if (jpeg / "libturbojpeg.dylib").exists():
        build_env["LIBRARY_PATH"] = os.pathsep.join(
            filter(None, [str(jpeg), build_env.get("LIBRARY_PATH")]))
    sp.run(["cargo", "build", "--release", "--locked", "-j", "3", "--features", features,
            "--target-dir", TARGET], cwd=REF, env=build_env, check=True)
    return TARGET / "release/rosier"


VIEW = re.compile(
    r"^.+: viewer\s+(\d+)x\s*(\d+)\s+in\s+([0-9.]+) ms \(full (\d+)x(\d+)\), "
    r"tile (\d+)x(\d+) in\s+([0-9.]+) ms$"
)


def parse_metrics(output, expected):
    lines = output.strip().splitlines()
    if len(lines) != len(expected):
        raise ValueError(f"Expected {len(expected)} decoded images, got {len(lines)}")
    rows = []
    for line, case in zip(lines, expected):
        match = VIEW.fullmatch(line)
        if not match:
            raise ValueError("Missing viewer or tile timing")
        w, h, view, x, y, tw, th, tile = match.groups()
        if (int(x), int(y)) != (case["width"], case["height"]):
            raise ValueError(f"Unexpected dimensions for page {case['page']}")
        if (int(w), int(h)) != (int(x), int(y)):
            raise ValueError(f"Not native resolution: {x}x{y} -> {w}x{h}")
        if min(map(int, [w, h, tw, th])) <= 0 or float(view) <= 0:
            raise ValueError("Invalid decode result")
        rows.append(dict(case, viewer_ms=float(view), tile_ms=float(tile),
                         output=[int(w), int(h)]))
    return rows


def with_engine(rows, output):
    for i, (row, line) in enumerate(zip(rows, output.splitlines(), strict=True)):
        x, y, w, h, elapsed, read, decode_us, resize = map(int, line.split())
        if (x, y) != (row["width"], row["height"]) or [w, h] != row["output"]:
            raise ValueError(f"Engine sample {i} returned {x}x{y} -> {w}x{h}, expected "
                             f"{row['width']}x{row['height']} -> {row['output']}")
        if elapsed <= 0 or min(read, decode_us, resize) < 0:
            raise ValueError(f"Invalid engine duration at sample {i}")
        row.update(engine_ms=elapsed / 1000, read_us=read, decode_us=decode_us,
                   resize_us=resize)
    return rows


def decode(binary, out, inputs, engine=None):
    # The devtools command decodes only the cover of a book. Stage individual
    # compressed AVIFs unchanged to exercise successive decoder size changes.
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        home = Path(tmp)
        env = {k: v for k, v in os.environ.items() if not k.startswith("ROSIER_")}
        env.update(HOME=tmp, XDG_CACHE_HOME=str(home / "cache"), ROSIER_DB=str(home / "test.db"))
        paths = [BOOK]
        expected = [dict(inputs["cases"][0], operation="archive.cover", source="original")]
        for source, data in [("original", inputs), ("resolution", inputs["resolution"])]:
            with zipfile.ZipFile(data["path"]) as archive:
                names = page_names(archive)
                for case in data["cases"]:
                    path = home / f"{source}-{case['page']:03d}.avif"
                    path.write_bytes(archive.read(names[case["page"] - 1]))
                    paths.append(path)
                    expected.append(dict(case, source=source))
        longest = max(max(c["width"], c["height"]) for c in expected)
        result = sp.run([binary, "decode", str(longest), *paths], cwd=home, env=env,
                        text=True, capture_output=True, timeout=30 * len(paths),
                        stdin=sp.DEVNULL, start_new_session=True)
        if result.returncode:
            raise RuntimeError(f"Rosier decode exited with {result.returncode}: "
                               + result.stderr[-400:].replace(str(BOOK), "dataset A"))
        rows = parse_metrics(result.stdout, expected)
        if engine is None:
            return rows
        second = sp.run([engine, *paths], cwd=home, env=env, text=True,
                        stdout=sp.PIPE, timeout=30 * len(paths), stdin=sp.DEVNULL,
                        start_new_session=True, check=True)
        return with_engine(rows, second.stdout)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", action="store_true", help="Compare release decode outputs")
    parser.add_argument("--full", action="store_true", help="Decode all 40 original pages")
    parser.add_argument("--runtime-shaders", action="store_true", help="Build without Xcode Metal")
    args = parser.parse_args()
    clean()
    commit = sp.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    out = PERF / "rosier-parity" / f"{datetime.now():%Y%m%d-%H%M%S-%f}-{commit[:8]}"
    out.mkdir(parents=True)
    print(out, flush=True)
    count = 40 if args.full else 5
    features = "devtools" + (",gpui_platform/runtime_shaders" if args.runtime_shaders else "")
    report = dict(reference=REV, venire=commit, features=features, parity=False,
                  scope="headless native 1:1 decode", full_archive=args.full, measurements=[])
    try:
        binary = build(features)
        engine = None
        if args.engine:
            target = PERF / "reader-target"
            sp.run(["cargo", "build", "--release", "--locked", "--offline", "-j2",
                    "--target-dir", target, "--example", "decode_sequence"],
                   cwd=ROOT / "vendor/rossi/rust/reader_engine", check=True)
            engine = target / "release/examples/decode_sequence"
            report["engine_sha256"] = hashlib.sha256(engine.read_bytes()).hexdigest()
        report["binary_sha256"] = hashlib.sha256(binary.read_bytes()).hexdigest()
        inputs = manifest()
        inputs["cases"] = cases(dimensions(BOOK)[:count])
        _, inputs["resolution"] = resolution_book(PERF / "fixtures")
        save(out / "inputs.json", inputs)
        report["measurements"] = decode(binary, out, inputs, engine)
        clean()
    except Exception as exc:
        report["failure"] = str(exc)
        raise
    finally:
        save(out / "summary.json", report)
        rows = report["measurements"]
        lines = [f"{r['source']} {r['page']} {r['operation']} {r['width']}x{r['height']} "
                 f"Rosier {r['viewer_ms']} ms"
                 + (f", engine {r['engine_ms']} ms" if "engine_ms" in r else "") for r in rows]
        summary = (f"# Rosier native 1:1 background decode\n\n{len(rows)}/{1+count+3} decodes including cover\n\n"
                   + "\n\n".join(lines) + f"\n\nFailure = {report.get('failure', 'none')}\n\n"
                   "No window, GPU presentation or screen timing. NSH-87 INCOMPLETE\n")
        (out / "compare.md").write_text(summary)
        print(summary)


if __name__ == "__main__":
    main()
