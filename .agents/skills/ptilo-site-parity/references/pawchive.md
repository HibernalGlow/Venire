# Pawchive 原站入口与验收样例

2026-12-13 从 `https://pawchive.pw/posts` 和 `/posts/popular` 的英文公开 HTML 核对侧栏及热门周期。表内路径均相对于原站，登录和注册省略返回参数。登录后菜单来自 HTML 条件项，未实测登录态。以下是入口基线和设计建议，实施前重新确认二级页、移动端、账户权限与新增功能。

## 建议布局

主 Tab 先排「帖子、创作者、收藏」。窄屏保留同一组主入口，低频动作放各自工具菜单。站点首页、导入、账户和社区放站点菜单。再次进入时恢复上次选择。下列每行独立验收，不能只按 Tab 数验收。

| 原站分组与路径 | Ptilo 建议入口 | 核验重点 |
| --- | --- | --- |
| Home `/` | 站点菜单 → 首页 | 保留首页内容与导航，核对联系和 API 文档入口 |
| Posts `/posts` | 帖子 → 浏览与搜索 | 空查询、关键词、标签隐藏与仅看、分页及清空筛选 |
| Posts `/posts/popular` | 帖子 → 热门 | 日期、日周月和翻页，按原站顺序核对 |
| Posts `/dms` | 帖子 → DMs | 单独核对内容类型、搜索和分页，区别于账户审核 |
| Posts `/posts/tags` | 帖子 → 标签 | 浏览、点选回到结果、返回原位置 |
| Posts `/search_hash` | 帖子 → 哈希查询 | 按原站支持的输入类型验证命中、无结果和无效输入 |
| Posts `/posts/random` | 帖子工具 → 随机帖子 | 打开原站随机结果并可返回，不能从已加载页抽取替代 |
| Creators `/artists` | 创作者 → 目录与搜索 | 服务、名称、筛选，进入正确创作者主页 |
| Creators `/artists/updated` | 创作者 → 最近更新 | 核对更新时间与排序，区分帖子发布时间 |
| Creators `/missing` | 创作者 → Missing | 先核对原站列出的对象及动作，再定中文名 |
| Creators `/artists/random` | 创作者工具 → 随机创作者 | 打开创作者主页，返回目录原位置 |
| Account `/favorites` | 收藏 → 创作者、作品 | 分别核对远端列表、增删、分页和重新打开，区分本地导入 |
| Account `/account` | 站点菜单 → 账户 | 按权限核对账户概览和二级操作 |
| Account `/account/register` | 账户 → 注册 | 核对表单、错误提示和返回目标 |
| Account `/account/login` | 账户 → 登录 | 从受限入口登录后返回原上下文 |
| Account `/account/keys` | 账户 → Keys | 核实可用操作，证据中隐藏敏感值 |
| Account `/account/review_dms` | 账户 → Review DMs | 单独核对权限、待处理项及操作结果 |
| Account `/account/logout` | 账户 → 退出 | 取消、确认和私有数据隔离 |
| Importer `/importer` | 站点菜单 → 导入 | 按原站流程核验输入、进展和结果，区别于 Ptilo 收藏导入 |
| Importer `/importer/tutorial` | 导入 → 帮助 | 核对原站 FAQ 和教程，返回保留输入 |
| Community | 站点菜单 → 社区 | 单列 Telegram 与 ThePornDude 外链，复查当前目标 |

## 下钻与接线

- 查 [归档客户端源码索引](archive-clients.md)，优先对照 Archive、Pawstash。Ptilo 的详情页关注、作者页星标、目录收藏共用 `PtiloPawchiveAccountController`。用同一创作者在三个入口交叉增删并检查关注页刷新。登录态对照站点收藏，未登录记录留在本地。作品收藏与作者收藏分开测。

- 从 `vendor/ptilo/flutter/lib/features/search/ptilo_search_pawchive_catalog.dart` 追踪目录气泡、账户和收藏两种视图。核查 `features/library/ptilo_pawchive_creators_view.dart` 的关注列表与全站目录的数据范围，避免混用。
- 创作者主页继续核对作品、标签、链接、公告与关注。帖子详情继续核对正文、内嵌图、附件、评论、收藏和作者跳转。按实际原站补齐独立动作。保留 `service:user:id` 帖子标识和 `booru:pawchive:<service>:<user>` 画师句柄，用两个服务的同号用户验证隔离。
- 检查包含图片、动图和压缩包的同一帖子。缩略图与画廊只消费可渲染媒体，其他附件保留独立访问和采集入口。验证无图帖子仍能打开正文。
- 热门页可用 `date` 和 `period=day|week|month` 选择榜期。分别追踪 UI、桥接参数、脚本实际请求和返回顺序。若脚本只取 `/api/v1/posts?o=…` 再按附件数排序，记录为近似结果，保留原站热门缺口。单个 API 返回 404 不代表网页功能不存在。
- 迁到 Kemono、Coomer 或其他站时重新核对栏目、服务、分页与热门语义。迁到 Booru 时另查标签、池、注释、Wiki、评级等实际能力。通用的是核对方法，各站分别维护映射。
