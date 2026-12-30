# 20261230-r167_hel-ui-det-bento

- **任务编号**: V29-R167-HEL-UI-DET-BENTO
- **目标文件**: `nsh/packages/venire-ui/src/components/detail/ptilo_detail_bento_cards.tsx`
- **状态**: 已完成源码改动（零编译，构建/测试/提交由宿主机 AGY 兜底）

## 改动摘要
1. **`Tree_PtiloDetailPaneHeaderBar_build`**:
   - 按 `s().isDark` 动态提升顶栏背景不透明度（dark `0.92` / light `0.94`）与边框对比度（dark `0.38` / light `0.32`）。
   - 固定（pin）图标在 `tonal` 激活态切换为 `s().onPrimaryContainer`，关闭（close）图标提升为 `s().onSurface`。
2. **`Tree_PtiloDetailThumbnailDockPill_build`**:
   - 胶囊背景不透明度按明暗模式自适应（dark `0.92` / light `0.95`），边框增强为 dark `0.40` / light `0.32`。
   - 缩略图激活态使用 `s().primaryContainer` + `s().onPrimaryContainer` 粗体数字兜底；非激活边框增强为 dark `0.46` / light `0.38`。
   - 页码网格触发 pill 增加 `1px` `detailHexAlpha(s().primary, dark ? 0.45 : 0.28)` 描边；保留既有 `accessibilityLabel` 与 `accessibilityState={{ selected }}`。
3. **`Tree__PtiloDetailIdentityActionCardState_build`**:
   - 作者头像圆形占位增加动态 `primary` 描边分离度。
   - 下载与收藏 `ButtonGroupItem` 的 `accessibilityLabel` 随 `isDownloading` / `isBookmarked` 动态反映状态（仅复用文件内既有 `tr(...)` key）。
   - 收藏激活态心形图标在亮色模式使用 `s().onPrimaryContainer`、暗色模式使用 `s().primary`，避免低对比度。
   - 下载进度条增加 `accessibilityLabel={tr("detail.downloading_original")}` 与动态 `primary` 描边。
4. **`Tree_PtiloDetailFloatingTopMiniHeader_build` & `Tree__PtiloDetailDragAction_build`**:
   - 顶栏 badge 补充按明暗自适应的背景不透明度与描边；收藏项 `accessibilityLabel` 动态同步 `isBookmarked`。
   - 拖拽导出按钮图标颜色提升为 `s().onSurface`。

## 契约与约束核查
- 所有 `props` interface 与 `export` 函数签名保持 100% 不变。
- 未新增任何未核实导入或 `tr(...)` key，未向 `nsh-m3` 组件传未核实的 `accessibilityState` prop（防止 TS 报错）。
- 未调用 `run_command` / `grep_search` / `list_dir`；未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 或 `done_queue.jsonl`。
