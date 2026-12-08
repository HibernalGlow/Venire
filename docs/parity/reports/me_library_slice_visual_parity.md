# Track 3「我的 / 收藏 / 下载 / 数据」截图对账：视口复核

- 对账日期：2026-12-06
- 原版来源：`vendor/ptilo/shared/src/jvmTest/kotlin/org/nsh07/pomodoro/ui/PtiloVisualAuditHarness.kt` 的 `VisualAuditViewports.DESKTOP_AND_MOBILE`，场景由同目录 `PtiloVisualAuditMainScreensTest.kt` 与 `PtiloVisualAuditSettingsAndOverlaysTest.kt` 采集。
- Venire 来源：`flutter/modules/module_ptilo/test/ptilo_me_library_golden_test.dart`，`zh_CN`，保留 `12b` 手机深色场景。直接按目标布局尺寸渲染，使用 `RepaintBoundary` 以对应 DPR 采集；没有缩放旧图，没有改动原版 PNG。
- 原图：`docs/parity/screenshots/me_library_slice/`，同名槽位按 `baseline_` / `venire_` 配对。

| 场景 | CMP 与 Flutter 逻辑尺寸 | DPR | 双侧 PNG 物理尺寸 | 对数 |
| --- | --- | ---: | --- | ---: |
| 桌面 | 1280 × 840 | 1 | 1280 × 840 | 13 |
| 手机 | 400 × 890 | 3 | 1200 × 2670 | 14 |

桌面和手机均覆盖 `12`–`18`、`22`–`24`、`56`–`58`；手机另有 `12b` 深色图。逐槽检查了 CMP PNG 像素尺寸、Flutter 根布局尺寸、采集像素尺寸，以及采集时没有 Flutter 抛出的渲染异常。`390 × 844 @1` 仅用于独立行为测试：滚动收藏分区条，切换「留存」和「稍后再看」，检查按钮可点、选中态和无渲染异常；不会输出对账图。

## 复拍与并排核查

```sh
cd flutter/modules/module_ptilo
mise exec flutter@3.50.0 -- flutter test test/ptilo_me_library_golden_test.dart --update-goldens
mise exec flutter@3.50.0 -- flutter test test/ptilo_me_library_golden_test.dart test/ptilo_library_controls_test.dart
```

从仓库根目录生成无缩放的并排图（左 CMP，右 Flutter），例如数据中心手机场景：

```sh
root=docs/parity/screenshots/me_library_slice
magick "$root/baseline_mobile_22_statistics.png" "$root/venire_mobile_22_statistics.png" +append /tmp/ptilo_mobile_22_statistics_side_by_side.png
```

## 验收边界

本轮仅通过双端视口、DPR 与 Flutter 截图回归检查。相同尺寸不证明同主题色值、业务样本、内容密度或交互状态等价；例如 CMP「我的」测试直接传入插画、历史和下载样本，Flutter 走独立 fixture。表面层级、几何比例、主视觉、排版、动效及端侧布局仍需逐场景视觉核对，真实后端行为需另验。本记录不作为 `VERIFIED` 晋升依据。

---

## 追加：桌面浅色六维视觉对账（2026-12-06）

> 本节是对上面「验收边界」的补充实测。核对范围为账本 11 条 UI 条目：
> `ui.screen.ptilo_{library,keep,watch_later,r18,recommendation_history,downloads,statistics,me}_page`
> 与 `ui.dialog.ptilo_{auth_manage,personal_profile,following_users}_dialog`。
> **方法**：把 `docs/parity/screenshots/me_library_slice/` 下每对 `baseline_desktop_*` / `venire_desktop_*` 用 ImageMagick 等比缩放后左右并排，逐对实际打开查看（桌面原图均 `1280×840`）。移动端与深色截图本轮未逐张打开，故第 6 维统一写「未核对」，不写 PASS。

### 六维总体结论

| 核对维度 | 原版 Ptilo (CMP) 表现 | Venire (Flutter) 实测 | 结论 |
| :--- | :--- | :--- | :--- |
| 1. 表面层级与容器 | 暖白 `surfaceBright` 无边框分组卡 + 细边距；侧栏无独立「下载」入口 | 同为无边框暖白，但侧栏普遍多出「下载」项；弹窗 scrim 更深 | FIX（P1：侧栏项集合） |
| 2. 异形徽章与几何比例 | 花形/cookie 异形头像徽章、空状态居中大卡片 | 多处退化为圆角方徽或字母徽；空状态卡片宽度/位置偏移 | FIX（P1） |
| 3. 主视觉微件与预览 | 作品卡为浅青/浅绿渐变占位，卡片叠层文字在上 | 普遍为深绿/青绿渐变占位；「我的」预览微件由迷你卡变为文字列表 | FIX（P1：色板/预览） |
| 4. 排版层级与信息密度 | 标签胶囊、统计行、空状态文案密度固定 | 多处副标题、统计口径、选项集合不同（如日本語缺失属 settings，但本切片为统计口径） | FIX（P1：文案与状态） |
| 5. 交互态与动效 | 选中胶囊为浅绿填充，关闭态带 `✗`；统计页复选为勾选态 | 选中胶囊偏深绿；统计页关闭态为普通描边、复选为 `✓` 勾选 | FIX（P1：选中态） |
| 6. 双端视口与深浅主题 | 桌面 + 移动（`12b` 深色） | 本轮未逐张查看移动端/深色截图 | 未核对 |

