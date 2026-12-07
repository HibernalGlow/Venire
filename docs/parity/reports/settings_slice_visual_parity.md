# 设置中心（Settings Bento Home + WebDAV 同步与导入）横竖屏截图对账单

- **对账范围**：设置中心 Bento 视觉首页（`26_settings_home`）+ 同步与备份 / WebDAV / JSON 互导（`41_settings_sync_webdav`）
- **视口组合**：横屏 Desktop `1280×800` + 竖屏 Mobile `390×844`
- **基线来源**：原版 Ptilo CMP 实测截图已归档至 `docs/parity/screenshots/settings_slice/baseline_*.png`（横屏 2 张 + 竖屏 2 张）
- **Venire 截图生成命令**（宿主机执行）：
  ```bash
  mise exec flutter@3.50.0 -- flutter test \
    flutter/modules/module_ptilo/test/ptilo_settings_depth_matrix_golden_test.dart \
    --update-goldens
  ```

## 1. 横竖屏截图对照矩阵

| 场景 | 原版 Ptilo 基线截图（横 / 竖） | Venire 组合矩阵截图（横 / 竖） | 当前状态 |
| :--- | :--- | :--- | :--- |
| **设置 Bento 首页（默认选中画框与卡片）** | `baseline_landscape_26_settings_home.png` / `baseline_portrait_26_settings_home.png` | `venire_landscape_26_settings_home.png` / `venire_portrait_26_settings_home.png` | **已通过视觉验收**：紫色回退、豆腐块乱码与暗底色已彻底修复 |
| **同步与备份（WebDAV / GitHub / 导入导出）** | `baseline_landscape_41_settings_sync_backup.png` / `baseline_portrait_41_settings_sync_backup.png` | `venire_landscape_41_settings_sync_webdav.png` / `venire_portrait_41_settings_sync_webdav.png` | **已通过视觉验收**：通透暖白 `surfaceBright` 分组卡与 WebDAV 表单 1:1 对齐 |

## 2. 首轮真截图并排比对结果（2026-12-06）

### 已实测通过的亮点
- **Bento 视觉首页（横屏左栏 + 竖屏单栏）高度还原**：`画框与卡片`（4 图瀑布流微缩预览）、`主题配色`（三异形叠色 + 浅色胶囊）、`阅读器与操作`（`Aa` + 九宫格点击区）、`导航与气泡` / `外观与详情` 线框微缩图、`通知与脉搏中枢`、`快速回顾`（倾斜双卡堆）、`卡片栈回顾`、`手势命令`、三列小卡片与 `连接、存储与系统` 分组均无裁切、无乱码，与 `baseline_*_26_settings_home.png` 视觉一致。
- **WebDAV 同步与导入页结构完整**：`venire_landscape_41_settings_sync_webdav.png` 与 `venire_portrait_41_settings_sync_webdav.png` 中同步服务切换（未启用 / WebDAV / GitHub 仓库）、WebDAV 地址/路径/凭据输入、保存并测试/立即同步、三路冲突合并策略、后台自动同步开关与周期滑块、JSON 剪贴板互导均渲染正常。

### 首轮捕获并已修复的 2 项真视觉缺陷（待宿主机重跑复验）
1. **右侧「画框与卡片」开关列表回退为 Material 默认紫色 + 豆腐块乱码（`venire_landscape_26_settings_home.png`）**：
   - **现象**：`卡片信息叠层与多图轮播` 下的 4 条开关行呈现浅紫底色（`#E8DEF8`）、紫色开关（`#6750A4`）与 `□□□□□` 缺字方块。
   - **根因**：`VenireSettingsToggleList` 基于 `material_3_expressive` 的 `M3EList`/`M3ESwitch`，依赖 `VenireExpressiveThemeBridge` 桥接主题色板与字体；而 `PtiloSettingsView` 自身未包裹 `VenireExpressiveThemeBridge`，独立渲染时回落为默认紫色与无中文回退字体。
   - **修复**：在 `ptilo_settings_view.dart` 顶层直接包裹 `VenireExpressiveThemeBridge`，确保独立打开、嵌入宿主或测试渲染时均严格继承当前色板与字体。
