# Rossi reader NSH GPU spike

An isolated end-to-end probe for the proposed reader boundary. TSX owns the
reader chrome and navigation controls. Rust opens the checked-in CBZ through
Rossi's Wulfperl `LocalSource`, uses its page ordering and image decoder, and
uploads the decoded pixels to a texture owned by the NSH GPU view.

## Run

From this directory:

```sh
nsh check
nsh test
nsh run --target macos --window-size 1000x760
```

Use Previous/Next, resize the window, and confirm the original test-art page
changes inside the TSX reader frame. The Rust test also verifies that the CBZ
entries are returned in natural page order and decode to distinct pixel data.
This proves the NSH GPU-view path with a real CBZ. It does not prove Rossi's
Flutter presenter, Flutter texture registration, GPUI composition, or native
Metal texture sharing.

## Motion inventory

- Page changes update the GPU view on the next rendered frame. No extra page
  transition is added in this probe.
- Window resizing is handled by the host's GPU surface and should redraw at
  the new dimensions.
- Reduced-motion behavior has no special case because the probe defines no
  animation.

## Current limits

- The two pages are small original test images packaged in `fixtures/demo.cbz`.
- Wulfperl owns archive enumeration and decode. This spike performs a bounded
  test-sized decode and creates an NSH wgpu texture on the GPU render thread.
- There is no Swift code in this spike. NSH's macOS host creates the GPU view.
- GPUI needs its own native reader viewport integration. ROSIER is not linked
  here and does not automatically provide a reusable NSH GPU renderer.
- Texture/device sharing with Rossi's Metal presenter, cancellation, memory
  pressure, full-resolution image budgeting, and GPUI composition remain gates.
