import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

from reference import decode, parse_metrics, parse_event, with_engine
from samples import MIXED, cases


class ReferenceTests(unittest.TestCase):
    def test_same_work(self):
        row = dict(width=9504, height=6336, output=[9504, 6336])
        valid = "9504 6336 9504 6336 123400 200 120000 3200"
        self.assertEqual(with_engine([row], valid)[0]["engine_ms"], 123.4)
        for invalid in ["", valid.replace("6336 123400", "6335 123400"), valid.replace("123400", "0"),
                        valid + "\n" + valid]:
            with self.assertRaises(ValueError):
                with_engine([row], invalid)

    def test_transitions(self):
        wide, tall = (9504, 6336), (6336, 9504)
        self.assertEqual([c["operation"] for c in cases([wide, tall, tall, wide, wide])],
                         ["first", "landscape.portrait", "portrait.portrait",
                          "portrait.landscape", "landscape.landscape"])
        self.assertEqual([c["operation"] for c in cases(MIXED)],
                         ["first", "resolution.up", "resolution.down"])

    @patch("reference.sp.run")
    def test_background_only(self, run):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            book = folder / "test.cbz"
            with ZipFile(book, "w") as z:
                z.writestr("01.avif", b"fixture")
            data = dict(path=book, cases=cases([(200, 100)]))
            run.return_value.returncode = 0
            run.return_value.stdout = "test: viewer 200x100 in 2.5 ms (full 200x100), tile 200x100 in 1.0 ms\n" * 3
            with patch("reference.BOOK", book):
                rows = decode("rosier", folder, dict(data, resolution=data))
            run.assert_called_once()
            self.assertEqual(run.call_args.args[0][:3], ["rosier", "decode", "200"])
            self.assertTrue(run.call_args.kwargs["start_new_session"])
            self.assertEqual(len(rows), 3)
            self.assertEqual(list(folder.iterdir()), [book])

    def test_reject_downsample_and_upscale(self):
        for dims in ["1280x853", "9504x6335", "9505x6336"]:
            with self.assertRaisesRegex(ValueError, "Not native resolution"):
                parse_metrics(f"sample: viewer {dims} in 2.5 ms (full 9504x6336), tile 320x213 in 1.0 ms",
                              cases([(9504, 6336)]))

    def test_missing_or_wrong_dimensions(self):
        for text in ["", "test: viewer 200x100 in 2.5 ms (full 200x100), tile 200x100 in 1.0 ms"]:
            with self.assertRaises(ValueError):
                parse_metrics(text, cases([(100, 200)]))

    def test_unexpected_event(self):
        with self.assertRaises(ValueError):
            parse_event('{"input":"mouse:Left","ms":3.1,"t":1,"seq":1}', 1, "key:")
