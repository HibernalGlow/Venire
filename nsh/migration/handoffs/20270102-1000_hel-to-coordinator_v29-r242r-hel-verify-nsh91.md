---
id: 20270102-1000_hel-to-coordinator_v29-r242r-hel-verify-nsh91
from: hel
to: coordinator
task: NSH-91
type: handoff
status: open
created: 2027-01-02 10:00
marker: V29-R242R-HEL-VERIFY-NSH91
touches_shared_files: false
touches_vendor: false
git_commit: false
---

# NSH-91 只读架构盘点与分阶段整合退役清单（V29-R242R）

> **边界与磁盘声明**：本轮为严格只读架构盘点，**未修改**任何源码、`vendor/`、`flutter/`、任务卡或共享热点文件。本机 `/System/Volumes/Data` 可用空间实测 **`4.9Gi`**（`< 5Gi`，使用率 `99%`），严格遵守禁令**未执行 Cargo/nsh 构建或截图采样**，缺实机构建与四联图证据故**不标为 `VERIFIED`**。

## 1. 环境与工具链状态（只读实测）

| 检查项 | 实测结果 | 退出码 |
| --- | --- | --- |
| `df -h / /Users/glow` | `/System/Volumes/Data`：`460Gi` 总容量、`427Gi` 已用、**`4.9Gi` 可用**（`99%`） | `0` |
| `/Users/glow/.local/zeron-cli/zeron status` | `Mode: synced`；`Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` | `0` |
| Cargo / `nsh test` / `compare_parity.py` | 按 `<5Gi` 磁盘告警约束跳过（严禁构建与截图采样） | `SKIPPED` |

## 2. 任务卡元数据与依赖拓扑（实时核对 `backlog/tasks/`）

- **总控卡**：`NSH-91` — `[总控] Rossi 作为 Ptilo 唯一总聚合漫画站点整合（取代泳道并退役独立版）`
  - `ordinal`: `91000` | `milestone`: `m-2` | `priority`: `high` | `status`: `In Progress` | `dependencies`: `[]` | `AC`: `1/3`
  - 决策真源：`backlog/decisions/rossi-aggregator-site-in-ptilo-and-breeze-core-trim.md`

```
NSH-91 (In Progress, 1/3 AC, ordinal 91000)
 ├── NSH-92 (In Progress, 3/4 AC, ordinal 92000) — Breeze 内核裁剪 + venire-breeze-{ffi,native}
 │    ├── NSH-93 (In Progress, 4/4 AC*, ordinal 93000) — 统一图片详情漫画模式 + venire-breeze:// 零拷贝链路
 │    │    └── NSH-95 (In Progress, 3/6 AC, ordinal 95000) — Rossi 唯一聚合工作区 4 页 + NSH-115 插件首页
 │    │         └── NSH-96 (In Progress, 2/4 AC, ordinal 96000) — 聚合搜索 + 下载中心 + WebDAV/S3 云同步
 ├── NSH-94 (In Progress, 2/4 AC, ordinal 94000) — 硬门槛：操作绑定自定义 + 九宫格 + 滚轮翻页限速
 └── NSH-97 (To Do, 0/4 AC, ordinal 97000) — 退役验收（依赖 NSH-93..96 全部实机达标）
      └── 后置跟踪：NSH-98（OCR 翻译）、NSH-99（超分与上色）、NSH-100（视频页）
      └── 关联规范化：NSH-108（Rossi Dart 业务下沉 Rust Crux，排除 breeze-server 与 ObjectBox）
```

