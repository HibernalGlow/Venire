# V29-R203-HEL-FIX-DETAIL-LIGHT 回执

- **状态**: `FIXED_READY_FOR_HOST_RECAPTURE`（已完成 3 处真截图缺陷代码修复与静态校验；沙箱无法直接调用 `/Users/glow/.nsh/bin/nsh` 复跑出图，待宿主机无沙箱重截）
- **回执**: `nsh/migration/handoffs/20261230-r203_hel-fix-detail-light.md`

## 根因与修复
1. **Light 模式「标签」卡片 / Tab 条 / 工具栏按钮变黑且「标签」标题不可读**:
   - 实拍 `detail_host_light_floating.png` 与 `detail_host_light.png` 显示：因 `VenireExpressiveThemeProvider` 未向 `nsh-m3` `<ThemeProvider>` 透传 `appearance` 属性，`group_detail_shell_real/nsh-m3.shim.tsx` 内 `currentIsDark` 信号停留在 `true`，导致 `Card` / `IconButton` / `Chip` 保持深黑底色（`#1A1D16` / `#282C24`），而 `c().onSurface` 已切到 Light 深字。
   - `nsh/packages/venire-ui/src/components/detail/PtiloDetailTagGroups.tsx`: 外层 `<Card>` 补显式响应式 `style={{ backgroundColor: c().surfaceContainerLow }}`，保证卡片底色始终与 `c().onSurface` 同步。
   - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.tsx`: 外层 `<Card>` 补显式响应式 `style={{ backgroundColor: themeState().colors.surfaceContainerLow }}`。
   - `nsh/migration/screenshots/group_detail_shell_real/nsh-m3.shim.tsx`: 导出 `setShimAppearance(isDark: boolean)`。
   - `nsh/migration/screenshots/group_detail_shell_real/DetailShellRealParity.tsx`: 通过 `effect(() => setShimAppearance(isDark()))` 同步 shim 主题，使 `Card`/`IconButton`/`Chip` 全量随 Light/Dark 切换。
2. **顶部作品 Tab 胶囊（「晨雾松林与青苔庭院 4P」）折 3 行并上下裁剪**:
   - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarTabsAndOrder.tsx`: 保留 `resolveDetailTabWidth` 契约不动，默认 `standard` 宽度放宽到 `204`；外层栏改 `minHeight: 48`、胶囊改 `minHeight: 38` + `paddingVertical: 4` + `overflow: "hidden"`；标题与副标题文本补 `whiteSpace: "nowrap"`、`overflow: "hidden"`、`textOverflow: "ellipsis"` 及合理 `lineHeight`（未使用 `numberOfLines`）。
3. **`transitionProperty` 复合字符串告警 + 工具栏布局图标回退 `sparkle`**:
   - `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarousel.tsx:242`: `"background-color, opacity"` → `"opacity"`。
   - `nsh/packages/venire-ui/src/components/detail/ptilo_detail_expressive_follow_button.tsx:90`: `"transform, border-radius, background-color, opacity"` → `"opacity"`。
   - `nsh/migration/screenshots/group_detail_shell_real/nsh-m3-icons.shim.ts`: 补齐 `LIST`/`VIEW_SIDEBAR`/`VIEW_COLUMN`/`VIEW_QUILT`/`GRID_VIEW`/`PHOTO_LIBRARY`/`PALETTE`/`TRANSLATE`/`ZOOM_IN`/`ZOOM_OUT`/`ROTATE_RIGHT`/`ROTATE_LEFT`/`COMMENT`/`CONTENT_COPY`/`BLOCK`/`LABEL`/`PUSH_PIN`/`SUBTITLES` 等导出。
   - `nsh/migration/screenshots/group_detail_shell_real/nsh-m3.shim.tsx`: 补齐 `Icon` 内 `glyphMap` 全部工具栏与详情图标映射（且颜色经 `resolveRole` 自适应明暗）。

## 验证证据
- `rg` 静态审计（4 个组件文件）：无 `numberOfLines` / `accessibilityRole` / `background-color, opacity` / `width, background-color, opacity`（`CLEAN`）。
- `git diff --stat` 仅涉及上述 7 个目标文件（`+122 / -10`），未碰 `nsh/workbench/App.tsx`、`expressive_theme.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`done_queue.jsonl`。
- 宿主机复跑出图命令（沙箱无 `/Users/glow/.nsh/bin/nsh` 执行权限）：
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_detail_shell_real
export PATH="/Users/glow/.nsh/bin:/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:$PATH"
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1
nsh test --target macos DetailShellRealParity.test.tsx
```
