---
id: 20261231-0746_hel-to-coordinator_v29-r237k-nsh91-readonly-inventory
from: hel
to: coordinator
task: NSH-91
type: handoff
status: open
created: 2026-12-31 07:46
marker: V29-R237K-HEL-NSH-91
---

## 摘要

完成 `NSH-91`（`[总控] Rossi 作为 Ptilo 唯一总聚合漫画站点整合（取代泳道并退役独立版）`，`ordinal: 91000`，`milestone: m-2`，`priority: high`，`status: In Progress`，`dependencies: []`）的无冲突只读盘点与独立交接。严格遵守本波只读边界：**未修改任何源码、未动 `vendor/`、未修改任务卡与共享热点文件，缺真实测试与截图证据故不宣称 `VERIFIED`**。

## 1. 架构决策核对（`backlog/decisions/rossi-aggregator-site-in-ptilo-and-breeze-core-trim.md`）

| 决策项 | 已采纳结论（2026-12-30） | 关键约束 |
| --- | --- | --- |
| 1a 发现页模式 | 按源 / 按插件切换浏览 | 桌面二级可折叠源侧栏 + 主舞台插件横向 Tab；移动顶栏 Tab + 底部悬浮切源轻胶囊；「追更」保留为独立侧栏项；「插件管理与商店」彻底独立 |
| 唯一聚合入口 | 工作区切换器仅保留 `Rossi`（`id = "rossi"`） | 禁止把单个 `breeze.<pluginId>` 钉选为独立工作区 |
| 云同步 / Server | 保留 WebDAV / S3 云同步（`breeze-sync`） | 移除 `breeze-server` 远程服务端连接模式 |
| 旧 ObjectBox | 默认剔除 | `legacy-objectbox` feature 门控默认关闭，剔除 `breeze-lmdb` / `sevenz-rust` |
| 操作绑定 + 九宫格 | 退役独立版硬门槛 | 复用纯 Rust `wulfperl::operation_binding` + `operation_binding_core`；OCR、ONNX 超分/上色、`libmpv` 后置至 `NSH-97` |

- **数据隔离（「合壳不分库」）**：漫画业务表继续落在 `~/.freya/projects/rossi/breeze.sqlite`（兼容 `schema_v3.sql` v5），由 `breeze-core::db` 读写，不并入 `ptilo.db`。
- **导航拓扑**：桌面端 `VenireSidebar` 3 组 7–8 项（`rossi:discover` / `rossi:search` / `rossi:updates`；`rossi:bookshelf` / 可选 `wulfperl`；`rossi:plugins` / `downloads` / `settings`）；移动端 `VenireEnergyFloatingDock` 5 格（`发现` / `书架` / `搜索` / `追更` / `插件`）。
- **Cargo Feature 裁剪**：`nsh/workbench/ext/venire-breeze-ffi/`（独立 `[workspace]`，零 `nsh-core`）启用 `qjs-runtime,decode,db-core,breeze-sync`，导出 C-ABI；`nsh/workbench/ext/venire-breeze-native/` 以 `dlopen(..., RTLD_LOCAL | RTLD_NOW)` 隔离 `quickjs-ng` 与 `quickjs-jit-sys` 符号。

## 2. 现有 Rossi 与泳道入口盘点

### 2.1 NSH 侧已落地入口
- `nsh/workbench/App.tsx`：实测 **`555` 行**（符合 `AGENTS.md` `<= 600` 行目标），已通过 `./src/rossiContract`（第 67 行）接入唯一工作区路由与侧栏/底栏构造器。
- `nsh/workbench/src/rossiContract.ts`：实测 **`95` 行**，已实现 `ROSSI_WORKSPACE_ID = "rossi"`、`ROSSI_DEFAULT_TAB = "rossi:discover"`、`isHiddenLegacyBreezeWorkspace`（过滤 `breeze.*`）、`buildRossiSidebarDestinations` 与 `buildRossiMobileDockTabs`。
- `nsh/workbench/src/AppWorkspacePages.tsx`：实测 **`531` 行**。
- `nsh/workbench/src/freyaSharedStoreHelpers.ts:108,145-154`：已注册 `id: "rossi"` 与 `rossiCrimson: "#B3261E"`。
- `nsh/workbench/src/PtiloReaderHost.tsx` / `DesktopDetailSidebarHost.tsx` / `ptilo/readerLaunch.ts`：已接入 `rossiBackend`、`RossiNativeReader` 及 `ptilo-rossi-breeze-chapter-bar`。
- `nsh/workbench/ext/`（11 个扩展目录）：已包含 `venire-breeze-ffi`、`venire-breeze-native`、`venire-reader`、`venire-state-nshm`、`venire-wulfperl-ffi`、`venire-wulfperl-native`、`venire-skwir-native`、`venire-ptilo-native`、`venire-quill-native`、`venire-bubbles-nshm`、`venire-novel-nshm`。

