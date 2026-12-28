---
id: 20261228-0215_worker-to-coordinator_nsh32-wulfperl-skwir-native-nsview-r1
from: worker
to: coordinator
task: NSH-32
type: handoff
status: open
created: 2026-12-28 02:15
---

## 摘要

按用户纠偏，Wulfperl/Skwir NSH-32 已从「自绘简版文件管理器」转向原版 Skwir 原生 `NSView` 直接挂载，并取得真实渲染证据：在 NSH 0.11 官方生成的 macOS 宿主内成功 dlopen `libvenire_skwir_view.dylib`、通过 `dev.venire/skwir` 原生组件挂载完整 Skwir 桌面外壳，屏幕截图可见原版侧栏、面包屑、文件网格与状态栏。未改 `WulfperlSkwirTabView.tsx`，未提交，未扩授权，未动 `p7`/`owner`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：复用 `tools/skwir/README.md`、`flutter/apps/unified/macos/Runner/SkwirFactory.swift`（C ABI 与 direct 模式）、`flutter/modules/module_rossi/lib/src/skwir_file_view.dart`（`dev.venire/skwir` 平台视图类型与参数）。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：`N/A`（原生挂载可行性探针，非 Flutter 对照验收；原图 `nsh/migration/screenshots/group_nsh32_skwir_native/nsh/skwir_native.png`，1920×1440，目视确认原版 Skwir UI 完整渲染，状态行 `SKWIR_NATIVE_STATUS=ready:dev.venire/skwir`）。
- Motion Keyframe Filmstrip（路径或 `N/A`）：`N/A`
- 测试命令与结果（cwd=`nsh/migration/screenshots/group_nsh32_skwir_native`）：
  - `nsh check --offline` → exit 0（`Checked skwirnativeprobe-native`，`No type errors in .`）
  - `nsh test --offline --target macos` → exit 0（`1 test: 1 passed, 0 failed`）
  - 关键诊断证据：原生视图 `layer=CAMetalLayer`、`drawableSize=1920×1392`、`has_window=true`、`hidden=false`、`occlusion=8194`；Skwir 发出 `ready`、`location` 事件，`skwir_ui::shell: first frame 13.4 ms after embed`。
  - 生成宿主 `nsh/migration/screenshots/group_nsh32_skwir_native/.nsh/rust/macos-host/main.rs:7,30` 确认 `nsh_platform_macos::set_components(app_components)` 与 `__nsh_native_components_macos` 注册链路生效。

## 涉及改动文件

均在独立探针目录 `nsh/migration/screenshots/group_nsh32_skwir_native/`（未触碰 `WulfperlSkwirTabView.tsx`、`App.tsx` 等共享热点）：
- `nsh.json`（`dependencies` 指向 `ext/skwirnativeprobe-native`；生成宿主自动调用 `#[native_components(macos)]`）
- `App.tsx`、`App.test.tsx`、`tsconfig.json`
- `ext/skwirnativeprobe-native/Cargo.toml`
- `ext/skwirnativeprobe-native/src/lib.rs`（`#[native_components(macos)]` 注册 `dev.venire/skwir`；dlopen 与 7 个 `venire_skwir_*` C ABI；`NativeComponent` 包装 raw `NSView`；事件/命令/主题桥接；wake 回调与首帧强制刷新）
- `nsh/skwir_native.png`（真实原生挂载截图）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 裁决何时把该最小桥接从独立探针提升进 `nsh/workbench`（需将 `ext/skwirnativeprobe-native` 以 nshm 依赖接入 workbench `nsh.json`，并在 `WulfperlSkwirTabView.tsx` 中改用 `nativeComponent("dev.venire/skwir", ...)` 替换自绘简版）；本轮按要求未改共享文件或提交。
- [ ] 生产接入时尚需补齐：dylib 随应用打包/定位策略（当前按 `VENIRE_SKWIR_DYLIB` → 本地已知 build 路径解析，不入库 309MB 二进制）、路径与主题等 props 到 `apply_command` 的完整映射、输入/焦点与 `venire_skwir_frame` 纹理模式取舍。
