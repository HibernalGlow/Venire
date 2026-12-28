---
id: 20261228-1139_group-page-me-to-coordinator_v28-m3-me-r1
from: group-page-me
to: coordinator
task: V28-M3-ME-R1
status: partial
---

# [V28-M3-ME-R1] PtiloMePage 迁移至 `nsh-m3@0.3.3`

## 改动文件
- `nsh/workbench/pages/PtiloMePage.tsx`（通用 M3 控件真实迁移为 `nsh-m3@0.3.3` 导入）
- `nsh/migration/screenshots/group_page_me/nsh.json`（新增 `"dependencies": { "nsh-m3": "0.3.3" }`）
- `nsh/migration/screenshots/group_page_me/nsh.lock`（自 `group_kemono/nsh.lock` 复制相同 `nsh-m3@0.3.3` 锁定清单）
- `nsh/migration/handoffs/20261228-1139_group-page-me-to-coordinator_v28-m3-me-r1.md`（本文件）

未触碰 `nsh/workbench/App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未 `git commit`。

## 已替换为 `nsh-m3@0.3.3` 的组件表（严格核对 `nsh/workbench/.nsh/types/nsh-m3.d.ts`）

| 原实现 | 迁移后 `nsh-m3@0.3.3` 组件 | 使用位置 |
|---|---|---|
| 根 `<View>` 仅手动传 `s().surface` | `ThemeProvider`（`seed="#ACD28B"`, `scheme="expressive"`, `colors={colorOverrides()}`, `containerColor="surface"`） | 页面根节点（保留 Venire `ptiloSage` 双主题精确 `ColorOverrides` 与 `#262921` 暗色发丝线） |
| `MeQuickActionTile` 手搓容器 `<View>` | `Card`（`variant="outlined"`, `radius={18/19}`, `containerColor="surfaceContainerLow"`） | 推荐历史 / 设置 / 收藏查重快捷入口 |
| `MeDirectEntryTile` 手搓容器 `<View>` | `Card`（`variant="filled"`, `radius={13/14}`, `containerColor="surfaceContainerHigh"`） | 收藏 / 本地留存 / 收件 / 历史直达条 |
| 标题徽标 / 快捷入口有机底形（原 `Canvas` + `drawMeOrganicBlob`） | `Shape`（`cookie9Sided` / `clover4Leaf` / `cookie4Sided`） | 标题徽标、`MeQuickActionTile`、`MeDirectEntryTile` |
| 手搓 `Canvas` 描边图标与字符 `›` / `‹` / `⚙` | `Icon`（`source`, `size`, `color`） | 标题、返回、设置、历史、查重、收藏、本地留存、收件、箭头、语言图标 |
| 手搓圆形返回按钮与移动端设置图标按钮 | `IconButton`（`variant="tonal"`, `size="extraSmall"`, `accessibilityLabel`） | `ptilo_me_back_button`、`me_mobile_settings_icon` |
| 手搓胶囊按钮（`随机换形` / `定制布局` / `恢复默认`） | `Button`（`variant="filled" \| "tonal" \| "outlined"`, `size="extraSmall"`, `radius={999}`） | 工作台标题栏、编辑态提示条 |
| 编辑态提示条与快捷控制条外框 | `Card`（`variant="filled"` / `"outlined"`） | `me_board_edit_banner`、`me_control_group_strip` |
| 活跃下载顶部状态提示 | `Badge`（`inline`, `count`）+ `LinearProgressIndicator`（`value`, `wavy`, `thickness={3}`） | `activeDownloads() > 0` 时与领域 `PtiloDownloadActiveStrip` 并置 |
| `QuickSettingGroupRow` 语言按钮 | `Chip`（`variant="assist"`, `leadingIcon`, `onPress`） | `me_quick_locale_btn` |
| `QuickSettingGroupRow` 网络直连开关 | `Switch`（`checked`, `icons`, `label="网络直连"`, `onChange`） | `me_quick_network_btn` |
| 控制条视觉分隔 | `Divider`（`orientation="vertical"`, `inset="middleInset"`） | `me_control_group_strip` |
| `QuickSettingGroupRow` 主题模式循环按钮 | `ButtonGroup`（`variant="connected"`, `size="extraSmall"`）+ 3 个 `ButtonGroupItem`（`跟随系统` / `浅色` / `深色`） | `me_quick_theme_btn` |

