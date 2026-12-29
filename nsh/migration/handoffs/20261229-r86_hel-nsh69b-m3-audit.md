---
id: 20261229-r86_hel-nsh69b-m3-audit
from: hel-r86-m3-audit
to: coordinator
task: NSH-69 / NSH-70
type: handoff
status: open
created: 2026-12-29 07:41
---

## 摘要

只读核查 `backlog/tasks/nsh-69 - nsh-m3-升级评估与落地-0.3.3-to-0.4.1-及组件映射增量同步.md` 与 `backlog/tasks/nsh-70 - 采纳-NSH-原生能力替代手搓层-缩放-吸顶-下拉刷新-拖放-DockArea-与-nsh-base.md` 及其决策/AST 映射文档、锁文件、`.d.ts` 与全仓 722 个 `.ts`/`.tsx` 源码文件。未修改任何源码、依赖锁、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、`vendor/` 或执行 `git commit`。

## 实测与验收证据

- **Zeron 连接状态**：`/Users/glow/.local/zeron-cli/zeron status` exit 0；`Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **行号与热点边界核对**：
  - `wc -l nsh/workbench/App.tsx` = **437 行**（符合 `<= 600` 行目标与 `<= 1000` 行硬上限）。
  - `git status --short -- nsh/workbench/nsh.json nsh/workbench/nsh.lock nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/` 无改动（干净）。
- **沙箱边界（待宿主复跑）**：
  - 访问 `/Users/glow/.nsh/nshms/nsh-m3/` 与 `/Users/glow/.nsh/bin/nsh --version` 返回 `Operation not permitted`（沙箱拦截宿主 `/Users/glow/.nsh`）。
  - 因此本轮**未执行** `nsh check --offline`、未读取 `~/.nsh/nshms/nsh-m3/0.3.3/src/lib.rs` 及未联网核实上游 `nsh-m3 0.4.1` 最新变更；待宿主复跑确认。
- **本仓锁定基线与类型证据**：
  - `nsh/workbench/nsh.json` 与 `nsh/workbench/nsh.lock` 锁定 `nsh-m3 0.3.3`（`checksum: sha256-372c79272ff9db1e4683e44ee1f1ad822f8407dceaa097cba11a4020a67d820c`），声明依赖 6 个 Material Symbols 子路径；`backlog/decisions/nsh-m3-vanilla-design-system.md` 记录运行时为 `nsh 0.11.1 (9b9260c)`。
  - `nsh/workbench/.nsh/types/nsh-m3.d.ts` 已核实 **66 个组件/模块运行时导出**（含 35 种 `MaterialShape`），而当前 `nsh/packages`、`nsh/workbench/{App.tsx,pages,src}`（共 722 个文件）仅从 `"nsh-m3"` 导入 **37 个值符号**（其中含 3 个仅类型别名）。
  - `nsh/workbench/src/.nsh/types/nsh/types.d.ts` 与 `base.d.ts` 已完整包含目标 NSH 0.11.1 原生 API 声明（见下表）。
- 4-Panel Parity：N/A（本轮为只读基线审计，未改 UI）。
- Motion Keyframe Filmstrip：N/A（本轮为只读基线审计）。

## 一、`nsh-m3 0.3.3` 基线差距汇总（对应 NSH-69）

### 1. 任务卡描述与 `0.3.3` 实际 `.d.ts` 的差异校正

`nsh-69` 描述中提到的部分能力**已在 `nsh-m3 0.3.3` 的 `.d.ts` 中存在，并非 `0.4.1` 才首次引入**：

| 能力 / 组件 | `nsh-m3 0.3.3` `.d.ts` 现状 | 当前全仓实际引用 | 核查结论 |
|---|---|---|---|
| `MaterialShape`（35 种形状） | **已存在**（`nsh-m3.d.ts:323` 共 35 项） | `Shape`、`MaterialShape` 已导入 | 基线已具备，缺口在 `RoundedSuperellipseBorder` 等价轮廓 |
| `FabMenu` / `FabMenuItem` | **已存在**（`nsh-m3.d.ts:1072, 1088`） | 0 处引用 | **无需等 0.4.1** 即可评估替换手搓包装 |
| `SideSheet` | **已存在**（`nsh-m3.d.ts:1522`） | 0 处引用 | **无需等 0.4.1** 即可评估替代侧栏弹层 |
| `Carousel` / `CarouselItem` | **已存在**（`nsh-m3.d.ts:720, 736`，含 4 种 `CarouselVariant`） | 0 处引用 | **无需等 0.4.1** 即可评估复用 |
| `SearchBar` / `SearchView` | **已存在**（`nsh-m3.d.ts:1420, 1444`） | 仅引用 `SearchBar`，`SearchView` 0 处 | `SearchAppBar` **不在 `0.3.3`**，属真正新增待核查项 |
| `RefreshIndicator` | **不存在**（`.d.ts` 无导出） | 0 处引用 | 属真正缺口；需等 `0.4.1` 核实或配合 `Scroll`/`List` 原生 `refreshIndicator` + `pullValue` |
| 其他未复用 `0.3.3` 组件 | `AppBar`、`ContainedLoadingIndicator`、`Combobox`、`ContextMenu`、`DatePicker*`、`Drawer`、`ExtendedFab`、`Fab`、`NavigationBar*`、`NavigationRailSection`、`RadioButton`/`RadioGroup`、`Select`、`Sidebar*`、`Snackbar`/`SnackbarHost`、`SplitButton`、`Submenu`、`ThemeReveal`、`ThemeToggleButton`、`TimePicker*` | 0 处引用 | **0.3.3 本身仍有大量可复用但未接入的控件** |

### 2. 已记录的 `0.3.3` 与 Flutter 基线差距（源自决策文档与 AST 映射）

- **超椭圆轮廓**：Flutter `RoundedSuperellipseBorder` 与 `nsh-m3` 的 `ShapeToken`/`MaterialShape` 无 1:1 等价证据。
- **弹簧阻尼参数**：Venire 默认空间弹簧为临界阻尼（`k=380, m=1, c≈39`，无过冲），`nsh-m3` 默认 `DefaultSpatial` 阻尼比为 `0.8`（保留回弹），不能仅按 token 同名替换。
- **动态配色采集生命周期**：`ThemeProvider` / `M3.theme` 支持 `seed`/`scheme`/`contrast` 与 `Theme::from_system`，但宿主防重复采集、缺失回退及与 Flutter 配色算法一致性尚未验证。
- **减弱动效粒度**：`nsh-m3 0.3.3` 目前仅核实 `Shape` 内使用 `reduce_motion()`；Venire 的三档 `MotionTier`（rich/reduced/off）跨组件语义（shader、按压、插入、拖拽）仍需薄适配层统一收口。
- **Rust 扩展依赖边界**：TSX 侧已锁 `nsh-m3 0.3.3`，但 native extensions 主要依赖 `nsh-core`/`nsh-base`（`0.11.1`），是否让 extension 直接引入 `nsh-m3` 待协调者拍板。
- **缺口补充边界**：`nsh-ui` / `nsh-design` 仅作局部缺口补充且不得混用默认风格；明确排除仍依赖 `NSH 0.10.0` 的 `ely-nsh-ui`、`ely-nsh-industry`。

## 二、可采纳的 NSH 0.11.1 原生能力盘点（对应 NSH-70）

全仓 722 个 `.ts`/`.tsx` 文件实测扫描结果如下：

| 原生能力 | 类型声明位置（本仓实测） | 全仓真实调用 | 对应替代目标与现状 |
|---|---|---:|---|
| `Scroll` 原生缩放 + `zoomTo` | `types.d.ts:1817`（`zoomTo({ scale, x?, y?, animated? })`、`minimumZoomScale`、`maximumZoomScale`、`bouncesZoom`、`centerContent`） | **0** | 普通图片预览场景可替代 `photo_view` 思路；Rossi 阅读器专属手势/跨页/GPU 层保留在 `reader-kit` |
| `List.stickyHeaderIndices` + `stickyHeaderOffset` + `viewabilityConfig` | `types.d.ts:1312` | **0** | 设置页、库页等分组列表替代 `flutter_sticky_header` / `scrollview_observer` |
| `Scroll` / `List` 原生 `refreshing` + `onRefresh` + `pullValue` + `refreshIndicator` | `types.d.ts:1252, 1282, 1290, 1300, 1328` | **0** | 全仓命中的 `onRefresh`/`refreshing` 均为业务回调 props/按钮触发，**无一处绑定到 `<Scroll>` / `<List>` 原生属性** |
| 原生拖放 `dragValue` / `canDrop` / `onDragOver` / `onDrop` | `types.d.ts:1046, 1050, 1094, 1098` | **0** | 注：`ptilo_native_drag.tsx` 内的 `onDrop` 仅为自定义业务 prop（未绑定到宿主 `<View>` 原生拖放属性），需改为基于原生 `dragValue`/`canDrop`/`onDrop` 的薄排序层 |
| `DockArea` / `ResizablePanelGroup` | `base.d.ts:4305, 5153`（另含 `DockAreaLayout` 等） | **0** | 可评估承接基础分栏、标签组与停靠拖动；Rossi `plat` 的高级命令/撤销/快照语义保留在 Rust Core |
| `nsh/base` `ColorPicker` | `base.d.ts:3377` | **0** | 替换或避免手搓颜色选择器 |
| `nsh/base` `TextView`（Markdown） | `base.d.ts:5854` | **0** | 替换或避免手搓 Markdown 渲染包装 |
| `nsh/base` `Toast` / `ToastStack` | `base.d.ts:5931, 5949` | **0** | 与 `nsh-m3` `Snackbar`/`SnackbarHost` 分工明确后再统一收敛 |
| `nsh/base` 其他导入 | `base.d.ts` | **24 处**（24 个文件） | 证明 `nsh/base` 导入通路已畅通 |

## 三、迁移风险清单

1. **宿主验证阻断（高，当前环境）**：沙箱拦截 `/Users/glow/.nsh`，本轮无法读取 `~/.nsh/nshms/nsh-m3/0.3.3/src/lib.rs`、无法执行 `nsh check --offline`、也无法在本地直接验证 `0.4.1` crate diff。升级前必须在宿主环境完成 `0.3.3 → 0.4.1` 逐文件 `.d.ts` 与 Rust 源码 diff。
2. **同名误判与过度等待（中）**：`nsh-69` 将 `FabMenu`、`SideSheet`、`Carousel` 等与 `0.4.1` 并列，实际 `0.3.3` `.d.ts` 已包含；若不先行区分，容易阻塞本可在 `0.3.3` 完成的收敛工作。
3. **API 同名但行为不等价（高）**：
   - `nsh-m3` `DefaultSpatial`（`ζ=0.8`）与 Venire 临界阻尼（`ζ=1.0`）动效观感不同。
   - `RoundedSuperellipseBorder` 连续曲率轮廓在 `0.3.3` 无 1:1 等价物。
   - `nsh/base` `Toast`/`ToastStack` 与 `nsh-m3` `Snackbar`/`SnackbarHost` 并存时需防止双套提示队列。
4. **跨端语义与手势冲突（中）**：
   - `Scroll` 原生缩放/平移与 Rossi 阅读器专属翻页/跨页/GPU 合成层必须严格隔离（`reader-kit` 保留专用实现）。
   - `List.stickyHeaderIndices` 仅支持单列且非 `inverted` 列表（`types.d.ts:1311`），瀑布流/多列网格不能直接套用。
   - `DockArea` 若强行替代 `plat` 全部命令栈，容易破坏快照/撤销语义与 `core/venire_state_core`（Crux）单一状态真相红线。
5. **共享热点与并发碰撞（中）**：升级 `nsh-m3` 涉及 `nsh/workbench/nsh.json`、`nsh.lock` 与后续 `theme.json`/`venire-ui/src/index.ts` 同步，必须由 `coordinator` 统一合入，避免多组并发修改产生冲突。
6. **未接入验证风险（中）**：当前 `nsh-m3` 许多控件（`Sidebar`、`Tabs`、`NavigationBar`、`SideSheet`、`SnackbarHost`、`SearchView` 等）尚无真实页面接线证据，不得仅凭 `.d.ts` 存在而标为 `VERIFIED`。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r86_hel-nsh69b-m3-audit.md`（新增，本审计报告）

