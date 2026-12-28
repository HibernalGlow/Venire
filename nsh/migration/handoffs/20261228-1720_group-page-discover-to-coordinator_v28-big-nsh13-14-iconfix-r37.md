# [V28-BIG-NSH13-14-ICONFIX-R37] `venire-ui/src/components/` 44 处缺失图标导出全清零

- **状态**: `VERIFIED_STATIC`（**`GLOBAL_NSH_CHECK_EXIT=0`**，`ICON_EXPORT_ERROR_COUNT=0`，`GLOBAL_TS_ERROR_COUNT=0`！全部 5 个主页面 + 16 个图标组件共 21 文件零报错）
- **改动文件**（12 个组件，共替换 44 处无效 `nsh-m3/icons/rounded` 导入，均保留局部别名零 JSX 侵入）：
  - `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`（5 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`（2 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`（2 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailInspectorPanel.tsx`（4 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（6 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/detail/VenireDetailIdentityActionCard.tsx`（1 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/expressive/VenireControlDial.tsx`（1 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/expressive/VenireTriCheckbox.tsx`（1 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetBoard.tsx`（7 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetCardShell.tsx`（1 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetInspector.tsx`（13 处，括号平衡 OK，`nol=0`）
  - `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetStack.tsx`（1 处，括号平衡 OK，`nol=0`）
- **禁改红线**: 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 验证结果与退出码

- Python 批量替换与括号平衡 / `numberOfLines` 校验：`exit_code=0`（`TOTAL_REPLACED=44`）
- `nsh check --offline`（在 `nsh/migration/screenshots/group_page_discover/` 通过临时 `_r37_check_tmp.tsx` 重导出全部 21 个文件，执行后已删除 `TMP_CLEANED: OK`）：
  - **`GLOBAL_NSH_CHECK_EXIT=0`**
  - **`ICON_EXPORT_ERROR_COUNT=0`**
  - **`GLOBAL_TS_ERROR_COUNT=0`**

## 2. 后续建议

- 所有 `nsh-m3/icons/rounded` 编译阻塞已完全清零；高语义敏感图标（`ADD`/`REMOVE`/`ARROW_UPWARD`/`ARROW_DOWNWARD`/`UNDO`/`WARNING`/`BOX`/`DELETE`/`VISIBILITY_OFF`）后续可按 R35 语义映射建议表逐步桥接至 `VenireGlyph` 既有矢量以提升视觉辨识度。
