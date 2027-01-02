---
id: 20270101-1742_hel-nsh62-to-coordinator_v29-r242c-reader-detail
from: group-hel-nsh62-r242c
to: coordinator
task: NSH-62
type: handoff
status: open
created: 2027-01-01 17:42
tag: V29-R242C-HEL-FEAT-NSH62
---

## 摘要

承接 `[V29-R242C-HEL-FEAT-NSH62]`（`NSH-62`：Reader 图片详情页交互接入）。本轮已打通宿主机 Paseo 专用验证终端（工作区 `NSH-62 Reader Detail Parity` / 终端 `nsh62-verify`），修复了隔离截图 harness `r238e_hel_nsh62_reader_detail` 的 3 处阻塞（图标 shim 缺 7 个导出、测试 API 误用 Playwright `getByTestId`、入口缺 `mount(...)` 且需深色 `ptiloSage`），并完成了 **Rust Core 手势状态机单测 + Bun 契约单测 + NSH 官方契约单测 + 真实 2× Retina 五图采集 + 五组四联对照图生成与视觉审查**。

结论状态保持 **`PARTIAL`（不得标为 `VERIFIED`）**：现有 `flutter_latest/ptilo/{desktop,mobile}/detail-*.png` 为完整作品详情/评论页真实截图（含画作背景），而隔离 harness 为无画作 Reader 元数据详情页占位态，基线内容尚未同态对齐，且视觉审查检出 2 处移动端窄屏布局细节待修。

## 1. 环境与红线核查

- **磁盘空间 (`df -h`)**：`/` 与 `/System/Volumes/Data` 可用 `4.0Gi`（容量 100%，未触发 `no space left on device`）。
- **Zeron CLI (`zeron status`)**：`Mode: synced`、`Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654`；但在沙盒内调用 `zeron tool call run_command --stdin` 返回 `os error 2`（无法读取 `ZERON_RUN_FILE` 授权文件），故按规范立即切换至专用可见 Paseo 终端完成全部宿主验证与截图采集。
- **共享热点与边界**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`；未触碰 Telegram 对话或 Quill/远程浏览器会话。

## 2. 本轮变更（仅限隔离 harness 与本交接文件）

1. `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh-m3-icons.shim.ts`：补齐 `PUSH_PIN`、`PAUSE`、`TRANSLATE`、`DOWNLOAD_DONE`、`BROKEN_IMAGE`、`HOURGLASS_EMPTY`、`CHECK_CIRCLE` 7 个图标导出，消除 `[MISSING_EXPORT]` 编译错误。
2. `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/Nsh62ReaderDetailParity.tsx`：补齐 `mount(Nsh62ReaderDetailParity)`，并将 `appearanceOverride` 调整为 `"dark"`、默认视口逻辑尺寸对齐 `960×604@2x`（与 Flutter `ptiloSage` 深色基准一致）。
3. `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/Nsh62ReaderDetailParity.test.tsx`：将误用的 `app.getByTestId(...)` 改为真实 `nsh/test` API（`app.texts()` / `app.press()` / `app.screenshot()`），桌面与移动端按 2× Retina 逻辑尺寸（`960×604` / `293×604`）采集全部 5 张截图。

## 3. 实测命令与退出码

| 检查项 | 执行环境 | 命令 | 退出码 | 实测结果 |
|---|---|---|---:|---|
| 磁盘空间 | 沙盒 | `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/System/Volumes/Data` 可用 `4.0Gi` |
| Zeron 状态 | 沙盒 (IPC) | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654` |
| Zeron 执行 | 沙盒 (IPC) | `zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE ... No such file or directory (os error 2)` |
| Bun 契约单测 | 沙盒 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` | `0` | **`25 pass, 0 fail, 212 expect() calls` (5.61s)** |
| Rust Core 手势单测 | Paseo 宿主终端 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib domain::detail_gesture` | `0` | **`6 passed; 0 failed; 0 ignored` (0.04s)** |
| NSH 官方契约单测 | Paseo 宿主终端 | `CARGO_TARGET_DIR=... nsh test --target macos --offline Nsh62ContractRunner.test.ts` | `0` | **`6 tests: 6 passed, 0 failed` (103ms)** |
| NSH 官方截图测试 | Paseo 宿主终端 | `CARGO_TARGET_DIR=... nsh test --target macos --offline Nsh62ReaderDetailParity.test.tsx` | `1` | 已完整产出全部 **5 张** 真实 2× Retina PNG（`DESKTOP_TEXTS: 49`、`MOBILE_TEXTS: 47`）；末尾收起断言因 `fullFloating` 关闭按钮文本文案为 `"✕"`（非 `"收起侧栏"`）及移动端 `"返回阅读"` 存在双节点未通过 |
| 四联图对比脚本 | 沙盒 (`uv`) | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `0` | 5 组四联对照图全部成功生成 |

