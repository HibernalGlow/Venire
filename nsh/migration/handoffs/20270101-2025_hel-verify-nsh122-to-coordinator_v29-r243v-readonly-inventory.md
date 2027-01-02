# Handoff: [V29-R243V-HEL-VERIFY-NSH122] NSH-122 只读静态盘点

- **任务标记**: `[V29-R243V-HEL-VERIFY-NSH122]`
- **任务卡**: `NSH-122`（`backlog/tasks/nsh-122 - 桌面系统材质全局与六区外观设置.md`，`ordinal: 121000`，`status: Done`）
- **角色**: `hel`（Gemini）→ `coordinator`
- **日期**: 2027-01-01（`glow-air` 本地时间）
- **仓库基线**: `HEAD e707deb9`（`docs(handoffs): archive V29-R243Z git commit handoff report`）
- **盘点模式**: **严格只读静态盘点** — 未修改任何源码/共享热点文件，未执行 Cargo/nsh 构建，未执行截图采样。

## 1. 环境与磁盘门禁实测

- `df -h / /Users/glow`：
  - `/`：460Gi 总量，13Gi 已用，**4.5Gi 可用**（74%）
  - `/System/Volumes/Data`：460Gi 总量，427Gi 已用，**4.5Gi 可用**（**99%**，低于 5.8Gi 预警阈值）
- `/Users/glow/.local/zeron-cli/zeron status`：
  - `Engine: running (pid 69143)`
  - `IPC: not listening on 127.0.0.1:27654`
- **执行边界**：因磁盘可用仅 `4.5Gi（99%）`，本轮严格禁止 Cargo/nsh 构建与新截图采样；复用仓库既有静态源码、OpenSpec 与 `r240v_nsh122_system_material` 既有截图证据。

## 2. 对照基准（OpenSpec / Flutter 原版 / 既有截图）

### 2.1 OpenSpec 规范现状
- `backlog/docs/specs/`（共 13 篇）检索 `material` 仅命中 1 处：`venire-design-system-tactile-expressive.md:32`（关于禁用 Material Ripple 与悬停回弹）。
- **缺口**：六区桌面系统材质（`window` / `sidebar` / `content` / `canvas` / `inspector` / `overlay`）与明暗独立持久化策略尚无独立 OpenSpec 条目沉淀到 `backlog/docs/specs/`。

### 2.2 Flutter 原版源码依据
- `flutter/packages/venire_window_chrome/lib/src/venire_window_chrome_host.dart`：
  - 原版仅支持 **`sidebarMaterialEnabled` + `sidebarMaterialTint` + `brightness`** 单一侧栏材质（无六区粒度）。
  - 统一通过 `WidgetsBinding.instance.addPostFrameCallback` 合并并延后到帧尾再下发原生窗口，避免 `setState() called during build`。
  - 原生动态库：`modules/module_ptilo/build/native_assets/macos/libvenire_window_material.dylib`、`modules/module_rossi/build/native_assets/macos/libvenire_window_material.dylib`。
- 原版无 `SystemMaterialSettings` 六区面板对应的 Flutter 基准截图（属于 NSH 侧桌面系统材质扩展能力）。

### 2.3 既有截图与实测证据（来自 `r240v_nsh122_system_material`）
- 历史交接：`nsh/migration/handoffs/20270101-1345_hel-to-coordinator_v29-r240v-nsh122-system-material-verify.md`
- 既有原图与四联图：
  - `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/settings_appearance_dark_desktop.png`（91,893 B）
  - `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/settings_appearance_dark_mobile.png`（52,442 B）
  - `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/settings_appearance_light_desktop.png`（93,483 B）
  - `nsh/migration/screenshots/r240v_nsh122_system_material/compare/nsh122_appearance_dark_desktop_4panel.png`（MAE **22.40**，Match(<=12) **44.5%**）
  - `nsh/migration/screenshots/r240v_nsh122_system_material/compare/nsh122_appearance_dark_mobile_4panel.png`（MAE **35.28**，Match(<=12) **31.3%**）
  - `nsh/migration/screenshots/r240v_nsh122_system_material/compare/nsh122_appearance_light_desktop_ref_4panel.png`（MAE **24.57**，Match(<=12) **44.1%**）
