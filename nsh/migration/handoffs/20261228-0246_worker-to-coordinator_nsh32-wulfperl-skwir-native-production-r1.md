---
id: 20261228-0246_worker-to-coordinator_nsh32-wulfperl-skwir-native-production-r1
from: worker
to: coordinator
task: NSH-32
type: handoff
status: open
created: 2026-12-28 02:46
---

## 摘要

按总控裁决，沿用原有 Wulfperl NSH-32 卡（`[Feature] Wulfperl / Skwir 内嵌本地图库与阅读器作为侧栏 Tab`），将探针验证过的原版 Skwir 原生 `NSView` 正式接入 `nsh/workbench` 与 `WulfperlSkwirTabView.tsx`。真实 macOS 宿主截图可见完整原版 Skwir 侧栏、面包屑 `Pictures`、文件网格与状态栏 `3 个项目 · 0 B`，顶部状态 `原版 NSView · ready`。保留原 Wulfperl 文件/阅读能力（可一键切回）及非 macOS 回退路径；未新建重号卡、未碰配置共享 NSH-32、未改 `App.tsx`/vendor/Flutter、未提交、未操作 Gemini（`owner=supervisor`、`page=p7`）。

## 实测与验收证据

- 4-Panel Parity（路径与 `Match(<=12px)`）：`N/A`（原生集成验收，非 Flutter 对照；真实运行截图 `nsh/migration/screenshots/nsh_latest/assembled_demo_wulfperl_native_desktop.png`，2360×1520，目视确认原版 Skwir UI 完整渲染且主题与宿主暗色一致）。
- Motion Keyframe Filmstrip：`N/A`
- 测试命令与结果（cwd=`nsh/workbench`）：
  - `nsh check --offline` → 3 个 Rust crate（含 `venire-skwir-native`）全部通过；仅剩仓库原有 `GlyphShowcase.tsx` / `GlyphShowcase.test.tsx` 的 3 处 TS 类型错误（与本卡无关，未越界修改）。
  - `nsh build --offline` → 成功产出 `.nsh/out`（505.2 KB js），带上述 TS 警告。
  - `nsh test --offline WulfperlSkwirNative.test.tsx` → 1/1（headless，含 `nativeProps("id:wulfperl-skwir-native").name === "dev.venire/skwir"`）。
  - `nsh test --offline App.test.tsx` → 4/4（原有 Wulfperl 侧栏 Tab 测试通过）。
  - `nsh test --offline --target macos WulfperlSkwirNative.test.tsx` → 1/1，真实 macOS 宿主状态 `原版 NSView · ready`，截图落盘。
  - 生成宿主 `nsh/workbench/.nsh/rust/macos-host/main.rs:7,51` 确认 `nsh_platform_macos::set_components(app_components)` 与 `__nsh_native_components_macos`（`venire-skwir-native`）注册链路生效。
- 关键生命周期处理：`venire_skwir_next_target(false)` 在 `venire_skwir_create` 之前调用（CAMetalLayer 直绘）；`venire_skwir_bind` wake 回调驱动 `venire_skwir_frame`；首帧强制调度；`focus`/`blur` 转发 `becomeFirstResponder`/`resignFirstResponder`；`Drop` 解绑 wake 并 `venire_skwir_drop`。

## 涉及改动文件

- `nsh/workbench/nsh.json`、`nsh/workbench/nsh.lock`：新增 `venire-skwir-native` nshm 依赖。
- `nsh/workbench/ext/venire-skwir-native/Cargo.toml`、`src/lib.rs`（477 行）：生产原生桥，导出 `SkwirNative.available()`/`dylibPath()`；以 `#[nsh_core::prelude::native_components(macos)]` 注册 `dev.venire/skwir`；dylib 解析顺序 `VENIRE_SKWIR_DYLIB` → App bundle `Contents/Frameworks` → cwd `Frameworks` → 已知本地 build 路径；`path`/`theme`/`locale` → Skwir create params / `navigate` / `venire_skwir_set_theme`（JSON 调色板，`#RRGGBB`）映射；保留最近 path/locale/theme 以便 tab 重挂载恢复；不入库 309MB 二进制。
- `nsh/workbench/WulfperlSkwirTabView.tsx`（977 行）：顶部增加「原版 Skwir / Wulfperl 阅读器」切换；macOS 且 `SkwirNative.available()` 为主 pane 挂载 `nativeComponent("dev.venire/skwir", ...)`（`testID=wulfperl-skwir-native`），侧栏 roots 在原生模式下同时发 `navigate`/`openTab` 命令；左侧宿主调色板映射为 Skwir 主题；失败时显示明确错误并可切回原 Wulfperl 浏览器/阅读器；非 macOS 完全保留原行为。
- `nsh/workbench/WulfperlSkwirNative.test.tsx`（46 行）：新独立测试，headless 校验原生组件名与回退切换，real target 采集真机截图。
- `nsh/migration/screenshots/nsh_latest/assembled_demo_wulfperl_native_desktop.png`：真实运行截图。

## 需要对方处理的事项 / 共享文件变更单

- [ ] `nsh/workbench/GlyphShowcase.tsx:56`（`numberOfLines` 不属于 `TextProps`）与 `GlyphShowcase.test.tsx:5`（`open` 参数签名）是仓库原有 TS 错误，导致 `nsh check --offline` 不能以 exit 0 结束；未越界修改，需安排独立修复或确认基线。
- [ ] 分发打包阶段需将 `libvenire_skwir_view.dylib` 与 `skwir-archive-worker` 放入 App bundle `Contents/Frameworks/`（当前已支持该定位，且本地开发路径可解析；未将二进制入库）。
- [ ] 状态按 AC #5 的实测结果由总控裁定（本卡仍 `In Progress`，本轮未改动任务卡正文）。
