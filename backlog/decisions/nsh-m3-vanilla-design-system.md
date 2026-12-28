# NSH Vanilla Design System 基线：nsh-m3 0.3.3

状态：已采纳。适用范围为 NSH 的通用 Material 3 / Material 3 Expressive 组件、主题接入和迁移任务。Flutter Design System 继续作为 Venire 产品语义、token、状态和行为的参照。

## 已锁定实现基线

- `nsh/workbench/nsh.json` 与 `nsh/workbench/nsh.lock` 已锁定 `nsh-m3 0.3.3`。lock checksum 为 `sha256-372c79272ff9db1e4683e44ee1f1ad822f8407dceaa097cba11a4020a67d820c`。
- 本仓运行时为 `nsh 0.11.1 (9b9260c)`。包元数据要求 `nsh >=0.11.1`，并依赖 `nsh-core 0.11.1` 与 `nsh-base 0.11.1`。兼容关系以本仓锁文件、已下载 crate 源码及生成的 `.nsh/types/nsh-m3.d.ts` 为准。
- 版本、API 和 Flutter AST 的逐项证据见 [Flutter Design System → nsh-m3 AST 映射](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。该映射记录 28 个已检查节点，并区分直接映射、组合、薄适配和缺口。

## 实施约束

1. 通用 M3 控件优先使用 `nsh-m3 0.3.3`。不得新建或平行手搓已有通用控件的 NSH 实现。已有实现和测试证据保留，迁移时按「库组件 → 最薄 Venire 适配 → 领域行为」推进。
2. Flutter AST、双主题及产品 token 决定 Venire 语义。适配层只处理主题角色与宿主颜色注入、旧名称兼容、未覆盖状态、无障碍语义及有证据的绘制差异。工作区路由、Bento/Masonry 布局、业务状态、Energy 专属效果和产品 glyph 词汇仍由 Venire 持有。
3. 不根据同名推定 API 或行为相同。实现前核对锁定版本的 Rust 源码与 `.d.ts`，保留选中、禁用、焦点、键盘、窄屏、减弱动效和业务回调语义。
4. 本地 harness 通过只证明对应测试通过。真实页面接入、Flutter 对照、双主题和交互状态未验证前，任务保持 PARTIAL。

## 已记录的映射差异

- Flutter `RoundedSuperellipseBorder` 与 `nsh-m3` 已核实的 Shape/radius API 尚无一对一等价证据。需要该轮廓时只增加最小绘制适配，不复制完整控件体系。
- Venire 的空间弹簧基线为临界阻尼，`nsh-m3` 的默认空间弹簧阻尼比为 0.8。不能只按 token 名称替换，须按实际运动参数或行为验收。
- `ThemeProvider` / `M3.theme` 的 API 已核实，宿主动态颜色采集生命周期和平台回退仍需验证。
- 三态选择、领域 glyph、Energy shader、Masonry/Bento、workspace 导航和具体业务动作保持 Venire 领域实现。

## 迁移顺序

先核对主题和 token，再迁移低状态通用控件，随后迁移分组、列表、导航和弹层，最后处理复杂形状、动效、Energy 与领域布局。每一步按目标卡所列设备尺寸运行测试，并用实际 Flutter 基线做同尺寸视觉对比。不得因依赖已锁定或映射文档已完成而提前标记页面验收完成。
