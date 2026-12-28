# V28-FIX-SETTINGS-MACOS-R2 Handoff

- **任务**: `【V28-FIX-SETTINGS-MACOS-R2】`（接续 `[V28-M3-SETTINGS-R1]`）
- **状态**: `PARTIAL`（全部 16 处空回调占位控件已清零、`check`/`build` 通过；`SettingsPage.test.tsx` macOS 与 headless 均因 `.describe.lock` 争用与 Zeron 120s 硬超时未出新测试结果/新截图）
- **专属写域**: 仅修改 `nsh/workbench/pages/PtiloSettingsPage.tsx`（955 行，`<= 1000`）；未触碰 `App.tsx`、其他 `pages/`、`theme.json`、`index.ts`、`ledger/`、`vendor/`、`flutter/`，未 `git commit`。

## 1. 全量审计与修复（`PtiloSettingsPage.tsx`）

复核 20 个设置分区后，发现并修复了全部 **16 处** `() => {}` 空回调 / 硬编码 `active` 控件：

| 分区 | 控件 | 修复方案 | Store Key / 组件 |
|---|---|---|---|
| `download` | `不分类` / `按画师` / `按标签`（3） | 接入 `freyaSharedStore` 并联动路径预览文本 | `download.classifyMode`（默认 `"artist"`，`dl-classify-{none,artist,tag}`） |
| `download` | `Pixiv` / `Danbooru` / `Gelbooru` / `Yande.re`（4） | 接入 `toggleBool` | `download.saveOnBrowse.{pixiv,danbooru,gelbooru,yandere}` |
| `navigation` | `Ptilo` / `Rossi`（2） | 接入 `writeSetting` | `navigation.activeWorkspace`（默认 `"ptilo"`，`nav-ws-{ptilo,rossi}`） |
| `navigation` | `悬浮胶囊` / `侧边导轨` / `极简底栏`（3） | 接入 `writeSetting` | `navigation.dockStyle`（默认 `"pill"`，`nav-dock-{pill,rail,minimal}`） |
| `navigation` | `单色 Glyph` / `气泡显示角标`（2） | 接入 `toggleBool` | `navigation.monochromeGlyph` / `navigation.showBubbleBadge`（默认 `true`） |
| `permissions` | `本地配置 ~/.freya/` / `下载目录可读写`（2） | 替换为只读状态徽章（移除假交互） | `<Badge inline containerColor="primaryContainer" contentColor="onPrimaryContainer" />` |

- 复核命令：`wc -l` → **955 行**；`grep -n '() => {}'` → **0 匹配**（`NO_EMPTY_HANDLERS`）。
- 其余 12 个通用分区在 `renderDetailBody()` 中已通过 `Switch` 绑定 `sections.${spec.id}.enabled`。
- `renderPermissions()` 列表中 `ListItem` 保留 `interactive={false}`（纯状态说明行，符合预期）。

## 2. 实际执行命令与退出码（Zeron MCP `glow-air`）

- `zeron status` → `exit_code: 0`（`Engine: running (pid 47117)`, `Mode: synced`, `IPC: listening on 127.0.0.1:27654`）。
- `nsh check --offline && nsh build --offline`（`group_page_settings/`，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）→ **`exitCode: 0`**（`9218ms`）
  - `✓ Built the Rust crate nsh-m3 (2.5s)`
  - `✓ No type errors in .`
  - `✓ Built App.tsx into .nsh/out (261.2 KB js, 618.5 KB bytecode, 75ms)`
- `nsh test --offline --target macos SettingsPage.test.tsx` → **`exitCode: null` / `timedOut: true`**（`120023ms`）
  - 输出：`→ waiting for another nsh using /Users/glow/.nsh/builds/a0fe2a7e5c007498/.describe.lock` / `Building the development host for macOS…`
- `nsh test --offline SettingsPage.test.tsx`（headless）→ **`exitCode: null` / `timedOut: true`**（`120024ms`）
  - 输出：`→ waiting for another nsh using /Users/glow/.nsh/builds/a0fe2a7e5c007498/.describe.lock` / `Building the headless runner of nsh-m3…`

## 3. 截图状态与阻塞

- **本轮未生成新截图**（不拿 R3 旧图充当 M3 迁移后实测证据）。
- 既有 R3 旧截图（`Dec 28 10:55`，迁移 `nsh-m3@0.3.3` 前）：`nsh/migration/screenshots/group_page_settings/nsh/settings_{appearance,cards,network,download,media,navigation,permissions,bento_expanded}_desktop.png`、`settings_{index,appearance}_mobile.png`。
- **阻塞与下一步**：并发 `nsh` 进程持有全局锁 `/Users/glow/.nsh/builds/a0fe2a7e5c007498/.describe.lock` 且 `nsh-m3` 首次编译 macOS dev host / headless runner 超过 Zeron MCP 120s 硬超时。待锁释放或由无 120s 上限的终端（如 Paseo）完成一次缓存构建后，重跑 `nsh test --offline --target macos SettingsPage.test.tsx` 回收最新截图并更新为 `PASS`。
