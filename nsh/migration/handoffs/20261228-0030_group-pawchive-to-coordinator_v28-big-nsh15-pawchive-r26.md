# Handoff: `V28-BIG-NSH15-PAWCHIVE-R26` — Pawchive `nsh-m3@0.3.3` 适配审计、Showcase 扩充与状态闭环

- **From**: `group-pawchive`
- **To**: `coordinator`
- **Date**: `2026-12-28 00:30 -08:00`
- **Task**: `【V28-BIG-NSH15-PAWCHIVE-R26】` / `NSH-15`
- **Status**: `PARTIAL (adapter + showcase + tests ready; sandbox blocked on cargo metadata for nsh check/test; real Flutter baseline pending)`

## 1. 设备与环境确认

- `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`：`Mode: synced`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`。
- `nsh-m3@0.3.3` 锁文件已复用自同原型 `group_kemono/nsh.lock`。

## 2. 组件审计（现有 5 份 `*.gen.tsx` vs 新 `nsh-m3@0.3.3` 适配器）

现有 5 份文件均为 `bulk_emit.py` 生成的裸 `<View>/<Text>` AST 桩（含 `⟦n*⟧` 占位符，遵循文件头注释未直接覆写）：
- `nsh/packages/venire-ui/src/components/settings/ptilo_pawchive_account_card.gen.tsx`
- `nsh/packages/venire-ui/src/components/settings/ptilo_pawchive_account_dialog.gen.tsx`
- `nsh/packages/venire-ui/src/components/library/ptilo_pawchive_creators_view.gen.tsx`
- `nsh/packages/venire-ui/src/components/search_workspace/ptilo_search_pawchive_catalog.gen.tsx`
- `nsh/packages/venire-ui/src/components/search_workspace/ptilo_pawchive_favorite_works_sliver.gen.tsx`

已在独立验证目录 `nsh/migration/screenshots/group_pawchive/` 建立完整可运行、复用 `nsh-m3@0.3.3` 的适配器与双尺寸 Showcase 测试：
- **源站导航**：`NavigationRail`/`NavigationRailItem`（桌面）、`NavigationBar`/`NavigationBarItem`（移动）、`AppBar`、`Badge`（原型 `归档` 徽标）、`ButtonGroup`（`latest / day / week / month` 与 `动态 / 创作者` 视图切换）。
- **筛选栏**：`Chip`（来源平台筛选：`全部平台 / Fanbox / Patreon / Fantia / Gumroad` + 日期 `input` chip 可关闭）、`Button`（日期筛选与瀑布流/信息流布局切换）、`Divider`。
- **作品/动态与创作者卡片**：动态流复用 `PtiloOverlayArtworkCard`；关注创作者视图复用 `nsh-m3` `Card` + `Badge` + 双预览图；账户同步/收藏导入快捷区复用 `nsh-m3` `Card` + `Button`（`同步关注` / `导入收藏`）。
- **空态与错误态**：显式 `pawchive-empty-state`（`没有匹配的归档作品` + `重置筛选` 按钮）与 `pawchive-error-state`（`归档源站连接失败` + `重试连接` 按钮）。

## 3. 规范清零审计

- 命令：`grep -n -E "#[0-9a-fA-F]{3,8}|numberOfLines|<svg" nsh/migration/screenshots/group_pawchive/PawchiveM3SiteHome.tsx`
- 结果：**代码行 `0` 硬编码 hex、`0` `numberOfLines`、`0` 内联 `<svg>`**（唯一命中为第 49 行 JSDoc 注释说明文字）。
- 动态语义主题 token：全部配色来自 `VENIRE_EXPRESSIVE_SURFACES.{dark,light}`、`VENIRE_CALM_SEEDS.ptiloSage` 与 `nsh-m3` `ThemeProvider`。
- `accessibilityLabel`：根容器、导航轨/底部导航、徽标、平台筛选 chip、布局/日期按钮、账户卡片与动作按钮、创作者卡、空态/错误态与重试按钮全部补齐。

## 4. 改动文件（严格未触碰禁改边界）

- 新增目录 `nsh/migration/screenshots/group_pawchive/`：
  - `nsh.json`（锁定 `nsh-m3: "0.3.3"`）
  - `nsh.lock`（复制自 `group_kemono/nsh.lock`）
  - `tsconfig.json`（映射 `nsh-m3` 至 `../../../workbench/.nsh/types/nsh-m3.d.ts`）
  - `App.tsx`
  - `PawchiveM3SiteHome.tsx`
  - `PawchiveM3Parity.test.tsx`（覆盖桌面暗/亮、平台筛选、日榜+日期 chip、布局切换、创作者视图、账户同步/导入、空态重置、错误态重试、移动暗/亮及错误恢复）
  - `assets/*.png`（复用 `group_kemono/assets/*.png` 预览资源）
- 更新：`backlog/tasks/nsh-15 - 多站点适配-Pawchive-UI-适配与基准截图验收.md`（追加 R26 进展，未提前勾选 AC #1/#3/#4）
- 新增本 handoff：`nsh/migration/handoffs/20261228-0030_group-pawchive-to-coordinator_v28-big-nsh15-pawchive-r26.md`
- **未触碰**：`App.tsx`（workbench）、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。**未执行 `git commit`**。

## 5. 实际命令与退出码

| 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Mode: synced`, `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654` |
| `grep -n -E "#[0-9a-fA-F]{3,8}\|numberOfLines\|<svg" nsh/migration/screenshots/group_pawchive/PawchiveM3SiteHome.tsx` | `Venire` | `0` | 代码零命中（仅 JSDoc 注释 1 行） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（补 `nsh.lock` 前） | `nsh/migration/screenshots/group_pawchive` | `1` | 尝试拉取 `crates.io` 索引失败（离线无网络） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（补 `nsh.lock` 后） | `nsh/migration/screenshots/group_pawchive` | `1` | 沙箱无 `/Users/glow/.cargo/bin` 执行权限，报 `error run cargo metadata: No such file or directory (os error 2)` |

## 6. 宿主机验证与剩余阻塞

请在宿主机终端执行以下验证并补采真实 Flutter 基准截图：

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_pawchive
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless
```

待实机 `vendor/ptilo` 切换至 `Pawchive` 采集 `nsh/migration/screenshots/flutter_latest/pawchive/{desktop,mobile}/` 基准图并完成 4-Panel 对比（`Match(<=12px) >= 95%`）后，再由 `coordinator` 推进 AC #1/#3/#4 验收。
