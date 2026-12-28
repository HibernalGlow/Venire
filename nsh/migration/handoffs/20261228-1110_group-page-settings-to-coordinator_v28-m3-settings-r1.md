# [V28-M3-SETTINGS-R1] PtiloSettingsPage 迁移至 nsh-m3@0.3.3 交接

- **状态**: `PARTIAL`（`nsh check --offline` 与 `nsh build --offline` 均 exit `0` 零类型错误；`nsh test --offline --target macos SettingsPage.test.tsx` 在 `zeron mcp` `120s` 硬上限内完成了 `nsh-m3` 构建并进入 `Building the development host for macOS…` 时超时）
- **变更文件（严格在专属写域内）**:
  - `nsh/workbench/pages/PtiloSettingsPage.tsx`（**951 行**，`<= 1000`）
  - `nsh/migration/screenshots/group_page_settings/nsh.json`（补齐 `"dependencies": { "nsh-m3": "0.3.3" }`）
  - `nsh/migration/screenshots/group_page_settings/nsh.lock`（对齐 workbench `nsh-m3@0.3.3` checksum 与 exports）
- **禁改核对**: 未修改 `nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未 `git commit`。

## 已替换为 `nsh-m3@0.3.3` 的组件

| 原手搓/基础实现 | `nsh-m3` 组件 | 使用位置 |
|---|---|---|
| 手动暗色表面样式壳 | `ThemeProvider` | 页面根节点（传入 calibrated dark `ColorOverrides`） |
| 顶部 `引线 / 画布 / 列表` 切换胶囊 | `ButtonGroup` + `ButtonGroupItem` (`variant="connected"`) | `renderDetailPane` 顶栏 |
| `Pill` 胶囊选项 | `Button` (`variant="tonal"\|"outlined"`, `shape="round"`) | 全部设置分区选项组、`加载并播放`、`打开顶栏定制面板` |
| `Chip` 筛选标签 | `Chip` (`variant="filter"`) | 全部开关标签 |
| `Card` 容器 | `Card` (`variant="filled"`, `radius={18}`) | 全部设置卡片及概览卡片 |
| `Stepper` 加减按钮与滑块 | `IconButton` + `Slider` (`valueIndicator`) | 圆角、边框、阴影、列宽、间距、超时、并发线程 |
| 二态布尔开关 | `Switch` (`icons`) | 过滤水军弹幕、安全 DNS (DoH)、AMOLED 纯黑、动态取色及通用分区启用开关 |
| 折叠侧边导航轨 | `NavigationRail` + `NavigationRailItem` | `renderCollapsedRail()`（保留 20 个 `settings-rail-*` `testID`） |
| Bento 首页搜索框 | `SearchBar` (`size="compact"`, `clearable`) | `renderBentoHome()` |
| 流媒体 URL 输入框 | `TextField` (`variant="outlined"`, `size="compact"`) | `renderFushiMedia()` |
| 权限列表 / API 端点行 | `List` + `ListItem` (`variant="segmented"`) | `renderNetwork()`（App API / OAuth）、`renderPermissions()`（5 项权限） |
| 徽标胶囊 | `Badge` (`inline`) | `Card` 标题、`BentoCardVisual`、权限状态、视口徽标 |
| 分割线 | `Divider` (`orientation="horizontal"`) | `renderFushiMedia()` |

## 保留的领域特有逻辑

- `PTILO_SETTINGS_SECTIONS`（20 个设置分区元数据、关键词、强调色、`cardBg`）。
- `FreyaSharedStore`（`~/.freya/` 单一真源读写与写入错误展示）。
- `CalloutLeaderLines`（`<Canvas>` 贝塞尔引线覆盖层）。
- `BentoCardVisual`（卡片微缩视觉预览）。
- `VenireGlyph`（产品自有语义图标；`nsh-m3/icons` 待后续按符号子集映射）。

## 验证命令与退出码

1. `wc -l nsh/workbench/pages/PtiloSettingsPage.tsx` → `951` 行（exit `0`）
2. `zeron mcp` `run_command`: `nsh check --offline`（in `group_page_settings/`）→ **exit `0`**（`✓ Built the Rust crate nsh-m3 (23.8s)` / `✓ No type errors in .`）
3. `zeron mcp` `run_command`: `nsh build --offline`（in `group_page_settings/`）→ **exit `0`**（`✓ Built App.tsx into .nsh/out (259.0 KB js, 607.6 KB bytecode, 68ms)`）
4. `zeron mcp` `run_command`: `nsh test --offline --target macos SettingsPage.test.tsx`（in `group_page_settings/`）→ **`timedOut: true`（120s 上限）**；输出停在 `✓ Built the Rust crate nsh-m3 (4.0s)` / `Building the development host for macOS…`

## 下一步建议

- macOS development host 首次链接 `nsh-m3` 超过 `zeron mcp` 的 `120s` 单次超时；宿主构建完成后重跑 `nsh test --offline --target macos SettingsPage.test.tsx` 即可回收 9 组截图并核验 `NavigationRail` / `Slider` / `Switch` 交互语义与像素差异。
