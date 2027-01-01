# Handoff: [V29-R240V-HEL-FEAT-NSH122] 桌面系统材质 · 全局与六区外观设置核验与截图报告

- **Task**: `NSH-122` (`backlog/tasks/nsh-122 - 桌面系统材质全局与六区外观设置.md`, ordinal `121000`, status `Done`)
- **Marker**: `[V29-R240V-HEL-FEAT-NSH122]`
- **From**: `hel` (Gemini)
- **To**: `coordinator`
- **Date**: 2027-01-01 (local glow-air)
- **Repo Branch**: `feat/nsh-ui-migration` (HEAD `928e0bd6`)
- **Submodule `vendor/ptilo`**: `venire` (`ac43ba8b3`, 2027-01-01 21:18:12 +0800)
- **Disk Check (`df -h`)**: `/System/Volumes/Data` 460Gi total, 408Gi used, **25Gi avail** (95% used)

## 1. 现状与架构核查

NSH-122 核心实现已在仓库中闭环，本轮未改动任何共享热点文件或既有源码：
- **Rust Core 纯 reducer**：`core/venire_state_core/src/domain/system_material.rs`
  - 6 区枚举：`Zone::{Window, Sidebar, Content, Canvas, Inspector, Overlay}`
  - 3 种模式：`Mode::{Follow, Independent, Opaque}`
  - 5 种预设：`Preset::{Classic, Native, Clear, Immersive, Custom}`
  - 明暗独立 profile（带单调递增 `revision`），旧侧栏偏好（`appearance.sidebarMaterial` / `appearance.sidebarMaterialOpacity`）兼容且不污染其余分区
- **UI 层与桥接（复用 `nsh-m3 0.3.3`）**：
  - `nsh/packages/venire-ui/src/components/chrome/system_material.ts`
  - `nsh/workbench/src/systemMaterial.ts`（即时预览 + 120ms 合并写入 + `flush()` + `selectedZone`/`editingBrightness` 会话保留）
  - `nsh/workbench/src/sidebarMaterial.ts`
  - `nsh/workbench/src/DesktopMaterialGround.tsx`
  - `nsh/workbench/pages/SystemMaterialSettings.tsx`（已接入 `PtiloSettingsPage.tsx:464`）
- **注意**：`nsh/workbench/App.tsx` 当前为 **711 行**（既有状态，本轮未触碰）。

## 2. 本轮自主验证与实测结果

由于 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，按 `paseo-cli` 规范新建独立 Paseo 会话 **`V29-R240V NSH-122 System Material Parity`**（终端 `nsh122-verify`）完成无沙箱验证：

### 2.1 Rust Core 单元测试
- **命令**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib system_material -- --nocapture`
- **退出码**：`0`
- **结果**：**4 passed; 0 failed; 0 ignored; 201 filtered out**（0.00s）
  - `domain::system_material::tests::defaults_and_legacy_are_distinct ... ok`
  - `domain::system_material::tests::quick_switch_only_enables_sidebar_and_preserves_tint ... ok`
  - `domain::system_material::tests::custom_survives_presets_and_master_switch ... ok`
  - `domain::system_material::tests::follow_and_independent_and_opaque ... ok`

### 2.2 独立截图 Harness 与 NSH 测试
隔离输出目录：`nsh/migration/screenshots/r240v_nsh122_system_material/`（不覆盖并行产物）
- **外观设置页采样命令**：`cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r240v_nsh122_system_material && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsAppearanceParity.test.tsx`
  - **退出码**：`0`（`1 passed, 0 failed`, 5.5s）
  - **原图**：
    - `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/settings_appearance_dark_desktop.png` (91,893 B)
    - `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/settings_appearance_dark_mobile.png` (52,442 B)
    - `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/settings_appearance_light_desktop.png` (93,483 B)
- **六区系统材质组件采样命令**：`.../nsh test --target macos --offline SystemMaterialShowcase.test.tsx`
  - **退出码**：`0`（`1 passed, 0 failed`, 2.3s）
  - **原图**：`nsh/migration/screenshots/r240v_nsh122_system_material/nsh/system_material_6zone_dark.png` (198,761 B, 1920×1210)
  - **渲染核验**：实图目视确认全部 6 区（窗口与顶栏 15%、导航侧栏 15%、主内容区 35%、详情页与媒体画布 60%、详情信息栏 25%、浮层与弹窗 75%）、浅色/深色切换、总开关、5 预设（经典/原生/通透/沉浸/自定义）、全局与独立滑块、3 模式（跟随全局/独立设置/保持不透明）及「全部跟随全局」全部正常绘制且文案清晰。

### 2.3 四联对照图与 MAE / Match(<=12) 实测
基准：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/settings-appearance.png`（2026-12-27，早于 `vendor/ptilo` `ac43ba8b3`）
工具：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（退出码 `0`）

