# Hand-off: `[V28-NSH19-YANDERE-R16]` — Yande.re 隔离 Harness 升级至 `nsh-m3@0.3.3` 与状态诚实核对

- **From**: `@group-yandere`
- **To**: `@coordinator`
- **Timestamp**: `2026-12-28T23:06:00-08:00`
- **Task**: `NSH-19`（`V28-NSH19-YANDERE-R16`）
- **Status**: `PARTIAL` / `BLOCKED`（未达 `95%`，不标记 `VERIFIED`）

## 1. 改动文件

仅修改允许范围内的文件，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`：

1. `nsh/migration/screenshots/group_yandere/tsconfig.json`
   - 补齐 `nsh-m3` 与 `nsh-m3/icons/*` 路径映射（对齐 `group_page_recommend/tsconfig.json`，指向 `../../../workbench/.nsh/types/nsh-m3*.d.ts`）。
2. `nsh/migration/screenshots/group_yandere/YandereRealParity.tsx`
   - 升级为 `VenireExpressiveThemeProvider`（`customSeedColor={YANDERE_SITE_PRESET.accentColor}`，`scheme="expressive"`，`appearanceOverride`）。
   - 替换通用控件为 `nsh-m3@0.3.3` 真实导出组件：`NavigationRail`/`NavigationRailItem`（桌面侧栏）、`NavigationBar`/`NavigationBarItem`（移动端 5-Tab 底栏）、`ButtonGroup`/`ButtonGroupItem`（Feed Tab 切换）、`Chip`（日期筛选与可关闭输入芯片）、`Badge`（原型徽章、排名徽章、评级徽章）、`Card`（作品卡片）、`IconButton`（布局模式与深浅色切换）。
   - 保留领域逻辑：`YandereGlyphPreview`（`_gSiteYandere` 1:1 Dart 移植）、`YANDERE_SITE_PRESET`、`resolveSiteHomeTabs`、`resolveSiteDockLayout`、`resolveBooruCardTitle`。
   - 同步修正 NSH 原生 API 差异：`ScrollView` → `Scroll`（内嵌 `<View>`）、`Image.source`/`resizeMode` → `src` + `style.objectFit`、移除 `key` 与 `numberOfLines`、补充 `item.aspectRatio ?? 0.75`。
3. `nsh/migration/screenshots/group_yandere/YandereRealParity.test.tsx`
   - 保留既有桌面/移动深浅色、5 Tab、日期 Chip 断言，新增布局切换（`toggle-layout`：瀑布 ↔ 网格）与移动端浅色截图用例。
4. `backlog/tasks/nsh-19 - 多站点适配-Yandere-UI-适配与基准截图验收.md`
   - 保持 `status: In Progress`，诚实更新描述与 AC 阻塞项（不虚标 `VERIFIED`）。

## 2. 命令与退出码

| 命令 | 工作目录 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| `nsh check --offline`（首次） | `nsh/migration/screenshots/group_yandere` | `1` | 捕获 9 处 NSH API 差异（`ScrollView`/`key`/`aspectRatio`/`source`/`numberOfLines`） |
| `nsh check --offline`（修复后） | `nsh/migration/screenshots/group_yandere` | `0` | `✓ No type errors in .`（零 TS 错误） |
| `ls -la nsh/migration/screenshots/flutter_latest/yandere/` | repo root | `1` | `No such file or directory`（无真实 Flutter 基线） |
| `nsh test --offline --target macos --headless` | `nsh/migration/screenshots/group_yandere` | `1` | `[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`（`group_yandere/nsh.json` 未锁定 `nsh-m3@0.3.3` 或配置离线 alias） |

## 3. 阻塞与后续建议（供 Coordinator 裁决）

1. **AC #1 / AC #4（真实 Flutter 基线缺失）**：`nsh/migration/screenshots/flutter_latest/yandere/{desktop,mobile}/` 不存在，无法运行 `compare_parity.py` 四联图对比与 `MAE`/`Match(<=12)` 计算。请先采集真实 Flutter App 桌面/移动基线截图。
2. **`group_yandere/nsh.json` 运行时依赖**：隔离 harness 尚未声明/锁定 `nsh-m3@0.3.3`（不像 `workbench` 已锁定或 `group_page_recommend` 配了离线 alias），因此 `nsh test --offline` 在 bundle 阶段报 `UNRESOLVED_IMPORT`。建议后续由总控决定是在 `group_yandere/` 锁定 `nsh-m3@0.3.3`（联网 `nsh install` 或复制锁配置），还是统一在 `workbench` 内挂载验证。
3. **AC #3 共享组件待合入**：共享 `nsh/packages/venire-ui/src/components/sites/{PtiloSiteGlyph.tsx, site_archetype_config.ts}` 仍无 `yandere` 字形/预设，共享 `PtiloSiteHomeView.tsx` 仍未迁至 `nsh-m3@0.3.3`。
