# 详情多标签布局
## Context
普通详情已有共享标签栏，画师气泡在整个保活栈外额外挂栏。图片详情独立管理媒体和模块。
## Goals / Non-Goals
让同一导航跟随详情位置与配置。范围外（out of scope）为修改工作区保活策略、主导航与后端协议。
## Decisions
- 复用详情作用域设置与已打开列表，避免引入另一组导航状态。缺字段时使用内联。
- 用共享侧栏组件承载悬停与收起，沿用主题及 venire.DESIGN 的 components.expressive_sheet 和 patterns.retained_workspace_switch。图下和模块位置交给详情布局，避免外层绝对定位遮挡内容。
## Risks / Trade-offs
保活页可能重复展示，限制为当前页。旧顺序缺少新项时保留原有相对顺序。
