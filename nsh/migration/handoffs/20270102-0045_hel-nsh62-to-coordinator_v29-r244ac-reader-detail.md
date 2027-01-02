---
id: 20270102-0045_hel-nsh62-to-coordinator_v29-r244ac-reader-detail
from: group-hel-nsh62-r244ac
to: coordinator
task: NSH-62
type: handoff
status: open
created: 2027-01-02 00:45
tag: V29-R244AC-HEL-IMP-NSH62
---

## 摘要

承接 `[V29-R244AC-HEL-IMP-NSH62]`（`NSH-62`：Reader 图片详情页交互接入，桌面可调侧边栏 + 移动全屏 Predictive Back）。本轮完成了 **Rust Core 领域切片补齐 + 移动端窄屏全屏/文案缺陷修复 + 隔离截图 harness 真实窗口尺寸修复 + 宿主 Paseo 终端全套验证与五组 4-panel 对照图重采**。

结论状态：**`PARTIAL`（不得标为 `VERIFIED`）**。
- 已闭环项：
  1. `core/venire_state_core/src/domain/image_detail.rs`：新增纯 Rust `ReaderViewportSnapshot`、`ReaderDetailSidebarMode`、`ReaderDetailBackAction`、`ReaderDetailSession`、缩放/旋转 clamp/normalize、`ImageDetailEvent::Reader*` 状态转移与单元测试（零破坏性变更，通过 `#[serde(default, skip_serializing_if = "Option::is_none")]` 保持既有快照兼容）。
  2. `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx`：修复移动端/compact 模式下底部按钮与顶部悬浮 Predictive Back 按钮文案重复问题（`compact ? "关闭详情" : "返回阅读"`）。
  3. `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/Nsh62ReaderDetailParity.tsx` & `.test.tsx`：修复 harness 写死 `isPhone={false}` / `960×604` 导致移动端误渲染桌面侧栏切换条与 `"旋转 0°"` 裁切的根因；改为读取 `windowSize()` 动态响应真实窗口尺寸；修正 `fullFloating` 关闭按钮断言（`"✕"`）及移动端断言（不含 `"◧ 左侧停靠"`，点击 `"关闭详情"` 恢复阅读）。
  4. **官方 NSH 截图测试全绿 (`NSH_EXIT=0`, `2/2 passed`)**，移动端视觉审查已确认桌面模式切换条消失、`"旋转 0°"` 完整显示无裁切、`Match(<=12)` 由 `41.8%` 提升至 **`50.5%`**。
- 未闭环项（阻塞 `VERIFIED`）：
  1. `cargo test --manifest-path core/venire_state_core/Cargo.toml --lib domain::image_detail` 因并行模块 **`src/domain/bubbles/tests.rs:436:9`** 的既有编译错误 (`error[E0515]: cannot return value referencing temporary value`) 中断（`RUST_EXIT=101`）；本任务新增的 `image_detail.rs` 代码本身零错误、零警告。
  2. 现有 `flutter_latest/ptilo/{desktop,mobile}/detail-*.png` 基准仍为含真实画作与评论区的完整作品详情页，而隔离 harness 为无画作 Reader 元数据详情页占位态，导致同态 `Match(<=12)` 尚未达到 `>= 95%`。

## 1. 环境与红线核查

