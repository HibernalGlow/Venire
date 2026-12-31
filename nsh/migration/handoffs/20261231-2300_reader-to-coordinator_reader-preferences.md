---
id: 20261231-2300_reader-to-coordinator_reader-preferences
from: reader
to: coordinator
task: NSH-85
type: handoff
status: open
created: 2026-12-31 23:00
---

## Reader 偏好跨会话恢复

BUGFIX / INTEGRATION，涉及 NSH-113。对照 backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md 的原像素约束。无记录和明确重置时保持物理 1:1。已选的适应方式在下次打开时恢复，临时放大、平移、旋转和捏合不覆盖该值。条漫中显式选适应同时切回翻页。幻灯片记住间隔，打开书籍不自动播放。

- core/venire_state_core 的 reader_preferences 校验字段和映射 Rossi 枚举。Breeze FFI 通过 rossi.readerSettings 在 SQLite 事务内修改 readSetting 和对应 settingUpdatedAt。有效 ComicReadPreference 行单独保存该书布局和方向，无行或墓碑沿用全局。全局设置包括显示方式、排序、工具栏固定、缩略图、边缘进度、页码、悬停和放大镜。名称降序以 natural 加 venireNameDescending 扩展保存，其他客户端可能只识别升序。
- PtiloReaderHost 和 reader-kit 复用同一路径打开本地、Pixiv、Breeze，混合媒体重挂和重试读取上次成功的偏好。归档排序等 prepareLocal 完成后再恢复。翻页、图片加载、临时缩放和打开时不写设置。
- 未修改 vendor、venire.DESIGN、长期规范及共享账本。建议总控在原像素默认约束中明确用户主动保存的偏好优先。Reader VERIFIED 0 / 105，仍为 PARTIAL，不归档。

## 无窗口验证

Breeze FFI 19 项和 Rust Core 1 项通过，Bun 套件 181 项，另独立运行 tools/nsh/reader_preferences.test.ts 1 项与 tools/nsh/rossi_resize.test.ts 13 项通过。Reader 定向 TS 检查通过。扩大至 PtiloReaderHost 依赖后有详情页 Canvas 类型、VenireReactionWheel 颜色属性、rossiCruxBridge 的 require 类型错误。已重建 debug 动态库，运行 python3 tools/nsh/test_reader_preferences.py 在临时目录三进程验证真实 FFI 保存、恢复和重置。未启动或重启 GUI，未检查上屏或截图一致性。已运行宿主需要重启加载动态库。

在 nsh/workbench 构建与复测，使用现有目标目录。

```sh
export RUSTUP_TOOLCHAIN=nightly CARGO_TARGET_DIR="$PWD/target" CARGO_INCREMENTAL=1 COPYFILE_DISABLE=1
export RUSTFLAGS="-Zunstable-options --jobs-frontend=4"
cargo build --offline --locked -j 4 --manifest-path ext/venire-breeze-ffi/Cargo.toml --lib
cargo test --offline --locked -j 4 --manifest-path ext/venire-breeze-ffi/Cargo.toml --lib -- --test-threads=1
cargo test --offline --locked -j 4 --manifest-path ../../core/venire_state_core/Cargo.toml --lib reader_preferences
python3 ../../tools/nsh/test_reader_preferences.py
bun test ../../tools/nsh/reader_preferences.test.ts
bun test ../../tools/nsh/rossi_resize.test.ts
```
