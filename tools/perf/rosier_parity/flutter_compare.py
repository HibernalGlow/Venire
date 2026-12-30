"""Compare the native render paths under the same full resolution workload."""
import argparse
import json
import os
import hashlib
from pathlib import Path
import subprocess as sp
from datetime import datetime
from reference import ROOT, HERE, PERF, BOOK, manifest, save
from latency import summary

LIB = Path(os.environ.get("CARGO_TARGET_DIR", ROOT / "nsh/workbench/target")) / "gpu_present/release/librossi_gpu_present.dylib"


def compile_swift(out):
    source = (ROOT / "vendor/rossi/script/probe_macos_gpu_present.swift").read_text()
    pre, tail = source.split("let pageCount = openSource()", 1)
    if pre.count("prefetch(handle, 0)") != 1:
        raise ValueError("Review Rossi probe prefetch API before measuring")
    pre = pre.replace("prefetch(handle, 0)", "prefetch(handle, 1)")
    helpers = tail.split("func snapshot(", 1)[0]
    swift = out / "main.swift"
    swift.write_text(pre + helpers + (HERE / "RossiSequence.swift").read_text())
    executable = out / "rossi"
    sp.run(["swiftc", "-O", swift, "-o", executable], check=True)
    return executable


def run_rossi(executable, output):
    sp.run([executable, "--library", LIB, "--source", BOOK, "--target", "9504x6336",
            "--output", output], check=True, timeout=90, stderr=sp.PIPE)
    data = json.loads(output.read_text())
    if data["library"] != hashlib.sha256(LIB.read_bytes()).hexdigest():
        raise ValueError("Rossi library changed")
    return data["runs"]


def run_nsh(binary, output):
    env = dict(os.environ, READER_DATASET_A=str(BOOK))
    env.pop("VENIRE_OPTRACE", None)
    result = sp.run([binary, "flutter_rossi_sequence", "--ignored", "--nocapture"],
                    env=env, timeout=100, text=True, stdout=sp.PIPE, check=True)
    line, = [s for s in result.stdout.splitlines() if s.startswith("NSH_RESULT=")]
    rows = json.loads(line.split("=", 1)[1])
    save(output, rows)
    return rows


PLAN = [("open", 0, 9504, 6336), ("next", 1, 6336, 9504), ("back", 0, 9504, 6336)]


def validate(name, rows):
    for (op, page, w, h), row in zip(PLAN, rows, strict=True):
        if (row["operation"], row["width"], row["height"]) != (op, w, h):
            raise ValueError(f"Wrong target for {name} {op}")
        if not 0 < row["ms"] < 30000:
            raise ValueError("Missing frame or timeout")
        if name == "rossi":
            stats = row["stats"]
            if (stats["currentIndex"], stats["decodedWidth"], stats["decodedHeight"]) != (page, w, h):
                raise ValueError(f"Invalid Rossi decode at {op}")


def compare(out, executable, binary, count):
    results = {"rossi": [], "nsh": []}
    for i in range(count + 1):
        for name in (["rossi", "nsh"] if i % 2 else ["nsh", "rossi"]):
            path = out / f"{name}-{i}.json"
            rows = run_rossi(executable, path) if name == "rossi" else run_nsh(binary, path)
            validate(name, rows)
            if i:
                results[name].append(rows)
            print(i, name, [round(r["ms"], 1) for r in rows], flush=True)
    stats = {}
    for j, (op, *_rest) in enumerate(PLAN):
        sample = {n: summary([rows[j]["ms"] for rows in runs]) for n, runs in results.items()}
        sample["latencyReductionPct"] = 100 * (1 - sample["nsh"]["median"] / sample["rossi"]["median"])
        stats[op] = sample
    save(out / "summary.json", stats)
    report = ["# Flutter Rossi and NSH native paths", "",
              f"One excluded warmup, {count} alternating pairs. Both use the original 60 MP frames.",
              "Rossi ends at IOSurface unlock and NSH at offscreen GPU completion.",
              "Prefetch enabled. No added reading time between commands.",
              "Device creation, window composition and display refresh excluded. No forced display cadence.",
              "Page open includes archive open. Next changes orientation. Back revisits the first page.",
              "", "| Operation | Rossi median / p90 ms | NSH median / p90 ms | Median latency reduction |",
              "| --- | --- | --- | --- |"]
    for op, data in stats.items():
        columns = [f"{data[n]['median']:.2f} / {data[n]['p90']:.2f}" for n in results]
        report.append(f"| {op} | " + " | ".join(columns) + f" | {data['latencyReductionPct']:+.1f}% |")
    (out / "compare.md").write_text("\n".join(report) + "\n")
    print("\n".join(report))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("binary", type=Path, help="Release venire-reader test executable")
    parser.add_argument("--rounds", type=int, choices=[5, 10, 20], default=5)
    args = parser.parse_args()
    out = PERF / "flutter-rossi" / datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    out.mkdir(parents=True)
    print(out, flush=True)
    save(out / "inputs.json", manifest())
    executable = compile_swift(out)
    save(out / "binaries.json", {str(path): hashlib.sha256(path.read_bytes()).hexdigest()
                                  for path in [args.binary, LIB]})
    compare(out, executable, args.binary.resolve(), args.rounds)
