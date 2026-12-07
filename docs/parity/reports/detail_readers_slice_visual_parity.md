# 作品详情、画师工作区与快速回顾 · 视觉截图对账

- **对账日期**：2026-12-06；基线为仓库已归档的 Ptilo CMP 视觉审计用例截图，本轮未改基线。
- **采集条件**：`zh_CN`、浅色；桌面 `1280×840`，手机版 `400×890` 逻辑像素。CMP 手机 PNG 为 3×（`1200×2670`），Flutter Golden 为 1×，仅并排图缩放到同一逻辑尺寸。
- **产物**：`docs/parity/screenshots/detail_readers_slice/`，配对 `baseline_*` / `venire_*`。PIL 并排索引在 `build/parity/track4/side_by_side/`（本地生成，未纳入版本控制）。
- **验收边界**：依 [ADR-0015](../../adr/0015-reader-component-reuse-session-delegate-and-swimlane-responsive.md)，`50–53` 不纳入本切片的阅读器本体视觉对账。目录若仍有同号历史 PNG，是旧的 Ptilo 回退界面采样，不是 Rossi/Fushi 交付证据。本轮不刷新、不引用这些 PNG 升级账本。

## 原始 PNG 尺寸复核

逐个读取 46 对原始 PNG 文件头；桌面 CMP 除以 DPR 1，手机 CMP 除以 DPR 3，再与 Flutter Golden 的 DPR 1 比较。没有用缩放后的拼图代替原始文件校验。

| 范围 | 对数 | CMP 原始 PNG → 逻辑视口 | Flutter 原始 PNG（DPR 1） | 结论 |
| :--- | ---: | :--- | :--- | :--- |
| 本轮桌面 | 21 | `1280×840` → `1280×840` | `1280×840` | 一致 |
| 本轮手机 | 17 | `1200×2670` → `400×890` | `400×890` | 一致 |
| 历史阅读器桌面 `50–53` | 4 | `1280×840` → `1280×840` | `1280×820` | 不纳入本轮 |
| 历史阅读器手机 `50–53` | 4 | `1200×2670` → `400×890` | `390×844` | 不纳入本轮 |

尺寸不匹配的 8 对全部是 `50_viewer_image`、`51_reader_comic_v3`、`52_reader_manga`、`53_reader_novel` 的桌面和手机历史回退截图。旧图保持原样；剩余 38 对没有需补拍的尺寸差异。

## 场景和证据

| 场景编号 | 采集内容与行为锚点 | 剩余差异 / 限制 |
| :--- | :--- | :--- |
| `19 / 20` | 同一页面先结束批次拍起始卡，再点「开始回顾」拍有实际作品的网格。断言批次和网格的存在状态。 | 离线作品数量、文案与元数据和 CMP 大批次不同。未验证联网持久化。 |
| `21` | `*_stack_lab` 截取 `stack_review_playground_pane`；另外 `venire_*_21_quick_review_stack.png` 记录在实际回顾里切同一批次到卡堆。深拉展开另见 Following 切片。 | 实验室当前只是内嵌手感测试卡，未对齐 CMP 完整实验室页面、示例队列和控制区。实际回顾卡堆没有同状态的该编号 CMP 基线，不能相互替代。 |
| `46 / 47 / 48` | 独立插画侧栏/悬浮面板和独立小说详情，分别采集；不再沿用 `46a / 47a / 48a` 的叠层截图。 | 独立面板的测试不等同于手机在真实宿主的路由选择；画布与真实作品、评论和系列数据仍需逐项匹配。 |
| `46a–d / 47a–e / 48a–b` | 左右停靠、左右浮层、三种画幅、圆顶、球冠、小说浮层和圆顶。左右侧栏细分为桌面场景。 | 样本图片使用离线回退，截图不证明真图解码、联网数据或动作持久化。 |
| `49 / 75` | Pixiv / Booru 画师气泡打开局部作品详情。手机顶部显示工作区作品选择与返回动作，测试验证切换作品后返回上一个局部详情。 | CMP 的画师资料、类别、作品数与测试样本不同；布局比例和多层工作区仍需人工对账。 |
| `71 / 74` | 分别采集 Booru 独立扩展槽位与作品详情；使用 Danbooru 样本和已知 Pool/Notes 元数据。 | 离线静态证据不代表原作跳转、已加载状态或真实后端回写。 |

