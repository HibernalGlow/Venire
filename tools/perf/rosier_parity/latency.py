"""Validate one operation trace and compare paired A/A and A/B latency runs."""
import json
import math
from statistics import median

from reference import parse_event


OPERATIONS = (
    "startup.cold.open", "book.next", "book.previous", "book.burst", "book.last",
    "book.first", "book.spread-next", "book.spread-previous", "book.vertical-down",
    "book.vertical-up", "zoom.in", "zoom.out", "actual-size", "pan.detail",
)


def finite(value):
    return type(value) in (int, float) and math.isfinite(value) and value > 0


def checked_trace(events, labels, stages=None, timeout_ms=30000):
    """Labels include every input, including all 30 inputs for book.burst."""
    if not labels or labels[0] != "startup" or not finite(timeout_ms):
        raise ValueError("Invalid input plan")
    if len(events) != len(labels) or (stages is not None and len(stages) != len(events)):
        raise ValueError("Incomplete trace or unexpected inputs")
    last = -1
    rows = []
    for seq, (line, label) in enumerate(zip(events, labels)):
        row = parse_event(line, seq, label)
        if row["input"] != label or row["ms"] >= timeout_ms or row["t"] < last:
            raise ValueError(f"Invalid timing or input at {seq}")
        last = row["t"]
        if stages is not None:
            stage = json.loads(stages[seq])
            if (type(stage.get("seq")) is not int or stage["seq"] != seq
                    or stage.get("input") != label or stage.get("endpoint") != "present"
                    or not finite(stage.get("presentMs"))
                    or abs(stage["presentMs"] - row["ms"]) > 0.001):
                raise ValueError(f"Missing or mismatched presentation at {seq}")
        rows.append(row)
    return rows


def summary(values):
    if not values or not all(map(finite, values)):
        raise ValueError("Expected positive finite samples")
    ordered = sorted(values)
    n = len(ordered)
    stats = dict(n=n, min=ordered[0], median=median(ordered), max=ordered[-1])
    for p in (90, 95, 99):
        stats[f"p{p}"] = ordered[math.ceil(n * p / 100) - 1]
    return stats


def compare_latency(aa_left, aa_right, reference, candidate, rounds=20):
    """One sample per operation per measured round. Exclude warmups before calling."""
    runs = (aa_left, aa_right, reference, candidate)
    if rounds not in (5, 20) or any(set(run) != set(OPERATIONS) for run in runs):
        raise ValueError("Invalid operation matrix")
    results = {}
    for op in OPERATIONS:
        if any(len(run[op]) != rounds for run in runs):
            raise ValueError(f"Missing or extra samples for {op}")
        left, right, ref, new = (summary(run[op]) for run in runs)
        limits = {}
        noise = {}
        for key, tolerance in (("median", 2), ("p90", 4)):
            noise[key] = abs(left[key] - right[key])
            limits[key] = ref[key] + max(tolerance, noise[key])
        results[op] = dict(reference=ref, candidate=new, noise=noise, limits=limits,
                           passed=all(new[k] <= limit for k, limit in limits.items()))
    return results
