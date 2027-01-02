---
id: 20270101-1825_group-b-to-coordinator_v29-r243b-hel-verify-nsh2-inventory
from: group-b
to: coordinator
task: NSH-2
round: V29-R243B-HEL-VERIFY-NSH2
type: handoff
status: open
created: 2027-01-01 18:25
marker: V29-R243B-HEL-VERIFY-NSH2
---

# [V29-R243B-HEL-VERIFY-NSH2] Group-B SidebarWorkspaceBubbles 真实基线复核与只读盘点

## 摘要

已完成 `NSH-2`（`[Group B] SidebarWorkspaceBubbles 真实基线复核与验收`）的只读证据盘点、现有四联图人工视觉复核、源码/行数核查与缺口归因。因本机可用磁盘仅 **`4.9Gi`（`<5Gi`）**，本轮严格禁止并跳过 Cargo/nsh 构建及截图采样，未修改任何代码或共享热点文件。**`NSH-2` 维持 `In Progress` / `AUDIT_PENDING`（不得标为 `VERIFIED`）**，核心阻塞为：`BubblesShowcase` 亮色截图深色回归（`Match=0.3%`）、`Isolated Dark` 差 `0.5%`（`94.5%`）、折叠态角标与 Flutter 基线不一致、2 组单测断言失败及工具链/离线依赖分裂。

## 1. 环境与磁盘快照

- **磁盘余量**：`df -h /Users/glow` → `/dev/disk3s5` 总容量 `460Gi`，已用 `427Gi`，可用 **`4.9Gi`（`99%`）**（`<5Gi`，按约束严禁 Cargo/nsh 构建与截图采样）。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **任务卡核对（`.agents/skills/flutter-to-nsh-migration/SKILL.md`）**：
  - ID：`NSH-2`
  - 完整卡名：`[Group B] SidebarWorkspaceBubbles 真实基线复核与验收`
  - `ordinal`: `2000` / `milestone`: `m-0` / `dependencies`: `[]` / `assignee`: `@group-b`
  - `status`: `In Progress`（`labels`: `group-b`, `audit-pending`）
  - AC 进度：`#1` ✅（已确认真实导入 Dart 基线与新鲜度）、`#2` `[ ]`（Dark 与 Light 4-Panel 尚未同时 `>=95%`）、`#3` ✅
  - 下游关联：`NSH-11`（`dependencies: [NSH-2]`，`VenireInteractiveSurface` 双层边框叠画已修复 `de9ee5c9` 并复核 `diff=[0,0,0]`）
  - Ledger 状态（`nsh/migration/ledger/ptilo_batch1_ledger.md`）：`AUDIT_PENDING`

## 2. 现有截图与四联图证据全量盘点

> 分辨率与字节数均为本轮 `python3` 只读解析 PNG 文件头实测；MAE / `Match(<=12)` 引用既有交接实测值，并已直接开图视觉复核 `r242u` 隔离暗/亮与 `nsh12_v29_r241i` 全组件暗/亮 4 张四联图。

### 2.1 `group_b_bubbles_real/compare/`（最新 R242U 四联对照）

| 场景 | 四联图路径 | 尺寸 / 大小 | MAE | Match(`<=12`) | 判定与视觉复核结论 |
| :--- | :--- | :---: | ---: | ---: | :--- |
| Floating Island Rail Dark | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_floating_island_rail_dark_4panel.png` | `2140×1496` / `151167B` | `1.12` | **`97.5%`** | ✅ 达标 |
| Sidebar Bottom Sage Dark | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_sidebar_bottom_sage_dark_4panel.png` | `2300×1496` / `240988B` | `2.54` | **`96.3%`** | ✅ 达标 |
| Ptilo Real Left Rail（无框） | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_ptilo_real_left_rail_4panel.png` | `620×1264` / `122074B` | `2.25` | **`95.6%`** | ✅ 达标（2026-12-27 曾为 `1.79 / 97.05%`） |
| Bubbles Isolated Light | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_sidebar_bubbles_isolated_light_4panel.png` | `2940×656` / `253762B` | `4.30` | **`95.5%`** | ✅ 达标；已开图确认选中边框 `diff=[0,0,0]`（`[159,161,166]`） |
| Bubbles Isolated Dark | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_sidebar_bubbles_isolated_dark_4panel.png` | `2940×656` / `257502B` | `4.32` | **`94.5%`** | ⚠️ 差 **`0.5%`**；已开图确认选中边框 `diff=[0,0,0]`（`[107,110,114]`），余差为 Skia vs CoreText CJK 基线偏移约 1–2px 与外框圆角 AA |
| Ptilo Real Left Rail（带框） | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_ptilo_real_left_rail_framed_4panel.png` | `620×1264` / `243867B` | `7.38` | `84.2%` | ⚠️ `160×1228` 带框 NSH vs `140×1208` 无框 Flutter 构图差异 |