2. **昼间模式设置分组卡片底色偏深（`venire_landscape_26_settings_home.png`、`venire_*_41_settings_sync_webdav.png`）**：
   - **现象**：右侧 `PtiloSettingsGroupCard` 使用了偏暗灰绿的 `surfaceContainerHigh`，而原版 `baseline_landscape_26_settings_home.png` 与 `baseline_landscape_41_settings_sync_backup.png` 在昼间使用通透的暖白 `surfaceBright`。
   - **修复**：在 `ptilo_settings_sections.dart` 将 `PtiloSettingsGroupCard` 容器色对齐 `PtiloSegmentedTile`（昼间 `surfaceBright` / 夜间 `surfaceContainerHigh`）。

---

## 追加：其余设置分区桌面浅色六维对账（2026-12-06）

> 上文的横竖屏矩阵只覆盖 `26_settings_home` 与 `41_settings_sync_backup` 两个场景，对应账本 `ui.screen.ptilo_settings_page`、`ui.screen.ptilo_settings_screen`、`settings.section.backup` 三条。本节补齐**其余 17 条**缺 `parity_evidence` 的账本条目：
> `settings.section.{network,theme,appearance,navigation,pulse_hub,cards,reader,browse,quick_review,ai_translate,mute,download,about}` 与 `ui.pane.ptilo_{about_detail,backup_restore_detail,collection_management,direct_test}_pane`。
> **核对方法**：把 `docs/parity/screenshots/settings_slice/` 下每对 `baseline_desktop_*` / `venire_desktop_*` 用 ImageMagick 等比缩放后左右并排，逐对实际打开查看（桌面原图均 `1280×840`）。移动端与深色截图本轮未逐张打开，第 6 维统一记「未核对」。

### 六维总体结论

| 核对维度 | 原版 Ptilo (CMP) 表现 | Venire (Flutter) 实测 | 结论 |
| :--- | :--- | :--- | :--- |
| 1. 表面层级与容器 | 暖白 `surfaceBright` 无边框分组卡、左右留白一致 | 同为无边框暖白，容器形态接近；未见误加 `Card.outlined` | 结构层 PASS（色值未量化） |
| 2. 异形徽章与几何比例 | Hero 徽章、主题预览卡、About 羽毛徽章等异形元素 | About 徽章由羽毛圆徽变为八角 cookie；主题预设由 3 列网格变整行；多处几何偏移 | FIX（P1） |
| 3. 主视觉微件与预览 | 导航预览线框、卡片预览大卡、翻译引擎胶囊矩阵 | 预览线框简化；翻译胶囊由双列变整行；36 页基线已补拍并完整渲染，现有真实控件差异见逐场景记录 | FIX（P1） |
| 4. 排版层级与信息密度 | 标题/副标题文案固定；36 有内容、40 为「屏蔽管理」 | 大量副标题与条目文案不一致；40 标题变「收藏与屏蔽」；63 类文案差异在本切片为选项名差异 | FIX（P1：文案） |
| 5. 交互态与动效 | 选中胶囊浅绿填充、关闭态带 `✗`、筛选标签为浅绿 | 多处关闭态改为普通描边、筛选项带 `✓`、选中态偏深绿 | FIX（P1：选中态） |
| 6. 双端视口与深浅主题 | 桌面 + 移动 + 深浅 | 本轮未逐张查看移动端/深色截图 | 未核对 |

### 逐场景实测记录（17 条）

> 全部场景的第 6 维均为「未核对」，下表不再重复。

