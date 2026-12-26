# GPO / Yoin & 霹雳paw 设计语言研究规范（DESIGN.md）

> **研究对象**：`p2o51`（`com.gpo.*`）旗下的跨平台音乐客户端 **[Yoin](https://github.com/p2o51/Yoin)**（Android / iOS / macOS / Windows / HarmonyOS）与 Bilibili 第三方客户端 **《霹雳paw》**（`com.gpo.pilipala`）。  
> **本地视觉素材库**：
> - Yoin 手机 / 平板 / 横屏高保真截图（210 张）+ PC 桌面端原生 Compose 截图（107 张）统一浏览器图库：`ref/Yoin/screenshots/index.html`
> - Yoin PC 桌面端原生 Compose 截图目录（107 张，含深浅双色）：`ref/Yoin/screenshots/pc/`
> - 《霹雳paw》实机参考截图（5 张）：`ref/pilipaw-ui-ref/`
> - 作者自述文章归档（B 站《预先收藏：Yoin》）：`ref/Yoin/docs/bilibili-yoin-intro.md`
> - Yoin 原始 Token 与动效源码：`ref/Yoin/harmony/lib/theme/tokens.dart`、`ref/Yoin/desktopApp/src/main/kotlin/com/gpo/yoin/desktop/theme/`

---

## 1. 核心设计哲学：余韵（Yoin）× 染色房间 × 触感表现力工艺

Yoin 取名自日语「余韻」（よいん，谐音“余音”），承载作者在 **Spotoolfy** 遇到 Flutter 预测性返回与最新 MD3E 适配瓶颈后，转向 Jetpack Compose 打磨出的核心产品观：**把“听歌”从单向消费升级为与个人记忆交织的结构化沉淀**（歌曲轨道级 Gemini BYOK + Grounding 问答沉淀、跟随歌词滚动的时间戳笔记、专辑左滑手账与“阁楼”Memories），并在 **Yoin** 与 **《霹雳paw》** 两款产品中演化出一套辨识度极高的个人 MD3E 设计语言：

1. **染色房间（Tinted Rooms）**  
   作者明确摒弃了旧版低饱和“莫兰迪色系”，改用 `ColorSpec2025` / `SchemeExpressive` 的**双色彩种子**来强化音乐/视频的视觉塑造。整个应用被组织为若干有呼吸感圆角（桌面端 `20dp`，卡片 `16–28dp`）的独立“房间”，界面基调由当前内容实时染色；高饱和色只给核心焦点与交互态，阅读区与容器层严格降噪，保证长时间沉浸浏览不刺眼。
2. **触感表现力工艺（Tactile Expressive Craft）**  
   - **几何即语义 + 自研符号系统**：不同实体与状态拥有专属 `MaterialShapes` 轮廓（专辑是 `Bun`、单曲/艺人是 `Circle`、播放中/悬停变形为 `Triangle`、歌单是 `Ghostish`、评分/荣誉/全选是 `Cookie12Sided`、破坏性清除是 `Cookie9Sided`），配合全套自研图标库 **Yoin Symbols**（`ref/yoin-symbols`），不靠文字标签也能一眼分辨内容类型。
   - **单 Activity 动态底栏与预测性返回**：底部 Now Playing 区块会根据页面形态（手机、平板、专辑首页、分栏视图）连续变形，结合 Android 预测性返回手势实现无缝进出；上下展开/回收菜单与底部 Split Button 做清晰分层。
   - **模块化 Widget 首页与低摩擦 Landing UX**：首页支持模块化 Widget 自由排布与缩放；多服接入（Spotify / Apple Music / Subsonic）通过悬浮窗引导 + 一键复制消除跨应用来回切换痛点。
   - **独立零件优于厚重外框**：在高频控制区（如《霹雳paw》浮空播放底栏、Yoin 桌面端工具键），拒绝给所有按钮再包一层厚重底板，而是让**圆、超圆角方、实时缩略图、胶囊**凭借形状差异和色彩对比直接贴邻成组，既轻盈又具实体积木般的按压质感。
   - **纸面与印刷隐喻**：引入半调网点溶解（Halftone Dissolve）、点阵手账纸（Dot Paper）、票根锯齿、高光荧光笔划词、点阵画质图、残影倍速多边形等“物性视觉隐喻”，让数字参数变得可见、可摸。
   - **触控与键鼠严格分轨**：移动端强调弹性弹簧、形变反馈与手势直觉（覆盖 Z Fold 8 外屏、Xperia、折叠屏 Stand 模式、横屏）；桌面端果断剥离 Ripple、悬停弹跳与 BottomSheet，改用临界阻尼短动效、零延迟直切态层和锚点浮层，兼顾 MD3E 审美与桌面工具效率。

---

## 2. 色彩科学与层级规范

### 2.1 动态取色链路
- **算法引擎**：Material Color Utilities `ColorSpec2025` + `SchemeExpressive`（`ExpressiveRoles.argbRoles(seedArgb, dark)`）。
- **无内容回退种子**：`YoinVioletSeed = 0xFF6750A4`。
- **双轨切换策略**：
  - **移动端**：切歌时全套 `ColorScheme` 通过 `slowEffectsSpec()` 缓慢过渡，营造情绪渐变。
  - **桌面端**：新种子**单帧直切（snap）**，避免 ~240ms 的整窗重绘抖动与性能开销。

### 2.2 表面染色与防过曝护栏
| 场景 | 染色公式 / 规则 | 设计意图 |
| :--- | :--- | :--- |
| 首页活动/发现卡片 | `lerp(surfaceContainerLow, coverBase, 0.30)` | 柔和带出封面氛围，文字对比度稳定 |
| 首页记忆气泡 | `lerp(surfaceContainerHigh, coverBase, 0.30)` | 悬浮于页顶，视觉上与下方卡片区分层级 |
| 暗色模式 `About` 面板 | 若 `tertiaryContainer` 亮度 `> T45`，强制降回冷静的 `T26` 容器 | 防止长文本阅读区在亮封面下泛白刺眼 |
| 封面色带文字（`bandLabelInk`） | 强制校验 WCAG 对比度 `≥ 3:1` | 保证角标、副标题在任意封面色上可读 |
| 暗色模式搜索高亮（`searchHighlighterInk`） | 锁定 `T30` 荧光笔底色，模拟手绘马克笔斜切笔触 | 醒目但不淹没白色前景字 |
| 榜单英雄卡（《霹雳paw》） | #1 大卡与 #2/#3 双列卡**逐卡提取各自封面主色**，形成整卡高饱和浅色/深色染色底板 | 在暗色页面中制造极强的视觉冲击与名次层级 |

---

## 3. 形状语义与形变语法

### 3.1 圆角尺度（Corner Radii）
来自 Yoin `base.css` 与 `ShapeTokens`：

| Token | 数值 | 典型用途 |
| :--- | :--- | :--- |
| `thumb` / `cover` / `xs` | `4dp` | 列表缩略图、Connected Group 内侧接缝圆角、SplitButton 内角 |
| `hero` / `s` | `8dp` | 桌面侧栏封面、记忆卡封面、编辑态按钮按压方化圆角 |
| `listRow` / `m` | `12dp` | 选中列表行、搜索高亮块、焦点框默认圆角 |
| `card` / `nowPlayingCover` / `l` | `16dp` | 专辑封面、通用卡片、右键菜单外框、FAB |
| `panel` / `roomCorner` / `li` | `20dp` | 桌面端“染色房间”容器、Connected Group 外侧圆角、Devices 胶囊 |
| `xl` | `28dp` | 浮空底栏、BottomSheet / 侧边抽屉外框、Focus 封面、最佳匹配卡 |
| `xli` | `32dp` | 选中态大卡片形变圆角（如 `tileCornerPicked`、`cardCornerSelected`） |
| `xxl` / `full` | `48dp` / `999dp` | 胶囊按钮、全圆控件 |

### 3.2 实体语义多边形（Entity-Semantic MaterialShapes）
| 形状 | 语义角色 | 交互与形变细节 |
| :--- | :--- | :--- |
| **`Bun`** | 专辑底衬 | 专辑封面叠放于底衬右下 72% 处，底衬取封面染色 |
| **`Circle`** | 单曲 / 艺人 / 常规动作键 | 艺人头像保持纯净正圆；播放键暂停态为正圆 |
| **`Triangle`** | 正在播放 / 悬停聚焦态 | 列表项悬停或播放时形变为圆角三角（桌面端 ~110ms 临界阻尼，移动端弹性弹簧） |
| **`Ghostish`** | 歌单 / 合辑（Blend）底衬 | 与专辑 `Bun` 明确区分；无封面歌单以首字母 + 3 档主题容器色填充 |
| **`Cookie12Sided`** | 荣誉 / 评分印章 / 记忆标记 / 选中勾选 / 个人头像 | 覆盖范围最广的“情绪与荣誉印章”：Yoin 评分章、歌单勾选态 `Morph(Circle → Cookie12)`；《霹雳paw》个人主页头像、动态“全部”筛选、排行榜 `1 / 2 / 3` 徽章 |
| **`Cookie9Sided`** | 破坏性清除 / 识别脉冲 | Now Playing 拖动评分至红心清空时，容器膨胀为警告红 `Cookie9Sided`；识曲脉冲背景 |
| **`Clover8Leaf` / `SoftBurst` / `Sunny`** | 贴纸 / 装饰涂鸦 | 手账页、空状态涂鸦、提示页图标底衬（翻页时旋转 40° 并缩放 0.2） |
| **`Cookie6Sided` / `Gem` / `Arch` / `Slanted`** | 多账号区分头像 | 多服/多账号切换时通过不同几何轮廓实现零文字辨识 |

### 3.3 组合模式：Connected Group vs. 独立触感积木
1. **Connected Button Group（连体分段组）**  
   - **几何参数**：外侧圆角 `20dp`（或胶囊 `999dp`），内侧相邻圆角 `4dp`，项间缝隙 `2dp`（`splitGap = 2`、`trackMenuQuickGap = 2`）。
   - **典型应用**：
     - 《霹雳paw》画质页底部 `AVC | HEVC | AV1` 编码切换；
     - 《霹雳paw》动态卡片底部的 `转发 | 评论 | 点赞` 三段式互动条（带图标+计数）；
     - 《霹雳paw》个人页 `最新发布 | 最多播放 | 最多收藏` 排序切换；
     - Yoin 详情页播放 Split Button（`Play` + `▾` 2dp 缝隙）与曲目菜单快捷操作行。
2. **独立触感积木（Unboxed Tactile Cluster）**  
   - 当一组控件各自承担不同心智角色（如后退、预览、主动作、快进）时，**不套统一外框**，直接以不同形状相邻排列：
     - 《霹雳paw》浮空播放底栏：`↺15`（深色圆） + `实时视频圆角缩略图` + `▶`（`primaryContainer` 超圆角方） + `↻15`（深色圆角方）。
   - 这种做法让用户单手盲操时仅凭视觉轮廓和位置就能区分主次动作，比“一长条矩形迷你播放器”更紧凑、更 Expressive。

---

## 4. 字体排版与微细节

- **主字体**：`Google Sans Flex` 可变字体。
  - **大标题表现力**：字号 `≥ 24sp`（Display / Headline 角色）启用 `ROND 100` 与 `displayOpticalSize = 72`，拉丁字母收紧 3–5%、笔画连接更利落；小字号保持常规光学尺寸。
  - **数字对齐**：播放进度、时长、评分、播放量、UID 等全部强制 `font-variant-numeric: tabular-nums`，杜绝跳动。
  - **叙事衬线**：Memories 记忆标题使用 `YoinSerifTitle`（Roboto Serif 回退），为日记/回忆场景注入印刷感。
- **无标点间隔排版（`MetaLine`）**：  
  元信息项之间**不使用 `·` 或 `|` 分隔符**，仅靠 `groupGap = 12dp` 分组；数值与单位间距 `4dp`，单位文字降至 `0.6 alpha`。
- **纯文本发行标记（Release Marks）**：  
  专辑类型与音质（如 `EP`、`全景声`）放弃传统描边 Chip，直接用简洁的纯文本标注（列表行尾最大宽 `112dp`），减少列表视觉噪声。

---

## 5. 双轨动效物理系统

### 5.1 移动端：Expressive Springs（质量 `mass = 1`）
来自 `MotionTokens`（`harmony/lib/theme/tokens.dart`）：

| 角色 | Damping Ratio (`ζ`) | Stiffness (`k`) | 用途 |
| :--- | :---: | :---: | :--- |
| `expressiveFastSpatial` | `0.6` | `800` | 高频微交互、形变切换、按钮按压回弹 |
| `expressiveDefaultSpatial` | `0.8` | `380` | 页面元素展开、卡片布局重排 |
| `expressiveSlowSpatial` | `0.8` | `200` | 大面积场景过渡、评分 `RatingBloom`（`0.72 → 1.0` 伴随 `6dp` 上浮） |
| `standardFastSpatial` | `0.9` | `1400` | 底部栏、Chrome 工具条切换（克制少回弹） |
| `standardDefaultSpatial` | `0.9` | `700` | 标准容器位移 |
| `expressiveFastEffects` | `1.0` | `3800` | 透明度/颜色即时变化（无过冲） |
| `expressiveDefaultEffects` | `1.0` | `1600` | 常规淡入淡出 |
| `stageSettle` | `0.85` | `700` | Now Playing 舞台重排 |
| `artworkDissolve` | `1.0` | `45` | 专辑封面缓慢溶解切换 |
| `homeEditKick` | `0.3` | `450` | 首页进入编辑模式的轻快抖动 |

**打断保速原则**：所有弹簧通过 `SpringValue`（unbounded controller + `SpringSimulation`）驱动，目标变化时继承当前位置与瞬时速度，绝不硬跳。

### 5.2 桌面端：`DesktopMotionScheme` + `DesktopStateLayer`
来自 `DesktopFeel.kt` 与 `mac-ui.md`（YOI-61）：
- **零 Ripple、零悬停弹跳**：`LocalRippleConfiguration = null`，禁用 Material 水波纹。
- **绘制层直出态层（`DesktopStateLayer`）**：Hover `0.08 alpha`、Press `0.12 alpha`，在事件后**下一帧直接绘制、离开即刻消失**，不触发 Recomposition。
- **不裁剪文字的外扩态层（`ShapedStateLayer`）**：卡片悬停高亮轮廓可按 `outset` 外扩到卡片间隙中，不裁剪卡片边缘文字。
- **临界阻尼短动效**：空间位移 ~`66ms`，效果淡变 ~`86ms`，封面交叉淡入 ~`133ms`，侧栏图标形变 ~`110ms`，侧栏折叠/展开 ~`300ms`，主页面切页直接切换（Zero transition lag）。
- **常驻胶囊滚动条**：`8dp` 宽、最小高度 `32dp`、全圆胶囊，`onSurface 0.25 alpha`（悬停瞬切 `0.50 alpha`，`hoverDurationMillis = 0`）。
- **快捷键提示气泡（`TipBubble`）**：悬停 `450ms` 弹出（连续悬停热身窗口 `600ms`），内嵌 `5dp` 圆角键帽（`0.16 alpha` 底色）。

### 5.3 半调网点溶解（Seam Halftone Dissolve）
Yoin 在底栏与滚动内容交界处不用廉价的高斯模糊或纯渐变遮罩，而是采用 **6dp 网点间距的印刷半调溶解（`SeamTokens`）**：
- 滚动速度越快，网点离散度越大（`D = 1 - e^(-speed / 200)`），并向上拉伸溶解带（`12dp → 34dp`）。
- **按亮度让位（Lightness Yield）**：底栏边缘实时探测下方内容亮度，相近亮度的网点在距离底栏 `1.5dp` 处隐去、`7dp` 外恢复完整，保证浮空底栏边缘永远干净利落。
- 同时提供 **曲奇浪口（Cookie Lip）** 滚动边缘样式供用户在设置页实时预览切换。

### 5.4 响应光效与点阵波纹（ActionGlow & TapDots）
来自 `action_glow.dart`、`edge_dot_band.dart`、`now_playing_background.dart` 与 `transport_pulse.dart`（1:1 复刻见 `venire_design_system/lib/src/motion/venire_action_glow_*.dart`）：
- **静止零开销，仅应答操作**：平时不挂帧回调；按下 PLAY 时汇聚蓄力光晕（Gather），提交播放发射双圈上浮扩散环（`1900ms`），暂停发射收缩下沉光晕（`2200ms`），切歌或拖动引起的短暂缓冲抖动由 `PlaySettle` 吸收。
- **体育场 SDF 六角点阵波纹（`TapDots`）**：点阵距 `4.6dp`、扩散半径 `72dp`、最大点半径 `1.7dp`、生命期 `1050ms`，沿按键体育场轮廓向外扩散并按方向倾斜（上一首 `-1`、播放 `0`、下一首 `+1`）。
- **19 种动作光效（`ActionGlowKind`）**：覆盖收藏双拍+飞点、加入汇聚、评分横带与满分点雨、播放模式轻柔呼吸（同族 `160ms` 交接）、拖动松手闪光、笔记飞升高亮、翻译波浪（`40dp` 步进 / `0.55ms/dp`）、设备切换落点+底环、亮屏提亮与长按收环；深色模式 `Screen` 混合，浅色模式 `SrcOver`。

---

## 6. 三端自适应架构（Phone / Tablet / PC）

| 维度 | Phone（Compact，~412×915） | Tablet（Medium 800×1280 / Expanded 1280×800） | PC Desktop（`≥ 960×600`） |
| :--- | :--- | :--- | :--- |
| **导航与底栏** | 68dp 浮空胶囊底栏（左右边距 16dp，滚动 96dp 1:1 隐藏）；横屏退化为 `EdgeSplit`（避开挖孔屏的上下两枚 64dp 贴边竖向胶囊） | 60dp 居中浮空底栏（最大宽 `600dp`，双栏打开时合并为 `720dp`，距底 24–28dp） | **无浮空导航胶囊**；顶部 44dp 集成标题/搜索栏 + 左侧常驻曲库栏（76dp 封面 Rail ↔ `264dp..45%` 可拖拽列表，双击 8dp 分割槽折叠）+ 底部 72dp 满宽播放条 |
| **首页网格** | 单栏 editorial 信息流，3 列 Jump Back In（100dp 封面） | `≥ 840×480` 双栏布局（单元网格 `40 + n·150 + (n-1)·14`） | 舞台宽度 `≥ 1064dp` 双栏，侧栏展开时自动回退单栏 |
| **曲库与详情** | 单页推入；专辑页 2-Page Pager（概览 + 点阵手账） | List-Detail 双栏（`600 \| 24 \| 656`）；详情页左 240dp 封面 + 右元信息 | 舞台最小宽 `560dp`；专辑页直接左右并排曲目表（≥340dp）与手账区（占比 54%，`340–640dp`） |
| **播放界面** | 全屏竖向，封面右侧配 56dp 竖向评分柱；折叠屏半折触发 `Tabletop`（上屏封面+歌词、下屏 72dp 控制台） | `width ≥ 680 && w/h ≥ 0.85` 切换双栏 Now Playing | 右侧可开 `360dp`（最窄 `280dp`）面板承载歌词/关于/笔记；全窗 `Focus` 模式（4s 无操作自动淡出底栏） |
| **弹出交互** | BottomSheet（28dp 顶圆角 + 32×4dp 抓手） | 居中 Dialog / 限宽 Sheet（最大 560dp） | **彻底禁用 BottomSheet**；全部转为 `AnchoredSurface` 锚点浮层与 `248dp` 宽右键菜单（32dp 行高、10dp 行圆角） |

---

## 7. 两大项目招牌组件图鉴

### 7.1 Yoin 招牌组件
1. **竖向评分柱 + 拖向红心清空**（`NowPlayingTokens`）  
   48dp 宽圆角柱直接站在封面右侧，单指上下滑动连续打分，数值填充超过 `80%` 时字色平滑反转为 `onPrimary`；拖向下方 44dp 红心时，红心瞬间变身警告红 `Cookie9Sided` 清空态。桌面端则收敛为底栏 28dp 评分环，**按住 `320ms` 原地向上生长出 168dp 高浮空评分柱**，松手即提交。
2. **点阵手账页（Album Scrapbook）**（`DetailTokens`）  
   背景绘制 `16dp` 间距、`1.2dp` 半径的点阵纸；评分章以 `0.3 / 0.24` 悬挑压在封面角上；曲目票根带 `48dp` 存根区与 `7dp` 半圆撕口；手写笔记卡带轻微叠压（`12dp`）与翻页视差（`0.12` 深度滞后 + `3°` 倾斜）。
3. **底部播放条 v3e（Desktop Player Bar）**（`DesktopShellTokens`）  
   `72dp` 高的圆角房间：左侧双行布局（上行：暂停圆 `36dp` ↔ 播放胶囊 `60dp` 弹簧伸缩 + 切歌 + 随机/循环点亮微圆点；下行：12 步正弦波形进度条 + 音量条）；右侧从窗边向内排布：面板箭头、56dp 封面（悬停 `1.04×`）、右对齐歌名艺人、28dp 评分环叠红心、40dp 工具键组（笔记/设备/队列/Focus）。
4. **记忆极光卡组（Memories Deck & Aurora）**（`MemoriesAuroraTokens`）  
   背景以三团低透明度径向极光（暗色 `0.26` screen 混合，亮色 `0.20`）随翻页轨道公转；顶部标题栏与封面之间通过连续手势 `p`（`320dp` 行程）完成“卡面封面飞入顶栏 40dp 缩略图”的共享元素形变。

### 7.2 《霹雳paw》招牌组件（基于 `ref/pilipaw-ui-ref/` 实机分析）
1. **4 件套浮空触感播放底栏**（`03_ranking_and_floating_player_dock.jpg`）  
   悬浮于底部导航胶囊正上方，取消整条背景与所有文字：
   - `[↺15]` 深色正圆快退键
   - `[实时视频缩略图]` 16:9 圆角小窗，直接预览画面并点击回跳播放页
   - `[▶]` 高亮 `primaryContainer` 超圆角方形主控键
   - `[↻15]` 深色圆角方形快进键  
   **亮点**：用 4 个不同几何形状与亮度层级表达主次，占用极小高度，且完全避免了迷你播放器“歌名跑马灯 + 挤作一团的小图标”的通病。
2. **隐喻可视化 + 粗分段滑块 + 底部 Connected Group**（`01_quality_slider_dotmatrix_sheet.jpg`、`05_landscape_speed_drawer_morph_shapes.jpg`）  
   - **画质面板**：超大字号 `1080P 高清` 下方是一张**实时响应的 16×6 点阵清晰度脉冲图**（切换画质时亮起区域与密度变化），紧接一根粗分段圆角滑块（带竖条手柄与各档圆点 Detent：`360P / 480P / 720P / 1080P / 1080P+`），最下方是三段 Connected Group（`AVC | HEVC | AV1`）。
   - **倍速抽屉**：大字号 `1.0x` 下方是一排 **5 枚带动态残影的 Expressive 多边形**（随倍速变化展现速度感），下方配 `0.5x – 3.0x` 粗分段滑块；视频底栏进度条上方叠加高能进度热力图曲线。
3. **横屏非模态侧边抽屉**（`05_landscape_speed_drawer_morph_shapes.jpg`）  
   横屏点击倍速/画质时，**不盖全屏黑幕遮罩**，而是让视频画面向左侧温和退让并微缩圆角，右侧滑入一张 `28dp` 圆角的深暖色浮空抽屉。用户在调参数时仍能完整看清画面与弹幕。
4. **封面取色榜单 Bento + `Cookie12` 名次徽章**（`03_ranking_and_floating_player_dock.jpg`）  
   Top 1 独占通栏大卡，Top 2/3 并排双列卡，每张卡片用自身封面色调做高饱和柔和染色底板，左上角直接盖一枚对应配色的 `Cookie12Sided` 数字印章（`1` / `2` / `3`）。
5. **底栏内嵌个人头像 + 动态卡片三段 Connected 互动条**（`04_dynamic_feed_and_dock_avatar.jpg`）  
   底部悬浮导航胶囊最左侧直接嵌入圆形个人头像作为“我的”入口，省去顶栏空间；信息流卡片底部用 `转发 | 评论 | 点赞` 三段 Connected Group 替代松散的三个孤立图标，视觉收束感极强。

---

## 8. Venire / Ptilo / Rossi 吸收落地方案

结合 Venire 现有的 `M3E*` 组件库、气泡系统、Pixiv/Booru 信息流与 Rossi 阅读器，建议按以下 5 个方向直接吸收：

### 8.1 气泡系统吸收《霹雳paw》“独立触感积木”——Docked Bubble Cluster
- **手机端**：当存在后台活跃任务（音频/视频画中画、漫画批量翻译/下载、AI 总结）时，在底部导航胶囊上方浮现 **3–4 枚独立几何积木**（不套外框胶囊）：
  - 辅助快捷动作（如 `上一页/后退` 或 `暂停任务`）：深色 `Circle`；
  - 实时内容预览（当前页面/封面/进度微缩图）：`12dp` 圆角缩略图；
  - 主动作（`继续阅读 / 展开气泡 / 播放`）：`primaryContainer` 超圆角方（`14–16dp`），按压形变为 `8dp` 或 `Cookie12`；
  - 次动作（如 `关闭 / 下一项`）：深色圆角方。
- **平板 / 桌面端（遵循 Venire 桌面约束）**：**绝不浮空遮挡内容区**；自动收纳进左侧常驻 Navigation Rail / Sidebar 底部，以 Yoin 式的紧凑封面块 + 悬停 `DesktopStateLayer`（`0.08`）呈现。

### 8.2 设置项与阅读器参数吸收“隐喻可视化 + 粗分段滑块”
- **Rossi 阅读器**：阅读模式、翻页动画、预加载张数、双页拼接间距、AI 上色/翻译强度等离散档位设置，改用**顶部大字号当前值 + 轻量隐喻图示（点阵/形状残影/页框缩略示意）+ 粗分段 Detent 滑块 + 底部带 Glyph 图标的 Connected Group**。
- **桌面端交互**：阅读器调参直接采用《霹雳paw》式**非模态右侧抽屉（页面左移退让，无全屏黑幕）**或 Yoin 式 `AnchoredSurface` 浮层，调参时实时看到漫画画面变化。

### 8.3 Ptilo / Venire 榜单与画廊吸收“封面取色 Bento + 实体形状语法”
- **Pixiv 排行榜 / 每日精选**：采用 Top 1 通栏英雄卡 + Top 2/3 双列染色卡，每张卡片用 `lerp(surfaceContainerLow, artworkSeed, 0.30)` 染色，左上角配 `Cookie12Sided` 名次徽章。
- **实体形状语义化**：在全站统一建立形状约定——插画集/图包用 `Bun`、单图/画师用 `Circle`、收藏夹/Tag 池用 `Ghostish`、评分/精选/已下载印章用 `Cookie12Sided`、批量删除警示态用 `Cookie9Sided`。
- **卡片底部互动栏**：Ptilo 动态/作品卡片底部的收藏、下载、翻译、分享按钮，收拢为带 Glyph 图标的 **Connected Button Group**（外圆 `20dp`、内圆 `4dp`、缝隙 `2dp`）。

### 8.4 桌面端手感全面对齐 Yoin `DesktopFeel`
- 在 Venire macOS / Desktop 壳层中显式落地：
  1. 关闭 Material Ripple，改用零延迟 `0.08 / 0.12` 绘制态层；
  2. 禁用卡片悬停弹跳（Hover Bounce），改用温和外扩态层或 `1.04×` 封面微浮；
  3. 桌面端禁止弹出 BottomSheet，全部改为 `AnchoredSurface` 锚点浮层与 `248dp` 紧凑右键菜单；
  4. 滚动条统一为 `8dp` 胶囊（`0.25 → 0.50` 瞬切）。

### 8.5 避坑与适配边界
- **Connected Group 必须保留 Glyph 图标**：遵循 Venire 设计规范，分段按钮在中文标签旁保留清晰 Glyph 图标，不因追求极简而丢失图标语义。
- **不照搬移动端浮空条到桌面端**：《霹雳paw》与 Yoin 手机端的浮空底栏仅限 Compact 触控端；平板横屏与桌面端坚持收进侧栏或固定功能区。
- **性能克制**：动态取色在桌面端切换条目时采用 Yoin 的**单帧直切**策略，避免整窗颜色插值引起高刷屏掉帧。
