---
id: 20261227-0935_group-p0-topcustom-to-coordinator_nsh34-topcustom-r1
from: group-p0-topcustom
to: coordinator
task: NSH-34
type: implementation-result
status: partial
created: 2026-12-27 09:35
---

## 摘要

已完成 `NSH-34` 顶部自定义区域配置契约、编辑面板、全局默认工作台与 `PtiloTopBar` 配置驱动即时重渲染的源码复刻，以及独立 harness 的静态检查、构建与逻辑/持久化往返单测。因当前会话中 Zeron IPC（`127.0.0.1:27654`）未监听且 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 未设置，同时 `client:run_command` 沙盒拦截 `com.apple.hiservices-xpcservice` 导致 `nsh-macos-host` 无法连接，**尚未生成 NSH 原图与真实 Flutter 对照 4-Panel**，状态保持 **`PARTIAL / In Progress`（不得标为 `VERIFIED`）**。

## 核对结果

- 任务卡：`backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`
- 完整标题：`[P0][基础组件] 顶部自定义区域配置、编辑与真实渲染复刻`
- `ordinal`：`34000`
- `dependencies`：`[]`
- 认领：`@group-p0-topcustom`（`status: In Progress`）

## 改动文件清单（严格限定在任务写域内）

1. `nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts`（新增，非生成）
   - 1:1 复刻 `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart`：常量键名（`navigation.topBarCustomization`、`navigation.topBarEditorMode`、`navigation.mobileBubblePlacement`）、19 个页面 ID 与标签、动作 ID、默认规则（`bubble/uiMode/sync/settings = visible`，`search/quickReview/refresh = hidden`）、`normalizeTopBarRules`、`partitionTopBarRules`（虚位 `bubble` 不进入溢出菜单）、页面覆盖与清除、`saveTopBarCustomizationToStore`（通过 `TopBarSharedStoreLike` 复用 `freyaSharedStore.resolveTopBarConfigForPage` / `setSettingValue`，不维护第二份配置状态）。
2. `nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx`（新增，非生成）
   - 1:1 复刻 `ptilo_top_bar_customizer.dart` 与 `ptilo_virtual_top_bar_settings_page.dart`：`PtiloTopBarShapeToggleStrip`（连接形状计数、全连接/全独立、单项圆角切换）、`PtiloTopBarCustomizerPanel`（作用域切换 当前页/全局、独立覆盖提示、实时预览 `PtiloTopBar`、布局/顶栏按钮/页面按钮分区、排序上移/下移、显示/更多/隐藏规则、保存应用写回共享配置）、`PtiloVirtualTopBarSettingsPanel`（全局默认工作台与页面覆盖一键恢复）。
3. `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`（修改，向后兼容）
   - 新增可选配置驱动 props：`zoneConfig`、`layout`（`desktop`/`mobile`）、`bubblePlacement`、`bubbleBadgeText`、`searchHint`、`onOpenSearch`、`overflowOpen`、`onToggleOverflow`；实现 `visible`/`overflow`/`hidden` 分流、`···` 溢出菜单条、逐项 `shaped` 圆角控制、`showSearchBox` 内联搜索胶囊、`mergeHeaderRows` 单行/双行切换、`bubblePlacement === "inTopBar"` 气泡槽位渲染与移动端紧凑品牌顶栏路径。
4. `nsh/migration/screenshots/group_p0_topcustom/{nsh.json,tsconfig.json,App.tsx,TopCustom.test.tsx}`（新增，独立 harness）
5. `backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`（更新认领与状态为 `In Progress`）

未触碰：生成文件 `*.gen.tsx`、`nsh/packages/venire-ui/src/components/chrome/index.ts`、`nsh/packages/venire-ui/src/index.ts`、`nsh/theme.json`、`nsh/migration/ledger/`、NSH-33 文件（`ConnectedButtonGroup.tsx` / `group_p0_connected/`）、`vendor/`、`flutter/`。未执行 `git commit`。

## 命令、退出码与实测结果

在 `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_p0_topcustom`（`PATH=/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH`、`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
   - `Engine: running (pid 47117)`
   - `IPC: not listening on 127.0.0.1:27654`
2. `nsh check --offline` → exit `0`
   - `✓ No type errors in .`
3. `nsh build --offline` → exit `0`
   - `✓ Built App.tsx into .nsh/out (207.0 KB js, 436.4 KB bytecode, 28ms)`
4. `nsh test --offline --target macos TopCustom.test.tsx`（沙盒默认）→ exit `1`
   - `✓` 2/2 逻辑与共享配置往返持久化测试通过（`config normalization...`、`defaults, page overrides, and shared store round-trip persistence`）
   - `✗` UI 截图测试：`open("./App.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
5. `nsh test --offline --target macos TopCustom.test.tsx`（`RequiresNetworkAccess: true`）→ exit `1`
   - `✓` 2/2 逻辑与持久化测试通过（`2ms` / `0ms`）
   - `✗` UI 截图测试：`open("./App.tsx"): the host did not connect in 60 s` — `Connection Invalid error for service com.apple.hiservices-xpcservice.`
6. `/Users/glow/.local/zeron-cli/zeron tool list` → exit `1`
   - `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`

## 图像路径与 4-Panel Parity

- NSH 原图（待无沙盒宿主机补采）：
  - `nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_desktop.png`（未生成）
  - `nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_mobile.png`（未生成）
- 已有真实 Flutter 基线候选：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png`
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png`
- 4-Panel 四联图：`未生成`；`MAE` / `Match(<=12)`：`待测`

## 遗留工作与下一步

1. 在 Zeron IPC 正常监听的宿主终端（或获准连接的 Paseo 终端）执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_p0_topcustom
   PATH=/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH \
     CARGO_TARGET_DIR=/Volumes/BOX/rossi-target \
     nsh test --offline --target macos TopCustom.test.tsx
   ```
   采集 `nsh/topcustom_desktop.png` 与 `nsh/topcustom_mobile.png`。
2. 用 `nsh/migration/tools/compare_parity.py`（若缺 PIL 则用 `uv run --no-project --with pillow python`）将上述 NSH 截图与同尺寸同主题同状态的真实 Flutter 基线生成四联图，记录 `MAE` 与 `Match(<=12)`。
3. 未达 `>= 95%` 前保持 `In Progress` / 未验收；达标后由 `coordinator` 统一登记出口到 `chrome/index.ts` 与 `venire-ui/src/index.ts` 并更新 ledger。