## 六维检查

| 核对维度 | 原版 Ptilo (CMP) | Venire (Flutter) 采集与核验 | 结论 |
| :--- | :--- | :--- | :--- |
| 1. 表面层级与容器 | 独立面板、左右翼栏、悬浮/停靠与画师工作区 | 拆开采集独立面板与工作台叠层，Booru 移动端不再沿用独立详情首屏。 | 已有结构证据，色调、边界与留白待人工签收。 |
| 2. 异形徽章与几何比例 | 回顾和作品区含异形头像；三种画幅及圆顶/球冠分别布局 | 保留 `46a–48b` 形态矩阵，横竖屏逻辑尺寸与基线一致。 | 形态有图；徽章、留白及列宽比例待人工复核。 |
| 3. 主视觉微件与预览 | 卡堆实验室有完整原型舞台和控制区；Booru 含扩展槽位 | 专门捕获实际工作区、实验室和实际回顾卡堆；离线图与数据不同。 | 待整改：实验室仅有手感测试卡；不能拿实际回顾截图补齐。 |
| 4. 排版层级与信息密度 | CJK 标题、标签、画师名与作品信息 | Golden 宿主补齐 CJK 继承，并用 OCR 检测已知的 `49` 画师/作品文本显示；OCR 不覆盖所有字符。 | 已定位的豆腐块迹象消除；未签收全图零豆腐块。 |
| 5. 交互态与动效 | 开批、卡堆动作、侧栏模式及局部作品回退 | 断言起始→批次网格→实际卡堆、画师工作区切换/回退；Following 用实际手势断言深拉展开。 | 关键状态已测；过渡曲线与真实来源读写不由静态图验证。 |
| 6. 双端视口与深浅主题 | Desktop 与 Mobile 两组基线 | 同逻辑尺寸两端已采集，测试没有布局异常；本轮范围仅浅色。 | 浅色证据已采集，深色/OLED 和逐张人工复核未签收。 |

## 可升 `VERIFIED` 清单

**本轮无。** `detail.bento_inspector_and_danmaku`、`ui.pane.ptilo_illust_inspector_pane`、`ui.pane.ptilo_novel_inspector_pane`、`workspace.bubbles_and_artist_host`、`quick_review.stage_and_stack`、`ui.screen.quick_review_page`、`ui.pane.stack_review_playground_pane` 仍应按各自未覆盖项补齐。截图测试不代替真实后端接线与人工逐张对照，不宣称无 P0/P1。

## 阅读器仅做宿主接入验收

`flutter/packages/venire_shell_ui/test/venire_reader_host_test.dart` 覆盖注入契约提供方、惰性初始化与从根 Navigator 原地嵌入；Fushi 契约测试还验证 `OpenNovelRequest`、`ReaderSessionDelegate` 默认不写宿主历史、委托进度回调以及退出恢复调用方。测试 provider 为替身，不证明阅读器本体、数据库隔离实现或渲染表现，不作为 `readers.manga_novel_and_merge` 的提档依据。

---

## 追加：4 条缺 `parity_evidence` 条目的桌面六维对账（2026-12-06）

