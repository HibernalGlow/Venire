#!/usr/bin/env python3
"""Experimental S8S8 QDQ LaMa for a matched 512px model test, not a release model."""
import argparse
from pathlib import Path

import numpy as np
from onnxruntime.quantization import (
    CalibrationDataReader, CalibrationMethod, QuantFormat, QuantType, quantize_static,
)


class Reader(CalibrationDataReader):
    def __init__(self, fixtures):
        self.samples = iter(sorted(fixtures.glob("*-image.bin")))

    def get_next(self):
        sample = next(self.samples, None)
        if sample is None:
            return None
        mask = sample.with_name(sample.name.replace("-image.bin", "-mask.bin"))
        return {
            "image": np.fromfile(sample, np.uint8).astype(np.float32).reshape(1, 3, 512, 512) / 255,
            "mask": np.fromfile(mask, np.uint8).astype(np.float32).reshape(1, 1, 512, 512) / 255,
        }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("calibration_fixtures", type=Path)
    args = parser.parse_args()
    quantize_static(args.source, args.target, Reader(args.calibration_fixtures),
                    quant_format=QuantFormat.QDQ, op_types_to_quantize=["Conv"],
                    activation_type=QuantType.QInt8, weight_type=QuantType.QInt8,
                    per_channel=True, calibrate_method=CalibrationMethod.MinMax,
                    extra_options={"CalibMaxIntermediateOutputs": 1})