### 2.2 `compare/nsh12_v29_r241i/`（全组件 `BubblesShowcase` 对照）

| 场景 | 四联图路径 | 尺寸 / 大小 | MAE | Match(`<=12`) | 判定与视觉复核结论 |
| :--- | :--- | :---: | ---: | ---: | :--- |
| Bubbles Energy Dark | `nsh/migration/screenshots/compare/nsh12_v29_r241i/venire_bubbles_energy_dark_4panel.png` | `2940×1576` / `576564B` | `13.72` | **`87.6%`** | ❌ 未达标；已开图确认右侧折叠态角标多画了 `68%`/`特`，下半部 Popover 存在文字与底色差异 |
| Bubbles Energy Light | `nsh/migration/screenshots/compare/nsh12_v29_r241i/venire_bubbles_energy_light_4panel.png` | `2940×1576` / `487301B` | **`182.60`** | **`0.3%`** | ❌ **严重回归**；已开图确认左图 Flutter 为浅色，右图 NSH 误渲染为深色（`#111318`） |

### 2.3 其他在盘证据与缺失项

- `nsh/migration/screenshots/group_b_bubbles_real/flutter/`：5 张原图齐全（`floating_island_rail_dark.png`, `ptilo_real_left_rail.png`, `sidebar_bottom_sage_dark.png`, `sidebar_bubbles_real_{dark,light}.png`）。
- `nsh/migration/screenshots/group_b_bubbles_real/nsh/`：9 张原图齐全；**缺失 `real_bubbles_popover_light.png`**（仅 `real_bubbles_popover_dark.png` `3420×1952` `251779B`，因 `RealBubblesPopover.test.tsx` L34 提前失败）。
- `nsh/migration/screenshots/parity_r242a_nsh45/`：`bubbles_{dark,light}_4panel.png` 与 `bubbles_{dark,light}_isolated_4panel.png`（4 张，均 `2940×656`）。
- `nsh/migration/screenshots/r242a_hel_nsh68_motion/compare/`：`bubbles_t000_4panel.png`（`432282B`）、`bubbles_t300_4panel.png`（`542600B`）。
- `nsh/migration/screenshots/nsh70_r240g/`：`detail_bubble_desktop_1920x1209.png`（`3840×2418`, `188015B`）、`detail_bubble_mobile_585x1209.png`（`1170×2418`, `89463B`）。
- `nsh/migration/screenshots/compare/venire_bubbles_motion_filmstrip.png`（历史 2026-12-27 动效胶片，`t=0,40,80,120,200,300ms`）。

## 3. 气泡状态 / 交互 / 源码差异盘点

1. **【P0】`BubblesShowcase` 亮色帧误渲染为深色（`MAE=182.60`, `Match=0.3%`）**：
   - `nsh/workbench/BubblesShowcase.tsx` 将 `NEXT_STATE` 按钮置于右下角 `opacity: 0.01`，在 R237V/R241I 实采中未能正确推进或完成浅色重绘，导致 `nsh_latest/venire_bubbles_energy_light.png` 与暗色帧几乎相同。
2. **【P1】折叠态（Collapsed Rail）角标差异（本轮开图新确认）**：
   - 在 `nsh12_v29_r241i/venire_bubbles_energy_{dark,light}_4panel.png` 右侧折叠栏中，Flutter 原版仅 `WL` 显示 `42` 角标，`book`（小说 68%）与 `search`（全局搜索）**无**角标；而 NSH 额外渲染了 `68%` 与 `特` 角标（对应 `VenireBubbleInlineEntry.tsx` 直接渲染 `resolveBubbleCornerBadge`）。
   - 反观 `r242u_sidebar_bubbles_isolated_{dark,light}_4panel.png`，`book` 与 `search` 均无角标且与 Flutter 一致，说明 `nsh_latest/venire_bubbles_energy_*.png` 存在角标状态/逻辑漂移，需核对最新 Dart `sidebar_workspace_bubbles.dart` 折叠态角标规则后统一。
3. **【P1】`Isolated Dark` 仍差 `0.5%` 达标（`94.5%` vs `>=95%`）**：
   - 选中卡片边框双层叠画已根除（`diff=[0,0,0]`）；剩余误差主要为 CoreText vs Skia CJK 字体基线偏移约 `1–2px`、`+1` 胶囊内文字抗锯齿及外框超椭圆圆角 AA。
