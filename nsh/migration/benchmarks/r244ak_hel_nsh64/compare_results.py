#!/usr/bin/env python3
"""Compare two bench_hd_archive.py JSON reports and print structured deltas."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def pct_delta(before: float, after: float) -> str:
    if before == 0:
        return "n/a"
    diff = (after - before) / before * 100.0
    return f"{diff:+.2f}%"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    args = parser.parse_args()

    b = json.loads(args.before.read_text(encoding="utf-8"))
    a = json.loads(args.after.read_text(encoding="utf-8"))

    rows = [
        ("Index cold open+sort (ms)", b["index"]["cold_open_and_sort_ms"], a["index"]["cold_open_and_sort_ms"]),
        ("Index warm p50 (ms)", b["index"]["warm"]["p50_ms"], a["index"]["warm"]["p50_ms"]),
        ("Index warm p95 (ms)", b["index"]["warm"]["p95_ms"], a["index"]["warm"]["p95_ms"]),
        ("First image read cold (ms)", b["first_image"]["read_cold_ms"], a["first_image"]["read_cold_ms"]),
        ("First image read warm p50 (ms)", b["first_image"]["read_warm_p50_ms"], a["first_image"]["read_warm_p50_ms"]),
        ("First image decode cold (ms)", b["first_image"]["pil_decode_cold_ms"], a["first_image"]["pil_decode_cold_ms"]),
        ("First image decode warm p50 (ms)", b["first_image"]["pil_decode_warm_p50_ms"], a["first_image"]["pil_decode_warm_p50_ms"]),
        ("Zoom 200% full bilinear (ms)", b["first_image"]["zoom_200_full_bilinear_ms"], a["first_image"]["zoom_200_full_bilinear_ms"]),
        ("Zoom 200% ROI tile (ms)", b["first_image"]["zoom_200_viewport_tile_ms"], a["first_image"]["zoom_200_viewport_tile_ms"]),
        ("Page turn total p50 (ms)", b["page_turns"]["total_p50_ms"], a["page_turns"]["total_p50_ms"]),
        ("Page turn total p95 (ms)", b["page_turns"]["total_p95_ms"], a["page_turns"]["total_p95_ms"]),
        ("Peak RSS (MiB)", b["peak_rss_mib"], a["peak_rss_mib"]),
    ]

    print(f"Comparing: {args.before.name} -> {args.after.name}")
    print(f"Archive untouched: before={b.get('archive_untouched')}, after={a.get('archive_untouched')}")
    print(f"{'Metric':<36} {'Before':>10} {'After':>10} {'Delta':>10}")
    for label, bv, av in rows:
        print(f"{label:<36} {bv:>10.2f} {av:>10.2f} {pct_delta(bv, av):>10}")

    bs = {s["scenario"]: s for s in b["memory_budget"]["scenarios"]}
    as_ = {s["scenario"]: s for s in a["memory_budget"]["scenarios"]}
    print("\nCache Scenarios:")
    for name in bs:
        if name in as_:
            print(
                f"  {name}: peak={bs[name]['peak_mib']:.2f}->{as_[name]['peak_mib']:.2f} MiB, "
                f"hit_rate={bs[name]['hit_rate_pct']:.2f}%->{as_[name]['hit_rate_pct']:.2f}%"
            )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
