# Design

## Context

参见 `proposal.md` 与 `specs/creator-profile-workspace/spec.md`。当前 `VenireCreatorPageHost` 只负责跨模块按 provider 分发页面，`VenireProfileHeroBanner` 与 `VenireCreatorHeaderCard` 是局部展示件，均不拥有完整页面布局。

## Goals / Non-Goals

**Goals:**
- 在 `venire_design_system` 提供完整资料页工作区，统一顶栏、身份头部、标签切换和主体视口。
- 将布局作为单一公共组件接入 Ptilo 画师资料页和 X 用户资料页，页面分别传入自己的资料字段、标签和内容。
- 不将站点数据模型或业务动作迁入公共包。

**Non-Goals:**
- 不统一作品与动态卡片、不迁移数据加载器、不更改 X 服务行为。
- 不修改 `venire.DESIGN`，沿用 `artist_workspace` 契约。

## Decisions

- 新增 `VenireCreatorProfileWorkspace`，将页面框架作为完整组件管理 Scaffold/安全区、返回与标题行、资料头部、标签条和滚动主体。接口接收资料展示字段、头部动作、标签选项以及当前标签内容构建器。
- 页面保留各自的数据状态和副作用。Ptilo 画师页由既有 artist controller 生成头像、数据、标签和 sliver 内容；X 页面由 `XUserPresenter` 生成用户头部、标签及帖子列表。
- Ptilo 画师 controller 保存插画页的 `nextCursor` 并追加去重后的下一页；滚动加载沿用 `PtiloRecommendationPaging`，首屏内容不足以滚动时仍显示显式加载按钮。
- `VenireCreatorPageHost` 继续仅承担创作者页路由注册，不将它扩展成布局组件，避免混淆调度和 UI 所有权。
- 选择完整框架组件作为复用边界；只共享头部/标签等零件会继续让页面各自维护外层结构。另一个备选是把整个业务画师页搬入公共包，这会让公共层依赖 Ptilo 数据及状态，违反包边界。

## Risks / Trade-offs

- [不同内容需不同滚动模型] → 公共工作区提供主体视口插槽并支持 sliver 内容，调用方负责具体内容与分页控制。
- [迁移可能触及画师页复杂操作栏] → 保留 Ptilo 操作栏和 controller，只替换页面框架的布局责任。

## Migration Plan

先实现公共完整工作区和包级测试，再迁移 X 用户资料页与 Ptilo 画师资料页并增加集成断言。迁移可按页面逐一回退到既有布局，不改变数据持久化。
