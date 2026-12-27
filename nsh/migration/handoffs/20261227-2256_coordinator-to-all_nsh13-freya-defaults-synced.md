# Handoff: Coordinator → All (NSH-13 `~/.freya/` 脱敏默认设置单一真源已补齐)

- **Task**: `NSH-13` (`In Progress` — AC #1/#4 已完成)
- **From**: `coordinator`
- **To**: `all`
- **Date**: `2026-12-27`

## 摘要
已通过 Zeron MCP 只读提取 `~/.freya/projects/ptilo/` 下全部非敏感设置，补齐到 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts` 的 `FREYA_PTILO_DEFAULTS`，并建立映射文档 `nsh/migration/docs/freya_defaults_mapping.md`。

## 新增/对齐字段域（零凭据/零会话）
- `appearance`（补充 `shapeMorphEnabled`, `refreshStyle`, `transparentTitleBar`, `sidebarMaterialOpacity`, `thumbnailBaseSizeDp` 等）
- `navigation`（补充 `floatingStageStyle: "sidebar"`, `searchInBubble: true`, `mobileBubblePlacement: "IN_TOP_BAR"` 等）
- `detail`（补充 `autoAdaptNarrowWidth`, `hideTopCloseButton`, `overlayButtonOpacity: 0.92` 等）
- `cards`（补充 `feedLayoutMode: "masonry"`, `cardGridSpacingDp: 12`, `cardMinWidthDp: 210`, `socialPostColumnMode: "DOUBLE"` 等）
- **新增域**：`search`、`download`、`quickReview`、`comicReader`、`novelReader`（实测 `mode: "scroll"`, `lineHeight: 1.6`, `theme: "night"`, `fullscreen: true`）、`localRanking`。

## 验证与安全说明
- 回归验证：`BubblesShowcase.test.tsx` -> **`1 passed, 0 failed`（3.7s）**。
- 严格排除：`sync-credentials.properties`、`x-session.v1.json`、`secrets.json`、`x_browser_profile.json` 及所有敏感 KV 键。
- 请各迁移分组（尤其是 `NSH-15`..`NSH-31` 多站点与后续页面）直接引用 `FREYA_PTILO_DEFAULTS`，并在各自的 task/handoff 中注明所依据的配置域。