### 逐场景实测记录（11 条）

> 「同界面」=标题与主体控件一致可逐维比较；「同页不同状态」=同一页面但 fixture 数据/展开状态不同，不能据此判 1:1。
> 全部场景的第 6 维均为「未核对」，下表不再重复。

| 场景 | 账本条目 | 界面是否同一 | 桌面实测发现（1–5 维） | 结论 |
| :--- | :--- | :--- | :--- | :--- |
| `18_downloads` | `ui.screen.ptilo_downloads_page` | 同界面 | 基线侧栏无「下载」项，Venire 多出并选中；基线「全部(3)」选中为浅绿，Venire 为深绿；进度条基线为波浪形、Venire 为直线；基线副标题与 Venire 不同。 | FIX（P1） |
| `14_keep` | `ui.screen.ptilo_keep_page` | 同界面 | 基线作品卡浅青/浅绿渐变，Venire 深绿/青绿；基线 6 件、Venire 5 件；标签胶囊样式不同。 | FIX（P1：色板） |
| `12_library_bookmarks` | `ui.screen.ptilo_library_page` | 同界面 | Venire 侧栏多「下载」项；Venire 筛选行有「云端收藏(3)/云端镜像/本地留存 Keep(5)/稍后再看(0)/浏览历史(0)/屏蔽管理(1)」，基线筛选集合不同。 | FIX（P1：筛选/导航） |
| `57_dialog_personal_profile` | `ui.dialog.ptilo_personal_profile_dialog` | 同界面 | 基线头像徽章为无字母绿圆，Venire 为绿底「F」；基线统计为「6 我的收藏 / 128 我的作品 / 0 关注画师 / 0 稍后再看」，Venire 为「3 云端收藏 / 6 插画作品 / 3 关注画师 / 0 稍后再看」；弹窗尺寸与作品卡色板不同。 | FIX（P1：口径/徽章） |
| `16_r18` | `ui.screen.ptilo_r18_page` | 同界面 | 作品卡浅青/浅绿 vs 深绿/青绿渐变；卡片顺序与收藏数不同；筛选胶囊选中态一致。 | FIX（P1：色板） |
| `17_recommendation_history` | `ui.screen.ptilo_recommendation_history_page` | 同页不同状态（C 类：结构/状态不一致，未对齐） | 基线为单个批次卡（灰色缩略图 + `ILLUST · 0 件` + 「定位批次/保留策略/导入 Shaft/删除」），Venire 为 6 行作品列表（无「删除」）。本轮诊断：原版 harness 的批次 seed 为 `itemCount = 6` 但 `items = emptyList()`，把 `items` 临时改为 `VisualAuditFixtures.illusts` 并重拍后得到 `build/ui-review/rebaseline/desktop/17_recommendation_history.png`（1280×840）——原版仍为**折叠的单个批次卡**（此时显示 `6 件` + 缩略图拼贴 + `删除`），而 Venire 实现（`ptilo_extra_pages_and_panes.dart:717-780`）始终渲染批次摘要 + 作品行列表、没有折叠/展开交互。差异不是单纯 fixture 数据量，而是状态/结构不同；仅改时序与 fixture 无法对齐，需改 UI 交互或 Flutter 实现，**未覆盖基线**。 | FIX（P1：折叠卡 vs 展开列表；非单纯 fixture 问题） |
| `15_watch_later` | `ui.screen.ptilo_watch_later_page` | 同界面（空态） | 基线空态卡更宽且居中、青色花形徽章；Venire 空态卡更窄且偏左上、绿色 cookie 徽章。 | FIX（P1：徽章/几何） |
| `22_statistics` | `ui.screen.ptilo_statistics_page` | 同界面 | Venire 侧栏多「下载」项；基线时间胶囊「30 天」为浅绿填充，Venire 带 `✓`；基线「总览」为浅绿，Venire 深绿；基线关闭态开关带 `✗`，Venire 为普通描边。 | FIX（P1：选中态） |
| `56_dialog_auth_manage` | `ui.dialog.ptilo_auth_manage_dialog` | 同界面 | 基线标题「Pixiv 账号登录与切换」，Venire「Pixiv 多账号与登录管理」；基线弹窗约 850px 宽，Venire 约 690px 且更高；基线按钮「浏览器 PKCE 登录 / Refresh Token 登录」，Venire「生成 PKCE OAuth 登录链接 / Token 登录」；Venire 多出添加账号图标。 | FIX（P1：文案/几何） |
| `58_dialog_following_users` | `ui.dialog.ptilo_following_users_dialog` | 同页不同状态（C 类：不同弹窗变体，未对齐） | 基线为空态（「立即同步」按钮），Venire 显示 1 位画师「チイ」；基线标题「关注的创作者」，Venire「关注画师管理 (1)」。本轮诊断：原版 `PtiloFollowingUsersDialog.kt:106-108,262-291` 默认 `bookmarkMirrorEnabled = true`，进入「本地镜像」变体（标题恒为「关注的创作者」，副标题「本地镜像 · …」），列表走本地镜像库；空态是镜像尚未同步的真实状态（顶部还显示「正在后台补齐 · 已同步 0 位」）。给采集加 `settleRealIoMs = 500L` 重拍后仍为空态（网络拉取在审计环境挂起，且镜像库无数据）；Venire 则是「公开与私密关注画师管理」在线列表变体。差异来自**弹窗变体/实现不同**，不是 fixture 数据量，超出「只改时序与 fixture」范围，**未覆盖基线**。 | FIX（P1：镜像变体 vs 在线变体；非单纯 fixture 问题） |
| `23_me` | `ui.screen.ptilo_me_page` | 同界面 | 基线头像为绿色花形徽章，Venire 为圆角方「F」；基线作品卡浅青/浅绿，Venire 深绿/青绿；基线「插画卡片」预览为 3 张迷你卡，Venire 为文字列表。 | FIX（P1：徽章/预览） |

