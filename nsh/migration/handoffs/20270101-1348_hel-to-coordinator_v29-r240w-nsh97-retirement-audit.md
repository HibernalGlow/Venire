---
id: 20270101-1348_hel-to-coordinator_v29-r240w-nsh97-retirement-audit
from: hel
to: coordinator
task: NSH-97
type: handoff
status: open
created: 2027-01-01 13:48
marker: V29-R240W-HEL-FEAT-NSH97
---

## 摘要

完成 `NSH-97`（`[退役验收] 移除泳道与 Rossi 独立版入口及后置能力跟踪`，`ordinal: 97000`，`milestone: m-2`）的复核审计与实测验证。因前置依赖 `NSH-93`、`NSH-94`、`NSH-95`、`NSH-96` 全部仍为 `In Progress` 且未全部验收通过，同时 `NSH-97` 卡片 `2026-12-31 联调记录` 明确要求「保留独立版入口」，本轮严格**不执行** `module_rossi` / `venire_swimlane` 物理移除，不改动源码、任务卡或共享热点文件，维持 `To Do`，**不标为 `VERIFIED`**。

## 前置依赖与后置能力最新状态核对

| 任务 | 状态 | AC 进度 | 相对上轮（r237g）变化与未完成项 |
| --- | --- | --- | --- |
| `NSH-93` | `In Progress` | 4/4 勾选（记录仍标注未重跑真实账号界面） | 原库接入后以 FFI 核对历史和离线文件，真实账号 UI 待补验 |
| `NSH-94` | `In Progress` | 2/4（#2/#3 勾选） | 新增滚轮翻页限速回归；AC #1 仍受 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 阻塞说明保留，AC #4 待实体触屏与完整宿主新版本复测 |
| `NSH-95` | `In Progress` | 3/6（#1/#2/#4 勾选） | 由 `To Do` 推进至 `In Progress`；AC #3（全应用类型检查另有 27 项错误）、AC #5（插件首页）、AC #6（尺寸/侧栏收放保活）待图形环境验收 |
| `NSH-96` | `In Progress` | 2/4（#2/#3 勾选） | 由 `To Do` 推进至 `In Progress`；AC #1（`RossiSearchPage` 类型检查）、AC #4（真实 WebDAV/S3 与多插件并发聚合搜索）待补验 |
| `NSH-98` | `To Do` | 0/2 | 后置跟踪已拆卡：`Rossi 漫画页 OCR 与翻译` |
| `NSH-99` | `In Progress` | 0/2 | 后置跟踪已拆卡：`Rossi 阅读器超分和上色`（已完成 ONNX 与 macOS Core ML 管线离屏验证，待实机截图） |
| `NSH-100` | `To Do` | 0/2 | 后置跟踪已拆卡：`Rossi Reader 视频页`（依赖 `NSH-93`、`NSH-74`） |

## 退役入口与残留引用实测盘点

1. **待退役 Flutter 目录现状（仍保留，未删减）**
   - `flutter/modules/module_rossi/` 仍存在，且 `flutter/apps/unified/pubspec.yaml:24` 仍声明 `module_rossi: any`。
   - `flutter/packages/venire_swimlane/` 仍存在。
2. **NSH 侧残留引用（`rg` 排除 `target/` 与 `node_modules/`）**
   - `nsh/workbench/src/skwirOpenContract.ts:4`：注释引用 `flutter/modules/module_rossi/lib/src/skwir_file_view.dart`。
   - `nsh/workbench/src/flutter_parity/venire_swimlane/{interaction_and_dwell.ts, layout_and_zones.ts}`：泳道 1:1 对等参考脚本。
   - `nsh/packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx:3,184`：仅作设计说明，明确排除 `breeze-server` 远程模式。
3. **保留上游跟踪 Rust crate（均确认存在）**
   - `vendor/rossi/rust/{breeze-core, rquickjs_playground, wulfperl, reader_engine, rosier_backend, operation_binding_core}` 均完整保留；`breeze-server`、`lmdb_vl32`、`ocr_core` 目录亦仍在子模块内。
   - `vendor/rossi/rust/target -> /Volumes/BOX/rossi-target` 旧软链仍存在。
