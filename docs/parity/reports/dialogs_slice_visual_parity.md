# 弹窗 / 底部抽屉（Dialogs Slice）视觉截图对比对账单

- **对账日期**：2026-12-06
- **账本条目 ID**：`ui.dialog.ptilo_{search_filter,mirror_filter,artist_sheet,series_dialog,card_customize_dialog,dock_customize_dialog,thumbnail_bar_customize_dialog,prime_tags_dialog,mute_dialog,reverse_search_dialog,recommended_artists_dialog}`
- **视口与主题**：Desktop `1280×840` Light（本轮实际看图核对的唯一视口）
- **原版基线截图**：`docs/parity/screenshots/dialogs_slice/baseline_desktop_54/55/59/60/61/62/63/64/66/67/68_*.png`
- **Venire 实测截图**：`docs/parity/screenshots/dialogs_slice/venire_desktop_54/55/59/60/61/62/63/64/66/67/68_*.png`
- **核对方法**：用 ImageMagick 把每对 baseline / venire PNG 等比缩放后左右并排（`+append`），逐对实际打开查看。桌面两端原图均为 `1280×840`，无缩放旧图、无插值放大。
- **结论口径**：**未实际看图核对的维度一律写「未核对」，不写 PASS。** 本轮只核对桌面浅色；移动端截图存在但未逐张打开，因此第 6 维统一记「未核对」。

## 六维对账结论（先看总体）

| 核对维度 | 原版 Ptilo (CMP) 表现 | Venire (Flutter) 实测 | 结论 |
| :--- | :--- | :--- | :--- |
| 1. 表面层级与容器 | 暖白 `surfaceBright` 桌面弹窗，半透明暗色 scrim；分组卡为无边框纯色调 | 同为暖白无边框弹窗 + scrim，未见误加 `Card.outlined`；但多处弹窗宽高明显不同于基线 | FIX（几何偏差，见下表 60/67/54） |
| 2. 异形徽章与几何比例 | 画师/系列/推荐卡使用 cookie/flower 等异形徽章与圆角卡片 | 多处退化为普通圆或圆角方徽章；系列弹窗尺寸仅为基线约一半 | FIX（P1） |
| 3. 主视觉微件与预览 | 卡片自定义含 1:1 预览、画师弹窗含 2 列大图网格、标签目录含浅绿/青标签墙 | 预览存在但配色/网格列数/分组方式不同；部分弹窗选项缺失（如 63 仅 P1–P4） | FIX（P1） |
| 4. 排版层级与信息密度 | 标题/副标题/胶囊标签密度固定；54 为双列、63 为 P1–P9 多格 | 54 变单列纵向堆叠；63 缺 P5–P9；多处选项文案与基线不一致 | FIX（P1） |
| 5. 交互态与动效 | 选中态为浅绿 `primaryContainer` 填充；55 选中项为浅绿底 | 55 选中项出现 `✓` 勾选而非浅绿底；67 复制/搜图按钮为描边而非实心 | FIX（P1） |
| 6. 双端视口与深浅主题 | 桌面 1280×840 + 移动 390×844，含浅/深 | 本轮未逐张查看移动端与深色截图 | 未核对 |

## 逐场景实测记录（11 条）

> 「同界面」指两侧标题、主体控件与语义一致，可逐维比较；「不同状态」指同页面但 fixture 数据/展开状态不同，不能据此判 1:1。
> 所有场景的**第 6 维均为「未核对」**，下表不再重复列出。