4. **【P1】单测断言与独立测试入口阻塞（历史宿主记录）**：
   - `BubblesShowcase.test.tsx`（R237V 记录）：13/15 通过，2 失败——`切换到 Re:Zero 第八章` 匹配到 2 个 pressable 视图；`R32` 断言 `#F2F3F5 !== #F2F3F5`。
   - `RealBubblesPopover.test.tsx`（R241H 记录）：L34 断言未匹配 `"当前空间：新建空间 1"`，阻塞 `real_bubbles_popover_light.png` 生成。
   - `VenireSidebarWorkspaceBubbles.test.tsx`（`nsh/packages/venire-ui/...`）：独立运行时报 `no app around it`。
5. **【P1】NSH 工具链版本与离线依赖分裂**：
   - 派单默认 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，但 `nsh-m3` 要求 `0.12.0`（`/Users/glow/.nsh/bin/nsh`）。
   - `0.12.0` 宿主侧此前遇到 `wulfperl` → `rossi-source-extract` `--offline` 无法 checkout 及 `_OrtGetApiBase` 链接缺失阻塞。
6. **【P2】组件行数与架构规范核查**：
   - `nsh/packages/venire-ui/src/components/bubbles/` 全部 13 个文件均 `<=1000` 行（最大 `VenireWorkspaceSwitcherStage.tsx` 为 `959` 行，`VenireSidebarWorkspaceBubbles.tsx` `295` 行，`VenireBubbleInlineEntry.tsx` `305` 行，`BubblesShowcase.tsx` `237` 行，`BubblesShowcase.test.tsx` `592` 行）。
   - `VenireSidebarWorkspaceBubbles.tsx` 与 `VenireBubbleInlineEntry.tsx` 均已接入 `useVenireExpressiveTheme()` 与 `expressive_motion`；展开态标题底部间距保持 `pb-[6px]`；`core/venire_bubbles_core/` 已存在，后续业务状态需继续向纯 Rust Crux 切片收口。
   - 跨卡只读观察：`flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart` 中 `VenireSurfaceCard`（约 L103–L134）仍将带 `side` 的 `shape` 三处复用，建议另卡评估。

## 4. 可派发验收与修复清单（待磁盘恢复 `>=5Gi` 后执行）

- [ ] **Infra / 清理磁盘与统一工具链（前置）**：清理磁盘至 `>=5Gi`（当前 `4.9Gi`）；统一脚本/派单到 `nsh 0.12.0`（`/Users/glow/.nsh/bin/nsh`），修复 `wulfperl` → `rossi-source-extract` `--offline` 锁定与 `_OrtGetApiBase` 链接配置；恢复 Zeron IPC（`127.0.0.1:27654`）或走独立 Paseo 终端。
- [ ] **Group B / P0 修复 `BubblesShowcase` 亮色切换回归**：排查 `NEXT_STATE` 状态推进与重绘时机，重采 `nsh_latest/venire_bubbles_energy_{dark,light}.png` 与 `compare_parity.py` 四联图，目标从 `0.3%` 拉回 `>=95%`。
- [ ] **Group B / P1 核对折叠态角标规则**：对照最新 Dart `sidebar_workspace_bubbles.dart` 与 `workspace_bubble_avatar.dart`，确认 `novel` 进度 `%` 与 `specialPanel` `特` 角标是否应在折叠态显示，消除 `nsh_latest` 与 `group_b_bubbles_real` 两套渲染的口径冲突。
- [ ] **Group B / P1 修复 2 组单测断言并补齐 Light Popover 截图**：
  - 修复 `BubblesShowcase.test.tsx` 中 `切换到 Re:Zero 第八章` 重复匹配与 `R32` 断言。
  - 修复 `RealBubblesPopover.test.tsx` L34 `"当前空间：新建空间 1"` 断言并补采 `real_bubbles_popover_light.png`。
- [ ] **Group B / P1 `Isolated Dark` 冲刺 `>=95%`**：复核 CJK `PingFang SC` 基线偏移与 `+1` 胶囊渲染，确认是否可在不破坏 Light (`95.5%`) 前提下将 Dark 从 `94.5%` 提升至 `>=95%`。
- [ ] **Coordinator / 验收收口**：全部 AC 满足（含 `>=95%` 四联图与最新 Motion Filmstrip）后再更新 `nsh/migration/ledger/ptilo_batch1_ledger.md` 与 `backlog/tasks/nsh-2` 状态为 `VERIFIED` / `Done`。
- [ ] **独立评估卡（可选）**：核查 `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart` 中 `VenireSurfaceCard` 的 `shape` 三处复用。

## 5. 本轮变更文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270101-1825_group-b-to-coordinator_v29-r243b-hel-verify-nsh2-inventory.md`
- 未修改任何业务源码、`flutter/`、`vendor/`、共享热点文件或既有交接文件。