## 需要对方处理的事项 / 共享文件变更单

- [ ] **待宿主复跑（NSH-69 #1/#2）**：在未拦截 `/Users/glow/.nsh` 的宿主终端执行 `/Users/glow/.nsh/bin/nsh --version`、`ls -la /Users/glow/.nsh/nshms/nsh-m3/`、`nsh check --offline`，并拉取/比对 `nsh-m3 0.3.3` 与 `0.4.1` 的 `.d.ts` 与 `src/lib.rs` 真实差异（重点确认 `SearchAppBar`、`RefreshIndicator`、动态配色与 Breaking Changes）。
- [ ] **协调者分流（NSH-69 / NSH-70）**：先将 `0.3.3` 已具备的 `FabMenu`、`SideSheet`、`Carousel`、`SearchView`、`SnackbarHost` 与 NSH 0.11.1 原生 `Scroll` 缩放、`stickyHeaderIndices`、`refreshing`/`onRefresh`、`dragValue`/`onDrop` 分派给各组件组试点替换，不阻塞在 `0.4.1` 升级上。
- [ ] **待拍板决策**：确认 `RoundedSuperellipseBorder` 差异接受度、`DefaultSpatial` 阻尼比（0.8 vs 1.0）适配策略、`ToastStack` vs `SnackbarHost` 唯一收口、以及 `DockArea` 与 Rossi `plat` 的 Rust 命令/快照保留边界。
- [ ] **共享热点保护**：后续实际升级 `nsh-m3` 时由 `coordinator` 统一操作 `nsh/workbench/nsh.json`、`nsh/workbench/nsh.lock`、`backlog/decisions/nsh-m3-vanilla-design-system.md` 与 `nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md`。
