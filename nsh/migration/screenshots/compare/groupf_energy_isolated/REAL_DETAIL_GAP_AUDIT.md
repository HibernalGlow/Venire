# Group F (`detail/`) Real-App Ground-Truth Gap Audit & Deprecation Notice

> **Status: DEPRECATED_BASELINE — 旧 `compare/groupf_energy_isolated/` 作废，以 `flutter_latest/ptilo/{desktop,mobile}/` 真机运行截图 + 真实源码为唯一基线**
> 更新时间：2026-12-27
> 约束声明：本审计写入隔离目录，未修改任何共享文件、未删除他人脚本、未执行 `git commit`。

---

## 1. 真机运行基线已定位（`flutter_latest/ptilo/`）

已核验真实运行的 Ptilo 应用截图（`desktop/` 84 张 + `mobile/` 73 张），其中 Group F 详情页真机基线包含：
- **桌面端**（`1920×1209`）：`desktop/detail-center.png`、`desktop/detail-dockedRight.png`、`desktop/detail-dockedLeft.png`、`desktop/detail-dome.png`、`desktop/detail-floatingLeft.png`、`desktop/detail-floatingRight.png`、`desktop/detail-customize.png`、`desktop/detail-comments.png`
- **移动端**：`mobile/detail-ranking.png`、`mobile/detail-comments.png`

**实际主题核实**：
- 真实运行环境（与 `~/.freya/projects/ptilo/database/ptilo_rust.db` 一致）使用的是 **Material 3 Expressive (`ptiloSage` Dark)**：底色 `#11140E`，橄榄绿强调色 `#314E19` / `#C9EEA7` / `#ACD28B`，**并非** Energy 主题。
- 旧 `compare/groupf_energy_isolated/` 下的三张 Energy 对比图（`93.9% / 96.0% / 94.7%`）继续保持 **作废（`DEPRECATED_BASELINE`）**，原因：左侧旧基准为简化拼装布局且图标全为 `□` 缺字方块，不能作为验收依据。

---

## 2. 真机 `ptilo/{desktop,mobile}/detail-*.png` vs 当前 NSH `detail/` 真实差异清单

对照真机截图（`desktop/detail-center.png`、`desktop/detail-dockedRight.png`、`desktop/detail-dome.png`、`mobile/detail-ranking.png`）与生产源码 `ptilo_detail_bento_cards.dart` / `ptilo_detail_bento_sections.dart`，当前 NSH `detail/` 与真机的核心差距如下：

