# V29-R187-HEL-WIRE-FOLLOWING 回执

- **日期**：2026-12-30
- **任务**：真实 UI 对齐 · 关注动态页 NSH-79（对照 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png`）
- **改动文件（4 个，均 <= 580 行；+85 / -58）**：
  - `nsh/workbench/pages/ptilo_following_page_header.tsx`（290 行）
  - `nsh/workbench/pages/ptilo_following_page_sections_parts.tsx`（460 行）
  - `nsh/workbench/pages/ptilo_following_page_cards.tsx`（359 行）
  - `nsh/workbench/pages/ptilo_following_page_feed.tsx`（327 行）
  - `nsh/workbench/pages/PtiloFollowingPage.tsx` 未改动（386 行）

## 真实页面新增/调整的 import 与 props

- `ptilo_following_page_feed.tsx`：移除未使用的 `Card` import（原空/错态 `Card` 替换为已导入的 `VenireSuperellipseSurface`），并在分组视图与瀑布流视图向 `FollowingArtworkCard` 透传 `artistAvatar={props.artistAvatars?.[group.id]}` / `props.artistAvatars?.[artistKeyOf(art)]`。
- `ptilo_following_page_cards.tsx`：`FollowingArtworkCard` 新增可选 `artistAvatar?: string | ImageAsset` prop，并传入底部作者胶囊中的 `ArtistAvatarCircle`。

## 用户肉眼可见变化（热重载即见）

1. **顶栏媒体透镜统一无描边 tonal 样式**：移除 `renderLensPill` 未选中态 `1px` `outlineHairline` 边框，与工具栏、画师 Rail 保持一致的柔和圆角填充节奏；品牌图标圆角微调至 `10px/11px`，透镜文字增加 `leading-[15px]` 并收紧间距（桌面 `gap: 5`）。
2. **快捷栏与创作者 Rail 排版密度**：`FollowingTonalPill` 间距收敛至 `5px` + `leading-[15px]`；`FollowingArtistRail` 头像调整为桌面 `24px` / 紧凑 `22px`、左侧内边距 `5px`，更贴合 Flutter `tab-following.png` 胶囊贴合比例。
3. **推荐画师卡片圆角层次**：外层卡片升至 `VENIRE_SHAPE_TOKENS.extraLarge` 且去除 `1px` 描边（`borderWidth={0}`），内边距 `11px`、纵向间距 `9px`，头像与画师名间距 `7px`。
4. **作品卡片与信息流卡片**：暗色模式下作品卡去除 `1px` 硬边框（`borderWidth={props.isDark ? 0 : 1}`），标题字号提至 `12px/15px`，底部作者胶囊扩至 `22px` 高并渲染真实创作者头像（`16px`）；信息流 Bento 卡作者头像微调至 `32px`。
5. **加载/空/错态居中视觉**：三态统一升级为 `VenireSuperellipseSurface`（`extraLarge`、无描边、`minHeight: 240`、`px-[24px] py-[44px]`）居中面板；错态新增 `52x52` `rounded-[18px]` 图标徽章（`surfaceHigh` + `error` 图标），空态图标徽章扩至 `52x52` `rounded-[18px]`，说明文案居中并限宽 `340px`、`leading-[18px]`；空态刷新按钮统一为 `tonal` 变体。

## 自检与边界

- **禁用词检查**：4 个修改文件零 `errorContainer` / `numberOfLines` / `accessibilityRole` / `"outlined"`（`CLEAN`）。
- **红线遵守**：未触碰 `App.tsx`、并行白面鸮文件、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 与 `done_queue.jsonl`。
- **单测说明**：本次未修改任何 `testID` 或对外签名；由于当前受限会话无法直接调用 `/Users/glow/.nsh/bin/nsh` 且 `PATH` 中无 `nsh`/`bun`（`Operation not permitted`），未执行 `nsh test Nsh79FollowingBar.test.ts` 与 `nsh check`，请在本地终端复核。
