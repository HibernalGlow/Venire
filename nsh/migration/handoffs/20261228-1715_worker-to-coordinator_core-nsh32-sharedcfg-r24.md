# Handoff: 【V28-CORE-NSH32-SHAREDCFG-R24】`NSH-32` `freyaSharedStore` 审计与独立单测

- **From**: `worker`
- **To**: `coordinator`
- **Task**: `NSH-32`（配置共享，不改 `App.tsx`）
- **Timestamp**: `2026-12-28T17:15`

## 1. 改动文件（严格遵循写入边界）
- `nsh/workbench/FreyaSharedStore.test.tsx`（新建，3 组纯单测，mock `FreyaBackendAdapter`）
- `backlog/tasks/nsh-32 - 修复-配置共享-直连原版-Rust-后端实时读写-freya-共享配置并修复推荐页自动刷新与-Tab-配置.md`（追加 R24 记录）
- `nsh/migration/handoffs/20261228-1715_worker-to-coordinator_core-nsh32-sharedcfg-r24.md`（本文件，只追加）

未触碰：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`、`freyaSharedStore.ts`（审计无阻断性 Bug，无需修改）；未执行 `git commit`。

## 2. 审计结论（`nsh/workbench/src/freyaSharedStore.ts`）
1. **动态色配置持久化**：
   - `appearance.useDynamicColor`、`appearance.activeThemePresetId`、`appearance.customSeedColor`、`appearance.blackTheme`、`appearance.themeMode` 读写与 `snapshot` / `kvCache` 同步一致；`setSettingValue` 空串写回不会误返回旧值（`stringValue` 仅取 `length > 0` 并回落至 `readNested` → `fallback`）。
2. **`resolveThemeSeedConfig()` 优先级与边界**：
   - 优先级：`customSeedColor > explicit preset (non-system) > systemAccent > ptiloSage (#5D7A44)`。
   - `themePackId` 为 `venire_energy` / `energy` 时强制 `preset="energy"`（`#3186FF`），且 `customSeedColor` 仍可覆盖 `seed`。
   - `normalizeHexSeed` 仅接受 6 位 `#RRGGBB`；非法输入（`#123`、8 位 hex、`not-hex`、空串）统一归 `null` 并安全回退。
3. **Tab / Dock / TopBar 归一化**：
   - `resolveDesktopDestinations`：去重、剔除 `dockHiddenTabs` 与默认隐藏 `browser`（显式写入除外）、按工作空间 `visibleTabNames` / `features` 过滤、`wulfperl` 置尾、全隐藏保底 `["recommend"]`。
   - `resolveMobileDockTabs`：去重、上限 `5` 项、`cyan → blue` 映射、空列表回退 `FREYA_PTILO_DEFAULTS`。
   - `parseTopBarZoneConfig`：`topBarActions` / `pageActions` 去重，非法 `placement` 归一化为 `"visible"`，非法 `tabDisplayMode` 归一化为 `"compact"`，支持 `pages` 覆盖。
   - `resolveStartupTab`：`session.activeTab` > `homeTabName` > 首个可见 Tab > `"recommend"`。

## 3. 新增单测（`nsh/workbench/FreyaSharedStore.test.tsx`）
1. `dynamic color config persistence (useDynamicColor/themePreset/customSeedColor/amoledBlack)`
2. `resolveThemeSeedConfig priority & invalid hex boundary handling`
3. `Tab, mobile Dock, TopBar & startup tab normalization rules`

## 4. 退出码与阻塞
- `python3` 文件与用例核查：**`exit 0`**。
- 阻塞：当前沙箱无 `nsh` CLI（未伪造 `nsh check` / `nsh test`），待宿主侧复跑 `nsh/workbench/FreyaSharedStore.test.tsx`。
