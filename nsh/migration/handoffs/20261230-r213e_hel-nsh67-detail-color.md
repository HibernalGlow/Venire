# 20261230-r213e_hel-nsh67-detail-color — NSH-67 详情页动态颜色收口与测试/四联图实测回执

- **任务 ID**：`V29-R213E-HEL-NSH67-DETAIL-COLOR`
- **关联任务卡**：`backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md`（依赖：`NSH-53`、`NSH-37`）
- **执行设备**：`glow-air`（Zeron CLI `running`, `pid 695`, `IPC not listening on 127.0.0.1:27654`；通过 Zeron MCP `run_command` 直接执行 macOS 测试）
- **日期**：`2026-12-30`
- **状态**：`PARTIAL`（**未标 `VERIFIED`**，原因见第 4 节剩余阻塞与风险）
- **禁区核对**：未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`；未执行 `git add` 或提交。

## 1. 静态审计与源码修复（14 个文件，`36 insertions / 36 deletions`）

扫描 `nsh/packages/venire-ui/src/components/detail/` 下全部 126 个非测试 `.ts`/`.tsx` 文件（排除 `.nsh/` 产物目录）：

1. **清零 35 处裸 token 颜色字符串属性**（原违反「禁止裸 token 字符串充当颜色值」规范，涉及 13 个文件）：
   - `PtiloDetailCommentsAndSwipe.tsx`（5 处）→ `theme().colors.{surface,surfaceContainerHigh,surfaceContainerLow,onSecondaryContainer,onPrimary}`
   - `PtiloDetailInspectorPanel.tsx`（8 处）→ `s().{surfaceContainerLow,onSurfaceVariant}`
   - `PtiloDetailMediaModules.tsx`（3 处）→ `props.scheme().{onSurface,onSurfaceVariant,error}`
   - `PtiloDetailMediaModulesParts.tsx`（1 处）→ `props.scheme().onSurfaceVariant`
   - `PtiloDetailSidebarTabsAndOrder.tsx`（4 处，含 `contentColor="onPrimaryContainer"`）→ `themeState().colors.{surfaceContainerLow,primaryContainer,onPrimaryContainer}`
   - `PtiloDetailTagGroups.tsx`（1 处）→ `c().surfaceContainerLow`
   - `PtiloImageDetailPage.tsx`（1 处）→ `scheme().outlineVariant`
   - `PtiloImageDetailPageParts.tsx`（5 处）→ `props.scheme().{onSurface,onSurfaceVariant}`
   - `PtiloReaderDetailAdapter.tsx`（2 处）→ `theme().colors.onSurfaceVariant`
   - `translation/ptilo_detail_translation_action.tsx`（1 处）→ `theme().colors.surfaceContainerHigh`
   - `translation/ptilo_detail_translation_credentials.tsx`（1 处）→ `theme().colors.surfaceContainerHigh`
   - `translation/ptilo_detail_translation_settings.tsx`（2 处）→ `theme().colors.surfaceContainerHigh`
   - `translation/ptilo_translation_route_editor.tsx`（1 处）→ `theme().colors.surfaceContainer`
2. **修复硬编码收藏图标颜色**：
   - `bento_bookmark_cue_parity.tsx:366`：`props.bookmarked ? "#81D4C2" : "rgba(255,255,255,0.72)"` → `props.bookmarked ? s.primary : detailHexAlpha(s.onSurface, 0.72)`
3. **复扫结果**：
   - 裸 token 颜色字符串属性：`35 → 0`
   - `detail_tokens.ts` 之外的硬编码 hex：`2 → 1`（仅保留 `bento_detail_media_parity.tsx:440` 媒体浮层半透黑底 `rgba(0, 0, 0, 0.56)` 上的纯白文字 `"#FFFFFF"`）
   - `getDetailScheme()` 业务组件直调：`0`（仅 `detail_tokens.ts` 定义保留）
   - 空回调占位（`onPress={() => {}}` 等）：`0`

## 2. 验证命令与退出码

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos DetailCustomizerPreviewShowcase.test.tsx DetailImageSession.test.tsx DynamicColorMatrix.test.tsx`（cwd: `nsh/workbench`） | `1` | 24 tests: **22 passed, 2 failed**（`DetailCustomizerPreviewShowcase` 11/11 通过；2 个失败见第 4 节） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos DetailParityShowcase.test.tsx DetailShowcase.test.tsx`（cwd: `nsh/workbench`） | `0` | **9/9 passed**（含 Dark/Light/Energy/Wide 矩阵） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos DetailRealShowcase.test.tsx`（cwd: `nsh/workbench`） | `0` | **2/2 passed**（重新生成 `nsh_latest/detail_real_isolated/*.png`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos PtiloDetailCommentsAndSwipe.test.tsx ...`（cwd: `nsh/packages/venire-ui/src/components/detail`） | `1` | `error: no app around it (an App.tsx or nsh.json)` |
| `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（cwd: `nsh/workbench`） | timeout | `CLIENT_TIMEOUT`（240s 超时未返回） |

