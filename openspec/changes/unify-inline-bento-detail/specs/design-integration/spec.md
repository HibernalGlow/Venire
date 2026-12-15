## ADDED Requirements

### Requirement: 统一 Bento 详情面（原地展开与侧栏/浮窗共用）
系统 SHALL 在公共包 `venire_bento_detail` 中提供领域无关的统一 Bento 详情容器与模块原语，同时服务于 Ptilo 作品详情页、Rossi 展墙原地展开与 Rossi 文件管理器原地展开，消除多套平行详情 UI 维护成本。

#### Scenario: Rossi 展墙作品原地展开
- **WHEN** 用户在 Rossi 展墙模式下原地展开一部在线、下载或本地作品
- **THEN** 展开面 SHALL 通过 `venire_bento_detail` 的统一 Bento 详情容器（`inline` 模式）渲染操作区、标签/元数据、简介、画面预览与章节目录模块，复用超椭圆非对称 Bento 卡片、统一区块标题头、Expressive 标签胶囊与统一收起胶囊，并保留作品专属操作按钮与按需章节/预览加载行为

#### Scenario: Rossi 文件管理器原地展开
- **WHEN** 用户在 Rossi 文件管理器展墙模式下原地展开一个目录或文件条目
- **THEN** 展开面 SHALL 通过同一套 `venire_bento_detail` 容器适配渲染：顶部 Hero Bento 卡片承载标题、路径、统计胶囊与文件操作按钮，下方目录浏览器 Bento 卡片使用统一区块标题头承载子项计数、内部缩略图切换胶囊与展开/收起子项胶囊，同时完整保留树快照层级语义与点击打开/箭头展开分离行为

#### Scenario: 跨宽窄屏响应式重排
- **WHEN** 统一 Bento 详情容器在宽屏（`>= 760dp`）或窄屏（`< 760dp`）渲染包含主信息区与画面预览区的模块
- **THEN** 宽屏 SHALL 自动双栏并排展示主信息模块与预览模块，窄屏 SHALL 自动降级为单栏纵向堆叠，且不发生水平溢出或交互丢失
