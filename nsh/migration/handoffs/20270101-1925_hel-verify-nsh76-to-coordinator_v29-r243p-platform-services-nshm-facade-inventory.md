---
id: 20270101-1925_hel-verify-nsh76-to-coordinator_v29-r243p-platform-services-nshm-facade-inventory
from: hel-verify-nsh76
to: coordinator
task: NSH-76 (title maps to NSH-75 平台原生服务补齐 + NSH-84/state/freya nshm Facade 契约对齐)
type: handoff
status: open
created: 2027-01-01 19:25
unique_tag: V29-R243P-HEL-VERIFY-NSH76
---

# NSH-76 只读静态盘点：平台原生服务补齐与 nshm Facade 契约对齐

- **任务唯一标记**: `[V29-R243P-HEL-VERIFY-NSH76]`
- **盘点模式**: 只读静态盘点（零业务代码修改、零共享热点文件改动、零 Cargo/nsh 构建、零截图采样）
- **生成时间**: `2027-01-01`
- **工作目录**: `/Users/glow/Base/Code/Freya/Venire`
- **状态结论**: **非 `VERIFIED`**（`STATIC_AUDIT_ONLY / BLOCKED_ON_DISK_AND_NO_BUILD_POLICY`）

## 1. 环境与磁盘门禁实测

| 检查项 | 命令 / 结果 | 退出码 | 说明 |
| :--- | :--- | :--- | :--- |
| 磁盘可用空间 | `df -h / /Users/glow/Base/Code/Freya/Venire` → `/` 与 `/System/Volumes/Data` 可用 **`5.8Gi`**（`427Gi / 460Gi`，容量 `99%`） | `0` | 严格遵守本轮禁令：未执行任何 `cargo`、`nsh test`、`compare_parity.py` 或截图采样 |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` → `Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654` | `0` | 仅只读状态检查 |
| 安全边界 | 未触碰用户原生 Telegram 对话、远程浏览器或 Quill 会话；未改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/nsh.json`、`App.tsx`、`vendor/` | — | 仅追加本独立交接文件 |

## 2. Backlog 卡号碰撞与范围校准（重要）

检索 `backlog/tasks/` 与 `backlog/` 全文发现 **显著卡号/标题错位**：

| 维度 | 磁盘实际卡片 | 关键状态 |
| :--- | :--- | :--- |
| **NSH-76（撞号卡 A）** | `backlog/tasks/nsh-76 - 视觉对照修复-我的页登录态未透传、双未登录标签重复与引导卡冗余.md` | `To Do`，`ordinal: 76000`（我的页登录态，非平台服务） |
| **NSH-76（撞号卡 B）** | `backlog/tasks/nsh-76 - 修复站点切换联动-侧边栏导航结构与各侧栏对应界面随站点切换同步更新.md` | `To Do`，无 `ordinal`（见 `20270101-1735_hel-r242g-to-coordinator_nsh76-verify.md`） |
| **平台原生服务补齐（实际归属）** | `backlog/tasks/nsh-75 - 非-UI-平台原生服务补齐-相册保存-后台下载-SOCKS5-代理与设备信息.md` | `To Do`，依赖 `NSH-42`, `NSH-48`, `NSH-60`（见 `20270101-1720_helium-to-coordinator_v29-r242a-hel-feat-nsh75.md`） |
| **`nshm` Reader Facade（实际归属）** | `backlog/tasks/nsh-84 - nsh-gpu-阅读视口渲染器与-nshm-Reader-Facade.md` | `In Progress`，`ordinal: 84000`，依赖 `NSH-82`, `NSH-83`，AC `0/6`（见 `20270101-1923_hel-verify-nsh84-to-coordinator_v29-r243q-nsh-gpu-reader-facade-inventory.md`） |

**建议 `coordinator` 立即消歧**：拆分/重编 `NSH-76` 两张重号卡，并在派发「平台原生服务补齐」任务时引用 `NSH-75`、「Reader Facade」引用 `NSH-84`。

## 3. OpenSpec 最新契约核对（`backlog/docs/specs/`）

- `backlog/docs/specs/backend-contracts.md`（`doc-1`）：
  - Rust 优先路由；**Rust 能力失败后严禁静默回退/重放写入到旧桥接**。
  - 站点适配器启动期集中注册，页面经统一后端契约访问。
- `backlog/docs/specs/module-integration.md`（`doc-5`）：
  - 严格四层隔离（`apps → packages → modules → core/vendor`），禁止模块间横向 import。
  - 能力统一注册、懒初始化并隔离异常。