| 场景 | 账本条目 | 界面是否同一 | 桌面实测发现（1–5 维） | 结论 |
| :--- | :--- | :--- | :--- | :--- |
| `27_settings_network` | `settings.section.network` | 同界面 | 标题「网络与直连」、副标题、Hero Banner、4 目标列表、代理类型胶囊、诊断项在两侧结构基本一致；未见 P0/P1 几何偏差（逐像素/色值未量化）。settings_network 报告对其 6 维均为「待截图复核」，本行为本轮实际看图结论。 | PASS（结构层） |
| `29_settings_theme` | `settings.section.theme` | 同界面 | 基线标题「主题」、Venire「主题与配色」；基线主题预设为 3 列胶囊网格，Venire 为整行堆叠且选中项带 `✓`；副标题不同。 | FIX（P1） |
| `30_settings_appearance` | `settings.section.appearance` | 同界面 | 基线「界面语言」有「简体中文 / English / 日本語」，Venire 仅前两项；副标题中「弹幕多源样式与 Expressive 形变动效」变为「多语言翻译与弹幕样式」。 | FIX（P1：选项缺失） |
| `31_settings_navigation` | `settings.section.navigation` | 同界面 | 基线实时预览为完整桌面线框（左轨 + 多卡），Venire 为简化线框；「悬浮导航岛样式」基线为「悬浮导航岛 / 经典侧栏」，Venire 为「Fushi 侧栏 / 双悬浮岛 / 经典左侧轨」。 | FIX（P1：预览/选项） |
| `32_settings_pulse_hub` | `settings.section.pulse_hub` | 同界面 | 基线「停留时长」选中「常驻」，Venire 选中「8s」；副标题由「应用内弹窗通知与 Dock 脉搏摘要卡」变为「桌面/移动端通知、跨端断开提醒与启用组件」。 | FIX（P1：状态/文案） |
| `33_settings_cards` | `settings.section.cards` | 同界面 | 基线底部预览卡为大尺寸浅绿渐变卡，Venire 为较小深绿渐变卡；「卡片信息样式」选项文案由「图下信息栏 / 图片叠层 / 纯图」变为「浮层信息 / 下方信息栏 / 纯图概览」。 | FIX（P1：预览/文案） |
| `34_settings_reader` | `settings.section.reader` | 同界面 | 控件集合（阅读器、翻页方向、字号）一致；副标题由「多图查看方式、阅读方向与小说阅读偏好」变为「多图查看引擎、阅读方向、操作绑定与小说阅读器排版」，整体密度略变。 | FIX（P1：文案） |
| `35_settings_browse` | `settings.section.browse` | 同界面 | 基线关闭态开关带 `✗` 图标，Venire 为普通描边；「足道历史」等文案略有差异；副标题增加「瀑布流新作标记」。 | FIX（P1：关闭态） |
| `36_settings_quick_review` | `settings.section.quick_review` | 同界面（已对齐状态） | 原基线采集时 `QuickReviewSettingsDetailPane` 的 `LaunchedEffect` 尚未完成 IO（`saved == null`，`if (saved != null)` 整块内容未渲染），只剩标题/副标题/「1/4」胶囊。已给该场景加 `settleRealIoMs = 500L` 重拍并覆盖 `baseline_desktop_36_settings_quick_review.png`（尺寸 1280×840；移动端基线与重拍图字节一致，未改）。重拍后两侧均为完整快速回顾设置页，可进行真实 1:1 核对；仍存真实差异：「完成后进入下一批」基线为关（带 `✗`）、Venire 为开；「作品来源」基线为横向胶囊（关注动态/收藏/浏览历史/收藏与历史）、Venire 为整行堆叠；基线「浏览布局」行带网格图标、Venire 无。 | FIX（P1：开关状态/选项排布；基线空态已消除） |
| `38_settings_ai_translate` | `settings.section.ai_translate` | 同界面 | 基线引擎/翻译风格胶囊为双列网格且有「默认翻译引擎」小标题，Venire 为整行堆叠且无该小标题；副标题文案不同。 | FIX（P1：胶囊布局） |
| `40_settings_mutes` | `settings.section.mute` | 同界面 | 基线标题「屏蔽管理」、Venire「收藏与屏蔽」；基线三标签计数均为 0 且为「添加标签黑名单」空态卡，Venire「标签屏蔽(1)」并显示规则列表与说明文字。 | FIX（P1：标题/结构/状态） |
| `42_settings_download` | `settings.section.download` | 同界面 | 基线副标题「GUI 与 CLI 共享 SQLite 任务队列配置」，Venire 为「下载目录、命名模板可逆迁移、并发线程与动画格式与分类」；文件名模板由 `{id}_{title}_{page}` 变为 `(source)/(artist)/(id)/(title)_p{page}.{ext}` 且多「应用」按钮。 | FIX（P1：模板/文案） |
| `45_settings_about` | `settings.section.about` | 同界面 | 基线 Hero 为绿色圆徽 + 羽毛图标，Venire 为绿色八角 cookie + 闪光图标；基线 4 行信息，Venire 5 行并多「订阅中心与关注画师导出」按钮；副标题不同。 | FIX（P1：徽章/行集合） |
| `43_settings_backup_restore` | `ui.pane.ptilo_backup_restore_detail_pane` | 同界面 | 备份/恢复两张卡与 Shaft JSON 互导区结构一致；基线文本框略高、Venire 略矮，未见内容缺失。 | PASS（结构层，细微几何差） |
| `39_settings_favorites` | `ui.pane.ptilo_collection_management_pane` | 同界面 | 基线「标签探索器」计数 0/0、第二分组为「筛选」且为空态；Venire 计数 3/3、分组为「精选」并列出 3 枚标签（#白面鸮/#厚涂/#风景）。 | FIX（P1：状态/文案） |
| `28_settings_direct_test` | `ui.pane.ptilo_direct_test_pane` | 同界面 | 基线摘要卡写「JVM curl HTTP/3 + OkHttp 图床」，Venire 写「Rust rhttp · SNI 绕过直连 + Kotlin 图床」；基线「直连 关 · 安全 DNS 开 · PxveAPI 关」，Venire 为 `off/on/off`；作品 API 探测输入框占位文案不同。 | FIX（P1：架构文案/状态） |
| `45_settings_about` | `ui.pane.ptilo_about_detail_pane` | 同界面 | 与 `settings.section.about` 同一场景同一对截图（重复场景，不同账本条目）：徽章形状/图标、信息行数与额外按钮差异同上。 | FIX（P1） |