### 2.2 残留旧 `breeze.*` / 泳道入口（待整合与退役清理）
- **`nsh/workbench/src/App.tsx:28`**：引导存根 `INITIAL_WORKBENCH_STATE` 仍保留 `siteIds: ['pixiv', 'danbooru', 'breeze.copymanga', 'breeze.jmcomic']`、`aggregatedLayout: 'grouped_lanes'` 及 `splitLane` 结构（与决策 1a/2 冲突，后续整合/退役时需同步清理）。
- **`nsh/workbench/src/siteArchetype.ts:182, 205`**：仍对 `breeze.*` 前缀返回 `"comic"`（过渡期兼容，退役前需确认无旧工作区依赖）。
- **`nsh/workbench/src/skwirOpenContract.ts:4`**：注释引用 `flutter/modules/module_rossi/lib/src/skwir_file_view.dart`。
- **`nsh/workbench/src/flutter_parity/venire_swimlane/`**：存在 `interaction_and_dwell.ts` 与 `layout_and_zones.ts` 两个泳道对等参考文件。
- **Flutter 侧待退役模块**：
  - `flutter/modules/module_rossi/`（`flutter/apps/unified/pubspec.yaml:24` 仍声明 `module_rossi: any`）。
  - `flutter/packages/venire_swimlane/`（独立泳道包）。

## 3. 子任务整合关键路径（`NSH-92`..`NSH-97`）

```
NSH-91 (In Progress, 1/3 AC)
 ├── NSH-92 (In Progress, 3/4 AC) — Rust 内核裁剪 + venire-breeze-nshm
 │    ├── NSH-93 (In Progress, 3/4 AC) — 漫画详情 + 零拷贝 venire-breeze://
 │    │    └── NSH-95 (To Do, 0/4 AC) — Rossi 唯一聚合工作区 4 页面
 │    │         └── NSH-96 (To Do, 0/4 AC) — 聚合搜索 + 下载中心 + WebDAV/S3 云同步
 ├── NSH-94 (In Progress, 2/4 AC) — 硬门槛：操作绑定 + 九宫格全栈移植
 └── NSH-97 (To Do, 0/4 AC) — 退役验收（依赖 NSH-93..96 全部实机达标）
```

| 任务 | `ordinal` | 状态 | AC 进度 | 关键阻塞 / 剩余项 |
| --- | --- | --- | --- | --- |
| `NSH-92` | `92000` | `In Progress` | 3/4 | AC #1：`rquickjs_playground` 单测存在失败（见 `r223` / `r237j` 记录：170 passed / 31 failed / 5 ignored，含 `127.0.0.1` 回环拦截与 HTTP 元数据断言） |
| `NSH-93` | `93000` | `In Progress` | 3/4 | AC #4：缺非沙盒联网真机/真实在线插件章节切页、续读回写与 Metal GPU 截图 |
| `NSH-94` | `94000` | `In Progress` | 2/4 | AC #1：`vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 触发 Rust 2024 `gen` 保留字编译错误；AC #4：待真机键鼠/触摸手势与全量设置页像素对齐 |
| `NSH-95` | `95000` | `To Do` | 0/4 | 待交付 `RossiDiscoverPage`、`RossiPluginsPage`、`RossiBookshelfPage`、`RossiUpdatesPage`、`BreezeSchemeRenderer` |
| `NSH-96` | `96000` | `To Do` | 0/4 | 待交付 `RossiSearchPage`、`PtiloSettingsPage` WebDAV/S3 分区、`SharedDownloadSiteRegistry` 章节下载桥接 |
| `NSH-97` | `97000` | `To Do` | 0/4 | 依赖上述任务全部达标后移除 `module_rossi` / `venire_swimlane` 并拆分 OCR / ONNX / `libmpv` 后置卡 |