## 4. 实测原图、四联图与 MAE / Match(<=12)

| 场景 | Flutter 基准 | NSH 实测原图（2× Retina） | 四联对照图 | MAE | Match(<=12) |
|---|---|---|---|---:|---:|
| Desktop `dockedRight` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_dockedRight_1920x1208.png` (255K) | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_dockedRight_4panel.png` (2.1M) | `26.63` | `55.6%` |
| Desktop `dockedLeft` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedLeft.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_dockedLeft_1920x1208.png` (252K) | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_dockedLeft_4panel.png` (6.6M) | `34.82` | `25.3%` |
| Desktop `floatingCenter` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-center.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_floatingCenter_1920x1208.png` (252K) | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_floatingCenter_4panel.png` (5.7M) | `27.20` | `34.0%` |
| Desktop `fullFloating` | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-floatingRight.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_fullFloating_1920x1208.png` (278K) | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_fullFloating_4panel.png` (3.4M) | `48.81` | `38.7%` |
| Mobile `fullscreen` | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/detail-comments.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/mobile_fullscreen_586x1208.png` (130K) | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/mobile_fullscreen_4panel.png` (436K) | `18.88` | `41.8%` |

## 5. 视觉审查发现与差异分析

已直接打开查看 `desktop_dockedRight_4panel.png` 与 `mobile_fullscreen_4panel.png`：

1. **主题与信息结构一致**：NSH `ptiloSage` 深色色板（`#11140E` / `#1E221A` / `#A3D38D` / `#275019`）与 Flutter 基准视觉调性一致；`文件与原图信息` 键值对表格与 `缩放 / 旋转` 工具栏胶囊清晰可读。
2. **基准状态错配（导致 Match 偏低的主因）**：现有 `flutter_latest/ptilo/desktop/detail-*.png` 均为包含完整作品画作、左侧导航栏与评论区的 Ptilo 作品详情页；`mobile/detail-comments.png` 为全部评论（13）列表页。隔离 harness 渲染的是 `RossiReaderWithDetail` 无真实画作的元数据详情页占位态。
3. **移动端窄屏（`293×604@2x`）待修细节**：
   - 全屏覆盖层顶部仍渲染桌面端模式切换条（`左侧停靠` / `右侧停靠` / `悬浮居中`），移动端应隐藏或仅在桌面端展示。
   - `旋转 0°` 按钮在 `293px` 宽下右侧边缘轻微裁切（显示为 `旋转 0`）。
   - `返回阅读` 悬浮返回钮与面板底部按钮文案重复，自动化测试需按唯一 `testID` 定位。
4. **测试收尾断言待修正**：`Nsh62ReaderDetailParity.test.tsx` 中 `fullFloating` 模式下关闭按钮应按 `"✕"` 点击；移动端返回应通过唯一节点关闭验证视口恢复。

## 6. 后续闭环步骤

1. 在 `PtiloReaderDetailAdapter.tsx` / `RossiReaderWithDetail.tsx` 隐藏移动端多余的桌面模式切换条，优化 `293px` 宽度下 `旋转` 按钮自动换行/间距，并修正测试中 `"✕"` / 移动端返回断言，使 `Nsh62ReaderDetailParity.test.tsx` 全绿（`EXIT=0`）。
2. 为 `RossiReaderWithDetail` 采集或挂载同态真实画作与 Flutter Reader→Detail 真实截图基准，重跑 `compare_parity.py` 验证达到 `Match(<=12) >= 95%`。
3. 核验 `venire_state_core::domain::detail_gesture` / `image_detail` 与 `RossiReaderWithDetail` 之间剩余 TS 状态机（缩放/旋转/返回栈）的完整 Rust Crux 收口。