| 子任务 | `ordinal` | 状态 | 依赖 | AC 进度 | 关键阻塞 / 剩余项 |
| --- | --- | --- | --- | --- | --- |
| `NSH-92` | `92000` | `In Progress` | `NSH-91` | 3/4 | AC #1：`rquickjs_playground` 单测未全绿（历史记录含 localhost 回环拦截与元数据断言失败）；AC #2–#4 已完成 |
| `NSH-93` | `93000` | `In Progress` | `NSH-92` | 4/4 | 卡面 4 项 AC 已勾选（WEBTOON 319 话实测续读），待接入原库后重跑真实账号界面复核 |
| `NSH-94` | `94000` | `In Progress` | `NSH-91` | 2/4 | AC #1：`venire-reader` 单测受 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511`（Rust 2024 `gen` 保留字）阻塞；AC #4：缺实体触屏/鼠标滚轮手感与完整宿主设置页截图复测 |
| `NSH-95` | `95000` | `In Progress` | `NSH-92, NSH-93` | 3/6 | AC #3：全应用类型检查仍有 27 项错误；AC #5/#6：待隔离图形环境实测插件首页、侧栏收放与滚动位置保活；**另注 AC #2 已失效（见第 4 节 `App.tsx` 膨胀）** |
| `NSH-96` | `96000` | `In Progress` | `NSH-92, NSH-95` | 2/4 | AC #1：`RossiSearchPage` 类型检查与契约测试待收口；AC #4：真实账号 WebDAV/S3 互通与多插件并发聚合搜索实机验收待补 |
| `NSH-97` | `97000` | `To Do` | `NSH-93..96` | 0/4 | 原库存在找不到本地文件的旧下载记录（未删除）；须在 `NSH-93..96` 实机验收及原库/云同步兼容确认后方可退役 |

## 3. 现有站点入口、聚合边界与依赖盘点

### 3.1 NSH 侧已落地入口与组件
- **唯一工作区入口**：`nsh/workbench/src/rossiContract.ts`（`114` 行）定义 `ROSSI_WORKSPACE_ID = "rossi"`、`ROSSI_DEFAULT_TAB = "rossi:discover"`、`isHiddenLegacyBreezeWorkspace`（过滤 `breeze.*`）、`buildRossiSidebarDestinations`（桌面 3 组 7–8 项，含可选 `wulfperl`/`Skwir`）与 `buildRossiMobileDockTabs`（移动 5 格，支持 `includeWulfperl` 槽位替换）。
- **主入口壳**：`nsh/workbench/App.tsx`（**`711` 行**，已超 `AGENTS.md` `<= 600` 行上限）。
- **工作区与后端适配**：
  - `nsh/workbench/src/AppWorkspacePages.tsx`（`524` 行）。
  - `nsh/workbench/src/rossiBackend.ts`（**`993` 行**，距 `1000` 行上限仅余 7 行）。
- **UI 沉淀**：`nsh/packages/venire-ui/src/components/rossi/` 当前含 `BreezeSchemeRenderer.tsx`、`wnacg/`；`nsh/packages/venire-ui/src/i18n/dict_rossi.ts`；阅读器组件沉淀于 `nsh/packages/reader-kit/src/rossi/`（含 `RossiNativeReader.tsx`、`RossiNineGridPreviewOverlay.tsx`、`RossiRadialMenuOverlay.tsx`、`rossi_operation_binding.ts`、`rossi_wheel.ts` 等）。
- **原生扩展隔离边界（Rust-first, 双 crate 动态隔离）**：
  - `nsh/workbench/ext/venire-breeze-ffi/`（`Cargo.toml` 独立 `[workspace]`，`src/` 含 14 项 + `tests/`，2027-01-01/02 有活跃更新）：启用 `qjs-runtime,decode,db-core,breeze-sync`，导出 C-ABI。
  - `nsh/workbench/ext/venire-breeze-native/`：以 `dlopen(..., RTLD_LOCAL | RTLD_NOW)` 隔离 `quickjs-ng` 与 `quickjs-jit-sys` 符号。

