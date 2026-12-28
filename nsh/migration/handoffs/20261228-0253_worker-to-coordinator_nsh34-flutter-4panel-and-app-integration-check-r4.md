---
id: 20261228-0253_worker-to-coordinator_nsh34-flutter-4panel-and-app-integration-check-r4
from: worker
to: coordinator
task: NSH-34
type: handoff
status: open
created: 2026-12-28 02:53
---

## 摘要

按总控聚焦 NSH-34 的要求，补齐「真实移动端尺寸截图 + 真实 Flutter 对照 4-Panel + App.tsx 集成验证」。新增独立 Flutter widget 探针，采集真实 Flutter `PtiloVirtualTopBarSettingsPage` 的桌面/移动同尺寸基线，与 NSH harness 原图生成正式同尺寸 4-Panel；两端尺寸完全一致（桌面 `1920×1210`、移动 `586×1210`），无自动缩放。实测桌面 `Match(<=12)=57.1% / MAE=18.10`、移动 `47.3% / MAE=27.95`，均未达 95%，**保持 `PARTIAL`**。当前 NSH harness 与 Flutter 页面为不同组合/作用域（见下），App.tsx 仅有部分配置链路接入，完整集成留待 NSH-35 单一 owner。未修改 NSH-33、未提交、未动 `owner=supervisor`/`page=p7`。

## 实测与验收证据

- 4-Panel Parity（同尺寸，未缩放）：
  - 桌面：`flutter/desktop.png` vs `nsh/topcustom_desktop.png`（均 `1920×1210`）→ `compare/topcustom_desktop_4panel.png`，`MAE=18.10`，`Match(<=12)=57.1%`。
  - 移动：`flutter/mobile.png` vs `nsh/topcustom_mobile.png`（均 `586×1210`）→ `compare/topcustom_mobile_4panel.png`，`MAE=27.95`，`Match(<=12)=47.3%`。
  - 命令：`uv run --no-project --with pillow python ../../tools/compare_parity.py <flutter> <nsh> <out> <title>`（cwd=`nsh/migration/screenshots/group_p0_topcustom`）。
- Motion Keyframe Filmstrip：`N/A`
- 测试命令与结果：
  - `cwd=vendor/ptilo/flutter`：`PINGFANG=... PROBE_DIR=.../group_p0_topcustom flutter test --no-pub -r expanded .../group_p0_topcustom/flutter_probe.dart` → exit `0`，`00:01 +2: All tests passed!`，生成 `flutter/desktop.png`、`flutter/mobile.png`。
  - `cwd=nsh/migration/screenshots/group_p0_topcustom`：`nsh check --offline` exit `0`（`No type errors in .`）；`nsh build --offline` exit `0`（`207.0 KB js`）；`nsh test --offline --target macos TopCustom.test.tsx` exit `0`（`3/3`）。
- 差异归因（未达 95% 的真实原因）：
  - Flutter 基线是真实全局默认页面 `PtiloVirtualTopBarSettingsPage`（「虚拟顶部功能区（全局默认）」+ 实时交互预览 + 默认布局与形态 + 恢复默认/预设栏）；NSH harness 是「实时 `PtiloTopBar` + 桌面/移动布局切换 + 当前页作用域 `PtiloTopBarCustomizerPanel`」的组合，两者页面结构与作用域不同，因此像素对齐天然偏低。
  - 要做到 1:1 需对齐组合与作用域（例如 NSH harness 增画 `PtiloVirtualTopBarSettingsPanel`，或 Flutter 探针改采 `showPtiloTopBarCustomizer` 当前页弹窗），并继续微调间距/图标/字体；本轮只如实记录，未夸大达标。

## App.tsx 集成验证（只读核对，未改共享热点）

- 单一真源链路成立：`nsh/workbench/src/freyaSharedStore.ts:582-605` 从 `navigation.topBarCustomization` 解析 `defaultConfig`/`pageOverrides`，`resolveTopBarConfigForPage(pageId)` 返回页面级覆盖或全局默认；`nsh/workbench/App.tsx:345` 已调用 `sharedStore.resolveTopBarConfigForPage(selectedNav())`。
- 部分生效：App.tsx 的 `actions()` 读取 `topBarConfig().topBarActions` 过滤 `placement === "hidden"` 项；但 `App.tsx:980-1001` 的 `<PtiloTopBar>` 未传 `zoneConfig`/`layout`/`bubblePlacement`/`overflowOpen` 等配置驱动 props，且 App.tsx 当前没有顶部自定义编辑面板入口，因此 `showSearchBox`、`tabDisplayMode`、`mergeHeaderRows`、`shaped` 与溢出菜单尚未在真实页面生效。
- 结论：真实页面集成未完成，按总控分工留给 NSH-35 单一 owner 串行合入；本轮不改 `App.tsx`。

## 涉及改动文件

- `nsh/migration/screenshots/group_p0_topcustom/flutter_probe.dart`（新增，144 行）：真实 Flutter widget 探针，内存 settings transport + `PtiloVirtualTopBarSettingsPage`，桌面 DPR2 `1920×1210`、移动 DPR1.5 `586×1210`。
- `nsh/migration/screenshots/group_p0_topcustom/flutter/{desktop,mobile}.png`（新增，真实 Flutter 同尺寸基线）。
- `nsh/migration/screenshots/group_p0_topcustom/compare/{topcustom_desktop_4panel.png,topcustom_mobile_4panel.png}`（新增，正式同尺寸四联图）。
- 复跑覆盖：`nsh/topcustom_desktop.png`、`nsh/topcustom_mobile.png`（R3 真窄视口原图，尺寸未变）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] NSH-35 单一 owner 在 `nsh/workbench/App.tsx` 完整接线 `zoneConfig`/`layout`/`bubblePlacement`/`overflowOpen` 与自定义编辑面板入口，并通过真实 `~/.freya/` 共享配置验证保存→生效→重启恢复。
- [ ] 是否继续把 NSH-34 harness 对齐到 Flutter `PtiloVirtualTopBarSettingsPage` 组合以争取 `>=95%`，由总控裁决；当前按 `PARTIAL` 归档证据，未标 VERIFIED。
