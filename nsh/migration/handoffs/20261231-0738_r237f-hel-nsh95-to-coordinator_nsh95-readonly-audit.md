---
id: 20261231-0738_r237f-hel-nsh95-to-coordinator_nsh95-readonly-audit
from: r237f-hel-nsh95
to: coordinator
task: NSH-95
type: handoff
status: open
created: 2026-12-31 07:38
---

## 摘要

`[V29-R237F-HEL-NSH-95]` 按只读无冲突规范完成 `NSH-95`（`[聚合工作区] Rossi 唯一总聚合站点、按源发现页、独立插件管理、书架与追更`，`ordinal: 95000`，`milestone: m-2`，`priority: high`）的源码盘点、Flutter/NSH 差异清单、文件与函数边界、可执行验证与独立交接。由于前置依赖 `NSH-92`（`In Progress`）与 `NSH-93`（`In Progress`）尚未完成，本轮**未修改任何源码或共享热点文件**，仅追加本独立交接文档；缺真实 `nsh test` 通过结果与同条件四联图截图，**不得标记为 `VERIFIED`**。

## 卡片状态与依赖核对

- `NSH-95`（`backlog/tasks/nsh-95 - Rossi-总聚合工作区-按源浏览发现页-独立插件管理-书架与追更落地.md`）：`status: To Do`，4 项 AC 均未勾选，但仓库中已有主体骨架文件落地。
- `NSH-92`（`ordinal: 92000`）：`status: In Progress`（AC #2/#3/#4 已勾；AC #1 未勾，`rquickjs_playground` 单测 166 passed / 35 failed / 5 ignored）。
- `NSH-93`（`ordinal: 93000`）：`status: In Progress`（AC #1/#2/#3 已勾；AC #4 未勾，真机/真实在线插件章节切页与续读回写待补验）。

## 行数与 AGENTS.md 合规核对

所有核对文件均满足 `<= 1000` 行硬上限，`nsh/workbench/App.tsx` 满足 `<= 600` 行目标：

| 文件 | 行数 | 状态说明 |
| --- | ---: | --- |
| `nsh/workbench/App.tsx` | 555 | 达标（`<= 600`） |
| `nsh/workbench/src/App.tsx` | 43 | 平台无关 bootstrap stub |
| `nsh/workbench/src/AppWorkspacePages.tsx` | 531 | 工作区状态为 `M`（未在本轮修改） |
| `nsh/workbench/src/quillContract.ts` | 316 | Telegram/Quill 参考契约 |
| `nsh/workbench/src/rossiContract.ts` | 95 | 单一 `rossi` 工作区与导航契约 |
| `nsh/workbench/src/rossiBackend.ts` | 561 | `BreezeFacade` 类型化适配层 |
| `nsh/workbench/src/rossiContract.test.ts` | 138 | 使用 `bun:test` 导入 |
| `nsh/packages/venire-ui/src/components/rossi/BreezeSchemeRenderer.tsx` | 304 | 5 类声明式节点渲染器 |
| `nsh/workbench/pages/rossi/RossiWorkspaceHost.tsx` | 72 | Rossi 子路由宿主 |
| `nsh/workbench/pages/rossi/RossiDiscoverPage.tsx` | 364 | 桌面二级可折叠源侧栏 + 移动切源胶囊 |
| `nsh/workbench/pages/rossi/RossiPluginsPage.tsx` | 205 | 独立插件管理页 |
| `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx` | 181 | 4 分段书架页 |
| `nsh/workbench/pages/rossi/RossiUpdatesPage.tsx` | 148 | 追更与搜索订阅页 |
| `nsh/workbench/pages/rossi/RossiSearchPage.tsx` | 264 | 关联 `NSH-96` 聚合搜索页 |
| `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx` | 176 | 操作绑定与云同步设置面板 |

## 差异清单（NSH 现状 vs Flutter / 卡片规范）