| 场景 | 账本条目 | 界面是否同一 | 桌面实测发现（1–5 维） | 结论 |
| :--- | :--- | :--- | :--- | :--- |
| `59_dialog_artist` | `ui.dialog.ptilo_artist_sheet` | 同界面 | 基线为橙红花纹圆徽 + 2 列浅青/浅绿大图卡；Venire 为绿色圆角方徽「街」+ 3 列深绿/青绿卡。基线卡片下方有独立标签行，Venire 标签改为图上叠层。画师数 4 vs 3。 | FIX（P1：徽章形状、列数、色板） |
| `61_dialog_card_customize` | `ui.dialog.ptilo_card_customize_dialog` | 同界面 | 基线选项为「图下信息栏 / 图片叠层 / 纯图」，Venire 为「浮层信息 / 下方信息栏 / 纯图概览」；基线预览卡为浅绿渐变，Venire 为深绿渐变；Venire 顶部多关闭 `×`。 | FIX（P1：文案与预览配色） |
| `62_dialog_dock_customize` | `ui.dialog.ptilo_dock_customize_dialog` | 同界面 | 基线 Dock 形态为两行「底部悬浮 / 底部通栏 / 悬浮导航岛」+「悬浮导航岛 / 经典侧栏」；Venire 为「Fushi 侧栏 / 双悬浮岛 / 经典左侧轨」+ 单枚「悬浮导航岛」。选项集合不一致。 | FIX（P1：选项文案/集合） |
| `66_dialog_mute` | `ui.dialog.ptilo_mute_dialog` | 同界面 | 基线标题带红色警告图标，Venire 无；基线画师为「夏きあちゃん・海风中的白色草帽」配青色缩略图，Venire 为「抚云间・屡雾中的白色鸭」配深绿缩略图（fixture 不同）；基线输入框为浅绿胶囊，Venire 为描边圆角框。 | FIX（P1：标题图标、输入框形态） |
| `64_dialog_prime_tags` | `ui.dialog.ptilo_prime_tags_dialog` | 同界面 | 基线为窄高弹窗 + 浅绿/青标签块（下方文字说明）；Venire 为矮宽弹窗 + 紫/蓝/黄/粉柔和色块分组卡。同类标签（原创/风景/女孩子/泳装）文字一致但视觉呈现不同。 | FIX（P1：几何与色板） |
| `68_dialog_recommended_artists` | `ui.dialog.ptilo_recommended_artists_dialog` | 同界面 | 基线 4 位画师、浅青/浅绿渐变卡；Venire 3 位画师、深绿/青绿渐变卡。卡片长宽比接近，作品数与标签不同。 | FIX（P1：色板与条目数） |
| `67_dialog_reverse_search` | `ui.dialog.ptilo_reverse_search_dialog` | 同界面 | 基线弹窗宽约 880px、可容纳 6 行引擎与白色作品卡；Venire 弹窗宽约 450px，布局显著收窄。基线「复制 / 搜图」为实心绿按钮，Venire 为描边按钮。 | FIX（P1：弹窗宽度与按钮态） |
| `60_dialog_series` | `ui.dialog.ptilo_series_dialog` | 同界面 | 基线弹窗约 880×650，Venire 约 460×280，尺寸差约一倍；基线徽章为青色 cookie6，Venire 为青色圆形「C」。空状态文案一致。 | FIX（P1：几何与徽章） |
| `63_dialog_thumbnail_customize` | `ui.dialog.ptilo_thumbnail_bar_customize_dialog` | 同界面 | 基线缩略图槽位为 P1–P9 + 1/16，Venire 仅 P1–P4 + 1/16（P5–P9 缺失）；基线选项为 2–4 列胶囊，Venire 为整行堆叠；基线文案「左側」，Venire「左侧」。 | FIX（P1：缺失 P5–P9） |
| `55_dialog_mirror_filter` | `ui.dialog.ptilo_mirror_filter_sheet` | 同界面 | 排序胶囊基线选中项「收藏顺序」为浅绿填充，Venire 为 `✓` 勾选；基线排序胶囊单行，Venire「随机」换至第二行；弹窗宽度不同。 | FIX（P1：选中态表达） |
| `54_dialog_search_filter` | `ui.dialog.ptilo_search_filter_sheet` | 同界面 | 基线筛选为左右双列紧凑布局，Venire 为单列纵向堆叠、首屏明显更高；基线「隐藏已收藏作品」关闭态为带 `✗` 图标，Venire 为普通描边关闭态。 | FIX（P1：双列→单列） |

## 剩余差异与整改记录

- **2026-12-07 全量 11 项弹窗视觉复刻整改（已代码修复 + 重拍双端 Golden + 逐张看图复验）**：
  - `54_dialog_search_filter`：桌面弹窗扩宽至 `980dp`，改为左右双栏 Bento 纯色调分组卡与单行等宽无勾胶囊，底栏对齐 `最终检索词` 胶囊 + 描边 `关闭` + 实心 `应用并搜索`。
  - `55_dialog_mirror_filter`（拆至 `ptilo_mirror_filter_dialog.dart`）：桌面弹窗扩宽至 `1050dp`，补齐顶/底分隔线，全部筛选项改为无 `✓` 胶囊且单行完整排布。
  - `59_dialog_artist`：桌面弹窗扩至 `1120×680`，头像改为 `M3EShapeKind.clover4Leaf` 异形徽章，2 列作品网格 + 矢量勾选图标消除缺字方块。
  - `60_dialog_series`：桌面弹窗扩至 `1120×700`，空态改为居中 `surfaceBright` 圆角卡片 + 青色 `M3EShapeKind.cookie9Sided` 异形刷新徽章。
  - `61_dialog_card_customize`：去除顶栏 `×`，选项文案与顺序对齐「图下信息栏 / 图片叠层 / 纯图」，居中样张卡，标题最大行数改为无边框胶囊。
  - `62_dialog_dock_customize`：去除顶栏 `×`，补齐平台说明、独立 `surfaceBright` 启动页卡片与「底部悬浮 / 底部通栏 / 悬浮导航岛」+「悬浮导航岛 / 经典侧栏」两行 Dock 形态与 `展开导航岛` 开关。
  - `63_dialog_thumbnail_customize`：预览条补齐 `P1–P9` + `1/16`，4 组选项改为单行等宽横向胶囊，移除顶栏 `×`，完整呈现滑块与角标开关。
  - `64_dialog_prime_tags`：对齐 `540×680` 窄高弹窗、无边框胶囊搜索栏与 3 列柔和色块标签网格。
  - `66_dialog_mute`：标题左侧补齐粉色圆形警告徽章，自定义标签输入框改为无边框 `surfaceContainerHigh` 胶囊输入框。
  - `67_dialog_reverse_search`：桌面弹窗扩至 `1120dp`，标题左侧补齐绿色圆形地球徽章，6 引擎独立圆角卡片，按钮改为 tonal `复制` + 带外链图标的实心 `搜图`。
  - `68_dialog_recommended_artists`：桌面弹窗扩至 `1120×680`、4 位画师，画师头卡片改为 `surfaceBright` + `cookie9Sided` 徽章，作品卡改为浅绿/浅青渐变底 + 矢量爱心图标。
- **待下一轮**：`settings_slice` 其余设置详情分区复刻与移动端/深色视口逐张核对。
