# V28-NSH20-GELBOORU-R17 Handoff (`group_gelbooru` -> `coordinator`)

- **状态**: `PARTIAL`（`In Progress`，**未标 `VERIFIED`**）— 已补齐 `group_gelbooru` 独立 harness 的 `nsh-m3@0.3.3` 依赖与组件包装、扩充状态用例并产出同原型 `booru` 参考诊断四联图；因 `flutter_latest/gelbooru/{desktop,mobile}/` 仍缺失真实 Gelbooru Flutter 基线，维持开放状态。
- **改动文件**:
  - 修改：`nsh/migration/screenshots/group_gelbooru/nsh.json`（添加 `"dependencies": { "nsh-m3": "0.3.3" }`）
  - 修改：`nsh/migration/screenshots/group_gelbooru/GelbooruRealParity.tsx`（接入 `VenireExpressiveThemeProvider`，将状态控制条替换为 `nsh-m3@0.3.3` `Badge` / `ButtonGroup` / `ButtonGroupItem` / `Button`）
  - 修改：`nsh/migration/screenshots/group_gelbooru/GelbooruRealParity.test.tsx`（补齐 `瀑布流 <-> 信息流` 布局切换与移动端浅色 `gelbooru_mobile_light_latest.png` 断言）
  - 新增（诊断四联图）：
    - `nsh/migration/screenshots/group_gelbooru/compare/gelbooru_vs_safebooru_ref_desktop_4panel.png`
    - `nsh/migration/screenshots/group_gelbooru/compare/gelbooru_vs_safebooru_ref_mobile_4panel.png`
  - 修改：`backlog/tasks/nsh-20 - 多站点适配-Gelbooru-UI-适配与基准截图验收.md`（追加 R17 进展与诊断数据，保持 `In Progress`）
  - 新增（本文件）：`nsh/migration/handoffs/20261228-1528_group-gelbooru-to-coordinator_v28-nsh20-gelbooru-r17.md`
- **命令与退出码**:
  - Zeron MCP `glow-air`（`durationMs: 1927`）：
    - `cd nsh/migration/screenshots/group_gelbooru && nsh check --offline && nsh build --offline` → `exit 0`（`GB_CHECK_BUILD_EXIT=0`，`No type errors in .`，`Built App.tsx into .nsh/out (72.3 KB js, 196.9 KB bytecode, 4 assets, 33ms)`）
  - 本地 `compare_parity.py`（使用同原型 `flutter_latest/safebooru/` 作为**诊断参考基线**，非真实 Gelbooru 验收基线）：
    - Desktop：`exit 0` → `MAE=29.03, Match(<=12)=54.4%`
    - Mobile：`exit 0` → `MAE=41.93, Match(<=12)=46.6%`
- **边界合规**:
  - 仅修改 `nsh/migration/screenshots/group_gelbooru/`、`backlog/tasks/nsh-20 ...` 与新增本 handoff 文件。
  - 未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`PtiloSiteHomeView.tsx`、`ledger/`、`vendor/`、`flutter/`。
  - 未执行 `git commit`。
- **阻塞**:
  1. `nsh/migration/screenshots/flutter_latest/gelbooru/{desktop,mobile}/` 尚无真实 Gelbooru Flutter App 基准截图（当前 `compare/` 仅与同原型 `safebooru` 做诊断对照，不可作为 `NSH-20` 验收依据）。
  2. `PtiloSiteHomeView.tsx`（公共站点视图）位于本轮约束外，本轮未改动；后续若需将该公共组件本体迁移至 `nsh-m3@0.3.3`，需另开跨站点公共组件批次。
