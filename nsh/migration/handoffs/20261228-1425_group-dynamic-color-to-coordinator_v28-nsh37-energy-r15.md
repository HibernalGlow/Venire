# NSH-37 EnergyUI R15 — 真实接入 freyaSharedStore.resolveThemeSeedConfig() 与 6 态校验

- 时间：2026-12-28 14:25
- 关联任务：`backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`（维持 `In Progress` / 待无超时终端补跑宿主实图）

## 1. 改动文件

- `nsh/migration/screenshots/group_dynamic_color/ThemeMatrixShowcase.tsx`
  - 移除独立重复实现的纯函数逻辑，改为真实调用 `createFreyaSharedStore(OFFLINE_ADAPTER)` + `store.applySnapshot(...)` + `store.resolveThemeSeedConfig(input.systemAccent)`。
  - 组件运行时与单元测试均走同一条 `freyaSharedStore.resolveThemeSeedConfig()` → `buildVenireM3ThemeOptions()` → `M3.theme()` 链路。
  - 补齐 `OFFLINE_ADAPTER` 必填字段 `categoryOrder: []` 与 `hiddenSiteKeys: []`，满足 `WorkspaceRegistryPayload` 类型约束。
- `nsh/migration/screenshots/group_dynamic_color/ThemeMatrixShowcase.test.tsx`
  - 补齐 **6 态完整断言**（全部经 `freyaSharedStore.resolveThemeSeedConfig()` 与 `M3.theme()`）：
    1. 苔青绿（`ptiloSage`, dark）：`seed === "#5D7A44"`, `source === "preset"`, `isDark === true`, `amoledBlack === false`
    2. 系统动态蓝（`system` + `#1A73E8`, dark）：`seed === "#1A73E8"`, `source === "systemAccent"`
    3. 系统动态红（`system` + `#D93025`, dark）：`seed === "#D93025"`, `source === "systemAccent"`
    4. EnergyUI 深色（`venire_energy`, dark）：`preset === "energy"`, `seed === "#3186FF"`, `isEnergy === true`, `isDark === true`
    5. EnergyUI 浅色（`venire_energy`, light）：`preset === "energy"`, `seed === "#3186FF"`, `isEnergy === true`, `isDark === false`
    6. AMOLED 纯黑（`ptiloSage`, `blackTheme: true`, dark）：`amoledBlack === true`, `surface === "#000000"`
  - 保留优先级校验（`customSeedColor > explicit preset > systemAccent > ptiloSage`）与 6 态 macOS Harness 切换截图用例。
- `nsh/migration/screenshots/group_dynamic_color/venire-ptilo-native.d.ts`（新增）
  - 补充 `venire-ptilo-native` 局部环境声明，解决独立 Harness 导入 `freyaSharedStore.ts` 时触发的 `TS2307`。
- `backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`
  - 更新验收标准备注并追加本 handoff 引用。

## 2. 命令与退出码

- Zeron CLI（`glow-air`）`nsh check --offline && nsh build --offline`（`cwd: nsh/migration/screenshots/group_dynamic_color`）：
  - `exitCode`: **`0`**（耗时 `1073 ms`）
  - `✓ No type errors in .`
  - `✓ Built App.tsx into .nsh/out (63.7 KB js, 147.8 KB bytecode, 34ms)`

## 3. 阻塞说明

- `nsh test --offline --target macos --headless` 此前在 `nsh-m3` 宿主冷编译阶段受 Zeron MCP 120s 硬超时限制，本轮未强跑重型宿主编译，待无超时终端补跑出图后复核 6 张实测截图。

## 4. 边界确认

- **仅修改**：`nsh/migration/screenshots/group_dynamic_color/` 与 `nsh-37` 任务卡
- **新增 handoff**：`nsh/migration/handoffs/20261228-1425_group-dynamic-color-to-coordinator_v28-nsh37-energy-r15.md`
- **未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`
- **未执行**：`git commit`
