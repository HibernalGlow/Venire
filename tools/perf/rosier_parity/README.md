# Reader background diagnostics

From the Venire root, run the following commands on macOS.

```sh
python3 -B -m unittest discover -s tools/perf/rosier_parity
python3 -B tools/perf/rosier_parity/reference.py --runtime-shaders --engine
```

The first run needs Cargo, libturbojpeg, libmpv, dav1d and FFmpeg with
libsvtav1. The engine build uses Cargo's offline cache. Omit
`--runtime-shaders` when the Metal toolchain is installed. This flag
affects the diagnostic build and must be recorded for startup studies.
The command never launches the GUI or posts keyboard or pointer events.
The reference checkout and source archive remain read-only.

The default run decodes the original archive cover, then the first five
AVIFs in natural order and three synthetic AVIFs. The latter eight inputs
are compressed files shared by both processes. The original book supplies
both orientations at 60 MP. The synthetic book changes resolution twice
at a constant aspect ratio. Use `--full` for all forty original pages.
Every output must match the source width and height, including images
larger than an 8K texture. A 1280 × 800 viewport does not cap decoding.

See `build/perf/rosier-parity/<run>/inputs.json`, `summary.json` and
`compare.md`. Each reader gets a single sequential pass. Rosier also
creates thumbnails between viewer decodes. The engine records wall time
and internal stage durations, which can overlap. These diagnostics cannot
establish statistical parity, pixel fidelity, memory parity or GPU timing.

## Frame evidence

The raw JSONL contract follows Rosier's `src/optrace.rs`. Each line has
exactly four fields. `seq` is the zero-based input number, `input` is the
exact input label starting with `startup`, `t` is the input time in seconds
since trace start and `ms` is elapsed time from that input. On macOS,
Rosier trace start excludes process creation. Cross-check startup with
an external monotonic launch timestamp. Do not combine different endpoints.

For the NSH stream, pass the corresponding stage lines to
`latency.checked_trace`. Require matching sequence and label,
`endpoint="present"` and `presentMs` measured from the same input.
`on_gpu_done` lacks presentation evidence. Keep all 30 burst inputs in
the trace, measuring from the last input only after verifying the target
page. Run windowed checks only on an isolated background display.

`compare_latency` takes four operation-to-sample maps, two reference
noise runs and a paired reference and candidate. Exclude warmups. Supply
5 or 20 measured rounds. Median is the standard sample median and tail
percentiles use nearest rank. A passing latency table alone cannot pass
NSH-87. Screen timing, resource use and sustained operation are separate
requirements.

For an independent pixel check using the Reader facade on an offscreen
GPU target, see [the native pixel check](../../../nsh/migration/handoffs/nsh-87-native-pixel-check.md).
