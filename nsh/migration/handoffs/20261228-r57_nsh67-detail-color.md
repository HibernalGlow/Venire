# Hand-off: R57 NSH-67 详情页动态颜色全量扫描与收口

- **Task**: `backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md` (`NSH-67`)
- **Round**: `V28-R57-NSH67-DETAIL-DYNAMIC-COLOR`
- **From**: `worker-detail-color`
- **To**: `coordinator`
- **Status**: `PARTIAL`（源码动态色收口已完成；`nsh check --offline` 与四联图截图因沙盒 `/Users/glow/.nsh` 权限 / `os error 17` 及 Zeron IPC 未监听阻塞，待非沙盒终端复验，**不标为 `VERIFIED`**）
- **Date**: `2026-12-28`

## 1. 全量扫描结果（改动前）

扫描范围：`nsh/packages/venire-ui/src/components/detail/`（含全部 86 个 `.ts`/`.tsx` 文件及 `translation/` 下 6 个文件）。

- **已接入 `useVenireExpressiveTheme()` 且零硬编码颜色的核心文件**：
  - `PtiloImageDetailPage.tsx`（602 行）
  - `PtiloDetailSidebarModes.tsx`（636 行）
  - `PtiloDetailSidebarTabsAndOrder.tsx`（481 行）
  - `PtiloDetailTagGroups.tsx`（665 行）
  - `PtiloDetailCommentsAndSwipe.tsx`（690 行）
  - `translation/ptilo_content_translation.tsx`（119 行）
  - `translation/ptilo_detail_translation_action.tsx`（211 行）
  - `translation/ptilo_detail_translation_credentials.tsx`（148 行）
  - `translation/ptilo_detail_translation_scope.tsx`（133 行）
  - `translation/ptilo_detail_translation_settings.tsx`（347 行）
  - `translation/ptilo_translation_route_editor.tsx`（284 行）

- **定位到的真实遗漏点（硬编码旧绿 / 静态暗色回退）**：
  1. `detail_tokens.ts`：`DETAIL_THUMBNAIL_FALLBACK_TINTS` 硬编码 4 个旧绿 hex（`#DDE5D2`、`#BFE9EE`、`#CDE9A3`、`#D8E6C5`）。
  2. `PtiloDetailMediaModules.tsx`：舞台占位背景直接使用 `DETAIL_THUMBNAIL_FALLBACK_TINTS`。
  3. `VenireDetailThumbnailDockPill.tsx`：缩略图占位背景直接使用 `DETAIL_THUMBNAIL_FALLBACK_TINTS`。
  4. `PtiloDetailTranslateAction.tsx`：直接调用 `getDetailScheme(props.isDark())`，完全绕过 `useVenireExpressiveTheme()`。
  5. 9 个子组件存在 **34 处** `const s = () => props.scheme ?? getDetailScheme(true);` 硬编码暗色 Energy 回退：
     - `ptilo_action_controls.tsx`（5 处）
     - `ptilo_artist_and_tag_badges.tsx`（5 处）
     - `ptilo_artist_hero_banner.tsx`（2 处）
     - `ptilo_artist_workspace_header.tsx`（1 处）
     - `ptilo_detail_and_workspace_views.tsx`（1 处）
     - `ptilo_detail_bento_cards.tsx`（5 处）
     - `ptilo_detail_bento_sections.tsx`（9 处）
     - `ptilo_detail_comments_pane.tsx`（1 处）
     - `ptilo_detail_illust_layout.tsx`（5 处）

## 2. 本轮改动清单

1. **`detail_tokens.ts`**：
   - 新增 `getDetailThumbnailFallbackTints(scheme: VenireDetailScheme)`，返回 `[scheme.surfaceContainerHigh, scheme.primaryContainer, scheme.secondaryContainer, scheme.tertiaryContainer]`。
   - 将原 `DETAIL_THUMBNAIL_FALLBACK_TINTS` 标记 `@deprecated`，值改为引用 `VENIRE_EXPRESSIVE_SURFACES.light.*` token（移除 `#DDE5D2`/`#BFE9EE`/`#CDE9A3`/`#D8E6C5` 孤立 hex）。
   - 保留 `getDetailScheme()` 导出 API 以兼容 `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx` 等现有单测与显式 `palette === "ptilo_sage"` 覆盖。
2. **`PtiloDetailMediaModules.tsx`**：舞台占位背景改为 `getDetailThumbnailFallbackTints(props.scheme())`。
3. **`VenireDetailThumbnailDockPill.tsx`**：缩略图占位背景改为响应式 `() => getDetailThumbnailFallbackTints(scheme())`。
4. **`PtiloDetailTranslateAction.tsx`**：移除 `getDetailScheme`，改为 `useVenireExpressiveTheme()` + `detailSchemeFromExpressiveColors(theme().colors, props.isDark())`。
5. **9 个子组件（共 34 处）**：全部替换为：
   ```ts
   const expressiveTheme = useVenireExpressiveTheme();
   const s = () =>
     props.scheme ??
     detailSchemeFromExpressiveColors(expressiveTheme().colors, expressiveTheme().isDark);
   ```

## 3. 改动后复扫结果

扫描 `detail/` 及 `detail/translation/` 全部非测试 `.ts`/`.tsx` 文件：

- 所有 `.tsx` 文件：`hex=0`, `rgb=0`, `tw=0`（零硬编码 hex、零 `rgb/rgba`、零 Tailwind 固定色）。
- `DETAIL_THUMBNAIL_FALLBACK_TINTS` 在业务组件中引用数为 `0`。
- 剩余 `getDetailScheme(` 调用仅 3 处文件：
  - `detail_tokens.ts`（定义处，兼容旧测试与显式 preset API）
  - `VenireDetailBentoSurface.tsx`（4 处，仅当调用方显式传入 `palette="ptilo_sage"` 时触发，默认走 `useVenireExpressiveTheme()`）
  - `VenireDetailTagChip.tsx`（1 处，仅当调用方显式传入 `palette="ptilo_sage"` 时触发，默认走 `useVenireExpressiveTheme()`）

## 4. 验证命令、退出码与阻塞

| 命令 | 退出码 | 结果 / 说明 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`，但 `IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.local/bin/nsh check --offline` | `1` | `error File exists (os error 17)`（沙盒环境下 `/Users/glow/.nsh/` 访问受限：`Operation not permitted`） |
| `/Users/glow/.local/bin/nsh test --offline DetailCustomizerPreviewShowcase.test.tsx` | `1` | 同上 `error File exists (os error 17)` |
| `/Users/glow/.local/bin/nsh test --offline DynamicColorMatrix.test.tsx` | `1` | 同上 `error File exists (os error 17)` |
| `/Users/glow/.local/bin/nsh test --offline DetailImageSession.test.tsx` | `1` | 同上 `error File exists (os error 17)` |

- **未修改边界文件**：未改动 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- **未执行 `git commit`**。

## 5. 待总控 / 非沙盒环境收尾步骤

1. 在非沙盒本地终端运行：
   ```bash
   cd nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test --offline DetailCustomizerPreviewShowcase.test.tsx DynamicColorMatrix.test.tsx DetailImageSession.test.tsx
   ```
2. 确认 Zeron IPC 就绪后，按 `NSH-67` 验收要求补齐暗/亮/Energy/动态色下的真实 Flutter vs NSH 四联图（`compare_parity.py`）并回填 MAE 与 `Match(<=12)`，再更新账本状态为 `VERIFIED`。
