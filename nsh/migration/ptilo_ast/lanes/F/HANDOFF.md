# Group F (`dialogs` + `reactions`) 交接记录

状态：**PARTIAL**（Wave 1 独立叶子适配器已完成离线 `nsh check/build/test --offline` 全绿门禁：**0 type errors / 62.0 KB js / 8/8 passed**；无头截图视觉比对、弹层宿主与剩余 23 个 F 组文件待集成。未修改任何 `.gen.tsx`、共享出口、生成器、宿主、图片详情调用链或其他组文件，未执行 `git commit`）。

## 1. 源与目标路径

### 源（只读）
- `vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart`
- `vendor/ptilo/flutter/lib/features/dialogs/ptilo_mirror_filter_dialog.dart`
- `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_rating_widgets.dart`
- `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_batch_dialogs.dart`
- `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_inline_row.dart`
- `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_filter_section.dart`
- `flutter/packages/venire_design_system/lib/src/venire_more_menu.dart`（只读样式参考）
- `flutter/packages/venire_design_system/lib/src/ui/venire_rating_bar.dart`（只读样式参考）
- 视觉基准目录：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`（相关视图：`search-filter.png`, `tab-keep.png`, `detail-ranking.png`, `library-blockedTags.png`）

### 新增独立适配器
- `nsh/packages/venire-ui/src/components/dialogs/ptilo_dialog_models.ts` — `buildPtiloTagActionMenuItems`（7 项标签菜单 1:1）、`createPtiloDialogSubmitGuard`（单次确认/取消互斥守卫）与图标/焦点恢复类型。
- `nsh/packages/venire-ui/src/components/dialogs/PtiloDialogActionButtons.tsx` — `PtiloDialogCancelButton`、`PtiloDialogConfirmButton`、`PtiloDialogActionRow`（`disabled`、取消不提交、确认仅触发一次、`resetToken` 透传重置、完成后触发 `onRestoreFocus`）。
- `nsh/packages/venire-ui/src/components/dialogs/PtiloTagActionMenuRow.tsx` — `PtiloDialogGlyphIcon`、`PtiloTagActionMenuRow`、`PtiloTagActionMenuList`（`checked`、`danger`、`dividerBefore`、`sectionTitle`、`disabled`、单次触发与 `onRestoreFocus`）。
- `nsh/packages/venire-ui/src/components/reactions/ptilo_reaction_models.ts` — `formatVenireRating`、`snapVenireRating`、`venireRatingAtVertical`、`venireRatingAtHorizontal`、`toggleReactionEmojiId` 与默认反应目录。
- `nsh/packages/venire-ui/src/components/reactions/PtiloReactionRatingItem.tsx` — `PtiloScoreCookieBadgeAdapter`、`PtiloReactionRatingItem`、`PtiloReactionRatingColumnAdapter`（`46×162` 竖向评分柱 + `38×38` 清除徽章、`disabled`、单次提交、清空与 `onRestoreFocus`）。
- `nsh/packages/venire-ui/src/components/reactions/PtiloReactionInlineChip.tsx` — `PtiloReactionEmojiPill`、`PtiloReactionFilterChip`、`PtiloReactionMatchModeRow`（`any/all/exclude`）。

### 隔离测试与配置产物（`nsh/migration/ptilo_ast/lanes/F/`）
- `nsh.json`, `tsconfig.json`, `theme.json -> ../../../../theme.json`
- `App.tsx`, `LaneF.test.tsx`, `HANDOFF.md`

## 2. 可复现命令

```sh
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/F
export PATH="/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin:$PATH"
nsh check --offline
nsh build --offline
nsh test --offline
```

## 3. 测试与实测结果（`nsh 0.11.1 (9b9260c)`）

- **环境备注**：已连接 `/Users/glow/.local/zeron-cli` 与 `/Users/glow/.zeron`（`zeron status` 确认 `Engine: running (pid 47117)`、`IPC: listening on 127.0.0.1:27654`）；`nsh` 二进制位于仓库内 `build/nsh/nsh-latest/bin/nsh`。
- **`nsh check --offline`**：**`✓ No type errors in .`**（0 error）
- **`nsh build --offline`**：**成功**（`62.0 KB js, 157.3 KB bytecode, 54ms`）
- **`nsh test --offline`**：**`8 / 8 passed, 0 failed (158ms)`**
  1. `pure dialog & reaction model helpers match Dart implementations` (3ms)
  2. `menu row respects disabled state, checked/danger semantics, single-fire, and focus restore` (43ms)
  3. `cancel button does not submit, locks confirm, and restores focus` (10ms)
  4. `confirm button fires only once under repeated presses and re-arms after reset` (12ms)
  5. `disabled state blocks cancel, confirm, rating items, and reaction chips` (12ms)
  6. `rating item commits score once, clears to null, and restores focus` (10ms)
  7. `batch reaction dialog disables confirm when selection is empty and toggles match modes` (12ms)
  8. `dark/light theme toggle updates dialog text colors and 390px mobile layout stays within bounds` (8ms)

### 实测发现并修复的缺陷
1. `PtiloTagActionMenuRow.tsx`：`Canvas` 属性误写为 `onDraw`，导致 `nsh check` 报错与运行时 `Error: not a function` → 已修正为 NSH 标准 `draw={(ctx, size) => ...}`。
2. `PtiloDialogActionButtons.tsx`：`PtiloDialogActionRow` 未向子级 `PtiloDialogConfirmButton` 透传 `resetToken`，导致重置会话后确认按钮仍保持单次锁死禁用 → 已补传 `resetToken={props.resetToken}` 并通过用例 4 回归。
3. `LaneF.test.tsx`：NSH 测试引擎对 `accessibilityState.disabled` 节点执行 `app.press()` 会原生抛出 `is disabled`，已改为显式断言 `expectDisabledPress`；分割线 `ptilo_tag_menu_copy_divider` 改用 `app.layout(...) !== null` 断言。

## 4. 分别计数（结构 / 行为 / 视觉）

- **结构（F 组 29 文件，共 1803 节点）**：
  - `out/bulk-coverage.jsonl` 基线：`implemented: 0`、`structural: 383`、`unresolved: 1420`。
  - 本轮 Wave 1 独立适配器覆盖 6 个核心源文件的叶子交互单元：`ptilo_tag_action_menu.dart`（3 unresolved）、`ptilo_reaction_rating_widgets.dart`（10 unresolved, 1 structural）、`ptilo_mirror_filter_dialog.dart`（16 unresolved, 6 structural）、`ptilo_reaction_batch_dialogs.dart`（26 unresolved, 2 structural）、`ptilo_reaction_inline_row.dart`（22 unresolved, 5 structural）、`ptilo_reaction_filter_section.dart`（24 unresolved, 10 structural）。待主负责人注册规则并重生成后才会从 `unresolved` 转 `implemented`。
- **行为**：**8 / 8 passed**（`nsh test --offline` 实跑通过）。
- **视觉**：**0 张**无头截图已对比（待运行 `nsh test --offline --target macos --headless` 截图并与 `nsh/migration/screenshots/flutter_latest/ptilo/` 核对）。
  - 已知视觉差异（预记录）：
    - `PtiloScoreCookieBadgeAdapter` 当前使用圆角超椭圆近似 `Cookie12Sided` 轮廓；
    - `PtiloDialogGlyphIcon` 为轻量 Canvas 线性路径，与 Material/Venire 完整矢量路径存在细微笔画差异；
    - 弹层宿主（遮罩、锚定定位、键盘 `Esc` 捕获与焦点陷阱）由主负责人统一集成。

## 5. 未接线父节点与排除边界

- **未接线父节点（待主负责人集成宿主与副作用）**：
  - `ptilo_tag_action_menu.dart`：`PtiloContextMenuGuard.runExclusive` 与 `showVenireAnchoredMenu` 弹层宿主；
  - `ptilo_reaction_rating_widgets.dart`：`OverlayEntry` 锚定浮层宿主与 `PtiloReactionStore.setRating` 持久化副作用；
  - `ptilo_mirror_filter_dialog.dart`：`PtiloExpressiveDialogShell` 宿主与 `PtiloWorkspaceController` 筛选状态；
  - `ptilo_reaction_batch_dialogs.dart`：`showVenireDialog` 宿主与 `store.batchApplyReactions` / 5 秒 Undo SnackBar；
  - 其余 23 个 F 组复杂弹窗/面板文件留待后续 Wave。
- **只读与禁止边界（均未改动）**：
  - `*.gen.tsx`、`nsh/packages/venire-ui/src/index.ts`、`nsh/theme.json`、`emit.dart`/`bulk_emit.py`、工作台宿主、图片详情完整调用链（`M-detail`）、其他分组文件及 `git commit`。