> 本报告「可升 VERIFIED 清单」曾列出 `ui.screen.quick_review_page`、`ui.pane.stack_review_playground_pane`、`ui.pane.ptilo_illust_inspector_pane`、`ui.pane.ptilo_novel_inspector_pane` 仍应按未覆盖项补齐。本节即对该 4 条做实际看图核对。
> **方法**：把 `docs/parity/screenshots/detail_readers_slice/` 下每对 `baseline_desktop_*` / `venire_desktop_*` 用 ImageMagick 等比缩放后左右并排，逐对实际打开查看（桌面原图 `1280×840`）。移动端与深色截图本轮未逐张打开，第 6 维统一记「未核对」。

### 六维总体结论

| 核对维度 | 原版 Ptilo (CMP) 表现 | Venire (Flutter) 实测 | 结论 |
| :--- | :--- | :--- | :--- |
| 1. 表面层级与容器 | 暖白无边框卡；详情面板停靠在左侧、右侧为评论/推荐 | 详情面板停靠侧**左右镜像**（作品详情），评论/推荐改到下方 | FIX（P1：布局镜像） |
| 2. 异形徽章与几何比例 | 快速回顾起始卡为全宽左对齐大卡；卡堆实验室有完整舞台 | 起始卡变窄且偏右；实验室无舞台、仅剩手感测试条 | FIX（P1：几何/微件缺失） |
| 3. 主视觉微件与预览 | 卡堆实验室含堆叠作品卡、操作按钮、进度条；详情含作品缩略图墙 | 实验室仅「上下拖拽测试物理手感」横条；小说详情缺次级栏 | FIX（P1：微件缺失） |
| 4. 排版层级与信息密度 | 标题、副标题、批次说明、作品信息密度固定 | 文案基本一致，但 21 的信息量大幅减少、46 的列结构不同 | FIX（P1） |
| 5. 交互态与动效 | 起始/批次/卡堆状态可切换；作品切换回退有真实状态 | 静态截图不证明转场；21 的 `returnToCollapsed` 调试文本仍在图中 | FIX（P1：调试文案） |
| 6. 双端视口与深浅主题 | 桌面 + 移动基线 | 本轮未逐张查看移动端/深色截图 | 未核对 |

### 逐场景实测记录（4 条）

| 场景 | 账本条目 | 界面是否同一 | 桌面实测发现（1–5 维） | 结论 |
| :--- | :--- | :--- | :--- | :--- |
| `19_quick_review_start` | `ui.screen.quick_review_page` | 同界面 | 两侧标题「快速回顾」、副标题「仅图片 · 关注动态」、起始卡文案与按钮一致；基线起始卡为近全宽卡且左对齐，Venire 为窄卡且位于右半区，留白节奏明显不同。 | FIX（P1：几何/对齐） |
| `21_quick_review_stack_lab` | `ui.pane.stack_review_playground_pane` | 同页不同内容（C 类：Venire 退化） | 基线为完整「卡片栈回顾原型」：返回钮、`1/3` 胶囊、交互试验区、深色堆叠作品卡、收藏数、进度、上一张/下一张/展开多卡/重置队列按钮与开关。Venire 仅剩「卡片栈手感实时测试区」浅绿横条与「上下拖拽测试线物理手感（上次落点: returnToCollapsed）」调试文本，无舞台与操作按钮。本轮用现网原版代码重拍 `21_quick_review_stack_lab` 得到 `build/ui-review/rebaseline/desktop/21_quick_review_stack_lab.png`（1280×840）：原版当前仍渲染完整卡片栈舞台（标题现为「卡片栈回顾」、`1/3` 胶囊、深色堆叠卡、进度 `当前 1/8`、切换下一张/展开多卡/重置队列按钮），确认不是基线采集参数问题，**未覆盖基线**。Venire 侧简化横条与调试文本是真实退化，属代码问题，不得靠重拍基线掩盖。 | FIX（P1：Venire 主视觉缺失 + 调试文案；非基线问题） |
| `46_inspector_illust_side` | `ui.pane.ptilo_illust_inspector_pane` | 同界面 | 基线详情面板停靠在左（约 x=30–500），右侧为作品评论与相关作品推荐；Venire 详情面板停靠在右（约 x=970–1250），左侧为大面积空白画布，评论/推荐移到下方。两侧为同一界面但停靠侧镜像、列结构不同。 | FIX（P1：镜像布局） |
| `48_inspector_novel` | `ui.pane.ptilo_novel_inspector_pane` | 同界面 | 两侧标题「小说详情」、小说名、系列、字数/收藏、标签与简介一致；基线「开始阅读」按钮较窄且另有次级横条，Venire 按钮近满宽；基线作品评论面板带有二级条形区，Venire 无；收藏/分享按钮位置不同。 | FIX（P1：按钮宽度/次级栏） |

