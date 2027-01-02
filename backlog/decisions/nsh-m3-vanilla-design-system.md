# NSH Vanilla Design System 基线：nsh-m3 0.5.0

状态：已采纳。适用范围为 NSH 的通用 Material 3 / Material 3 Expressive 组件、主题接入和迁移任务。Flutter Design System 继续作为 Venire 产品语义、token、状态和行为的参照。

## 已锁定实现基线

- `nsh/workbench/nsh.json` 与 `nsh/workbench/nsh.lock` 已锁定 `nsh-m3 0.5.0`（crates.io）。lock checksum 为 `sha256-82b17d51a4bbc6c943d9a5d751893b076c8e706207b74f2f9f4cacbdad4ef73d`。
- 本仓运行时为 `nsh 0.12.0 (7b4d3a7)`。包元数据要求 `nsh >=0.12.0`，并依赖 `nsh-core 0.12.0` 与 `nsh-base 0.12.0`。兼容关系以本仓锁文件、已下载 crate 源码及生成的 `.nsh/types/nsh-m3.d.ts` 为准。
- 早期 0.3.3 的逐项 Flutter AST 对照证据仍保留于 [Flutter Design System → nsh-m3 AST 映射](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。

## 实施约束

1. 通用 M3 控件优先使用 `nsh-m3 0.5.0`。不得新建或平行手搓已有通用控件的 NSH 实现。已有实现和测试证据保留，迁移时按「库组件 → 最薄 Venire 适配 → 领域行为」推进。
2. Flutter AST、双主题及产品 token 决定 Venire 语义。适配层只处理主题角色与宿主颜色注入、旧名称兼容、未覆盖状态、无障碍语义及有证据的绘制差异。工作区路由、Bento/Masonry 布局、业务状态、Energy 专属效果和产品 glyph 词汇仍由 Venire 持有。
3. 不根据同名推定 API 或行为相同。实现前核对锁定版本的 Rust 源码与 `.d.ts`，保留选中、禁用、焦点、键盘、窄屏、减弱动效和业务回调语义。
4. 本地 harness 通过只证明对应测试通过。真实页面接入、Flutter 对照、双主题和交互状态未验证前，任务保持 PARTIAL。

## 上游 #15 已合入项与保留差异

- **已由 `nsh-m3 0.5.0` / `nsh 0.12.0` 原生解决（已替换手写适配）**：
  - 连续圆角 / 超椭圆：`Shapes.curve = "continuous"` 与 `<View style={{ borderCurve: "continuous" }}>` 原生驱动，替代 `VenireSuperellipseSurface` / `VenireSuperellipseButton` 的 `<Canvas>` 贝塞尔绘制。
  - 多档位 `BottomSheet`：`detents` / `initialDetent` / `onDetentChange`、弹簧吸附、28dp→0dp 全屏圆角过渡及顶部滚轮/拖拽连续交接，替代 `VenireExpandableSheet` 的手写遮罩与拖拽状态机。
  - `ListItem` 组合开关/复选：`ListItem` 支持 `role` 与 `accessibilityState`，`Switch` / `Checkbox` 支持 `interactive={false}`，统一整行点击/焦点/无障碍语义并保留指示器动画。
  - 作用域 `MotionConfig`：`ThemeProvider` / `M3.theme()` 支持 `motion: { scheme, springs, reduceMotion }`，可按 Venire 临界阻尼参数覆盖默认空间弹簧并透传减弱动效偏好。
- **保留在 Venire 领域层的部分**：
  - 三态过滤复选框（`none → include → exclude`，`VenireTriCheckbox`）。
  - 分段列表相邻行按压圆角联动纯数学辅助（`resolveSegmentedListCorners`）。
  - 四级动效能力矩阵（`off / reduced / standard / rich`）、12 个语义动效角色与 GPU 预算策略。
  - `ThemeProvider` / `M3.theme` 的宿主动态颜色采集生命周期、Energy shader、Masonry/Bento、workspace 导航、领域 glyph 与具体业务动作。

## 迁移顺序

先核对主题和 token，再迁移低状态通用控件，随后迁移分组、列表、导航和弹层，最后处理复杂形状、动效、Energy 与领域布局。每一步按目标卡所列设备尺寸运行测试，并用实际 Flutter 基线做同尺寸视觉对比。不得因依赖已锁定或映射文档已完成而提前标记页面验收完成。
