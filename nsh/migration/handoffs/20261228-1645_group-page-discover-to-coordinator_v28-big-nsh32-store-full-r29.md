# [V28-BIG-NSH32-STORE-FULL-R29] Handoff

- **日期**：2026-12-28 16:45 (-08:00)
- **范围**：`NSH-32` `FreyaSharedStore` 复核 + `FreyaSharedStore.test.tsx` 多工作区/动态色预设/AMOLED/Tab 过滤与回退 `recommend` 边界测试深化
- **状态**：`PARTIAL`（静态复核、行数/括号平衡检查与本轮文件 `nsh check --offline` 零错误；受限于全局既有 `nsh-m3/icons/rounded` 缺失导出与 Zeron IPC 未监听，尚未执行 headless 运行时 `nsh test`）

## 1. 复核结论（`nsh/workbench/src/freyaSharedStore.ts`，920 行，未改动）

- **`includeWulfperl = false` 默认隐藏移动端 Skwir 逻辑完好**：`resolveMobileDockTabs(ws = activeWorkspace(), includeWulfperl = false)` 在 `pushIfAllowed` 内严格拦截 `id === "wulfperl" && !includeWulfperl`，即使历史配置 `mobileDockTabOrder` 或 `siteDockLayouts[ws.id].mobileDockTabOrder` 包含 `"wulfperl"` 也会被过滤。
- **`resolveDesktopDestinations` 与 `resolveStartupTab` 回退完好**：全部 Tab 被隐藏时保底返回 `["recommend"]`；`session.activeTab` / `homeTabName` 非法或不被工作区 `visibleTabNames` / `features` 允许时依次回退，最终保底 `"recommend"`。
- **`ptiloAccount` 脱敏完好**：`applySnapshot` 与 `flattenKv` 均剔除 `ptiloAccount`，不进入 `snapshot` 或 `kvCache`。
- **工作区切换容错完好**：`switchActiveWorkspace` 在保存旧会话、切换工作区、拉取新会话任一步抛出异常时均不崩溃并回退缓存。

## 2. 改动文件（未提交，未触碰热点文件）

- `nsh/workbench/FreyaSharedStore.test.tsx`（扩充至 **594 行**，共 **8 个测试用例**）：
  1. `dynamic color config persistence (useDynamicColor/themePreset/customSeedColor/amoledBlack)`（保留）
  2. `resolveThemeSeedConfig all presets, priority, AMOLED & invalid hex boundaries`（扩展：覆盖全部 7 个具名预设 `ptiloSage`/`fuyunjian`/`rossiCrimson`/`emeraldMist`/`sakuraClay`/`indigoNight`/`energy` 精确 seed hex、`customSeedColor` 最高优先级、非法 hex 回退、`useDynamicColor=true` 时有效/无效/null `systemAccent` 分支、Energy + 浅色 + 字符串 `"true"` AMOLED 纯黑组合）
  3. `multi-workspace switching, session round-trip & sidebar/popover metadata`（新增：`ptilo` ↔ `wallhaven` ↔ `minimal` 多工作区切换、切换前保存旧会话 patch、`orderedWorkspaces` 顺序与 `badgeText`/`pinned` 元数据、切回恢复会话）
  4. `hydrate & switchActiveWorkspace resilience on backend failures and ptiloAccount stripping`（新增：`exportSettingsSnapshot` 失败降级、`save/switch/fetch` 全失败容错、`ptiloAccount` 脱敏验证）
  5. `Tab, mobile Dock, TopBar & site-scoped Dock layout normalization rules`（扩展：增加非 `ptilo` 工作区读取 `navigation.siteDockLayouts`、按 `features` 过滤 `ranking`/`following`、`siteDockLayouts` 下 `includeWulfperl=false` 强制隐藏 `wulfperl`）
  6. `all-hidden tabs fallback to recommend & resolveTopBarTabs fallback`（新增：全部 Tab 隐藏时桌面端与 `resolveTopBarTabs` 均保底返回 `recommend`，非法 `session.activeTab` + 非法 `homeTabName` 回退 `recommend`）
  7. `resolveMobileDockTabs hides wulfperl by default and overrides historical config when includeWulfperl=false`（保留）
  8. `layout, detail & browsing getters handle JSON strings and malformed values safely`（新增：`sidebarExpanded`、`cardCornerRadiusDp` 非数字回退、`cardGridSpacingDp`、`detailSidebarWidthDp`、JSON 字符串 `detailModuleOrder`、畸形 `topBarCustomization` JSON 容错、browsing 三开关及 `setSidebarExpanded` 持久化）

## 3. 验证命令与退出码

- Python 行数与括号平衡检查：
  - `nsh/workbench/src/freyaSharedStore.ts`: `lines=920 balance=OK`
  - `nsh/workbench/FreyaSharedStore.test.tsx`: `lines=594 balance=OK`
  - 退出码：**`0`**
- `nsh check --offline`（在 `nsh/migration/screenshots/group_page_discover/` 下经临时文件 `_r29_check_tmp.tsx` 执行，执行后已删除）：
  - R29 涉及文件错误数：**`NONE`**
  - 全局退出码：**`1`**（既有无关文件 `nsh-m3/icons/rounded` 导出缺失阻塞，不在本任务写域内）。

## 4. 阻塞与约束

- 未修改：`freyaSharedStore.ts`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
- 阻塞：运行时 headless `nsh test` 待全局 `nsh-m3/icons/rounded` 导出缺失与本机 Zeron IPC 恢复后复跑。
