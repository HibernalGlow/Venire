# NSH-13 / NSH-32 P0-④ 设置组件与读写联动落地（R1）

- **状态**：`PARTIAL`（可复用组件与独立 harness 通过，尚未接入真实 `App.tsx`、未采真实 Flutter 4-Panel，不标 VERIFIED）
- **执行者**：worker（本机官方 CLI `run_command`，glow-air）
- **调度约束**：`owner=supervisor`、`page=p7`，本轮未做任何 Gemini 网页操作，未改共享热点、未提交。

## 1. 现有实现核对与缺口

- `nsh/workbench/src/freyaSharedStore.ts` 已具备单一真源读写（`setSettingValue` → `adapter.saveSetting` → `settings.set`；`applySnapshot`/`hydrate` → `settings.export`），NSH-32 的 `SharedConfigSync.test.tsx` 3/3、`App.test.tsx` 4/4 已通过。
- `nsh/packages/venire-ui/src/components/settings/PtiloSettingsStoreAdapter.ts` 已封装 `settings.get`/`set`/`export`/`effective` RPC。
- 缺口：全目录搜索 `cards.cardGridSpacingDp` / `cards.cardMinWidthDp` / `cards.cardAspectMode` 显示，除 `App.tsx:1085` 读取 `cardGridSpacingDp` 外，无任何设置项 UI 编辑入口；对应 Flutter 真源为 `vendor/ptilo/flutter/lib/features/dialogs/ptilo_feed_density_popover.dart:160-240` 与 `ptilo_settings_schema_part_a.dart:566-595`。

## 2. 新增产物

- `nsh/packages/venire-ui/src/components/settings/PtiloFoundationSettingsPanel.tsx`（独立适配器，不改共享 barrel）：
  - 导出 `PtiloFoundationSettingsBinding`、`PTILO_FOUNDATION_SETTING_KEYS`、`readFoundationSettingsDraft`、`foundationSettingsEntries`、`PtiloFoundationSettingsPanel`。
  - 1:1 对齐 Flutter 密度面板：布局模式（`cards.feedLayoutMode` = masonry/stream）、卡片列宽（`cards.cardMinWidthDp` 140..320 step 10）、网格间距（`cards.cardGridSpacingDp` 4..24 step 2）、画幅宽高比（`cards.cardAspectMode` = MASONRY/SQUARE/PORTRAIT/LANDSCAPE）、外观主题（`appearance.themeMode`）。
  - 显式「保存设置」按钮调用 `binding.setValues(...)`；不自建第二套配置存储，接入 workbench 时绑定 `freyaSharedStore.stringValue/numberValue` + `setSettingValue` 即可。
- 独立 harness `nsh/migration/screenshots/group_p0_settings/`：
  - `nsh.json`、`tsconfig.json`、`MockPersistentStore.ts`（模拟 `~/.freya/` 持久化与 `restart()` 重建 binding）、`App.tsx`、`Settings.test.tsx`。
  - `nsh/settings_desktop.png` 1920×1800、`nsh/settings_mobile.png` 780×1688，深色/浅色主题与控件状态目视一致。

## 3. 实测命令与结果（官方 CLI `run_command`，glow-air）

```
cwd=/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_p0_settings
export PATH="/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH"
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
nsh check --offline && nsh build --offline && nsh test --offline --target macos Settings.test.tsx
```

- `exitCode=0`：`✓ No type errors in .`、`✓ Built App.tsx into .nsh/out (16.7 KB js, 47.0 KB bytecode, 4ms)`、`2 tests: 2 passed, 0 failed (2.6s)`。
- 闭环验证：编辑 `180 dp` / `16 dp` / `1:1` / `light` → 保存 → 实时生效（585dp 视口列数 2→3、持久化写入 0→1）→ 模拟重启（新 binding 写入计数归 0）后所有设置值仍恢复一致。

## 4. 剩余项（待 NSH-35 单一 owner 串行合入）

- 在 `nsh/workbench/App.tsx` 将 `PtiloFoundationSettingsPanel` 绑定 `freyaSharedStore`，并把 `PtiloMasonryGrid` 的宽度/间距/画幅接入实时配置。
- 用真实 `~/.freya/` 后端验证「保存→立即生效→重启恢复」，采集真实 Flutter/NSH 桌面与移动截图及四联图，`Match(<=12px) >= 95%`；缺证据不标 VERIFIED。