| 区域 | 真机运行截图 & 生产 Dart 源码 | 当前 NSH `detail/` 现状 |
|---|---|---|
| **顶部画面与页码** | **桌面端**：横向轮播画布（左右露边预览相邻页）+ 顶部半透明页码 Tab 条（`第 1 页 … 第 8 页`，当前页绿色下划线 + 右侧图标）。<br>**移动端**：横向露边轮播图 + 下方 `PtiloDetailThumbnailDockPill`（36px 缩略圆方卡 + 绿色 `1/8` 圆形计数 + 图标）。 | NSH 仅做纯色块占位 + 单纯 `1/3` 角落胶囊，无左右露边轮播、无桌面端顶部页码条。 |
| **拖拽把手 & 顶部工具栏** | 居中拖拽把手（`—`）；下方工具栏：左侧 `作者·推荐 >` 胶囊；右侧 `ConnectedButtonGroup` `[气泡 \| 布局 \| 阅读(绿) \| 更多 ∧/收起 ∨]` + 独立圆形 `⋮` 菜单按钮。 | NSH 仅写了简化返回头或旧标题栏，**缺失**整套 `作者·推荐 >` + `[气泡 \| 布局 \| 阅读 \| 更多]` + `⋮` 工具栏。 |
| **桌面双栏 Bento 布局** | `detail-center` / `detail-dockedRight` 为 **左右双栏 Bento 网格**：<br>• **左栏**：身份与操作卡 → `画师作品 N` 横向缩略图条（`自动 \| 主页 >` + `8P/3P` 角标）→ `推荐画师 N` 横向画师卡 → 底部 `统计数据卡`。<br>• **右栏**：`作品标签` → `作品评论`（`detail-dome` 中为 48px 单行 `compactTeaser`）→ `相关作品推荐 N`（`放大 \| 自动 \| 收起 ∧` 4 列网格）。<br>• 底部居中悬浮绿色 `∨ 收起` 胶囊。 | NSH 只有单栏简化堆叠，**缺失**桌面双栏分工、`画师更多作品` 卡、`推荐画师` 卡与 `相关作品推荐` 4 列网格卡。 |
| **身份与操作卡 (`PtiloDetailIdentityActionCard`)** | • **第一行（`Wrap` 弹性同行）**：标题（`红之森`）+ 紧凑作者胶囊（26px 头像 + `小行星` + `>`）+ 绿色 `+ 关注` 胶囊；**无 `sourceLabel` 徽章、无 `@handle`**。<br>• **第二行（操作区）**：6 键 `ConnectedButtonGroup` `[下载 \| 收藏♡ \| 稍后再看⏱ \| 留存🔖 \| 阅读📖 \| 外链↗]` + 独立分裂翻译按钮 `[文A(绿圆) \| ∨]` + 花瓣/星形反应按钮（`☆`）+ `+ 添加评价` 胶囊。 | NSH 强行分两行并额外塞了 `Pixiv` 徽章和 `@ptilopsis_lab`；翻译按钮未做 `[文A \| ∨]` 分裂形态；缺失反应星形钮与 `+ 添加评价` 胶囊；按钮高度 `38px` 与翻译 `42px` 未统一。 |
| **作品标签卡 (`PtiloDetailTagsBentoCard`)** | 标题栏：左侧绿色竖条 + `作品标签` + `6`；右侧 `多选 \| 分类中(绿) \| 收起 ∧(绿)`。<br>内容区：**多列自动排布的词典分类组**（`🎮 游戏 1`、`🛠 设计 1`、`🎨 美术 1`、`🏷 未分类 3`），列间带细虚线分隔；标签胶囊内含 `# 词条` + 词典来源徽标（书本 `📖` / AI 翻译 `✨`）。 | NSH 仅平铺普通 `#标签` 胶囊，**缺失**分类分组（`PtiloDetailTagCategoryAutoPack`）、竖向虚线分隔、多选批量栏、来源徽标（词典/AI 译名）与悬停复制浮泡。 |
| **作品评论卡 (`PtiloDetailCommentsBentoCard`)** | 标题栏：绿色竖条 + `作品评论` + `13` + `全部 >`；内部为深色圆角卡片列表（26px 头像 + 绿色用户名 + 右对齐 `YYYY-MM-DD` + 评论正文）；`detail-dome` 中支持单行 `48px` `compactTeaser`。 | NSH 仅为单段静态文本，无头像、无列表卡片、无日期对齐、无 `compactTeaser` 形态。 |
| **统计数据卡 (`PtiloDetailStatsCaptionCard`)** | 单行紧凑 `Wrap` 胶囊：`收藏 1926`(绿) `浏览 12724` `8P`(绿) `3000×1379` `#153713680 📋` `↗ 原网址`(绿)，无多余卡片标题栏。 | NSH 套用了带标题栏的模块卡片，与真机紧凑 `Wrap` 胶囊卡片形态不符。 |

---

## 3. 真实基准重跑前置条件与当前阻塞

1. **后续若需补出无图占位/可控测试数据的 Flutter 真实 Widget 基准**（含真正 **Energy Dark/Light** 主题 `#0D0E10` / `#F7F8FA`），必须满足：
   - 直接 `import` 生产 Widget（`PtiloDetailPaneHeaderBar`、`PtiloDetailThumbnailDockPill`、`PtiloDetailIdentityActionCard`、`PtiloDetailTagsBentoCard`、`PtiloDetailStatsCaptionCard`、`PtiloDetailCommentsBentoCard`、`PtiloDetailExtensionSlotsCard`、`PtiloDetailTranslateAction`）。
   - `FontLoader` 显式加载 `PingFang.ttc` + `MaterialIcons-Regular.otf`，确保零 `□` 缺字方块。
   - 严格区分 **Material 3 Expressive (`ptiloSage`)** 与 **Energy Dark/Light** 两套主题，禁止混用。
2. **当前环境阻塞**：`vendor/ptilo/flutter/` 下经 Zeron CLI 运行 `flutter test` 会触发 `package:zephyr`（`vendor/rossi/rust`）`windcore` native-assets hook 在 macFUSE 卷 `/Volumes/BOX/rossi-target/native-assets-hook` 上以 `CARGO_BUILD_JOBS=1` 串行编译，超过单次 120s 硬超时（exit code `-15`）。
3. **当前可直接推进的工作**：已拥有 `flutter_latest/ptilo/{desktop,mobile}/detail-*.png` 真机截图作为权威视觉参考，可直接按第 2 节差异清单逐项重构 NSH `detail/` 原子组件（先对齐真实 Expressive `ptiloSage` 结构与布局，再补 Energy 变体）。
