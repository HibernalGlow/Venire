# NSH-22 Konachan R17 — nsh-m3@0.3.3 接入、不变量断言与构建验证

- 时间：2026-12-28 14:30
- 关联任务：`backlog/tasks/nsh-22 - 多站点适配-Konachan-UI-适配与基准截图验收.md`（维持 `In Progress` / `PARTIAL`）

## 1. 改动文件

- `nsh/migration/screenshots/group_konachan/nsh.json`
  - 新增锁定依赖 `"dependencies": { "nsh-m3": "0.3.3" }`。
- `nsh/migration/screenshots/group_konachan/nsh.lock`（新增）
  - 复用 `group_dynamic_color/nsh.lock`，确保离线环境可直接解析 `nsh-m3@0.3.3`。
- `nsh/migration/screenshots/group_konachan/KonachanRealParity.tsx`
  - 接入真实 `nsh-m3@0.3.3` `<ThemeProvider seed={KONACHAN_SITE_PRESET.accentColor} scheme="tonalSpot" ...>`。
  - 将原裸 `<View role="button">` 测试切换控件替换为 `nsh-m3` `<Chip variant="filter">` 并补充 `<Badge inline label={providerId} />`。
  - 保留 `_gSiteKonachan` 1:1 几何徽标（`#8B4F9E` 主色）。
- `nsh/migration/screenshots/group_konachan/KonachanRealParity.test.tsx`
  - 新增 `KONACHAN_SITE_PRESET` 不变量断言：`canonicalKey === "konachan"`、`instanceId === "booru.konachan"`、`providerId === "moebooru"`、`accentColor === "#8B4F9E"`、`homeFeeds` 与 `konachanQjsManifest` 对齐、`sorts` 排除 `updated_desc` / `fav_desc`、`contentTypes === ["illustration"]`。
- `backlog/tasks/nsh-22 - 多站点适配-Konachan-UI-适配与基准截图验收.md`
  - 更新 AC #3 进展（独立 harness 离线 check/build 通过）与 AC #1/#4 阻塞说明，不虚标 `VERIFIED`。

## 2. 命令与退出码

- Zeron CLI（`glow-air`）`nsh check --offline && nsh build --offline`（`cwd: nsh/migration/screenshots/group_konachan`）：
  - `exitCode`: **`0`**（耗时 `873 ms`）
  - `✓ No type errors in .`
  - `✓ Built App.tsx into .nsh/out (60.0 KB js, 181.6 KB bytecode, 4 assets, 30ms)`

## 3. 阻塞与对比分析

- **`compare_parity.py` 暂阻塞（`BLOCKED`）**：检查 `nsh/migration/screenshots/flutter_latest/` 后确认 **不存在 `flutter_latest/konachan/`**（当前仅有 `anime_pictures`、`ptilo`、`realbooru`、`rule34`、`safebooru`、`wallhaven`），且 `group_konachan/nsh/` 尚无 macOS 宿主实图，故本轮无法产出真实的 `MAE` / `Match(<=12)` 四联图，任务卡严格维持 `In Progress` / `PARTIAL`。
- 待后续补齐 `flutter_latest/konachan/{desktop,mobile}/` 真实基线及无超时终端跑完 `KonachanRealParity.test.tsx` 出图后，立即执行 `compare_parity.py` 验收。

## 4. 边界确认

- **仅修改**：`nsh/migration/screenshots/group_konachan/` 与 `nsh-22` 任务卡
- **新增 handoff**：`nsh/migration/handoffs/20261228-1430_group-konachan-to-coordinator_v28-nsh22-konachan-r17.md`
- **未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`
- **未执行**：`git commit`