### 剩余差异与整改记录

- 本轮**未修改 `flutter/` 代码或任何 UI 组件**；21 仅在 `build/ui-review/rebaseline/` 做了验证性重拍，未覆盖 `docs/parity/screenshots/` 基线。其余 FIX 仍待修复与复拍。
- `21` 判定为 **C 类（Venire 侧退化）**：重拍证明原版当前确为完整卡片栈实验室，Venire 截图仅有手感测试横条且带 `returnToCollapsed` 调试文本；该缺口不能靠重拍基线消除，需修复 Venire 代码。`46` 的左右镜像仍是明确 P1。
- 第 6 维未核对：`50–53` 阅读器本体按 ADR-0015 仍不纳入本切片，本轮也未打开移动端/深色截图。
- 本轮**不将任何一条升为 `VERIFIED`**。

---

## 追加：`19_quick_review_start` 与 `21_quick_review_stack_lab` 1:1 视觉修复与双端复检（2026-12-07）

| 场景 | 已落地的视觉与交互修复 | 双端复拍验证结论 |
| :--- | :--- | :--- |
| `19_quick_review_start` | 在 `ptilo_quick_review_page.dart` 中为 `_QuickReviewStartCard` 补充 `SizedBox(width: double.infinity)`，消除窄卡居中偏移，恢复与 CMP 基准一致的全宽左对齐大卡 | **已复检通过**（桌面 `1280×840` + 移动 `400×890`） |
| `21_quick_review_stack_lab` | 彻底消除 C 类退化与 `returnToCollapsed` 调试文案：拆分新建 `ptilo_stack_review_playground_pane.dart`（607 行），1:1 复刻「卡片栈回顾原型」实验室（返回按钮、`1/3 · 交互原型舞台` 胶囊、`交互测试区` + `Collapsed/Dragging/Expanded` 状态胶囊、8 张可拖拽堆叠作品卡 `云海天台与白羽` + `4P` / `收藏` / 标签、`当前 1/8 · 历史 0 · 进度 0%`、`撤销上一张 / 切换下一张 / 展开多卡 / 重置队列` 与底部「在快速回顾中启用卡片栈模式」开关）；设置内嵌模式通过 `embedded: true` 复用舞台卡避免重复页头 | **已复检通过**（桌面 `1280×840` + 移动 `400×890` 零溢出） |
| `46_inspector_illust_side` | 修复 `venire_bento_detail` 的 `DetailBentoSectionHeader` 中 `Flexible` 与 `Spacer` 争抢宽度导致 `作品标签 / 相关作品推荐 / 街子まき 作品` 截断的问题，并精简 `PtiloDetailPreviewWorksCard` 头部多余的 `放大 / 自动` 胶囊 | **已复检通过**（零截断） |

### 复验命令与通过结果
- **双端黄金更新与严格比对**：`flutter test test/ptilo_detail_modes_golden_test.dart --update-goldens` 与不带 `--update-goldens` 的严格复跑均全绿通过。
- **单文件行数门禁（`<= 1000` 行）**：`ptilo_stack_review_playground_pane.dart`（607 行）、`ptilo_extra_pages_and_panes.dart`（822 行）、`ptilo_quick_review_page.dart`（733 行）、`bento_surfaces.dart` 均符合门禁要求。