### 3.2 聚合与数据边界（「合壳不分库」）
- **主库真源（2026-12-31 决策更新）**：`FREYA_HOME` 或默认 `~/.freya/projects/rossi/database/breeze_db.sqlite3`（兼容 `schema_v3.sql` v5）；旧 `breeze.sqlite` 不参与自动选择，不复制、不覆盖、不删除。
- **业务下沉边界**：漫画业务表、插件脚本、书架 `ComicLink`、设备版本向量、续读 `UnifiedComicHistory` 及 `breeze-sync`（WebDAV/S3）均保留在 Rust（`breeze-core` / `venire-breeze-ffi`）；`breeze-server` 远程模式与 `legacy-objectbox`（`breeze-lmdb`、`sevenz-rust`）默认排除。
- **操作绑定与九宫格硬门槛**：复用纯 Rust `wulfperl::operation_binding` + `operation_binding_core`；NSH TSX 仅负责绘制、九宫格热区预览与编辑交互。

### 3.3 残留旧 `breeze.*`、泳道与独立版入口（待清理清单）

| 层级 | 文件路径 / 位置 | 残留内容 | 清理阶段 |
| --- | --- | --- | --- |
| NSH 存根 | `nsh/workbench/src/App.tsx:28` | `INITIAL_WORKBENCH_STATE` 硬编码 `siteIds: ['pixiv', 'danbooru', 'breeze.copymanga', 'breeze.jmcomic']`、`aggregatedLayout: 'grouped_lanes'` 及 `splitLane` | 阶段 2 |
| NSH 类型/路由兼容 | `nsh/workbench/src/siteArchetype.ts:186,209` | 仍对 `breeze.*` 前缀返回 `"comic"`（过渡期兼容） | 阶段 4（确认无旧工作区 ID 后） |
| NSH 泳道引用 | `nsh/workbench/src/flutter_parity/venire_swimlane/{layout_and_zones.ts,interaction_and_dwell.ts}` | 1:1 泳道对等参考文件 | 阶段 4 |
| NSH 泳道字段 | `nsh/workbench/src/ptiloTimelineClient.ts:24,140`、`stateContracts/{inputs,outputs}.d.ts`、`flutter_parity/venire_shell_ui/layout_and_viewport.tsx:394-443` | `horizontalSwimlane` / `supportsHorizontalSwimlane` / `inSwimlane` | 阶段 4（需评估与 Ptilo 时间线子组布局解耦） |
| Flutter 独立壳 | `flutter/modules/module_rossi/` | 独立 Rossi 模块目录（仍存在于仓库） | 阶段 4（`NSH-97`） |
| Flutter Unified 依赖 | `flutter/apps/unified/pubspec.yaml:24` | 仍声明 `module_rossi: any` | 阶段 4（`NSH-97`） |
| Flutter 泳道包 | `flutter/packages/venire_swimlane/` | 独立泳道包目录（仍存在于仓库） | 阶段 4（`NSH-97`） |

## 4. 相对前序 `r237k` 盘点的新发现与风险（2027-01-02 实测）

1. **`App.tsx` 行数超标回归**：`nsh/workbench/App.tsx` 从 `r237k` 时的 `555` 行增长至 **`711` 行**，已超出 `AGENTS.md` `<= 600` 行约束（超 `111` 行）；`NSH-95` 卡面 AC #2 仍勾选为 `[x]`，需回正状态并拆分。
2. **`rossiBackend.ts` 逼近单文件上限**：`nsh/workbench/src/rossiBackend.ts` 已达 **`993` 行**（距 `1000` 行硬限仅 7 行），继续扩功能前应按领域（插件/发现/书架/同步）拆分为子模块。
3. **`rossiContract.test.ts` 测试运行器不兼容未修复**：`nsh/workbench/src/rossiContract.test.ts:1` 仍使用 `import { describe, expect, test } from "bun:test"`，在标准 `nsh test --target macos --offline` 下仍会报 `[UNRESOLVED_IMPORT]`。
4. **磁盘严重告急（`4.9Gi` 可用）**：`/System/Volumes/Data` 容量已达 `99%`，后续任何 Cargo/nsh 实机验证前必须先清理构建缓存或释放磁盘空间。
5. **搜索超时记录**：`grep_search` 扫描整个 `flutter/` 目录查找 `module_rossi` 在 25s 内超时（已通过 `flutter/apps/unified/pubspec.yaml:24` 与目录检查确认依赖仍存在）。

