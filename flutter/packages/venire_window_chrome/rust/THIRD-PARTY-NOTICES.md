# Third-party notices

The macOS and Windows window-material implementation in `src/macos.rs` and
`src/windows.rs` is adapted from FlClash `plugins/rust_api` and its app-level
window material policy.

- Upstream: `https://github.com/chen08209/FlClash`
- Source commit: `3a209900f81149df978c3daa5052bc05b38975d1` (2026-12-09)
- License: GNU General Public License v3.0 only. See `LICENSE` in this crate.
- Venire changes: narrowed the API to window material operations, accepts the
  host window identity from Dart, target-gates native dependencies, and omits
  FlClash window management, tray, IPC, network, script, editor, and app logic.

This notice records source provenance. It does not determine licensing for the
surrounding Venire repository or replace legal review of distribution obligations.