- **磁盘空间 (`df -h`)**：`/System/Volumes/Data` 可用 **`20Gi`**（容量 96%，空间充足）。
- **Zeron CLI (`zeron status`)**：`Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654`；但在本会话沙盒内 `zeron tool call run_command --stdin` 返回 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`，故按规范使用专用可见 Paseo 工作区 `NSH-62 R244AC Reader Detail Verify`（终端 `nsh62-r244ac` 与 `nsh62-r244ac-shot`）完成全部宿主验证与截图采集。
- **共享热点与边界**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、`src/domain/bubbles/tests.rs`；未执行 `git commit`；未触碰 Telegram 对话及其远程浏览器/Quill 会话。

## 2. 本轮文件变更

1. `core/venire_state_core/src/domain/image_detail.rs`：新增 `ReaderViewportSnapshot`、`ReaderDetailSidebarMode`、`ReaderDetailBackAction`、`ReaderDetailSession`、`clamp_reader_detail_zoom`、`normalize_rotation_deg`、`ImageDetailEvent::ReaderOpen/ReaderTransform/ReaderSidebar/ReaderToggleBookmark/ReaderJumpToPage/ReaderBack/ReaderClose`、`ImageDetailView::reader_session` 及 `reader_session_tests` 单元测试。
2. `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx`：移动端 `compact` 模式下将底部按钮文案调整为 `"关闭详情"`（保留顶部 `VenireFloatingBackButton` 独占 `"返回阅读"` 语义）。
3. `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/Nsh62ReaderDetailParity.tsx`：改用 `windowSize()` 动态传入逻辑宽高，移除写死的 `isPhone={false}`，并传入 `safeAreaTop={0}`。
4. `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/Nsh62ReaderDetailParity.test.tsx`：修正 `fullFloating` 关闭按钮为 `"✕"`，新增移动端不含 `"◧ 左侧停靠"` 断言并验证 `"关闭详情"` 关闭回退。
5. 本交接文件：`nsh/migration/handoffs/20270102-0045_hel-nsh62-to-coordinator_v29-r244ac-reader-detail.md`。

## 3. 实测命令与退出码

| 检查项 | 执行环境 | 命令 | 退出码 | 实测结果 |
|---|---|---|---:|---|
| Bun 契约单测 | 沙盒 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` | `0` | **`25 pass, 0 fail, 212 expect() calls` (6.58s)** |
| NSH 官方截图测试 | Paseo 宿主终端 (`nsh62-r244ac-shot`) | `nsh test --target macos --offline Nsh62ReaderDetailParity.test.tsx` | `0` | **`2 tests: 2 passed, 0 failed` (8.9s)** |
| Rust Core 领域单测 | Paseo 宿主终端 (`nsh62-r244ac`) | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib domain::image_detail -- --nocapture` | `101` | `image_detail.rs` 零错误零警告；**被并行文件 `src/domain/bubbles/tests.rs:436:9` `E0515` 阻断编译** |
| 四联图对比脚本 | 沙盒 (`uv`) | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `0` | **5 组四联对照图全部成功生成** |

## 4. 实测原图、四联图与 MAE / Match(<=12)

| 场景 | Flutter 基准 | NSH 实测原图（2× Retina） | 四联对照图 | MAE | Match(<=12) | 较 `r242c` |
|---|---|---|---|---:|---:|---:|
| Desktop `dockedRight` | `flutter_latest/ptilo/desktop/detail-dockedRight.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_dockedRight_1920x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_dockedRight_4panel.png` | `26.54` | `55.7%` | +0.1% |
| Desktop `dockedLeft` | `flutter_latest/ptilo/desktop/detail-dockedLeft.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_dockedLeft_1920x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_dockedLeft_4panel.png` | `34.77` | `25.1%` | -0.2% |
| Desktop `floatingCenter` | `flutter_latest/ptilo/desktop/detail-center.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_floatingCenter_1920x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_floatingCenter_4panel.png` | `27.10` | `33.6%` | -0.4% |
| Desktop `fullFloating` | `flutter_latest/ptilo/desktop/detail-floatingRight.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_fullFloating_1920x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_fullFloating_4panel.png` | `48.93` | `38.7%` | 0.0% |
| Mobile `fullscreen` | `flutter_latest/ptilo/mobile/detail-comments.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/mobile_fullscreen_586x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/mobile_fullscreen_4panel.png` | `21.92` | **`50.5%`** | **+8.7%** |

## 5. 视觉审查结论

已直接打开查看更新后的 `nsh/mobile_fullscreen_586x1208.png`：
- 移动端 `293×604@2x` 现已正确渲染全屏 Predictive Back 覆盖层，**桌面模式切换条（`左侧停靠` / `右侧停靠` / `悬浮居中`）已彻底消除**。
- 工具栏 `缩放 100%` / `缩小` / `放大` / `旋转 0°` / 重置图标自然换行，**`旋转 0°` 无任何右边缘裁切**。
- `文件与原图信息` 键值对表格（分辨率 / 格式 / 文件大小 / 文件名 / 作者 / 页码 / 来源）对齐清晰，无溢出或重复 `"返回阅读"` 文案。

## 6. 后续交接事项

1. **`coordinator` / Bubbles 组**：修复 `core/venire_state_core/src/domain/bubbles/tests.rs:436:9` 的 `E0515` 临时引用返回错误后，复跑 `cargo test --manifest-path core/venire_state_core/Cargo.toml --lib domain::image_detail` 验证本轮新增的 `reader_session_tests`。
2. **`nsh-mshm` 桥接**：待 `bubbles` 编译阻断消除后，在 `venire-state-nshm` / `PtiloReaderHost.tsx` 消费本轮新增的 `ImageDetailEvent::Reader*` 与 `ImageDetailView::reader_session`，彻底替代 TS 平行状态机 `reader_detail_adapter_contract.ts`。
3. **同态基线**：为 `RossiReaderWithDetail` 补齐含真实画作的 Flutter Reader→Detail 同态基准后重跑 `compare_parity.py`，达成 `Match(<=12) >= 95%`。