1. **`quillContract.ts` / `App.tsx` / `AppWorkspacePages.tsx` 架构对齐**
   - `quillContract.ts` 以 `tg:` 前缀、仅桌面端（`!isMobileOs`）与 `hideSidebar: true` 嵌入原生 `QuillTelegramTabView`。
   - `rossiContract.ts` 按用户决策 1a/2 仅注册唯一 `ROSSI_WORKSPACE_ID = "rossi"`（`ROSSI_DEFAULT_TAB = "rossi:discover"`），通过 `isHiddenLegacyBreezeWorkspace` 过滤 `breeze.*`（已在 `nsh/workbench/src/freyaSharedStorePersistence.ts:259,483` 调用）。桌面侧栏 3 组 8 项（关闭 Wulfperl 时 7 项），移动底栏 5 槽（`discover`、`bookshelf`、`search`、`updates`、`plugins`）。
   - `AppWorkspacePages.tsx` 在 `isRossiWorkspace()` 时挂载 `RossiWorkspaceHost`（除 `wulfperl`、`downloads`、`settings` 外），并将 `onOpenComicDetail` 桥接至 `props.onOpenExternalDetail`。

2. **`BreezeSchemeRenderer.tsx` vs `vendor/rossi/lib/page/discover/view/discover_scheme_renderer.dart`**
   - 5 类节点均已覆盖：`list`、`chip-list`、`action-grid`、`comic-section-list`、`comic-grid`。
   - **字段键名差异（高优先）**：Flutter `_resolveItems` 读取 `node['key']`，而 NSH `resolveItems` 仅读取 `node.dataKey || node.sourceKey`，缺少 `node.key` 回退，直接消费上游真实 Breeze schema 时会返回空数组。
   - **滚动与虚拟化差异**：Flutter 用 `CustomScrollView` + `SliverGrid.builder` / `SliverList.builder` + `NotificationListener<ScrollNotification>`（90% 触底自动 `onReachBottom`）；NSH 目前为 `Scroll` + `.map()` 全量渲染 + 手动「加载更多」按钮。
   - **显示细节差异**：NSH 尚未接入 `convertChineseForDisplay` 简繁转换；`comic-section-list` 的 `subtitle` 与响应式横向卡片宽度（Flutter `(isTablet ? 200 : 150) * 0.75` vs NSH 固定 `146×196`）尚未对齐；`action-grid` 卡片 NSH 为固定 `width: 112`（Flutter 为 `maxCrossAxisExtent: 150` + `childAspectRatio: m.isMobile ? 0.68 : 0.8`）。

3. **`RossiDiscoverPage.tsx` vs `vendor/rossi/lib/workspace/breeze_workspace_page.dart` & `flutter/modules/module_rossi/lib/module_rossi.dart`**
   - 按决策 1a/2 刻意弃用 `BreezeWorkspacePage` 的多泳道 `SwimlaneWorkspace` / `ControlledEdgeShell`，改用单舞台 + 桌面可折叠源侧栏（`188px` / `56px`）+ 移动底部悬浮切源胶囊。
   - 面包屑子页面（`openComicList` / `openPluginFunction`）当前仅为静态占位文案，尚未真正调用插件分页接口并渲染子页 scheme。
   - `plugins` 仅在挂载时同步读取一次 `listInstalledBreezePlugins()`，`RossiWorkspaceHost` 未把 `RossiPluginsPage` 的变更回调连接到发现页刷新。

4. **`RossiPluginsPage.tsx` 缺口**
   - 已实现：本地 CJS 脚本安装、启停 `Switch`、↑/↓ 排序、移除、`lastLoadError` 展示。
   - 相对卡片描述缺失：插件商店、插件配置表单（`rossiBackend.ts` 已有 `getPluginConfig`/`setPluginConfig` 桥接但 UI 未接线）、调试 URL 编辑与调试入口、插件登录弹窗。

5. **`RossiBookshelfPage.tsx` 缺口**
   - 已实现：4 分段 Chip（收藏/历史/离线下载/云收藏）及标题/来源筛选。
   - 缺失：收藏文件夹 Chip 的 `onPress={() => {}}` 为空操作，未按文件夹筛选；`cloud` 分段为静态提示文案，未拉取已启用插件云端收藏。

6. **`RossiUpdatesPage.tsx` 缺口**
   - 已实现：追更漫画与搜索订阅双视图及本地重查刷新。
   - 缺失：尚未触发远端插件更新检测，仅重读本地 SQLite 快照。

7. **测试框架差异**
   - `nsh/workbench/src/rossiContract.test.ts` 导入 `bun:test`，在 `nsh test --target macos --offline` 下直接报 `Could not resolve 'bun:test'`。

