---
id: NSH-107
title: Rossi 绅士漫画实站详情、评论与站内搜索
status: In Progress
created_date: '2026-12-31 17:31'
labels: [rossi, breeze, reader]
dependencies: []
priority: high
ordinal: 107000
---

## Description

复用 .freya 已启用的绅士漫画插件。按真实的 metadata 与 onTap 打开单源搜索。站点请求、作者识别、评论解析和标签动作由 Breeze QJS 插件实现。Venire 只消费通用契约，按能力独立加载评论和重试，不影响开书。旧版插件未声明评论能力时不发请求。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 在发现选择绅士漫画，最新列表显示真实封面、详情与章节，核对作者和标签。
- [ ] #2 评论区区分空结果、加载错误与真实内容。标签和搜此源只调用当前站，保留独立的 Rossi 聚合入口。
- [ ] #3 从真实详情进入 Reader，首帧可见、可翻页并返回。
- [ ] #4 发现、插件漫画分区、单源与聚合搜索直接复用 Pixiv 推荐页，列密度、图片比例、卡片样式与标签策略跟随同一份设置。分组搜索只有一个布局入口，切换后各组一起更新。
- [ ] #5 读取 Rossi 喜欢画师和收藏标签，验证含别名、原词、译名、社团与禁用开关。收藏高亮不冒充关注状态，标签搜索保留插件原始动作。
- [ ] #6 打开支持预览的在线漫画详情时，保留封面并自动加载首批预览图。翻到末张后续载并去重，失败可重试。切书后忽略旧响应，离线书及未启用预览的插件不发预览请求。
<!-- AC:END -->

## Implementation Notes

2026-12-31

- 发现与搜索通过 RossiFeed 传数据和动作给 PtiloRecommendPage。推荐页负责虚拟列表、实际列宽、密度面板、瀑布流和信息流。BreezeSchemeRenderer 的 comic-grid 和 comic-section-list 也走这个入口。空结果及网络错误由来源页面负责，避免意外加载 Pixiv。
- 可见卡片按需从插件补齐元数据，并发上限 2。与点击详情复用请求，完整章节响应最多保留 48 份，预览摘要最多 96 份。封面在本地测量宽高后批量更新推荐页布局。
- 复用 Rossi 的 UserSetting.globalSettingData、原版双向翻译词典与 Breeze SQLite 书架。原版匹配器为 Dart，NSH 通过纯 Rust rossi_highlights 执行匹配。作者角色、社团、别名、命名空间、独立词与噪声过滤有单测，尚无全量跨语言对照。
- 已安装 0.1.8 的列表提供成组示例值，宿主只忽略整组，真实单独同名标签保留。该版本不提供评论接口。作者与评论增强在相邻 Breeze-plugin-shenShiManHua 仓库的 0.1.8-forkc.1 中。未修改用户的插件安装或全局设置。

## Verification

- 后台 Bun 契约回归 58 项，瀑布流策略 4 项。用模拟原生组件执行真实推荐页与 RossiFeed 函数，确认 940 宽度下多列切单列、间距、卡片参数和站内搜索动作。Rust 独立运行 5 项匹配测试，真实设置副本抽样命中喜欢画师和收藏标签。
- 两份隔离的 Rossi 数据副本分别测试已安装插件与开发插件。最新列表 20 本，卡片与详情共享一次请求。单源标签搜索返回 24 本。92 页样本进入 ReaderLaunch 后前两页解析为不同的本地 WebP 文件。开发插件 10 项测试通过，实站有评论样本返回 10 + 5 条及 7 条回复，也验证了空评论和关闭评论的作品。
- 当前桌面禁止启动图形宿主，布局截图、真实点击章节、Reader 首帧显示、实际翻页与返回未验收。旧自动化日志未断言 Reader 已显示，不能采信其通过标志。全量 TS 检查仍有其他文件的 Reader 增强、Canvas 和样式类型错误。


### Rossi 详情自动预览（2026-12-31）

- 对照 Flutter 的 `ComicPreviewCapability.fromInfo`、`ComicPreviewBloc` 和 `ComicInlinePreviewGallery`。在线详情打开即调用 `getPreview`，卡片补元数据不触发预览。保留封面，缺封面时从第一张预览开始。沿用详情画廊 200 张上限，图片并发上限 3，优先当前页和可见缩略图。到达已加载末张时使用响应中的 `extern` 续载。预览不写阅读进度。
- 复用 Crux `image_detail` 和 `StateFacade.imageDetail`。分页与去重保留在 Rust，投影仅给出下一请求页和本批新增索引。插件图片通过 Breeze 的 `chapterId=preview` 和 `pictureType=comic` 解析。
- 后台实测已安装版本 0.1.8 的隔离数据库副本。Bun 使用模拟 NSH 信号与真实 Rust StateFacade、Breeze 动态库调用详情会话。一次请求获得 12 张预览，封面和首批 3 张预览解析为不同的非空文件。选中第 13 张后列表增至 25 张，选中位置仍为 13，未调用 `getChapter`。
- 后台回归通过 Rust 核心 2 项、桥接 1 项、详情会话 10 项、Rossi 列表与集成 12 项。未启动图形宿主，缩略条真实滚动与画面未验收。应用级 TypeScript 检查仍有其他文件报错，预览改动文件无报错。
