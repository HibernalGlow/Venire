# Handoff: NSH-39 Shape Customizer Showcase (R13)

- **Date**: 2026-12-28 14:06
- **Round**: `V28-NSH39-SHAPE-R13`
- **From**: worker (`group-customization-systems`)
- **To**: coordinator
- **Status**: READY_FOR_LOCAL_VERIFY（文件已落盘，待本机 / Zeron 跑 `nsh check --offline` 与 `nsh test --offline ShapeCustomizerShowcase.test.tsx`）

## 改动文件清单

1. **新增** `nsh/workbench/ShapeCustomizerShowcase.tsx`
   - 复用 `nsh-m3@0.3.3`（`<Shape>`、`<Card>`、`<Button>`、`<ButtonGroup>`、`<ButtonGroupItem>`、`<Chip>`、`<Badge>`、`<Divider>`）与 `expressive/`（`VenireExpressiveThemeProvider`、`VenireMotionScope`、`VenireShapeScope`、`VENIRE_EXPRESSIVE_SHAPES`、`VENIRE_SHAPE_PRESETS`、`DEFAULT_VENIRE_SHAPE_CONFIG`、`createVenireShapeConfigFromKeyValues`、`resolveSurfaceShapeKind`、`labelForExpressiveShape`）。
   - 覆盖能力：
     - 全局 `VenireShapeScope` + **`morphEnabled`** 开关（关闭时各作用域预览自动回退 `circle`）。
     - **`ON_LAUNCH` / `PERIODIC` / `FIXED`** 三种触发模式切换 + `PERIODIC` 轮换间隔选择（`5s` / `15s` / `30s` / `60s`）。
     - 6 款主视觉预设芯片（`预设·十二瓣饼干` / `预设·九瓣饼干` / `预设·四叶草` / `预设·暖阳` / `预设·花簇` / `预设·柔星`，加 `预设·` 前缀确保与 35 形状选择器文案零冲突）。
     - 5 作用域开关（`头像`、`主视觉`、`空状态`、`徽标`、`媒体角标`）与实时 `<Shape>` 预览。
     - **官方 35 个 M3E 形状选择器**（逐项渲染 `<Shape shape={entry.shape} size={36} />` + 唯一中文标签 `Chip`）。
     - 持久化契约对齐 `createVenireShapeConfigFromKeyValues`：`appearance.shapeMorphEnabled`、`appearance.shapeRandomTrigger`、`appearance.shapeRandomIntervalSeconds`（夹紧 `5..300`）、`appearance.shapeFixedHeroPreset`、`appearance.shapeApply{Avatars,Hero,EmptyStates,Badges,MediaAccents}`。
     - 底部包含 `mount(ShapeCustomizerShowcase);`，确保 `nsh/test` 正常挂载。
2. **新增** `nsh/workbench/ShapeCustomizerShowcase.test.tsx`
   - 单元测试：35 形状去重与 6 预设数量断言、`morphEnabled: false` 回退 `null`、`FIXED` / `ON_LAUNCH` / `PERIODIC` 触发解析差异、`saveShapeConfigToStore` → `readShapeConfigFromStore` 回环与 `interval` 夹紧（`2` → `5`）。
   - UI 交互测试：打开 `./ShapeCustomizerShowcase.tsx`，依次验证 `固定预设` + `预设·四叶草` + `爱心` 保存、`周期轮换` + `15秒` + 关闭 `全局形状开` 保存，以及 `重置默认` 草稿提示。
3. **更新** `backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`
   - `references` 补充 `nsh/workbench/ShapeCustomizerShowcase.tsx`，矩阵中「形状系统 / 设置舞台预览」行登记 `ShapeCustomizerShowcase.{tsx,test.tsx}`（标记**待本机实测**）。

## 命令与退出码

- `date "+%Y%m%d-%H%M" && which nsh || true` → `exit 0`（输出 `20261228-1406`；当前默认 `PATH` 下未找到 `nsh`，故未伪造或宣称运行了 `nsh check` / `nsh test`）。

## 约束遵守确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。

## 待 coordinator / 本机下一步

1. 在本机（或经 Zeron）运行：
   - `nsh check --offline`（`nsh/workbench`）
   - `nsh test --offline ShapeCustomizerShowcase.test.tsx`（`nsh/workbench`）
2. 通过后回填 `NSH-39` 矩阵测试退出码，并在 `App.tsx` 唯一集成阶段将 `freyaSharedStore` 的 `appearance.shape*` 接入全局 `<VenireShapeScope>`。
