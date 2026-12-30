# 20261230-r182_hel-port-shell-c

- **任务**: V29-R182-HEL-PORT-SHELL-C（`venire_shell_ui` 菜单 / 多窗口宿主 / macOS 语义树 / 阅读器宿主 1:1 复刻）
- **产物**: `nsh/workbench/src/flutter_parity/venire_shell_ui/desktop_and_reader_hosts.tsx`
- **真源**:
  - `flutter/packages/venire_shell_ui/lib/src/venire_desktop_menu.dart`
  - `flutter/packages/venire_shell_ui/lib/src/venire_desktop_multi_window.dart`
  - `flutter/packages/venire_shell_ui/lib/src/venire_macos_semantics.dart`
  - `flutter/packages/venire_shell_ui/lib/src/venire_reader_host.dart`

## 已复刻 Flutter 同名符号

1. `VenireDesktopMenu`
   - 对应 macOS `PlatformMenuBar`（应用 / 工作区 / 窗口三组菜单）。
   - 保留 `✓` 打开态标记、`（新窗口）` 后缀、`⌘1..⌘9` 快捷键与 `⌘\`` 切换下一个工作区窗口。
2. `VenireDesktopMultiWindowApp`（含 `isVenireDesktopWindowingAvailable`）
   - 维护多窗口 `openTargets`、`focusedKey`、共享主题/动效/刷新风格状态与 `VenireWindowServiceLike`。
   - 保留默认窗口尺寸（`rossi: 1280×860`、`ptilo: 1360×880`、默认 `1200×820`）及 macOS 菜单栏装配。
3. `MacOSSemanticsTree`
   - 完整复刻 `_children` / `_parents` 边表、`edgeCount` / `branchCount`、`clear()`、`wrap()`、`apply()`。
   - 保留 Flutter 3.50 嵌套 reparent 边界断边（`cuts`）与先挂新边再剪旧子树逻辑，及独立 hit-test 顺序。
4. `VenireImageReaderHost`（含 `syncPalette` / `prewarm`）
   - 完整实现 `dormant` → `initializing` → `ready` / `failed` 状态机、微任务触发、错误重试与复制报错。
5. `VenireNovelReaderHost`（含 `prewarm`）
   - 完整实现小说阅读器宿主状态机、微任务初始化、fallback 与重试加载。
6. `VenireImageReaderSettingsHost`
   - 保留 `autoInitialize`（`false` 时展示按需加载卡片）、状态切换与设置面板透传。
7. `VenireNovelReaderSettingsHost`
   - 完整实现小说阅读器设置宿主自动初始化、加载态、失败态回退与面板透传。

## 规范自检

- 未调用 `run_command` / `grep_search` / `list_dir`
- 所有 `role="button"` 均带准确中文 `accessibilityLabel`
- 无箭头函数 `style`/`accessibilityLabel`/`accessibilityState`
- 无 `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline`
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 或 `done_queue.jsonl`
- 零编译：交由宿主机 AGY 兜底类型检查与构建测试
