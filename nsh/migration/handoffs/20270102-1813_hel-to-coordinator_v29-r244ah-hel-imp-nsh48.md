---
id: 20270102-1813_hel-to-coordinator_v29-r244ah-hel-imp-nsh48
from: hel
to: coordinator
task: NSH-48
type: handoff
status: open
created: 2027-01-02 18:13
---

## 摘要

本轮完成了 `NSH-48`（下载、同步与 Freya 存储统一后端接入 NSH）的 6 个核心 Rust crate 与 `nsh/workbench/ext/venire-freya-nshm` 的离线单测验证（共 **70 passed; 0 failed**）、修复了 `venire-freya-nshm` 中的 2 处编译错误、核查了 TSX 侧零直写 FS/路径拼接，并产出了 `settings-download` 桌面四联对照图（`MAE=21.61`, `Match(<=12)=43.3%`）。因 `nsh/workbench/nsh.json` 尚未注册 `venire-freya-nshm`、`~/.nsh/bin/nsh` (0.12.0) 离线测试受 `ort-sys` 链接阻断、且 UI 像素一致度未达 `>=95%`，本轮结论如实标为 **PARTIAL / NOT_VERIFIED**。

## 实测与验收证据

- **TSX 直写 FS / 路径拼接审计**：
  - 在 `nsh/packages/venire-ui/src` 与 `nsh/workbench/src` 搜索 `node:fs|node:path|readFileSync|writeFileSync|mkdirSync|existsSync|join\(.*freya|process\.env\.HOME|~/\.freya`，结果 **0 匹配**。
  - 当前 `nsh/workbench` 与 `nsh/packages` 中对 `venire-freya-nshm` / `FreyaStorageFacade` / `FreyaDownloadFacade` / `FreyaModelFacade` 亦为 **0 引用**（待 `coordinator` 在 `nsh/workbench/nsh.json` 注册后接入）。
- **Rust 离线单测（在独立 Paseo 终端执行，`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）**：
  - `cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml`：**9 passed; 0 failed** (0.02s, `=== FREYA_NSHM_TEST:OK ===`)。
  - `cargo test --offline --manifest-path core/freya_core/Cargo.toml -q`：**10 passed; 0 failed** (lib 1 + integration 9, 0.15s)。
  - `cargo test --offline --manifest-path core/freya_download_core/Cargo.toml -q`：**10 passed; 0 failed** (0.03s)。
  - `cargo test --offline --manifest-path core/venire_model_runtime/Cargo.toml -q`：**5 passed; 0 failed** (0.02s, `=== CORE3:OK ===`)。
  - `cargo test --offline --manifest-path core/venire_sync_core/Cargo.toml -q`：**11 passed; 0 failed** (0.01s, `SYNC:OK`)。
  - `cargo test --offline --manifest-path core/venire_translation_core/Cargo.toml -q`：**16 passed; 0 failed** (0.18s, `TRANS:OK`)。
  - `cargo test --offline --manifest-path core/venire_source_core/Cargo.toml -q`：**9 passed; 0 failed** (4 + 5, 0.02s, `SOURCE:OK`, `=== CORE6_REST:DONE ===`)。
  - 合计：**70 passed; 0 failed**。
- **NSH TS/TSX 集成测试（阻塞定位）**：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh48FacadeIntegration.test.tsx Nsh48DownloadAdapter.test.ts Nsh48StorageContract.test.ts Nsh48StorageHelpers.test.ts Nsh48WireVerify.test.ts` → **失败**（版本不匹配）：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`。
  - `/Users/glow/.nsh/bin/nsh`（实测 `nsh 0.12.0 (7b4d3a7)`）同命令 → 编译通过全部 10 个 Rust crate，在链接 `nsh-app-nsh-m3-4aa20876-describe` 时失败（`ort-sys` 缺少 `libonnxruntime`：`pkg-config` / `ORT_LIB_PATH` 未配置且 `--offline` 禁止下载预编译库，`_OrtGetApiBase` 未定义符号）。
- **4-Panel Parity（桌面 `settings-download`）**：
  - 命令：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-download.png nsh/migration/screenshots/group_page_settings/nsh/settings_download_desktop.png nsh/migration/screenshots/nsh48_r244ah/settings_download_desktop_4panel.png "NSH-48 Download Settings Desktop (Flutter vs NSH)"`（退出码 `0`）。
  - 输出：`nsh/migration/screenshots/nsh48_r244ah/settings_download_desktop_4panel.png`（`7740×1265`）。
  - 实测：`MAE=21.61`, `Match(<=12)=43.3%`（**未达 `>=95%`**；NSH 下载设置卡片相对 Flutter 原版基线存在纵向/横向偏移）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮聚焦后端统一 Rust RPC 验证与阻塞定位）。
- **磁盘空间与环境状态**：
  - `df -h /Users/glow/Base/Code/Freya/Venire`：`/dev/disk3s5 460Gi 413Gi 19Gi 96%`（剩余 19Gi）。
  - Zeron CLI 状态：IPC 未监听 `127.0.0.1:27654`（`zeron mcp list` 提示 `Zeron isn't running here`），本轮全部验证在独立 Paseo 终端完成。

## 涉及改动文件

- `nsh/workbench/ext/venire-freya-nshm/src/lib.rs`（修复 `probe_storage_capabilities(&layout)`，原误传 `layout.root()`）
- `nsh/workbench/ext/venire-freya-nshm/src/platform_services.rs`（修复 `low_battery_threshold: u32` 后 clamp 至 `u8`，解决 `nsh_core::Arg` 未实现）
- `nsh/workbench/ext/venire-freya-nshm/Cargo.lock`（`git status -s` 显示为 `??` 未追踪；上述源码改动在 `git diff` 中相对 HEAD 无额外未提交差异）
- `nsh/migration/screenshots/nsh48_r244ah/settings_download_desktop_4panel.png`（新建四联图）
- `nsh/migration/handoffs/20270102-1813_hel-to-coordinator_v29-r244ah-hel-imp-nsh48.md`（本交接文件）

（未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/nsh.json`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 等共享热点文件。）

## 需要对方处理的事项 / 共享文件变更单

- [ ] **注册 `venire-freya-nshm`**：在共享文件 `nsh/workbench/nsh.json` 中注册 `ext/venire-freya-nshm`，并完成 `FreyaStorageFacade` / `FreyaDownloadFacade` / `FreyaModelFacade` 在工作台侧的 RPC 绑定。
- [ ] **统一 NSH CLI 与 `ort-sys` 离线链接配置**：将 `build/nsh/nsh-latest/bin/nsh` 从 `0.11.1` 对齐至 `0.12.0`，或在离线测试环境中配置 `ORT_LIB_PATH` / `libonnxruntime`，以解除 `nsh test --target macos --offline` 的 `ort-sys` 链接阻塞。
- [ ] **补齐 `venire_sync_core` / `venire_source_core` / `venire_translation_core` 的 `venire-freya-nshm` 门面**：目前 `venire-freya-nshm` 已覆盖 `freya_core`、`freya_download_core`、`venire_model_runtime` 与 `platform_services`，其余 3 个 core crate 已验证可离线单测通过，后续按依赖隔离拆分为独立门面子模块接入。
- [ ] **UI 像素对齐迭代**：`settings-download` 桌面版当前 `Match(<=12)=43.3%`，需继续对齐 Flutter 原版卡片边距与布局后再申请 `VERIFIED`。