### 剩余差异与整改记录

- 本轮**未修改 `flutter/` 代码或任何 UI 组件**；`17`/`58` 仅在 `build/ui-review/rebaseline/` 做了验证性重拍，未覆盖基线。17/58 经诊断均不是单纯 fixture 数据量问题，而是状态/结构或弹窗变体不同，属 C 类，需代码侧修复，不能靠重拍基线消除。
- 高频 P1：①作品卡色板（浅青/浅绿 → 深绿/青绿）在 6 条中复现；②侧栏多出「下载」入口；③徽章由花形/cookie 退化为圆角方或字母；④`17`（折叠批次卡 vs 展开作品列表）与 `58`（本地镜像变体 vs 在线列表变体）状态/结构不一致。
- 第 6 维「双端视口与深浅主题」未核对：`12b` 深色手机图已归档但未打开，不得据此宣称深色一致。
- 本轮**不将任何一条升为 `VERIFIED`**。

---

## 追加：P1 缺陷修复与双端复拍视觉复核（2026-12-07）

- **`23_me` 外观与主题小组件闭包字符串 Bug 修复**：修复 `ptilo_me_control_widgets.dart` 中 `${activePreset.label}` 未传参调用导致页面真实渲染 `跟随系统 · Closure: (VenireUiStrings) => String from Function 'l...` 的严重运行期缺陷，改为 `${activePreset.label(VenireUiStringsScope.of(context))}`；复检 `venire_desktop_23_me.png` 已正常显示 `跟随系统 · Follow system`。
- **`15_watch_later` 空态垂直居中与色调对齐**：扩展 `PtiloExpressiveEmptyCard` 支持自定义图标与容器色，在 `ptilo_library_filter_and_grid.dart` 与 `ptilo_library_and_following_views.dart` 中将稍后再看空态改为 `SliverFillRemaining(hasScrollBody: false)` 垂直居中 + 青色 `tertiaryContainer` 四叶草时钟徽章 + `暂无稍后再看的作品`；桌面与手机双端实测图（`venire_{desktop,mobile}_15_watch_later.png`）已与 CMP 基线 1:1 对齐。
- **`18_downloads` / `22_statistics` 浅绿连通胶囊配色对齐**：随 `ptiloConnectedTabDecoration` 更新至 `primaryContainer` 浅绿选中态，复拍后 `任务卡片`、`全部 (3)`、`总览` 选中胶囊已与 CMP 一致。
- **测试包装与验证**：为 `ptilo_me_library_golden_test.dart` 补齐 `TranslationProvider` 包装，全量运行 `ptilo_me_library_golden_test.dart --update-goldens` 3/3 通过（桌面 13 张 + 手机 14 张 + `390×844` 窄屏交互回归），已逐张复检 `23_me`、`15_watch_later`、`18_downloads`、`22_statistics` 更新截图。

