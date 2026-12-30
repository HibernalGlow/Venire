# 20261230-r192_neon-qr-parity

- **Task**: `【V29-R192-NEON-QR-PARITY】` 快速回顾壳层 1:1 Flutter 对齐 + macOS 真截图闭环
- **Status**: DONE (`1/1 passed`, `exitCode=0`, 4 张 macOS 真实组件截图)

## 1. 对齐改动（零触碰禁用文件）

1. `nsh/workbench/src/flutter_parity/venire_quick_review/quick_review_widgets.tsx`
   - `QuickReviewBottomBar` 1:1 对齐 Flutter `quick_review_bottom_bar.dart` + `workspace_context_bottom_bar.dart`：移除全宽 docked `Toolbar`，改为单底部居中悬浮超椭圆胶囊（`alignSelf: "center"`, `borderRadius: 999`, `borderCurve: "continuous"`, `surfaceContainerHigh`, `outlineVariant` 1px 描边）。
   - 按钮顺序与 Flutter 一致（`minimize/pop_out` → `prev_batch` / `next_batch` [tonal selected] / `complete_batch` / `end_batch` → `close` → `trailingBubbleSlot`），空动作返回 `null`。
   - 所有 `IconButton` `accessibilityLabel` 统一为 `() => string`。
2. `nsh/workbench/pages/ptilo_quick_review_shell_parts.tsx`
   - `QuickReviewShellStatusBar` 单顶栏紧凑不裁切：收紧 `paddingVertical: 6`、`marginTop: 6`、`columnGap: 8`，左侧元信息区 `flexShrink: 1, minWidth: 0`，右侧按钮区与按钮包装 `flexShrink: 0`，计数精简为 `${artworkCount} 项`。
   - 修复顶栏 `Badge` `containerColor` / `contentColor` 传真实 `scheme().*` 色值，消除 `invalid value for style` 运行时告警与深色模式黑字问题。
3. `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx`
   - 新增 `resolveArtworkCover(a)`，优先解析本地/缓存 `a.cover`（string 或 `ImageAsset`），再回退 `previewUrl` / `pagePreviewUrls[0]` / `pageUrls[0]`，确保真实封面图渲染；修正 `pageCount` 与底栏居中容器。
   - 未触碰 `ptilo_quick_review_page.tsx` 及所有禁止修改热点文件。

## 2. 零原生依赖真截图 Harness 与验证结果

- **Harness**: `nsh/migration/screenshots/group_quick_review_shell_real/`
  - `nsh.json`（零 native 依赖，仅 `nsh-m3: 0.3.3`）、`App.tsx`、`QuickReviewShellRealParity.tsx`（直接挂载真实导出 `PtiloQuickReviewShellPage` + 4 张本地 PNG 封面 + 内存 `FreyaSharedStore` + `M3.theme` 实时深浅色令牌）、`QuickReviewShellRealParity.test.tsx`。
- **执行命令（经 Zeron `glow-air`）**:
  ```bash
  mkdir -p nsh compare && \
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 \
  nsh test -v --target macos --offline QuickReviewShellRealParity.test.tsx
  ```
- **退出码**: `0`（`✓ 1 test: 1 passed, 0 failed (4.0s)`，零样式告警）
- **输出真截图（1920×1440 / 2× Retina）**:
  - `nsh/migration/screenshots/group_quick_review_shell_real/nsh/quick_review_shell_dark.png`
  - `nsh/migration/screenshots/group_quick_review_shell_real/nsh/quick_review_shell_light.png`
  - `nsh/migration/screenshots/group_quick_review_shell_real/nsh/quick_review_shell_options_dark.png`
  - `nsh/migration/screenshots/group_quick_review_shell_real/nsh/quick_review_shell_options_light.png`
- **基线说明**: `flutter_latest/ptilo/desktop/tab-quickReview.png`（1920×1209）为含左侧边栏+右侧详情栏的整页截图，无独立壳层基线，故未跑整页像素 `compare_parity.py`；已逐张目视核验 Dark/Light 主视图与选项抽屉，确认单顶栏不裁切、单底部居中胶囊、真实封面图正常渲染。
