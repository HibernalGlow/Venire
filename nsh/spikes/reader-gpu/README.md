# Rossi reader NSH GPU spike

An isolated end-to-end probe for the proposed reader boundary. TSX owns the
reader chrome and navigation controls. The Rust nshm owns page-range rules and
registers a GPU renderer that draws the visible page surface.

## Run

From this directory:

```sh
nsh check
nsh test
nsh run --target macos --window-size 1000x760
```

Use Previous/Next, resize the window, and confirm the color field changes with
the page while remaining inside the TSX reader frame. This proves NSH's own
GPU-view path. It does not yet connect Wulfperl decoding, Rossi's presenter,
Flutter texture registration, or GPUI.

## Motion inventory

- Page changes update the GPU view on the next rendered frame. No extra page
  transition is added in this probe.
- Window resizing is handled by the host's GPU surface and should redraw at
  the new dimensions.
- Reduced-motion behavior has no special case because the probe defines no
  animation.

## Current limits

- The colored page surface is synthetic. It intentionally avoids decoder,
  archive, and native texture bridge variables while establishing the NSH path.
- There is no Swift code in this spike. NSH's macOS host creates the GPU view.
- Texture/device sharing with Rossi's Metal presenter, fallback behavior,
  cancellation, memory pressure, and GPUI composition remain separate gates.
