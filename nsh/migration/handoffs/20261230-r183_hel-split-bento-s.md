# V29-R183-HEL-SPLIT-BENTO-S 回执

## 完成内容
- 将 `nsh/packages/venire-ui/src/components/detail/bento_detail_surfaces_parity.tsx` 中 `bookmark_artist_cue.dart` 与 `bookmark_artist_cue_widget.dart` 段落（原 292–650 行）拆至同目录新文件 `bento_bookmark_cue_parity.tsx`。
- 原文件 `bento_detail_surfaces_parity.tsx` 完整再导出全部 13 个符号：
  - 值：`kBookmarkArtistCueDuration`、`kBookmarkArtistCueHoverGrace`、`BookmarkArtistCuePlacement`、`shouldTriggerBookmarkArtistCue`、`BookmarkArtistCueStore`、`resolveBookmarkArtistPlacement`、`BookmarkArtistAnchor`
  - 类型：`BookmarkArtistCuePlacement`、`ActiveBookmarkArtistCue`、`BookmarkArtistCueListener`、`CueRect`、`CueSize`、`CueOffset`、`BookmarkArtistAnchorProps`
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。

## 体量与硬规核对
- `bento_detail_surfaces_parity.tsx`: 941 行 → **497 行**（满足 `<= 520` / `<= 580` 上限）
- `bento_bookmark_cue_parity.tsx`: **374 行**（满足 `<= 580` 上限）
- 硬规扫描：`numberOfLines` / `accessibilityRole` / `errorContainer` / `\boutline\b` / 箭头函数 `style`·`accessibilityLabel`·`accessibilityState` 全部 0 命中；全部 `role="button"` 保留中文 `accessibilityLabel`。

## 验证命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（Engine running pid 695, synced）
2. `wc -l` + Python 硬规正则检查 → `exit_code: 0`（497 行 / 374 行，0 违规）
3. `git status --short nsh/packages/venire-ui/src/components/detail/` → `exit_code: 0`（仅涉及本任务两个文件）
4. `grep -rn ... nsh/workbench/ nsh/packages/venire-ui/src/`（范围过宽含产物）→ 已终止（`exit_code: 9`）

## 后续备注
- `nsh/packages/venire-ui` 无独立 `package.json`（及 `nsh/workbench` 无 `package.json`），未在本次触发全仓 Rust/NSH 重编译。