## 4. Flutter 原版插件与 NSH / Rust Core 现状逐项盘点

### 4.1 关键源码行数（`wc -l` 实测）

| 文件 | 行数 | 说明 |
| :--- | ---: | :--- |
| `core/venire_state_core/src/domain/platform_services.rs` | `998` | 纯 Rust Crux 兼容领域切片（零 NSH/Flutter/FRB/UI 依赖） |
| `nsh/workbench/ext/venire-freya-nshm/src/platform_services.rs` | `828` | `FreyaPlatformFacade`（6 个导出方法，**未复用 `venire_state_core`**） |
| `nsh/workbench/ext/venire-freya-nshm/src/lib.rs` | `703` | 注册 `FreyaStorageFacade`、`FreyaDownloadFacade`、`FreyaModelFacade`、`FreyaPlatformFacade` |
| `nsh/workbench/ext/venire-state-nshm/src/lib.rs` | `500` | `StateFacade`（直接依赖 `venire_state_core` 与 `nsh-core = "0.12.0"`） |
| `nsh/workbench/ext/venire-state-nshm/src/contracts.rs` | `80` | `DispatchResult` / `SubscribeResult` / `ExecuteResult` / `StateCommand` / `DeltaResult` |

### 4.2 Flutter 插件盘点（`vendor/ptilo/flutter/pubspec.yaml` + 既有 `r238g` 盘点对齐）

- `vendor/ptilo/flutter/pubspec.yaml` 直接声明的标准模块替代项：`file_selector: ^1.1.0`、`url_launcher: ^6.3.0`、`package_info_plus: ^10.2.2`、`shared_preferences: ^2.5.0`、`slang: ^4.6.0`（可走 NSH 标准模块）。
- `vendor/ptilo/flutter/pubspec.yaml` **未直接声明** `gal`、`flutter_foreground_task`、`flutter_socks_proxy`、`battery_plus`、`device_info_plus`、`connectivity_plus`、`window_manager`、`tray_manager`（相关引用主要在 `vendor/rossi/lib/`，承接 `20261231-1010_helium-to-coordinator_v29-r238g-hel-nsh75-inventory.md` 的 18 个文件清单）。

### 4.3 `nshm` Facade 契约对齐与架构缺口矩阵