## 5. 分阶段整合与退役清单

### 阶段 1：解阻内核与硬门槛（磁盘释放 `>= 10Gi` 后执行）
- [ ] **磁盘与 IPC**：先释放 `/System/Volumes/Data` 可用空间至安全水位，恢复 Zeron IPC（`127.0.0.1:27654`）或启用 Paseo 终端。
- [ ] **`NSH-92`**：在非沙盒终端重跑 `rquickjs_playground` 全套单测并解决 localhost/元数据断言失败至 `0 failed`。
- [ ] **`NSH-94`**：修复 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 的 Rust 2024 `gen` 保留字错误，重跑 `venire-reader` 单测并补实体触屏/滚轮与设置页截图验收。

### 阶段 2：工作区收敛与代码卫生
- [ ] **`App.tsx` 瘦身**：将 `nsh/workbench/App.tsx`（`711` 行）抽离回 `<= 600` 行，并同步校正 `NSH-95` AC #2。
- [ ] **`rossiBackend.ts` 拆分**：在突破 `1000` 行前按领域拆分 `nsh/workbench/src/rossiBackend.ts`（`993` 行）。
- [ ] **清理旧存根与测试兼容**：清理 `nsh/workbench/src/App.tsx:28` 硬编码的 `breeze.copymanga` / `breeze.jmcomic` / `grouped_lanes` / `splitLane`；迁移 `nsh/workbench/src/rossiContract.test.ts` 的 `bun:test` 导入以兼容 `nsh test --target macos --offline`。

### 阶段 3：聚合业务与云同步实机验收
- [ ] **`NSH-95`**：清零全应用 27 项类型错误；在隔离图形环境实测插件首页（`NSH-115`）、侧栏收放、滚动位置与保活页面，产出现实桌面/移动端四联对照图（`Match(<=12px) >= 95%`）。
- [ ] **`NSH-96`**：完成 `RossiSearchPage` 类型检查与契约测试；完成真实账号 WebDAV/S3 云同步互通与多插件并发聚合搜索实机验收。
- [ ] **`NSH-93` 复核**：核对原库历史、书架与离线文件（含旧下载缺失文件记录）无数据丢失。

### 阶段 4：退役清理（`NSH-97`，须阶段 1–3 全部达标后执行）
- [ ] 移除 `flutter/apps/unified/pubspec.yaml:24` 中的 `module_rossi: any` 并退役 `flutter/modules/module_rossi/` 独立壳（含 FlClash GPL-3.0 导航源码退场核查）。
- [ ] 移除 `flutter/packages/venire_swimlane/` 与 `nsh/workbench/src/flutter_parity/venire_swimlane/`，并评估 `siteArchetype.ts:186,209` `breeze.*` 兼容分支与 `ptiloTimelineClient.ts` / `layout_and_viewport.tsx` 泳道字段退役。
- [ ] 保留 `vendor/rossi/rust/{breeze-core, rquickjs_playground, wulfperl, reader_engine, rosier_backend, operation_binding_core}` 上游跟踪；后置能力交由 `NSH-98`（OCR）、`NSH-99`（超分/上色）、`NSH-100`（视频页）独立推进。

## 6. 变更与产物路径

- **新增独立交接文件**：`nsh/migration/handoffs/20270102-1000_hel-to-coordinator_v29-r242r-hel-verify-nsh91.md`
- **源码 / `vendor/` / `flutter/` / 任务卡 / 共享热点改动**：`0`
- **截图 / 四联图产出**：无（本机可用磁盘 `4.9Gi < 5Gi`，严格禁止 Cargo/nsh 构建与截图采样）

`[V29-R242R-HEL-VERIFY-NSH91]`