- 基准时间戳：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/settings-appearance.png`（`2026-12-27`）。

## 3. NSH 现状与 Rust Core / nshm 下沉边界逐项盘点

| 层级 | 文件与源码依据 | 现状 | 架构边界评估 |
|---|---|---|---|
| **Rust Core（纯 reducer）** | `core/venire_state_core/src/domain/system_material.rs` | 完整实现 `Zone`（6 区）、`Mode`（3 种）、`Preset`（5 种）、`Profile`（单调递增 `revision`）、`Edit`（7 种操作）、旧侧栏偏好 `legacy_enabled`/`legacy_opacity` 迁移与隔离，含 4 项单元测试。 | **符合铁律**：纯 Rust、无 UI 依赖、不可变快照。 |
| **nshm 桥接层** | `nsh/workbench/ext/venire-state-nshm/src/facade.rs:10-16`、`src/facade_tests.rs:22-24` | `StateFacade::system_material(request_json: String) -> String` 薄转发到 `venire_state_core::domain::system_material::resolve`。 | **符合铁律**：无业务分支，仅 JSON 编解码。 |
| **venire-ui 上下文原语** | `nsh/packages/venire-ui/src/components/chrome/system_material.ts` | 导出 `MATERIAL_ZONES`、`MaterialZone`、`materialSurfaces()`、`SystemMaterial` context；实现 `splitDetail` / `splitHeader` / `paint` / `content` / `detail` 透明穿透逻辑。 | **符合铁律**：仅做绘制层透明度与穿透计算。 |
| **workbench 编排层** | `nsh/workbench/src/systemMaterial.ts` | 管理 `draft` 预览信号、120ms 节流合并写入 `flush()`、`editingBrightness` / `selectedZone` 跨路由保留；读写 `appearance.systemMaterialLight` / `appearance.systemMaterialDark`。 | **轻微越界风险**：TSX 侧自行维护了 `draft` 预览合并、定时器与 `pending` 写入队列（`lines 49-105`），且在 `resolve()` 中直接透传 JSON 字符串。 |
| **旧侧栏兼容** | `nsh/workbench/src/sidebarMaterial.ts` | 读取 `appearance.sidebarMaterial` 与 `appearance.sidebarMaterialOpacity`，限制 `[0, 100]` 并检查桌面宿主能力。 | **符合预期**：保留旧侧栏偏好。 |
| **融合标题栏底色层** | `nsh/workbench/src/DesktopMaterialGround.tsx` | 仅绘制 `window` 与 `content` 两块互不重叠矩形，均设置 `pointerEvents: "none"` 不拦截拖窗。 | **符合预期**。 |
| **设置页 UI** | `nsh/workbench/pages/SystemMaterialSettings.tsx` | 复用 `nsh-m3` 的 `Button` / `Divider` / `Slider` / `Switch`，覆盖明暗切换、总开关、5 预设、全局/分区滑块、6 区 Chip、3 模式与全部跟随。挂载在 `PtiloSettingsPage.tsx:467`。 | **符合 `nsh-m3` 复用**。 |
| **宿主接线** | `nsh/workbench/App.tsx`（**711 行**，超 `<=600` 约束） | `lines 178-186, 498-511, 584-613, 704-705` 接线 `MaterialPreferences`、`SystemMaterial`、`windowMaterialEnabled`、`sidebarMaterialEnabled` 与 `DesktopMaterialGround`。 | **热点超限**：`App.tsx` 为 711 行既有债（本轮只读未触碰）。 |
| **i18n 词条** | `nsh/packages/venire-ui/src/i18n/dict_settings.ts:7-32, 263-286` | 中英文 `settings.material_*` 完整覆盖。 | **齐备**。 |
| **业务页消费** | `nsh/workbench/pages/` 共 36 处 `SystemMaterial` 命中（覆盖 Ptilo 各页及 Rossi 7 页）。 | 已通过 `material.content(...)` 等统一消费。 | **覆盖广**。 |

## 4. 关键缺口与风险清单

1. **`PtiloSettingsPage` 主体滚动区 `SiteScroll` 黑屏（高优视觉阻塞）**：
   - `nsh/workbench/pages/PtiloSettingsPage.tsx:372, 465` 仍使用 `<SiteScroll class="flex-1" ...>` 且未显式携带 `style={{ flex: 1 }}`。
   - 既有 `r240v` 实测无障碍树包含 47 个文本节点，但视觉截图主体与左侧栏第 3 个图标以下全黑，直接导致 Dark Desktop Match 仅 **44.5%**、Mobile Match 仅 **31.3%**（未达 `>=95%`）。
2. **`nsh-122` 状态与证据门禁不一致**：
   - 任务卡 `backlog/tasks/nsh-122 - 桌面系统材质全局与六区外观设置.md` 已标 `Done`，但真机 AppKit/GPUI 单层材质拖窗与重启回读仍未在隔离桌面环境完成验证，且 `PtiloSettingsPage` 整页截图未达标。
3. **OpenSpec 文档滞后**：
   - 六区材质模型、明暗独立持久化与旧侧栏兼容契约未写入 `backlog/docs/specs/`。
4. **`App.tsx` 行数超限（既有债务）**：
   - 当前实测 **711 行**（要求 `<=600` 行）。
5. **TS 侧 `systemMaterial.ts` 局部编排残留**：
   - 120ms 节流合并与 `draft` 预览态目前在 TS 侧实现；虽属高频指针交互防抖，后续如强化纯 Crux 约束，可评估将预览快照计算收口至 Rust Core。
6. **基准新鲜度不足**：
   - 现有 `flutter_latest/ptilo/{desktop,mobile}/settings-appearance.png` 为 `2026-12-27`，且缺少浅色主题 Flutter 基准图。

## 5. 可派发任务清单（待磁盘清理后按序执行）

| 优先级 | 建议任务 | 目标文件/范围 | 验收依据 |
|---|---|---|---|
| **P0** | 修复 `PtiloSettingsPage` `SiteScroll` 高度布局黑屏（核查 `class="flex-1"` 与显式 `style={{ flex: 1 }}`）并重跑截图四联对照 | `nsh/workbench/pages/PtiloSettingsPage.tsx`（及 `MobileSiteChrome.tsx` 中 `SiteScroll` 实现） | Dark Desktop & Mobile 四联对照 Match(`<=12`) `>= 95%`，主体 20 项分类与双列 Bento 完整渲染 |
| **P1** | 补跑真机 AppKit/GPUI 单层材质拖窗、120ms 合并写入及重启回读验收 | 隔离桌面宿主（不重启用户日常应用） | `desktop-fused-window-drag` 与 8px 布局点拖窗正常，明暗 profile 重启后准确回读 |
| **P1** | 将 `NSH-122` 六区材质规格与旧侧栏兼容契约补录至 `backlog/docs/specs/` | 新增/更新 OpenSpec 文档（coordinator 协调） | 6 区、3 模式、5 预设、明暗独立 `revision` 与 `legacy_*` 行为有权威文档可查 |
| **P2** | 清理磁盘可用空间后，在统一 `CARGO_TARGET_DIR` 下补跑 `cargo test --lib system_material`、`venire-state-nshm` 单测及 `nsh test` | 待磁盘从 `4.5Gi (99%)` 恢复后执行 | 所有命令退出码 `0` |
| **P2** | 拆分 `nsh/workbench/App.tsx`（711 → `<=600` 行）时顺手将材质接线收口到独立 hook/host | `nsh/workbench/App.tsx`（共享热点，需 coordinator 排期） | `wc -l nsh/workbench/App.tsx <= 600` |

## 6. 变更与产物清单

- **新增交接文件**：`nsh/migration/handoffs/20270101-2025_hel-verify-nsh122-to-coordinator_v29-r243v-readonly-inventory.md`
- **未修改任何代码或共享热点文件**；**未执行任何构建或新截图采样**。
- **引用的既有截图文件**：
  - `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/settings_appearance_dark_desktop.png`
  - `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/settings_appearance_dark_mobile.png`
  - `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/settings_appearance_light_desktop.png`
  - `nsh/migration/screenshots/r240v_nsh122_system_material/compare/nsh122_appearance_dark_desktop_4panel.png`
  - `nsh/migration/screenshots/r240v_nsh122_system_material/compare/nsh122_appearance_dark_mobile_4panel.png`
  - `nsh/migration/screenshots/r240v_nsh122_system_material/compare/nsh122_appearance_light_desktop_ref_4panel.png`

---
标记：`[V29-R243V-HEL-VERIFY-NSH122]`
