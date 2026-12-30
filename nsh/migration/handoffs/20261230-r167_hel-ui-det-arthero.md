# Handoff: V29-R167-HEL-UI-DET-ARTHERO

- **Date**: 2026-12-30
- **Task**: `nsh/packages/venire-ui/src/components/detail/ptilo_artist_hero_banner.tsx` UI 改进（动态明暗语义色、操作按钮无障碍标签与状态、空封面兜底清晰度）
- **Status**: 代码已修改，待宿主机 AGY 编译/测试/提交

## Changes
- `nsh/packages/venire-ui/src/components/detail/ptilo_artist_hero_banner.tsx`
  - **动态明暗语义色**：
    - 卡片背景按 `s().isDark` 区分 `surfaceContainerHigh` / `surfaceContainerLow`，边框与 `PRO` 徽章描边使用 `outlineVariant` / `onTertiaryContainer` 分级透明度。
    - 封面遮罩区分有无封面及明暗模式（有封面暗色 `surfaceContainerLowest@0.68` / 亮色 `surface@0.74`，无封面 `primaryContainer@0.20|0.28`），头像描边随封面存在与明暗适配。
    - `tonal` 外部主页与已关注按钮图标改为 `s().onSecondaryContainer` 语义色。
    - 大图预览遮罩与标题胶囊增加明暗透明度及 `outlineVariant` 细边框。
  - **无障碍标签与状态**：
    - 背景封面与头像按钮补充状态化 `accessibilityLabel` 与 `accessibilityState={{ disabled: ... }}`。
    - 外部主页按钮 `accessibilityLabel` 含画师名；关注按钮补充动作提示 `accessibilityLabel` 与 `accessibilityState={{ selected: Boolean(props.isFollowing) }}`。
    - 大图预览背景补充 `accessibilityState={{ disabled: !props.onClose }}`，保存按钮带标题上下文标签。
  - **空封面兜底清晰度**：
    - 无 `backgroundImage` 时在 `surfaceContainer` 底色右上角展示语义配色「暂无封面」胶囊徽章。
    - 大图预览无 `image` 时用 `surfaceContainerHigh` + `outlineVariant` 圆角容器承托「暂无可预览图片」提示。

## Contract & Guardrails
- 全部原有 props/export 契约保持不变（`PtiloArtistHeroBannerProps`、`PtiloArtistImageViewerProps`、`Tree__PtiloArtistHeroBanner_build`、`Tree__PtiloArtistImageViewerDialogState_build`、`Tree__showPtiloArtistImageViewer`）。
- 零新增导入，未碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
- 未执行编译、测试、构建或 git 提交。
