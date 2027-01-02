# V29-R242U-HEL-VERIFY-NSH36 — NSH-36 设计系统只读静态盘点与可派发任务清单

- **任务标记**：`V29-R242U-HEL-VERIFY-NSH36`
- **任务卡**：`backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`（`ordinal: 36000`，`dependencies: []`，原状态 `In Progress`）
- **日期**：`2027-01-01`
- **执行设备**：`glow-air`
- **模式与约束**：纯只读静态盘点（**未改任何业务源码/热点文件/任务卡，未执行 `git commit`**）；本机可用磁盘 `4.9Gi`（`< 5Gi`），按规定**禁止 Cargo/nsh 全量构建与大规模截图采样**。
- **状态结论**：**PARTIAL（只读静态盘点完成；无代码变更、无新构建与四联图采样，严禁标为 `VERIFIED`）**

## 1. 环境与版本基线实测

| 检查项 | 命令 / 源码依据 | 实测结果 |
| --- | --- | --- |
| 磁盘空间 | `df -h /`（exit `0`） | `/dev/disk3s1s1` 总 `460Gi`，已用 `13Gi`（快照卷），**可用 `4.9Gi`（`73%`）** |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status`（exit `0`） | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| Flutter 设计系统 HEAD | `git log -1 -- flutter/packages/venire_design_system` | `2026-12-27 22:17:18 +0800 de9ee5c9` (`fix(design-system): 修复 VenireInteractiveSurface 双层边框叠画并对齐热区`) |
| Flutter 形状包 HEAD | `git log -1 -- flutter/packages/venire_shapes` | `2026-12-09 11:28:55 +0800 a1903833` |
| NSH `expressive/` HEAD | `git log -1 -- nsh/packages/venire-ui/src/components/expressive` | `2027-01-02 06:47:24 +0800 e5078a4d` (`feat(shape-config): add pure Rust shape_config domain slice and TS core adapter`) |
| `nsh-m3` 锁定版本漂移 | `nsh/workbench/nsh.json` + `nsh/workbench/nsh.lock` | `nsh.json` 跟踪 `H2Sxxa/nsh-m3?rev=main`，`nsh.lock` 已解析为 **`0.4.3`**（commit `7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`），**不再是决策文档/任务卡中的 `0.3.3`** |
| `.nsh/types/nsh-m3.d.ts` | 静态解析（exit `0`） | `2106` 行 / `96700` bytes：`70` 个 const、`55` 个 type、`92` 个 interface、`35` 种 `MaterialShape` |

## 2. `nsh-m3` 能力盘点与 `0.3.3` → `0.4.3` 关键变化

相对 `backlog/decisions/nsh-m3-vanilla-design-system.md` 记录的 `0.3.3` 缺口，当前 `.nsh/types/nsh-m3.d.ts`（`0.4.3`）已原生提供以下能力：

| 能力项 | `nsh-m3.d.ts` 证据 | 对 NSH `expressive/` 的影响 |
| --- | --- | --- |
| 连续曲率超椭圆（squircle） | `L213`: `export type CornerCurve = "circular" \| "continuous";`<br>`L386–387`: `curve?: CornerCurve \| null;` | 可评估将 `VenireSuperellipse.tsx`（347L）与 `VenireSuperellipseButtons.tsx`（327L）逐步收敛至原生 `continuous` 圆角 |
| 原生三态复选框 `indeterminate` | `L763–764`: `indeterminate?: boolean;`（`CheckboxProps`） | `VenireTriCheckbox.tsx`（150L）可复核是否直接绑定原生 `indeterminate` 并仅保留 `none/include/exclude` 业务枚举 |
| Expressive 动效参数读取 | `L285–288`: `LayoutSpringConfig` (`stiffness`/`damping`)<br>`L2095`: `M3.motion(token: MotionToken)` | 已提供 6 个 token；但 Venire 要求临界阻尼零过冲（`ζ >= 1.0`），仍需保留 `expressive_motion.tsx` 与 Rust Core `motion_config.rs` |
| 通用控件矩阵（70 const） | `Avatar`, `Badge`, `BottomSheet`, `Button`, `ButtonGroup`, `Card`, `Carousel`, `Checkbox`, `Chip`, `Combobox`, `ContextMenu`, `DatePicker`, `Dialog`, `Divider`, `Fab`, `FabMenu`, `Icon`, `IconButton`, `List`, `LoadingIndicator`, `Menu`, `NavigationBar`, `NavigationRail`, `RefreshIndicator`, `SearchAppBar`, `SearchBar`, `SearchView`, `Select`, `Shape`, `SideSheet`, `Sidebar`, `Slider`, `SnackbarHost`, `SplitButton`, `Switch`, `Tabs`, `TextField`, `ThemeProvider`, `ThemeReveal`, `ThemeToggleButton`, `TimePicker`, `Toolbar`, `Tooltip` | 禁止手搓平行通用 M3 控件；`nsh-m3` 覆盖率持续保持优先复用 |
| 35 种 `MaterialShape` | `circle`, `square`, `slanted`, `arch`, `fan`, `arrow`, `semiCircle`, `oval`, `pill`, `triangle`, `diamond`, `clamShell`, `pentagon`, `gem`, `sunny`, `verySunny`, `cookie4/6/7/9/12Sided`, `ghostish`, `clover4Leaf`, `clover8Leaf`, `burst`, `softBurst`, `boom`, `softBoom`, `flower`, `puffy`, `puffyDiamond`, `pixelCircle`, `pixelTriangle`, `bun`, `heart` | 与 Flutter `venire_shapes` 35 种官方形状数量对齐 |

## 3. NSH `expressive/` 与根接入现状（只读脚本实测）

- **文件规模**：`nsh/packages/venire-ui/src/components/expressive/` 共 **`33`** 个文件，最大 **`621`** 行（`expressive_theme.tsx`），全部 `<= 1000` 行。
- **规范红线扫描**：`<svg` / `data:image/svg+xml` = **`0`**；`numberOfLines` = **`0`**；`#6B8E42` = **`0`**；`accessibilityLabel` = **`69`**；`reducedMotion` / `reduceMotion` / `isInstant` = **`39`**。
- **`nsh-m3` 复用统计**：**`22/33`** 文件直接导入 **`37`** 个独立 `nsh-m3` 符号（较 R38 的 `15/21` / `28` 符号新增 `CHEVRON_LEFT`/`CHEVRON_RIGHT`/`FULLSCREEN`/`FULLSCREEN_EXIT`/`INFO`/`ButtonGroupProps`/`LayoutSpringConfig`/`MotionToken`/`Button`）。
- **Rust Core 下沉进度**：`core/venire_state_core/src/domain/` 已落地 `motion_config.rs` 与 `shape_config.rs`；`expressive/` 已对应落地 `motion_core_adapter.ts`（277L）与 `shape_core_adapter.ts`（127L）。
- **根导出状态（已与旧卡不同步）**：`nsh/packages/venire-ui/src/index.ts` **已导出**全部 `components/expressive/*`（并对 `expressive_motion` 与 `VenireEnergyDecorators` 做无冲突别名导出），但 `NSH-36` 任务卡 AC #5 仍未勾选更新。
- **`nsh/workbench/App.tsx` 根挂载缺口（实测）**：
  - `App.tsx` 共 **`711` 行**（超出 AGENTS.md `<= 600` 行上限）。
  - `VenireExpressiveThemeProvider`：`3` 处匹配（`L14`, `L490`, `L707`）。
  - `VenireShapeScope`：`3` 处匹配（`L17`, `L497`, `L706`）。
  - **`VenireMotionScope`：`0` 处匹配**（全局四级动效与系统 `reduceMotion()` 作用域尚未在根部挂载）。

