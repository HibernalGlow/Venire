# R146 只读审计：`nsh/workbench/BubblesShowcase.tsx`

- **范围**：`nsh/workbench/BubblesShowcase.tsx` 全文（共 236 行，前 300 行已完整覆盖）
- **约束核对**：只读审计，未修改源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`；未调用 `run_command`/`grep_search`/`list_dir`。

## 1. 硬编码 hex/RGB 颜色与建议主题 token

未发现 `rgb()`/`rgba()` 字面量；容器背景与边框已通过 `getEnergyBubbleScheme(isDark())` 读取 `scheme().surface`、`scheme().surfaceContainerLow`、`scheme().outlineVariant`。仅 `SAMPLE_WORKSPACES` 存在 3 处硬编码 hex：

| 行号 | 当前值 | 上下文 | 建议 token |
| :--- | :--- | :--- | :--- |
| L61 | `"#3186FF"` | `Ptilo` `accentColor` | `workspaceAccent.ptilo`（或 `energyPalette.blue`） |
| L69 | `"#00B853"` | `BooruFlow` `accentColor` | `workspaceAccent.booruflow`（或 `energyPalette.green`） |
| L77 | `"#FFCA00"` | `Unified` `accentColor` | `workspaceAccent.unified`（或 `energyPalette.yellow`） |

## 2. 硬编码中英文文案与建议 `nsh-i18n` key

| 行号 | 当前文案 | 用途 | 建议 `nsh-i18n` key |
| :--- | :--- | :--- | :--- |
| L28 | `"WLOP"` | `SAMPLE_BUBBLES` 画师示例标题 | fixture 保留或 `showcase.bubbles.sample.artist_title` |
| L35 | `"Re:Zero 第八章"` | `SAMPLE_BUBBLES` 小说示例标题 | `showcase.bubbles.sample.novel_title`（可拆 `{chapter}`） |
| L41 | `"全局搜索"` | `special:search` 特殊面板标题 | `bubbles.specialPanel.search` |
| L47 | `"葬送的芙莉莲"` | `SAMPLE_BUBBLES` 漫画示例标题 | `showcase.bubbles.sample.manga_title` |
| L59 | `"Pixiv 独立空间"` | `Ptilo` `subtitle` | `workspace.ptilo.subtitle` |
| L60, L68 | `"1源"` / `"6源"` | `badgeText` | `workspace.badge.sourceCount`（参数化 `{count}`） |
| L67 | `"Booru 多图源空间"` | `BooruFlow` `subtitle` | `workspace.booruflow.subtitle` |
| L75 | `"多源联合空间"` | `Unified` `subtitle` | `workspace.unified.subtitle` |
| L76 | `"联合"` | `Unified` `badgeText` | `workspace.badge.unified` |
| L228 | `"NEXT_STATE"` | AppKit 自动化步进按钮标签 | 保持测试锚点或 `showcase.harness.nextState` |

> 注：`Ptilo`/`PT`、`BooruFlow`/`BF`、`Unified`/`UN`（L57–58、L65–66、L73–74）属品牌名与缩写，无需翻译。

## 3. 平行手搓 M3 组件风险与 `nsh-m3 0.3.3` 复用评估

- **直接依赖**：仅引入 `nsh/base` 的 `Button`（L12，用于右下角 `opacity: 0.01` 的 `NEXT_STATE` 步进触发器），未直接引入 `nsh-m3 0.3.3`。
- **本文件风险（低）**：`BubblesShowcase.tsx` 本身是 236 行的 Dark/Light 基准与动效关键帧驱动壳，未在文件内手搓完整 M3 控件。
- **局部可优化点**：L154–160、L182–188 两个侧栏外壳用裸 `View` 内联 `backgroundColor`、`borderRadius: 16`、`borderWidth: 1`、`borderColor`，可按需评估复用 `nsh-m3` Surface/Card 或形状 token。
- **下游待核查**：真正承担 UI 渲染的 `VenireSidebarWorkspaceBubbles`、`VenireWorkspaceSwitcherPopover`（来自 `../packages/venire-ui/src/components/bubbles`）及缓动函数 `venireEaseOutCubic` / `venireStandardSpatialCurve` 不在本文件范围内，建议在后续审计中核对其对 `nsh-m3 0.3.3` Popover/Surface/Button/Motion token 的复用度。

## 4. 最小单测覆盖建议

1. **状态机循环**：验证 `STATES` 长度为 8（0–1 静态暗/亮，2–7 为 `0..300ms` 关键帧），`stateIdx` 按 `% STATES.length` 回绕且仅 `stateIdx === 1` 为亮色。
2. **插值边界与对称性**：
   - 静态态（`isMotion: false`）：`fastT() === 0`、`popoverEnter() === 1.0`；选中态 `itemSelectionProgress` 为 `1/0`；`barExpandProgress` 正确映射 `collapsed -> 0`、`expanded -> 1`。
   - 动效态（`isMotion: true`）：验证 `motionMs = 0 / 300` 端点值，以及 `artist:wlop`（`1 - t`）与 `novel:rezero`（`t`）的互补过渡。
3. **交互回调**：触发 `onSelectWorkspace` 更新 `activeBubbleId` / `activeWorkspaceId`；触发 `onToggleExpandedBar` 在 `collapsed` 与 `expanded` 间切换。
