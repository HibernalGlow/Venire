# Handoff: NSH-39 Card Density & Waterfall Columns Showcase (R14)

- **Date**: 2026-12-28 14:11
- **Round**: `V28-NSH39-MATRIX-R14`
- **From**: worker (`group-customization-systems`)
- **To**: coordinator
- **Status**: READY_FOR_LOCAL_VERIFY（文件已落盘，待本机 / Zeron 跑 `nsh check --offline` 与 `nsh test --offline CardDensityCustomizerShowcase.test.tsx`）

## 改动文件清单

1. **新增** `nsh/workbench/CardDensityCustomizerShowcase.tsx`
   - 复用 `nsh-m3@0.3.3`（`Badge`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Divider`）、`PtiloMasonryGrid`（`resolvePtiloWaterfallColumns`、`resolvePtiloGridSpacing`、`normalizePtiloFeedLayoutMode`、`PTILO_WATERFALL_MIN_WIDTH_{MIN,MAX,DEFAULT}`、`PTILO_WATERFALL_SPACING_{MIN,MAX,DEFAULT}`）与 `expressive/`（`VenireExpressiveThemeProvider`、`VenireMotionScope`）。
   - 覆盖能力：
     - 布局模式切换：`瀑布流`（`masonry`） / `单列流`（`stream`）。
     - 卡片比例模式切换：`比例·原图` / `比例·方图` / `比例·竖图` / `比例·横图`。
     - 卡片信息密度样式：`信息·浮层`（`overlay`） / `信息·底部`（`below`） / `信息·极简`（`minimal`）。
     - 列数密度偏移：`列-1` / `列0` / `列+1` / `列+2`（对齐 Flutter `computeVenireAdaptiveColumnCount`，`<520:2, <840:3, <1180:4`，夹紧 `[1, 7]`）。
     - 间距与圆角：`间距4/8/12/20`（`cards.cardGridSpacingDp`，夹紧 `4..24`）、`圆角8/14/20/28`（`cards.cardCornerRadiusDp`，夹紧 `0..32`）。
     - 实时视口宽度预览：`宽·390` / `宽·720` / `宽·1020`。
     - 持久化契约：`cards.feedLayoutMode`、`cards.aspectMode`、`cards.infoStyle`、`cards.densityOffset`、`cards.cardCornerRadiusDp`、`cards.cardGridSpacingDp`、`cards.cardMinWidthDp`（夹紧 `140..320`）。
     - 底部已包含 `mount(CardDensityCustomizerShowcase);`。
2. **新增** `nsh/workbench/CardDensityCustomizerShowcase.test.tsx`
   - 单元测试：验证 `390/720/1020` 自适应列数、`stream` 固定 1 列、`densityOffset` 叠加、`grid` 归一化为 `masonry`、越界夹紧（`densityOffset: 9 -> 2`、`cornerRadiusDp: 40 -> 32`、`gridSpacingDp: 2 -> 4`、`cardMinWidthDp: 90 -> 140`）及持久化回环。
   - UI 交互测试：打开 `./CardDensityCustomizerShowcase.tsx`，验证初始 `当前 3 列`，依次切换 `宽·1020` + `列+1` + `比例·方图` + `信息·底部` + `间距20` + `圆角28` 并保存（断言 `cols:5`、`gap:20`、`r:28`），再切 `单列流` + `信息·极简` 并保存（断言 `cols:1`），最后验证 `重置默认`。
3. **更新** `backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`
   - `references` 补充 `nsh/workbench/CardDensityCustomizerShowcase.tsx`，矩阵中「卡片信息密度 & 瀑布流列数」行状态由 `MISSING_UI` 更新为 `PARTIAL`（标记待本机实测）。

## 命令与退出码

- `date "+%Y%m%d-%H%M"` → `exit 0`（输出 `20261228-1411`）。
- 未在本轮执行 `nsh check` / `nsh test`（当前默认 `PATH` 无 `nsh`，不伪造退出码）。

## 约束遵守确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。

## 待 coordinator / 本机下一步

1. 在本机 / Zeron 执行：
   - `nsh check --offline`（`nsh/workbench`）
   - `nsh test --offline CardDensityCustomizerShowcase.test.tsx`（`nsh/workbench`）
   - 若尚未补跑 R13，同步执行 `nsh test --offline ShapeCustomizerShowcase.test.tsx`
2. 通过后回填 `NSH-39` 矩阵测试退出码，并由唯一集成 owner 在 `App.tsx` 串行合入顶栏 / Dock / 形状 / 卡片密度配置读写。