## 文件与函数边界（后续实施建议）

- **契约层**（`nsh/workbench/src/rossiContract.ts`、`freyaSharedStorePersistence.ts`）：保持单一 `rossi` ID 与 `isHiddenLegacyBreezeWorkspace` 过滤规则；不要往 `App.tsx` 堆叠业务代码。
- **数据适配层**（`nsh/workbench/src/rossiBackend.ts`）：保持 `BreezeFacade` 类型化封装、`encodeBreezeCoverUrl`、`buildComicDetailData`、`fetchBreezeChapterPages` 与 `recordBreezeReadingProgress` 单一入口。
- **渲染器组件**（`nsh/packages/venire-ui/src/components/rossi/BreezeSchemeRenderer.tsx`）：后续优先补齐 `node.key` 回退、响应式卡片尺寸与触底分页回调；通用 M3 组件继续复用 `nsh-m3 0.3.3`。
- **页面层**（`nsh/workbench/pages/rossi/`）：保持 `RossiWorkspaceHost` 仅做路由分发；在 `RossiDiscoverPage` 接入子页 scheme 渲染与插件列表刷新；在 `RossiPluginsPage` 补齐配置/调试 URL/商店/登录弹窗；在 `RossiBookshelfPage` 补齐文件夹过滤与云收藏拉取。

## 实测与验收证据

- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status` → `EXIT=0`（`Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`）。
- **Zeron 工具调用**：`/Users/glow/.local/zeron-cli/zeron tool list` → 报错 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`。
- **Bun 契约单测**：`bun test src/rossiContract.test.ts`（`cwd: nsh/workbench`）→ `EXIT=0`，`7 pass, 0 fail, 25 expect() calls`。
- **NSH 离线测试（失败项）**：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/rossiContract.test.ts` → `EXIT=1`（`Could not resolve 'bun:test'`）。
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RossiChromeContract.test.ts` → `EXIT=1`（`error run cargo metadata: No such file or directory`；当前环境未在 `/Users/glow/.cargo/bin/cargo`、`/opt/homebrew/bin/cargo`、`/Users/glow/.local/share/mise/installs/rust/*/bin/cargo` 找到 `cargo`）。
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh93BreezeComicDetailReader.test.tsx` → `EXIT=1`（同上 `cargo metadata` 缺失）。
- **4-Panel Parity（`compare_parity.py`）**：`N/A`（未采集新鲜 Flutter/NSH 同尺寸同状态截图；`nsh/migration/screenshots/rossi_latest/` 目录已存在但本轮未生成新四联图；MAE / Match(<=12) 暂缺）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮为只读盘点）。
- **当前验收结论**：**NOT VERIFIED**（依赖未完成 + `cargo` 缺失 + 缺真实截图与四联图）。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20261231-0738_r237f-hel-nsh95-to-coordinator_nsh95-readonly-audit.md`
- 未修改任何源码、配置、`backlog/` 卡片或共享热点文件。

## 需要对方处理的事项 / 验收步骤

- [ ] 先完成前置依赖 `NSH-92`（修通 `rquickjs_playground` 单测 AC #1）与 `NSH-93`（真机/在线插件章节切页与续读 AC #4）。
- [ ] 在具备 `cargo` 与 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 的环境执行 `nsh test --target macos --offline` 验证 `RossiChromeContract.test.ts` 与 `Nsh93BreezeComicDetailReader.test.tsx`，并将 `src/rossiContract.test.ts` 兼容或拆分至 `nsh/test`。
- [ ] 修复 `BreezeSchemeRenderer.tsx` 中 `resolveItems` 对 `node.key` 的兼容回退、触底自动分页与响应式尺寸。
- [ ] 补齐 `RossiDiscoverPage` 子页 scheme 加载与插件变更刷新、`RossiPluginsPage` 配置/调试/商店/登录弹窗、`RossiBookshelfPage` 文件夹过滤与云收藏拉取。
- [ ] 使用独立 harness 采集桌面/移动端同尺寸同主题同状态 Flutter 与 NSH 原图，并以 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图、记录 `MAE` 与 `Match(<=12)`，确认真机至少一个真实 Breeze 插件完成浏览、收藏与进 Reader 闭环后再升级为 `VERIFIED`。
