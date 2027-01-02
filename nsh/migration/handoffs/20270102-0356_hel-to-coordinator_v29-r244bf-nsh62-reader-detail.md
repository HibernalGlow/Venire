# Handoff: [V29-R244BF-HEL-IMP-NSH62] NSH-62 Reader 图片详情页交互复核与 Rust Core 闭环验证

- **Task Card**: `backlog/tasks/nsh-62 - Reader-图片详情页交互接入.md` (`priority: high`, `dependencies: [NSH-61, NSH-53]`)
- **From**: `hel`
- **To**: `coordinator`
- **Marker**: `[V29-R244BF-HEL-IMP-NSH62]`
- **Date**: `2027-01-02T03:56:00-08:00`
- **Status**: **PARTIAL / NOT VERIFIED**（**此前阻断 Rust Core 单测的 `bubbles/tests.rs:436` E0515 已解除，`domain::image_detail` 4/4 全绿、Bun 契约 25/25 全绿、NSH 截图测试 2/2 全绿**；但当前隔离 harness 为无真实画作的元数据占位态，与含真实画作/评论区的 Flutter 整页基线尚非同态，故暂不标 `VERIFIED`）

## 1. 环境与磁盘状态

- `df -h / /System/Volumes/Data`：`/` 可用 `5.4Gi`（71%），`/System/Volumes/Data` 可用 `5.4Gi`（99%）。
- `/Users/glow/.local/zeron-cli/zeron status`：`Engine: running (pid 82803)`, `IPC: not listening on 127.0.0.1:27654`, `Mode: synced`。
- 统一构建目标：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- 宿主执行终端：Paseo 专用终端 `nsh107-verify`（项目 `Venire`）

## 2. 实跑命令、退出码与结果

| 检查项 | 执行环境 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- | --- |
| Rust Core 领域单测 | Paseo (`nsh107-verify`) | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib domain::image_detail -- --nocapture` | **`0`** | **`4 passed; 0 failed`** (`0.05s`)，含 `reader_session_tests::reader_detail_session_handles_desktop_modes_transforms_and_mobile_predictive_back` |
| Bun 契约单测 | 本地 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` | **`0`** | **`25 pass, 0 fail, 212 expect() calls`** (`9.46s`) |
| NSH 截图测试 | Paseo (`nsh107-verify`) | `cd nsh/migration/screenshots/r238e_hel_nsh62_reader_detail && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh62ReaderDetailParity.test.tsx` | **`0`** | **`2 tests: 2 passed, 0 failed`** (`9.2s`) |
| 四联图对比脚本 | 本地 (`python3`) | `python3 nsh/migration/tools/compare_parity.py ...`（5 组） | **`0`** | 5 组四联对照图全部成功产出至 `compare_r244bf/` |

注：`core/venire_state_core/src/domain/bubbles/tests.rs:436` 此前阻塞的 `E0515` 已修复（现改为 `.into_iter().map(|w| w.workspace_id).collect::<Vec<_>>()`），因此本轮 Rust Core 单测首次完整跑通。

## 3. 实测原图、四联图与 MAE / Match(<=12)

| 场景 | Flutter 基准 | NSH 原图 | 四联对照图 (`compare_r244bf/`) | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| Desktop `dockedRight` | `flutter_latest/ptilo/desktop/detail-dockedRight.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_dockedRight_1920x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare_r244bf/desktop_dockedRight_4panel.png` | `26.55` | **`55.6%`** |
| Desktop `dockedLeft` | `flutter_latest/ptilo/desktop/detail-dockedLeft.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_dockedLeft_1920x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare_r244bf/desktop_dockedLeft_4panel.png` | `34.77` | **`25.1%`** |
| Desktop `floatingCenter` | `flutter_latest/ptilo/desktop/detail-center.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_floatingCenter_1920x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare_r244bf/desktop_floatingCenter_4panel.png` | `27.10` | **`33.6%`** |
| Desktop `fullFloating` | `flutter_latest/ptilo/desktop/detail-floatingRight.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/desktop_fullFloating_1920x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare_r244bf/desktop_fullFloating_4panel.png` | `48.92` | **`38.7%`** |
| Mobile `fullscreen` | `flutter_latest/ptilo/mobile/detail-comments.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/nsh/mobile_fullscreen_586x1208.png` | `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare_r244bf/mobile_fullscreen_4panel.png` | `21.92` | **`50.5%`** |

## 4. 视觉审查结论

- **移动端全屏 Predictive Back（`mobile_fullscreen_4panel.png`）**：已消除桌面侧栏切换条，工具栏（`缩放 100%` / `缩小` / `放大` / `旋转 0°` / 重置）自然换行无右缘裁切，`文件与原图信息` 键值表对齐清晰。
- **桌面 `dockedRight`（`desktop_dockedRight_4panel.png`）**：4 形态切换条、缩放/旋转工具栏、收藏按钮与元数据表格均正常渲染。
- **Match(<=12) 差异根因**：Flutter 基准为含真实画作缩略图、评论列表与导航栏的完整详情页；当前隔离 harness 为无画作 Reader 元数据占位态（`等待原图元数据`）。

## 5. 后续待办

1. 在 `venire-state-nshm` / `PtiloReaderHost.tsx` 直接消费已全绿的 `ImageDetailEvent::Reader*` 与 `ImageDetailView::reader_session` 切片，替换平行 TS 状态逻辑。
2. 补齐含真实画作的 Flutter Reader→Detail 同态基准后重采四联图，冲刺 `Match(<=12) >= 95%`。
3. 未修改共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`），未执行 `git commit`。
