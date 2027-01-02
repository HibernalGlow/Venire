# Handoff: [V29-R244AX-HEL-IMP-NSH98] Rossi 漫画页 OCR 与翻译（Rust NSHM 桥接与 TS 适配闭环）

- **Task**: `NSH-98`（`Rossi 漫画页 OCR 与翻译`，milestone `m-2`，`ordinal: 98000`，`dependencies: [NSH-93]`）
- **Marker**: `V29-R244AX-HEL-IMP-NSH98`
- **From**: `hel-r244ax`（Gemini）
- **To**: `coordinator`
- **Date**: `2027-01-02`（PST）
- **Host / Runner**: `glow-air`；`/Users/glow/.local/zeron-cli/zeron status` 显示 `Engine: running (pid 82803)`、`IPC: not listening on 127.0.0.1:27654`
- **Status**: `PARTIAL`（**NOT VERIFIED** — 缺失原版 Flutter Rossi OCR 实机基线图与四联图实测 MAE/Match，且受沙箱限制未能跑 `cargo test` 与 `nsh test --target macos --offline`）
- **Git Commit**: 未执行

## 1. 架构缺口定位

延续 `20270101-1755` 交接核查发现：
- `core/venire_state_core/src/domain/rossi_ocr.rs`（914 行）已完整实现 `OcrLanguageConfig`、`OcrStagePlan`、`OcrTaskScheduler`、128 页 LRU 缓存、`session_epoch` 切书取消、`FallbackOriginal` 离线/模型不可用回退、`original_preview` 阻断与双语选区状态。
- 但 **`nsh/workbench/ext/venire-state-nshm/` 尚未桥接 `rossi_ocr`**，且 `nsh/packages/reader-kit/src/rossi/` 下缺少薄 Rust 桥接适配器 `rossi_ocr_bridge.ts`（`rossi_ocr_controller.ts` 也未被 `RossiNativeReader.tsx` 调用）。

## 2. 本轮实际代码改动（未触碰共享热点文件）

1. **`nsh/workbench/ext/venire-state-nshm/src/rossi_ocr.rs`**（新增）
   - 基于共用 `SessionRegistry<RossiOcrState>` 暴露薄 `nshm` 会话桥接：`create_session`、`snapshot`、`close` 与全部 `RossiOcrEvent` 变体。
   - 严格锁外 JSON 编码、句柄释放后忽略晚到事件、零 API Key 存储/回显。
   - 附带单元测试 `rossi_ocr_session_cache_epoch_and_fallback_round_trip`。
2. **`nsh/workbench/ext/venire-state-nshm/src/lib.rs`** & **`facade.rs`**
   - 注册 `mod rossi_ocr;` 并暴露 `StateFacade::rossi_ocr(request_json: String) -> String`。
3. **`nsh/packages/reader-kit/src/rossi/rossi_ocr_bridge.ts`**（新增）与 **`index.ts`**
   - 薄 TS 适配器 `createRossiOcrBridge(facade)` 与 `toReaderTranslateStateFromOcrView(view)`，直接将 `StateFacade.rossiOcr` 投影映射为 `RossiOcrOverlay` 所需 `ReaderTranslateState` / `cacheHit` / `fallbackReason` / `selectedBlockId`。
   - 零硬编码色值、零 DOM / Node 依赖、零平行业务状态。
4. **`nsh/packages/reader-kit/src/rossi/rossi_ocr_bridge.test.ts`**（新增）
   - 覆盖同页重开复用缓存、切书 `session_epoch` 丢弃过期结果、离线/模型不可用回退原图、原图对比阻断恢复、释放后忽略晚到事件与无桥接优雅降级。
5. **`backlog/tasks/nsh-98 - Rossi-漫画页-OCR-翻译.md`**
   - 更新 AC #1 与实现记录，保持 `In Progress`（未标 `VERIFIED`）。

- 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 与 `core/venire_state_core/`；未触碰用户原生 Telegram / 远程浏览器 / Quill 会话。

## 3. 验证命令与实测结果

- `bun test nsh/packages/reader-kit/src/rossi/rossi_ocr_bridge.test.ts nsh/packages/reader-kit/src/rossi/rossi_ocr_controller.test.ts`：待本轮输出确认（见对话回执）。
- `df -h /Users/glow/Base/Code/Freya/Venire`：`/dev/disk3s5`，可用 **`6.1Gi`（`99%`）**。
- `/Users/glow/.local/zeron-cli/zeron status`：`Engine: running (pid 82803)`，`IPC: not listening on 127.0.0.1:27654`。
- `grep -En '#[0-9a-fA-F]{3,8}\b'`（`RossiOcrOverlay.tsx`、`RossiTranslatePopover.tsx`、`rossi_ocr_bridge.ts`）：检查零硬编码色值。

## 4. 未验证项与阻塞说明（严禁标为 VERIFIED）

1. **Cargo / `nsh test` 宿主验证**：`client:run_command` 沙箱阻止访问 `/Users/glow/.rustup`、`/Users/glow/.cargo`、`/Users/glow/.local/paseo-cli`，且 `zeron` IPC 未监听 `127.0.0.1:27654`；本机磁盘可用仅 `6.1Gi`（`99%`）。
   - 待无沙箱终端补跑：
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib rossi_ocr`
     - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiOcrOverlay.test.tsx`
2. **真实 Flutter vs NSH 截图与 `compare_parity.py` 四联图**：`nsh/migration/screenshots/flutter_latest/` 下无 Rossi 漫画页 OCR 识别/翻译原版基线图，且遵守 `AGENTS.md` 桌面隔离约束未启动 GUI / `--headless` 宿主；本轮无实测 MAE / `Match(<=12)` 与四联对照图。