4. **`AGENTS.md` 行数告警**
   - `nsh/workbench/App.tsx` 实测 **`711` 行**（已超出 `AGENTS.md` `<= 600` 行上限，较上轮 `555` 行增长 `156` 行），建议协调者安排瘦身拆分。
5. **`rossiContract.ts` 与聚合入口**
   - 维持单一 `ROSSI_WORKSPACE_ID = "rossi"` 聚合工作区、`isHiddenLegacyBreezeWorkspace` 过滤 `breeze.*`、桌面 3 组 8 项侧栏、移动端 5 格 Dock（含 `includeWulfperl` 切换 `Skwir`）。

## 实测命令与退出码

- **磁盘空间与 `zeron status`**
  - 命令：`df -h / && /Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 结果：`/` 分区 `460Gi` 总量、可用 **`23Gi`**（36% 已用，未触发 `<1Gi` 磁盘告警）；`zeron` 为 `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **Rossi TS 契约/桥接/集成单元测试（`bun test`）**
  - 命令：`bun test src/rossiContract.test.ts src/rossiCruxBridge.test.ts src/rossiFeed.test.ts src/rossiIntegration.test.ts src/rossiReaderPreview.test.ts src/rossiTopBar.test.ts`（工作目录 `nsh/workbench`）
  - 退出码：`1`（**33 pass / 2 fail**，共 35 tests、277 expects，耗时 `3.67s`）
  - 全部通过（5 个文件）：`rossiContract.test.ts`（8/8）、`rossiCruxBridge.test.ts`（7/7）、`rossiIntegration.test.ts`（8/8）、`rossiReaderPreview.test.ts`（2/2）、`rossiTopBar.test.ts`（3/3）。
  - 失败项（均在 `src/rossiFeed.test.ts`）：
    1. `card and detail share a single in-flight request, without side effects or sticky failures`（line 124）：`releaseBreezeCard(book)` 后再次 `breezeCardInfo(book)`，`expect(calls).toBe(3)` 实收 `2`。
    2. `long feeds evict stale chapter payloads, retaining recent items and rejecting invalid replies`（line 154）：100 条循环后再次请求 `books[0]`，`expect(calls).toBe(102)` 实收 `101`。
- **`nsh test`（统一构建目标）**
  - 命令 1：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/workbench/App.test.tsx`
    - 退出码：`1`
    - 错误：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`（`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，而 `~/.nsh/bin/nsh` 为 `0.12.0 (7b4d3a7)`）。
  - 命令 2：`HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/workbench/App.test.tsx`
    - 阻塞状态：持续输出 `→ waiting for another nsh using .nsh/rust/.describe.lock`（并行 `nsh` 任务持锁），已主动终止，避免挂起。
- **截图 / 四联图（`compare_parity.py`）**
  - 未生成新截图或四联图：本卡为退役验收门禁盘点且前置任务未完成、无独立新建 UI 界面，且 `~/.nsh/bin/nsh` 当前被 `.nsh/rust/.describe.lock` 阻塞；按规则如实列出，**不标为 `VERIFIED`**。

## 后续阻塞与建议动作

1. **前置依赖收口**：等待 `NSH-93`、`NSH-94`、`NSH-95`、`NSH-96` 全部实机验收通过并解除「保留独立版入口」约束后，再执行 `module_rossi` 与 `venire_swimlane` 物理移除与 `pubspec.yaml` 清理。
2. **修复 `rossiFeed.test.ts` 两处缓存淘汰断言**：核查 `src/rossiBackend.ts` 中 `releaseBreezeCard` 与 LRU/淘汰上限改动，使 `bun test src/rossiFeed.test.ts` 恢复全绿。
3. **统一 `nsh` 版本引用**：将任务命令中的 `build/nsh/nsh-latest/bin/nsh`（`0.11.1`）更新或切换为 `~/.nsh/bin/nsh`（`0.12.0`），并在 `.nsh/rust/.describe.lock` 空闲时补跑 `App.test.tsx` 及 Rossi 相关 `.test.tsx`。
4. **控制 `App.tsx` 行数**：当前 `App.tsx` 为 `711` 行（超出 `<= 600` 行约定），需拆分回限额内。

`[V29-R240W-HEL-FEAT-NSH97]`
