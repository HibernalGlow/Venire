# 详情多标签
## 1. 设置与布局
- [x] 1.1 接入作用域、模块顺序和双语设置，flutter test 已覆盖旧配置、序列化与独立设置。Needs Verification 为实机重启。
- [x] 1.2 接入普通和画师详情，flutter test 已覆盖四种位置、悬停、触屏和窄屏保活。Needs Verification 为真机显示。
## 2. 集成
- [x] 2.1 openspec validate --specs --strict 与 task verify:migration 通过。Unknown 为真实双端截图。
范围外（out of scope）为提升迁移状态。
## 3. 封面与直接操作
- [x] 3.1 `venire_side_detail` 标签支持左侧封面与 `VenireSideDetailTabCover`，视觉对齐 Rossi 发现页封面标签。flutter test 已覆盖共享标签条。
- [x] 3.2 接入悬停关闭、中键关闭、右键/长按菜单与桌面拖拽调序；Ptilo 多标签接入关闭其他/关闭右侧。flutter test 已覆盖菜单动作。
- [x] 3.3 `venire_side_detail` 支持标准/紧凑/仅封面/仅标题外观与 `maxLabelWidth`，Ptilo 详情自定义按作用域保存标签外观与 120–280dp 最大宽度；flutter test 覆盖外观切换、截断、序列化与设置写入。