| 对照项 | 四联图路径 | MAE | Match(<=12) | 结论 |
|---|---|---:|---:|---|
| Dark Desktop (1920×1210 vs FL 1920×1209) | `nsh/migration/screenshots/r240v_nsh122_system_material/compare/nsh122_appearance_dark_desktop_4panel.png` | **22.40** | **44.5%** | 未达 >=95%，详见下方差异 |
| Dark Mobile (586×1210 vs FL 585×1209) | `nsh/migration/screenshots/r240v_nsh122_system_material/compare/nsh122_appearance_dark_mobile_4panel.png` | **35.28** | **31.3%** | 未达 >=95%，详见下方差异 |
| Light Desktop vs Dark FL ref | `nsh/migration/screenshots/r240v_nsh122_system_material/compare/nsh122_appearance_light_desktop_ref_4panel.png` | **24.57** | **44.1%** | 仅作浅色参考（无同主题 FL 基准） |

## 3. 逐项差异与诚实阻塞说明（禁止伪标 VERIFIED）

1. **`PtiloSettingsPage` 主体滚动区黑屏问题（需后续修复）**：
   - 在 `SettingsAppearanceDebug.test.tsx` 中实测无障碍树包含 **47 个文本节点**（`界面语言`、`详情布局与工具区`、`动效等级`、`桌面窗口标题栏` 等均已挂载），但截图显示**仅顶栏标题与模式按钮正常绘制，`<SiteScroll class="flex-1">` 以下的主体区域以及左侧栏第 3 个图标以下均呈现纯黑**，直接导致 Desktop Match 仅 44.5%、Mobile Match 仅 31.3%。
   - 对比 2026-12-30 的 `group_settings_shell_real/nsh/settings_shell_dark.png`，当时左侧 20 项分类与右侧双列 Bento 舞台均正常显示，推测与后续引入 `SiteScroll`（`class="flex-1"` 未带显式 `style={{ flex: 1 }}`）在无 Tailwind 宿主/独立 harness 下的高度布局有关。
2. **shim 视觉保真限制**：
   - `r240v_nsh122_system_material/nsh-m3.shim.tsx` 为零原生依赖替代件，其 `Button` 未区分 `tonal`/`outlined` 选中态、`Slider` 未绘制已填充进度条（仅渲染轨道），真实 `nsh-m3@0.3.3` 在主工作台中可正常区分。
3. **基准新鲜度**：
   - `flutter_latest/ptilo/{desktop,mobile}/settings-appearance.png` 时间戳为 `2026-12-27`，无 `SystemMaterialSettings` 对应原生 Flutter 基准（NSH-122 为桌面系统材质新增能力）及 Light 主题 FL 基准。
4. **未标 `VERIFIED` 原因**：因整页 `PtiloSettingsPage` 截图主体黑屏且 MAE/Match 未达 >=95%，真机 AppKit/GPUI 单层材质拖窗与重启回读亦未在用户桌面执行。

## 4. 新增文件清单
- `nsh/migration/screenshots/r240v_nsh122_system_material/nsh.json`
- `nsh/migration/screenshots/r240v_nsh122_system_material/App.tsx`
- `nsh/migration/screenshots/r240v_nsh122_system_material/venire-state-nshm.mock.ts`
- `nsh/migration/screenshots/r240v_nsh122_system_material/venire-reader.mock.tsx`
- `nsh/migration/screenshots/r240v_nsh122_system_material/SettingsAppearanceDark.tsx`
- `nsh/migration/screenshots/r240v_nsh122_system_material/SettingsAppearanceLight.tsx`
- `nsh/migration/screenshots/r240v_nsh122_system_material/SettingsAppearanceParity.test.tsx`
- `nsh/migration/screenshots/r240v_nsh122_system_material/SystemMaterialDarkShowcase.tsx`
- `nsh/migration/screenshots/r240v_nsh122_system_material/SystemMaterialShowcase.test.tsx`
- `nsh/migration/screenshots/r240v_nsh122_system_material/nsh/*.png`（4 张实采图）
- `nsh/migration/screenshots/r240v_nsh122_system_material/compare/*.png`（3 张四联图）
- `nsh/migration/handoffs/20270101-1345_hel-to-coordinator_v29-r240v-nsh122-system-material-verify.md`