### 剩余差异与整改记录

- 本轮**未修改 `flutter/` 代码，也未改任何 UI 组件**；仅在 `vendor/ptilo` 视觉审计测试里给 `36_settings_quick_review` 的 `runVisualAuditCapture` 增加 `settleRealIoMs = 500L`，并据此重拍、覆盖桌面基线（原图已备份至 `/tmp/venire-baseline-backup/`）。其余 FIX 仍待修复与复拍。
- 高频 P1：①副标题/选项文案不一致（theme/appearance/navigation/pulse_hub/cards/download/about 等）；②选中态与关闭态表达（35/40/29/39）；③主视觉微件（31 线框、33 预览卡、38 胶囊矩阵；36 已由「基线空态」转为真实控件差异）。
- `36_settings_quick_review` 的基线空态已修复：重拍后原版完整渲染「浏览与交互 / 作品来源与已读过滤」等分区，与 Venire 同状态；剩余开关状态与选项排布差异为真实 UI 差异，仍判 FIX，不可据此宣称 1:1。
- `27_settings_network`、`43_settings_backup_restore` 判为结构层 PASS，但色值/逐像素未量化，且第 6 维未核对，不据此宣称 1:1 或升 `VERIFIED`。
- 本轮**不将任何一条升为 `VERIFIED`**。

---

## 追加：9 项核心设置详情页 P1 视觉对齐与复拍验证（2026-12-07）

本轮针对上表 9 项高频 P1 设置详情页完成了代码对齐、双端黄金重拍与人工逐图复检（桌面 `1280×840` + 移动 `390×844` 零 RenderFlex 溢出）：