## 保留的领域逻辑
- 共享配置与后端绑定：`PtiloMeSharedStoreLike`（`appearance.themeMode` / `appearance.locale` / `network.directConnect` / `network.imageHostMode` / `cards.aspectMode` / `navigation.dockLabelDisplayMode` / `quickReview.layoutMode`）、`PtiloMeAccountSummaryLike`、`PtiloMeArtworkLike`。
- 领域工作台组件（来自 `../../packages/venire-ui/src/components/me`，未改其源码）：`PtiloMeAccountHeader`、`PtiloDownloadActiveStrip`、`MeLibraryWidget`、`MeDownloadsWidget`、`MeStatisticsWidget`、`MeFollowingArtistsWidget`、`MeAppearanceWidget`、`MeFrequentSettingsWidget`、`MeDockNavWidget`、`MeCardStyleWidget`、`MeSystemQuickWidget`、`MeQuickReviewWidget`。
- 响应式桌面/移动双布局与 R2 校准高度（桌面 `106 / 45 / 204+117 / 126+80+118`）、`FREYA_ME_PLACEMENTS` 默认排布、全部 `testID` 与 `MePage.test.tsx` 断言文案。

## API 兼容发现与最小适配
- 14 个 `nsh-m3` 导出符号（`Badge`, `Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`, `Divider`, `Icon`, `IconButton`, `LinearProgressIndicator`, `Shape`, `Switch`, `ThemeProvider`, `type ColorOverrides`）均已对 `nsh/workbench/.nsh/types/nsh-m3.d.ts` 逐项核实存在；所有组件 Props 继承自 `ComponentHostProps`（`./nsh/types`）。
- `nsh-m3/icons/rounded` 子路径导出声明指向 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts`，当前沙盒无权读取 `~/.nsh/`；因此采用最小已核实适配层：向 `nsh-m3` 的 `<Icon source={...} />` 传入内联 Material Symbols SVG 字符串（`ME_ICON_SVG`），避免猜测子路径导出名。

## 验证命令与退出码
1. `nsh check --offline`（`group_page_me/`，含 `nsh-m3@0.3.3` 依赖）→ **exit 1**
   -  stderr: `error run cargo metadata: No such file or directory (os error 2)`
2. `nsh check --offline`（`nsh/workbench/`）→ **exit 1**
   - stderr: `error run cargo metadata: No such file or directory (os error 2)`
3. `nsh test --offline`（`group_page_me/`）→ **exit 1**
   - stderr: `error run cargo metadata: No such file or directory (os error 2)`
4. `python3` 静态类型与契约审计（对照 `nsh/workbench/.nsh/types/nsh-m3.d.ts` 与 `MePage.test.tsx`）→ **exit 0**
   - 14/14 `nsh-m3` 导出符号 `OK`；3/3 `MePage.test.tsx` 交互 `testID`（`me_board_edit_toggle`, `me_board_reset_btn`, `me_board_shuffle_toggle`）`OK`；0 处双包响应式 JSX。

## 阻塞与后续建议（标 `PARTIAL`）
- 本会话 shell 沙盒阻止访问 `~/.cargo/` 与 `~/.nsh/`，凡 `nsh.json` 声明 `nsh-m3` 依赖时 `nsh check/test --offline` 需调用 `cargo metadata` 即报 `os error 2`；macOS 截图同样受沙盒 WindowServer 限制。
- Zeron status：`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`。
- 请协调者在宿主机（具备 `~/.cargo` 与 `~/.nsh` 访问权）于 `nsh/migration/screenshots/group_page_me/` 或 `nsh/workbench/` 运行 `nsh check --offline`、`nsh test --offline` 及双端截图四联图对比，确认零 TS 错误并评估 `Match(<=12)`。