## 4. 风险清单

1. **测试运行器导入不兼容（本轮实测新发现）**：`nsh/workbench/src/rossiContract.test.ts` 首行使用 `import { ... } from "bun:test"`，在标准 `nsh test --target macos --offline` 下报 `[UNRESOLVED_IMPORT]`（退出码 `1`），且已出现在 `nsh/workbench/src/.nsh/test/last-failed.json`。
2. **外部文件阻塞 `NSH-94` 硬门槛**：`vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` Rust 2024 `gen` 保留字错误阻塞 `venire-reader` 单测。
3. **遗留 `breeze.*` 与 `splitLane` 存根**：`nsh/workbench/src/App.tsx:28` 仍硬编码 `breeze.copymanga` / `breeze.jmcomic` 与 `splitLane`，易在后续整合或文档盘点中引发口径混淆。
4. **GPL-3.0 许可边界（ADR-0021）**：`vendor/rossi/lib/icons/` 与 `vendor/rossi/lib/widgets/navigation/` 含 FlClash GPL-3.0 源码，独立 Flutter 壳退役时须确保不进入主仓分发产物（参见 `NSH-97` 审计交接）。
5. **工具链沙箱边界**：当前沙箱 shell 无法访问 `cargo`（`/Users/glow/.cargo/bin/cargo` 未找到）与 `uv`（`/Users/glow/.local/bin/uv: Operation not permitted`），Zeron IPC `127.0.0.1:27654` 未监听。

## 5. 本轮实测命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/workbench/src/rossiContract.test.ts` | `1` | `[UNRESOLVED_IMPORT] Could not resolve 'bun:test' in nsh/workbench/src/rossiContract.test.ts`（`0 passed, 1 failed`, `63ms`） |
| `PATH="/Users/glow/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/workbench/App.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| `compare_parity.py` 四联图 / MAE / Match(<=12) | `N/A` | 本轮为 `NSH-91` 只读总控盘点，无独立 UI 页面与对应 Rossi Flutter 聚合页基线；未生成新截图，**不标为 `VERIFIED`** |

## 6. 总控验证与推进清单（Remaining Steps）

- [ ] **关键路径 1（解阻 `NSH-92`）**：在具备 `cargo` 的非沙盒终端用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 修复并重跑 `rquickjs_playground` 单测至 `0 failed`，核验 `cargo tree` 禁入项零命中。
- [ ] **关键路径 2（解阻 `NSH-94`）**：修复 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` `gen` 保留字错误后重跑 `venire-reader` 单测，并补真机手势/键鼠与设置页像素对齐。
- [ ] **关键路径 3（收口 `NSH-93`）**：非沙盒联网环境验证真实在线插件章节切页、续读回写 `breeze.sqlite` 与 Metal GPU 截图。
- [ ] **关键路径 4（修复测试兼容 & 推进 `NSH-95` / `NSH-96`）**：迁移或双轨适配 `rossiContract.test.ts`（消除 `nsh test` 下 `bun:test` 导入失败），清理 `nsh/workbench/src/App.tsx:28` 遗留 `breeze.*` / `splitLane` 存根，按顺序交付 `NSH-95` 四页面与 `NSH-96` 搜索/下载/WebDAV+S3 云同步。
- [ ] **关键路径 5（收口 `NSH-97` / `NSH-91`）**：待 `NSH-92..96` 全部达标且桌面（`1920x1209`）/移动端（`585x1209`）四联图 `Match(<=12px) >= 95%` 后，移除 `flutter/modules/module_rossi/` 与 `flutter/packages/venire_swimlane/`，拆分后置能力任务并更新账本。

## 涉及改动文件

- 仅新增独立交接文件：`nsh/migration/handoffs/20261231-0746_hel-to-coordinator_v29-r237k-nsh91-readonly-inventory.md`
- 源码 / `vendor/` / 任务卡 / 共享热点文件改动：**0**

`[V29-R237K-HEL-NSH-91]`