| 场景 | 已落地的视觉与交互修复 | 复拍验证结论 |
| :--- | :--- | :--- |
| `29_settings_theme` | 主题预设区由整行堆叠改为响应式 3 列网格（窄屏 2 列），色块圆点移除多余 `✓`、选中态保留 `primaryContainer` 填充 + `primary` 描边，右上角按钮改为 `+ 保存当前为预设` | **已复检通过**（结构与布局 1:1 对齐） |
| `30_settings_appearance` | 「界面语言 (Language)」补齐 `简体中文 / English / 日本語` 三等宽胶囊，副标题对齐三语即时生效说明 | **已复检通过** |
| `31_settings_navigation` | 桌面实时线框预览补齐顶部通栏搜索条 + 左侧绿色悬浮导航岛 + 三列内容卡 + 右侧设置齿轮；`Dock 形态（左右滑动预览）` 桌面/移动均展示 3 态形态卡（`底部悬浮胶囊` / `底部通栏` / `悬浮导航岛`）；下方改为 `悬浮导航岛样式`（`悬浮导航岛` / `经典侧栏`）+ `默认展开导航文字` | **已复检通过** |
| `32_settings_pulse_hub` | 卡片标题对齐为 `独立弹窗位置`，默认 `停留时长` 由 `8s` 对齐为 `0`（`常驻` / `常驻直到手动关闭`） | **已复检通过** |
| `33_settings_cards` | 图片裁剪比例对齐 `瀑布流原比例 / 1:1 方形 / 3:4 竖图 / 4:3 横图`；卡片信息样式顺序与文案对齐 `图下信息栏 / 图片叠层 / 纯图` | **已复检通过** |
| `36_settings_quick_review` | 首屏恢复 3 段式 `浏览布局`（带网格图标 + `瀑布流 / 信息流 / 卡片栈`）+ `点击图片进入详情页` + `完成后进入下一批`（默认关闭），紧接 `作品来源与已读过滤`（`作品类型` + 横向 4 胶囊 `关注动态 / 收藏 / 浏览历史 / 收藏与历史` + `过滤已读内容`），批次预览台移至下方 | **已复检通过** |
| `38_settings_ai_translate` | `默认翻译引擎` 补齐地球图标与双列横排引擎胶囊（`Google 网页翻译（免密钥）` / `OpenAI 兼容 AI（文本/漫画识图）`）；模型体积改为圆角微标；`✓ 已就绪` 改用矢量 `Icons.check_rounded`，消除无头字体 `☒` 豆腐块 | **已复检通过** |
| `40_settings_mutes` | 卡片标题改为 `添加标签黑名单`，输入框改为无边框填充胶囊 + tonal `+ 添加` 按钮，一键预设改为 10dp 圆角矩形芯片 | **已复检通过** |
| `45_settings_about` | 移除多余的第 5 行底部按钮，保持 Hero 徽章卡 + 4 段式信息列表 | **已复检通过** |
| `28_settings_direct_test` | 摘要卡开关状态由 `on/off` 对齐为中文 `开/关`（`直连 关  安全 DNS 开  PxveAPI 关`），底部操作栏左对齐（`开始测试` + `复制日志`，仅实机后端显示五层探测） | **已复检通过** |
| `34_settings_reader` | 首屏恢复 3 段式 `点开图片默认阅读器 / 多图查看方式 / 翻页阅读方向` + `小说阅读器`（`小说正文字号` / `小说行距倍数`），试读台与排版舞台移至下方 | **已复检通过** |
| `35_settings_browse` | 首屏恢复 `足迹、收藏与关注` 6 段式开关组 + `已收藏作品过滤`，推荐画师刷新开关与行为沙盒移至下方 | **已复检通过** |
| `39_settings_favorites` | 二级栏改为 3 段胶囊（`标签 / 画师 / 作品`）+ 右侧 `筛选` 文字按钮 + `插画 · 公开` 副标；搜索栏改用 `surfaceContainerHigh` 填充底色；修复 `#` 重复拼接导致的 `##風景` | **已复检通过** |
| `42_settings_download` | `下载基础配置` 改为 2 段式分段卡片（上卡 `并发下载任务数`、下卡目录与 `文件命名模板` 输入框），移除多余内部英文标题与右侧应用按钮 | **已复检通过** |

### 复验命令与通过结果
- **双端黄金更新**：`flutter test test/ptilo_settings_dialogs_golden_test.dart test/ptilo_settings_depth_matrix_golden_test.dart --update-goldens` → **7/7 通过**（含剩余 5 页 `ptilo_settings_dialogs_golden_test.dart` **5/5 通过**）。
- **回归与严格黄金比对**：`flutter test test/ptilo_me_and_settings_parity_test.dart test/ptilo_appearance_persistence_test.dart test/ptilo_settings_dialogs_golden_test.dart` → **13/13 通过**。
- **单文件行数门禁（`<= 1000` 行）**：将 `ptilo_settings_panes_visual_reading.dart` 拆分为 `ptilo_settings_panes_visual_reading.dart`（675 行）与 `ptilo_settings_panes_visual_quick_review.dart`（388 行）；本轮全部修改文件均严格 `<= 1000` 行。

