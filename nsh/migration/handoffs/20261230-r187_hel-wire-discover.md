# R187 Discover Real UI Alignment — NSH-13（V29-R187-HEL-WIRE-DISCOVER）

- 时间：2026-12-30
- 依据：`nsh/migration/screenshots/group_nsh38_discover_parity/compare/nsh38_discover_{desktop,mobile}_4panel.png`、`20261228-1352_..._nsh38-discover-r10.md`、`20261228-1402_..._nsh38-discfix-r11.md`
- 范围：直接修改正在被 `nsh dev App.tsx` 渲染的真实发现页与 Bento 组件，零孤立文件。

## 1. 修改文件与行数（均 <= 580 行）

- `nsh/workbench/pages/PtiloDiscoverPage.tsx`：`429` 行（+7 / 62 diff lines）
- `nsh/workbench/pages/ptilo_discover_page_bento.tsx`：`520` 行（51 diff lines）

## 2. 真实页面新增 import

- 无新增 import：继续复用既有运行链路中的 `nsh`（`Scroll`/`View`/`Text`/`Image`/`signal`）、`nsh-m3` 与 `../../packages/venire-ui/src/components/expressive`（`VenireExpressiveThemeProvider`、`VenireSuperellipseSurface`、`VenireCoverTintedBentoCard`、`VENIRE_SHAPE_TOKENS`）。

## 3. 用户肉眼可见变化（热重载立即可见）

1. **发现页顶部横栏与窄轨边距**（`PtiloDiscoverPage.tsx`）：
   - 桌面端内边距调整为 `paddingHorizontal: 22` / `paddingTop: 14` / `paddingBottom: 32`，区段间距 `18`，左侧相对 `NavigationRail` 留白更舒展；
   - 移动端顶部收紧至 `paddingTop: 10`（`paddingHorizontal: 14`），并包裹 `DiscoverHeaderBar` 统一顶部横栏上下节奏（`paddingTop: compact ? 2 : 0`, `paddingBottom: 2`, `paddingRight: compact ? 0 : 2`）。
2. **首屏 Bento 行高折叠线对齐**（`PtiloDiscoverPage.tsx`）：
   - 桌面端 Row 1（当前最热）高度 `420 → 432`，Row 2（本月收藏 + Pixivision 特辑）高度 `380 → 392`，避免 Row 3（Shaft 精选榜单）过早挤压首屏；
   - 移动端 `当前最热` `280 → 296`、`本月收藏` `290 → 304`。
3. **当前最热 Bento 卡片节奏**（`ptilo_discover_page_bento.tsx`）：
   - 主卡/副卡列间距 `gap: compact ? 8 : 12`、右侧 `#2`/`#3` 堆叠间距 `gap: compact ? 8 : 10`，微调 `heroCoverH`/`subCoverH` 计算使底部与「热榜 30+」胶囊齐平；
   - 「热榜 30+」胶囊桌面高度 `42 → 44` 并补 `paddingHorizontal: 14`。
4. **最新投稿深青脉冲条**（`ptilo_discover_page_bento.tsx`）：
   - 外框维持 `VENIRE_SHAPE_TOKENS.extraLargeIncreased (28px)`，高度 `186/216 → 188/224`，卡宽 `148 → 150`（桌面）；
   - 响应式内边距 `padding: compact ? 12 : 16`、`gap: compact ? 10 : 12`、左侧锚轨 `width: compact ? 78 : 94`、徽章 `size: compact ? 36 : 40`；
   - 卡片底部信息条内边距调整为 `paddingHorizontal: 10 / paddingTop: 10 / paddingBottom: 9`。
5. **本月收藏橄榄绿 Bento 标题节奏**（`ptilo_discover_page_bento.tsx`）：
   - 外框维持 `extraLargeIncreased (28px)`，内边距 `16 → 18`、纵向间距 `12 → 14`；
   - 标题徽章 `30 → 32`、字号 `18 → 19`、右侧「30 佳作」胶囊 `paddingHorizontal: 12 → 13` / `paddingVertical: 5 → 5.5`。

## 4. 验证与边界

- `bun build` 自检（external `nsh`/`nsh/jsx-dev-runtime`/`nsh/jsx-runtime`/`nsh-m3`/`nsh-m3/icons/rounded`）：
  - `PtiloDiscoverPage.tsx`：Bundled 48 modules in 17ms，`exit 0`
  - `ptilo_discover_page_bento.tsx`：Bundled 44 modules in 9ms，`exit 0`
- 边界：未执行并发 `cargo nsh check`；未改动 `App.tsx`、并行白面鸮会话文件、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`done_queue.jsonl`。