## 4. 对照 Flutter 原版的可派发任务清单

| 优先级 | 建议任务（可独立派发） | Flutter 源码依据 | NSH 现状 / 缺口 |
| --- | --- | --- | --- |
| **P0** | 锁定并对齐 `nsh-m3` 版本基线（`0.4.3` vs `0.3.3`）与 `nsh` 工具链（`0.12.0` vs `0.11.1`），解决 `ort-sys` 离线 `libonnxruntime` 链接阻塞 | `backlog/decisions/nsh-m3-vanilla-design-system.md` | `nsh.json` 仍指 `rev: "main"` 导致漂移到 `0.4.3`（需 `nsh 0.12.0`）；`nsh-latest` 仍为 `0.11.1` |
| **P0** | 在 `App.tsx` 根部挂载 `VenireMotionScope` 并拆分 `App.tsx` 降至 `<= 600` 行 | `flutter/packages/venire_design_system/lib/src/venire_motion_tier.dart` | `App.tsx` 当前 `711` 行，已挂 Theme/Shape，缺 `VenireMotionScope`（0 匹配） |
| **P1** | 收敛 `VenireSuperellipse*` 与 `VenireTriCheckbox` 到 `nsh-m3 0.4.3` 原生 `CornerCurve: "continuous"` / `Checkbox.indeterminate` | `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart` | 此前按 `0.3.3` 缺失手写；需在 `0.4.3` 锁版稳定后评估薄化 |
| **P1** | 高价值表现力控件补齐：评价/反应轮盘与星级条 | `src/ui/venire_reaction_wheel.dart`、`venire_reaction_wheel_models.dart`、`venire_reaction_wheel_rating_dock.dart`、`venire_rating_bar.dart` | `expressive/` 内暂无对应通用组件（需先核查 `components/reactions/` 与 `core/venire_state_core/src/domain/reactions_wheel.rs` 复用边界） |
| **P1** | 磁吸透镜/波纹与悬停 Chrome 适配 | `src/ui/venire_magnetic_lens.dart`、`venire_magnetic_wave.dart`、`venire_hover_chrome.dart` | `expressive/` 内未见对应模块 |
| **P1** | 变形/动态矢量图标桥接 | `src/icons/morphing_glyph.dart`、`animated_glyph_icon.dart` | `components/icons/` 已有静态 `VenireGlyph`，未见 morph 桥接 |
| **P2** | Energy Shader / 生物荧光与状态变形组件 | `src/energy/venire_energy_shader_bridge.dart`、`energy_biolum_icon.dart`、`energy_thinking_morph.dart`、`energy_voice_beacon.dart`、`energy_region_scan.dart` | `expressive/` 仅覆盖 `VenireEnergyDecorators*` 静态装饰与重叠徽标 |
| **P2** | 预测性返回与页面转场 | `src/navigation/venire_predictive_back.dart`、`venire_page_transitions.dart` | 未在 `expressive/` 落地，待页面壳层统一对接 |
| **P2** | 补采同尺寸/同主题/同内容 Flutter `ExpressiveShowcase` 基线并完成 4-Panel 对账 + 动效关键帧 filmstrip | `nsh/migration/screenshots/group_m3e_expressive/`（现有 5 张 `Dec 31 08:17–08:18` NSH 原图） | 因磁盘 `4.9Gi` 与 `nsh-m3 0.4.3`/`ort-sys` 阻塞，本轮未生成四联图（`MAE` / `Match(<=12)` = N/A） |

## 5. 既有截图文件（本轮未重采）

- `nsh/migration/screenshots/group_m3e_expressive/expressive_desktop_dark.png`（`358K`, `Dec 31 08:17`）
- `nsh/migration/screenshots/group_m3e_expressive/expressive_desktop_energy_dark.png`（`453K`, `Dec 31 08:17`）
- `nsh/migration/screenshots/group_m3e_expressive/expressive_desktop_light.png`（`351K`, `Dec 31 08:17`）
- `nsh/migration/screenshots/group_m3e_expressive/expressive_mobile_dark.png`（`308K`, `Dec 31 08:18`）
- `nsh/migration/screenshots/group_m3e_expressive/expressive_mobile_light.png`（`298K`, `Dec 31 08:18`）
