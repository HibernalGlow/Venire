import json
import unittest

from latency import OPERATIONS, checked_trace, compare_latency


class LatencyTests(unittest.TestCase):
    def test_reject_gpu_done_and_missing_events(self):
        event = dict(seq=0, input="startup", ms=10, t=0)
        stage = dict(seq=0, input="startup", endpoint="on_gpu_done", presentMs=None)
        labels = ["startup"]
        with self.assertRaises(ValueError):
            checked_trace([json.dumps(event)], labels, [json.dumps(stage)])
        stage.update(endpoint="present", presentMs=10)
        self.assertEqual(checked_trace([json.dumps(event)], labels, [json.dumps(stage)]), [event])
        with self.assertRaises(ValueError):
            checked_trace([json.dumps(event)], labels, [])
        with self.assertRaises(ValueError):
            checked_trace([json.dumps(event)], labels, timeout_ms=10)

    def test_reject_foreign_and_reordered_input(self):
        startup = dict(seq=0, input="startup", ms=10, t=0)
        rows = [startup, dict(seq=1, input="key:right", ms=15, t=1),
                dict(seq=2, input="key:right", ms=10, t=0.9)]
        with self.assertRaises(ValueError):
            checked_trace(list(map(json.dumps, rows)), ["startup", "key:right", "key:right"])
        with self.assertRaises(ValueError):
            checked_trace(list(map(json.dumps, rows[:2])), ["startup", "key:r"])

    def test_detect_tail_regression_and_incomplete_run(self):
        ref = {op: [10] * 20 for op in OPERATIONS}
        new = dict(ref, **{"book.next": [10] * 17 + [15] * 3})
        table = compare_latency(ref, ref, ref, new)
        self.assertFalse(table["book.next"]["passed"])
        self.assertTrue(table["book.previous"]["passed"])
        noisy = {op: [15] * 20 for op in OPERATIONS}
        self.assertTrue(compare_latency(ref, noisy, ref, new)["book.next"]["passed"])
        new["book.next"].pop()
        with self.assertRaises(ValueError):
            compare_latency(ref, ref, ref, new)
        del new["book.next"]
        with self.assertRaises(ValueError):
            compare_latency(ref, ref, ref, new)