## 3. 原图与四联图对比（独立输出目录 `nsh/migration/screenshots/compare/r213e_hel_nsh67/`）

| 场景 | Flutter 原图 | NSH 原图 | 四联图输出 | MAE | Match(<=12) |
| --- | --- | --- | --- | ---: | ---: |
| Desktop Center Dark | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-center.png` | `nsh/migration/screenshots/nsh_latest/detail_real_isolated/detail_real_desktop_center_dark.png` | `nsh/migration/screenshots/compare/r213e_hel_nsh67/detail_desktop_center_dark_4panel.png` | `56.05` | `36.1%` |
| Desktop DockedRight Dark | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png` | `nsh/migration/screenshots/nsh_latest/detail_real_isolated/detail_real_desktop_expanded_dark.png` | `nsh/migration/screenshots/compare/r213e_hel_nsh67/detail_desktop_docked_dark_4panel.png` | `32.33` | `54.3%` |

- `python3` 本机已含 Pillow，直接使用 `python3 nsh/migration/tools/compare_parity.py ...`（`exit 0`）。
- 移动端 `flutter_latest/ptilo/mobile/` 下仅有 `detail-comments.png` 与 `detail-ranking.png`，尚无完整同状态 `detail-main` 基线与本轮对齐截图。

## 4. 剩余风险与待处理项

1. **`nsh-m3 0.3.3` 运行时警告（需总控拍板统一规范）**：`DetailParityShowcase.test.tsx` 输出 `warn Card.containerColor: expected one of "primary" | ..., got "#1A1D16"` 与 `warn Divider.color: expected one of "primary" | ..., got "#44483E"`。因任务规则明确「禁止裸 token 字符串充当颜色值」，本轮保持动态 hex 传入；后续若需消除 `nsh-m3` 类型告警，建议在 `VenireExpressiveThemeProvider` 底层同步覆盖 `M3ThemeProvider` 语义 token 或在薄适配层明确颜色契约。
2. **两项既有单测失败（超出本卡认领范围，未越界改动）**：
   - `DetailImageSession.test.tsx:224`：`R40 rapid artwork switch discards stale detail/comments/image responses` — `expected [] to be undefined`
   - `DynamicColorMatrix.test.tsx:305`：`NSH-37 matrix: expressive_theme energy and non-sage custom seeds do not leak sage green into primary` — `expected 3.833675918369316 to be greater than or equal to 4.5`
3. **四联图视觉差异仍大**：桌面 Center Dark `Match(<=12)=36.1%`、DockedRight Dark `Match(<=12)=54.3%`，远未达到 `>=95%` 门禁（主因是作品图片内容、窗口尺寸比例与部分布局差异）。
4. **`nsh check --offline` 超时**：240s 内未完成，需在非超时/预热 Rust 缓存的终端补跑。