| 编号 | 严重度 | 发现与源码依据 | 对齐 / 下沉要求 |
| :--- | :--- | :--- | :--- |
| **F-1** | **P0** | **`venire-freya-nshm` 未注册到工作台清单**：`nsh/workbench/nsh.json` 仅注册 9 个扩展（`venire-reader`、`venire-ptilo-native`、`venire-wulfperl-native`、`venire-breeze-native`、`venire-skwir-native`、`venire-quill-native`、`venire-novel-nshm`、`venire-bubbles-nshm`、`venire-state-nshm`），**不含 `venire-freya-nshm`**；`rg` 在 `nsh/workbench/src`、`pages`、`nsh.json`、`nsh.lock` 命中为 **0**。 | 由 `coordinator` 决策是否写入 `nsh/workbench/nsh.json` 并生成 `.d.ts` 供 TSX 消费。 |
| **F-2** | **P0** | **核心逻辑重复实现（违背单一真相源）**：`nsh/workbench/ext/venire-freya-nshm/Cargo.toml` **未依赖 `venire_state_core`**。`venire-freya-nshm/src/platform_services.rs`（828 行）重复实现了 `PlatformKind`、`BackgroundPhase`/`Snapshot`/`Event`、`reduce_session`、`validate_proxy`、`evaluate_download_policy`，而非委托 `core/venire_state_core/src/domain/platform_services.rs`（998 行）。 | 让 `venire-freya-nshm` 依赖 `venire_state_core`，删除重复结构体与 reducer/validator，退化为纯薄 `nshm` 信封转换层。 |
| **F-3** | **P1** | **重复实现已导致路径净化行为漂移**：`core/venire_state_core/src/domain/platform_services.rs` 的 `resolve_gallery_save_plan()` 对 `app_name` 调用了 `sanitize_segment()`；而 `venire-freya-nshm/src/platform_services.rs` 的 `gallery_plan_save()` 在 macOS 分支直接拼接 `format!("Downloads/Freya/{app}")`，未净化 `..` 或非法字符。 | 收敛到 `venire_state_core::domain::platform_services::resolve_gallery_save_plan()`（并与 `freya_core::resolve_android_mediastore_relative_path` 单测对齐）。 |
| **F-4** | **P1** | **`platform_services` 未接入 Crux 主状态机**：`rg` 在 `core/venire_state_core/src/{lib.rs,app.rs,domain/mod.rs}` 仅命中 `domain/mod.rs:15: pub mod platform_services;`，尚未接入 `VenireEvent` / `VenireViewModel` / `EffectRouter`。 | 按需评估是否将 `BackgroundSessionSnapshot` 等需要跨组件观察的状态并入 `VenireViewModel` 或独立薄 Facade。 |
| **F-5** | **P1** | **真机平台原生执行层仍为 0%**：① S1 相册保存：桌面 `gallery_export_desktop` 已有原子 copy+rename，但 Android MediaStore `insert`/`openOutputStream` 与 macOS 可选 `PHPhotoLibrary` 为 **0%**；② S2 长时后台下载：Android Foreground Service（`dataSync`）+ 持久通知进度/取消为 **0%**；③ S3 SOCKS5 代理：`venire-breeze-native` 已有 `configure_network`，但与 `venire-freya-nshm` / `venire-ptilo-native` 未统一收敛；④ S4 设备/电池/网络：无宿主运行时采样器（`ConnectivityManager`/`BatteryManager`/`PowerManager`/macOS 无电池探测）。 | 按平台 feature / target 分拆独立真机切片实现，桌面无电池返回 `null`。 |
| **F-6** | **P2** | **跨扩展 `nshm` 契约对齐**：`venire-state-nshm` 已遵循 `nsh-core = "0.12.0"` + `venire_state_core` + `schema`（`contracts.rs`），是最佳参考范式；`venire-reader`（`NSH-84`）的 `nsh-84-reader-api.md` 仍停留在 `0.11.1` v1 契约，且 `ReaderCore` 尚未与 `rossi_reader_session.rs` 收敛（详情见 `20270101-1923` 交接文件）。 | 统一各 `nshm` 扩展对 `nsh-core = "0.12.0"`、信封格式与 `.d.ts` 生成契约文档。 |

## 5. 可派发任务清单（待磁盘恢复 `>10Gi` 与卡号消歧后）

1. **P0（Coordinator）**：消歧两张 `NSH-76` 重号卡，明确本盘点后续实施归属 `NSH-75`（平台原生服务）与 `NSH-84`（Reader Facade）。
2. **P0（契约收敛切片）**：将 `nsh/workbench/ext/venire-freya-nshm/Cargo.toml` 接入 `venire_state_core`，删除 `venire-freya-nshm/src/platform_services.rs` 中的重复定义并消除 F-3 macOS `app_name` 净化漂移；决定是否将 `venire-freya-nshm` 注册进 `nsh/workbench/nsh.json`。
3. **P1（S3 代理统一）**：收敛 `venire-freya-nshm`、`venire-ptilo-native` 与 `venire-breeze-native::configure_network` 的代理配置与脱敏诊断源，确保 `force_direct` 全局一致且不泄露账密。
4. **P1（S1/S2/S4 真机平台桥接）**：在 Android/macOS 分片补齐 MediaStore 真实写入、Foreground Service（`dataSync`）切后台保活、以及设备/电池/网络只读采样器（衔接 `NSH-48` 下载队列）。
5. **P2（宿主机单测闭环）**：磁盘可用空间恢复 `>10Gi` 后运行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::platform_services
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --offline --manifest-path nsh/workbench/ext/venire-freya-nshm/Cargo.toml
   ```

## 6. 未验证项与交付声明

- 受本机磁盘可用空间告警（`df -h` 实测 `5.8Gi`，容量 `99%`）及本轮只读静态盘点铁律约束：**未执行** Cargo / nsh 构建、单测、截图采样或 `compare_parity.py` 四联图生成。
- 本交接文件仅记录静态源码实测事实与可派发缺口，无任何伪造截图、`MAE`、`Match(<=12)` 或 `VERIFIED` 标记。

---

- **任务唯一标记**: `[V29-R243P-HEL-VERIFY-NSH76]`
- **源码变更**: 无（严格只读盘点）
- **新增交接文件**: `nsh/migration/handoffs/20270101-1925_hel-verify-nsh76-to-coordinator_v29-r243p-platform-services-nshm-facade-inventory.md`
- **截图/四联图文件**: 无（本轮严禁构建与截图采样）
