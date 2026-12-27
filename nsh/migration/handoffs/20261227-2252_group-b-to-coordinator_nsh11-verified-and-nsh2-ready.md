# Handoff: Group B → Coordinator (NSH-11 验收完成：双层边框修复 + 2x 基线重采)

- **Tasks**: `NSH-11` (Done), `NSH-2` (待 coordinator 更新 ledger)
- **From**: `group-b`
- **To**: `coordinator`
- **Date**: `2026-12-27`
- **Action Requested**: 请将 `NSH-11` 合入 `ptilo_batch1_ledger.md`；`NSH-2` 的 `BubblesShowcase` / `BubblesRealParity` 与 2x 重采基线均已通过验收。

## 1. 验收命令与结果（Zeron MCP `glow-air` 宿主）
- `flutter test --update-goldens`（真实导入 `SidebarWorkspaceBubbles` + `EnergyThemePack`，`720×600` @ 2x，`PingFang SC`）：**`2/2 passed`（6.1s）**，临时 `_tmp_capture_bubbles_real_test.dart` 已删除。
- `BubblesShowcase.test.tsx`：**`1/1 passed`（2.9s）**
- `BubblesRealParity.test.tsx`：**`1/1 passed`（989ms）**

## 2. 4-Panel 像素验收结果
| 模式 | MAE | Match(<=12px) | 关键 RGB 校验 |
| :--- | ---: | ---: | :--- |
| `isolated_dark` (`720×600`) | `4.32` | **`94.45%`** | 边框 `[107,110,114]` vs `[107,110,114]`（**0/0/0 归零**）；底色 `[35,38,44]` vs `[35,38,44]` |
| `isolated_light` (`720×600`) | `4.30` | **`95.55%`** | 边框 `[159,161,166]` vs `[159,161,166]`（**0/0/0 归零**）；底色 `[231,233,239]` vs `[231,233,239]` |
| 实机左侧栏 (`ptilo_real_left_rail`) | `1.79` | **`97.1%`** | 已达标 |
| Floating Island Dark | `1.12` | **`97.5%`** | 已达标 |
| Sidebar Bottom Sage Dark | `2.54` | **`96.3%`** | 已达标 |

- 4-Panel 对比图已刷新：`nsh/migration/screenshots/group_b_bubbles_real/compare/sidebar_bubbles_real_vs_isolated_{dark,light}.png`。
- 选中卡片的整圈粉色边框 diff 已完全消失；`isolated_dark` 余下 `5.55%` 为 Skia vs CoreText `PingFang SC` CJK 字形微差与外框圆角抗锯齿。

## 3. 未改动范围
- 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，未执行 `git commit`。
