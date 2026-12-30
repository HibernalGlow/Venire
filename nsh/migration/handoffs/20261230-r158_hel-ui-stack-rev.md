# R158 Handoff · `hel-ui-stack-rev`

- **Task**: `V29-R158-HEL-UI-STACK-REV` — `PtiloStackReviewPlaygroundAdapter.tsx` 硬编码静态 hex 色值盘点与动态明暗语义色迁移
- **Modified**: `nsh/packages/venire-ui/src/components/quick_review/PtiloStackReviewPlaygroundAdapter.tsx`
- **Status**: Done (待宿主机 AGY 跑 typecheck / 测试 / 构建 / 提交)

## 盘点结果（原 12 处静态 hex）

| 类别 | 数量 | 原色值 | 处理方式 |
| --- | ---: | --- | --- |
| 预览卡前景文字 (`playground_active_card`) | 4 | `#FFFFFF` (页码角标 / 收藏按钮 / 标题 / 标签文字) | **已迁移**至动态语义色 `onCardInk()` |
| 示例作品封面占位底色 (`K_STACK_PLAYGROUND_SAMPLES[].topColor`) | 8 | `#285560`, `#355C4C`, `#2E435A`, `#475B38`, `#2D5D66`, `#5D4C2F`, `#2D4F40`, `#39505C` | **保留**（导出样本数据的作品主色，无对应语义 token，保留区分度与导出契约） |

## 变更摘要

- 引入已在 `ptilo_download_models.ts` 验证存在的 `VENIRE_EXPRESSIVE_SURFACES`（`../../tokens/venire_theme`）。
- 新增 `onCardInk()`：`props.isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.onSurface : VENIRE_EXPRESSIVE_SURFACES.light.onPrimary`（暗色 `#E2E3D8` 柔和抗刺眼，亮色 `#FFFFFF` 保持高对比度）。
- 将 `playground_active_card` 内 4 处 `color: "#FFFFFF"` 全部替换为 `color: onCardInk()`。
- 保留 4 处半透明遮罩/副标题 `rgba(...)`（非静态 hex，维持卡片可读性）。

## 约束自检

- 未改动 `StackPlaygroundSample` / `K_STACK_PLAYGROUND_SAMPLES` / `PtiloStackReviewPlaygroundPaneProps` 导出契约与任何交互逻辑。
- 未新增图标导出名；未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 仅使用 `view_file` / `replace_file_content` / `write_to_file`（零 `run_command` / `grep_search` / `list_dir`）。
- 验证边界：未在本地运行 tsc/build/test，交由宿主机 AGY 兜底。
