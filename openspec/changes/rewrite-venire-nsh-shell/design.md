# Design: Venire NSH Unified Shell (Rossi + Ptilo)

## 1. 总体架构与四层边界

在 `Venire/` 根目录新增与 `flutter/` 平级的 `nsh/`，共享 `core/`、`core_jvm/`、`bridges/` 与 `vendor/`：

```text
Venire/
├── flutter/                    # 过渡期保留（移动端兜底 + 桌面端回退开关）
├── nsh/                        # 正式 NSH 前端根目录
│   ├── packages/
│   │   ├── venire-ui/          # 唯一 UI 出口：封装 nsh-ui 0.2.x + venire.DESIGN 双主题 + 自研特色组件
│   │   ├── site-shell/         # 6 大原型站点矩阵 Popover、Keep-Alive 多标签、分屏泳道、聚合搜索
│   │   └── reader-kit/         # 四态 Reader、BottomBar v3e、霹雳迷你条、FocusMode、原生视口桥接
│   ├── workbench/              # 仿 Apache Maka：平台无关的 Rossi+Ptilo 融合工作台（TSX + Host bindings）
│   └── hosts/
│       └── desktop-gpui/       # 仿 Maka PR #6255：nsh-platform-gpui AppView 宿主 + 原生 Skwir/阅读视口
├── bridges/
│   ├── nsh_rust/               # NSH <-> core/rossi_rust 统一契约薄桥接（后续落地）
│   └── ptilo_bridge/           # 现有 Ptilo 站点引擎桥接
├── core/                       # core/rossi_rust (Wulfperl + ROSIER 选择性抽取)
└── vendor/                     # rossi / ptilo / skwir 保持 venire 分支干净
```

### 强约束规则
1. **单向依赖**：`hosts/*` → `workbench/` → `packages/{site-shell,reader-kit}` → `packages/venire-ui` → `nsh-ui` / `nsh/base`。
2. **禁止裸引 `nsh-ui`**：`workbench/`、`site-shell/`、`reader-kit/` 禁止直接 import `nsh-ui`，所有基础控件与主题 Token 必须经由 `venire-ui` 导出，避免 shadcn 默认样式泄漏进业务页面。
3. **无 macOS BottomSheet**：桌面端所有二级选择、站点矩阵、聚合范围、参数设置一律使用 Anchored Popover 或右侧非模态检查器面板（遵循 `venire.DESIGN` `desktop_feel.bottomSheetDisallowed: true`）。

## 2. `venire-ui` 三层封装策略

| 层级 | 来源 | 职责 |
|---|---|---|
| L0 基础交互内核 | `nsh-ui 0.2.x`（Rust 实现，Apache-2.0） | 复用 Button / Input / Select / Tabs / Dialog / Popover / Menu / Tooltip / Tree / Table 的键盘导航、焦点管理与浮层定位 |
| L1 主题 Token 覆写 | `venire.DESIGN` | 映射双主题：CalmUI（M3E 封面染色 / 8 组 seed 预设）与 EnergyUI（极端中性灰 `#000000`/`#0D0E10`/`#151619` + 中性墨水控件 + 仅在 AI 触点点亮的羽化光晕），强制超椭圆圆角、零回弹临界阻尼、`rippleEnabled: false`、`hoverBounceEnabled: false` |
| L2 特色表达式组件 | 自研 | Yoin `YOI-93` 形状形变轨道（`Bun`/`Ghostish` → `Triangle`）、PiliPaw 悬浮迷你条（4 独立几何块）+ 粗体分段滑块 + 点阵画质监控、EnergyUI `1+1=3` 图标与羽化 AI 搜索条 |

## 3. 多站点、多开与聚合搜索架构

面向 20–50+ 站点（Ptilo 共享图站 + Rossi Breeze QuickJS 漫画插件）：

- **站点原型分组（沿用 Ptilo `PtiloSiteArchetype`）**：
  1. `pixiv`（Pixiv）
  2. `creator_archive`（Pawchive、Kemono、Coomer）
  3. `booru`（Danbooru、Yande.re、Gelbooru、Konachan、Wallhaven、AIBooru）
  4. `comic`（Breeze 插件经 `PtiloBreezeContentSource` 适配：`originProvider = 'rossi.breeze'`）
  5. `social`（X、Telegram）
  6. `custom_multi`（`all_prisma` + Breeze 混合聚合源）
- **锚定站点矩阵 Popover（`+ 新开站点`）**：左侧栏专职给 Skwir 本地库，不在侧边栏堆叠站点图标；点击多标签栏最右 `+ 新开站点` 唤起可筛选的分组矩阵。
- **Keep-Alive 多标签 + 同站多开**：每次打开站点或发起聚合搜索均生成带独立 `tabUid` 的保活实例（支持同一站点多开不同画师/标签流），遵循 LRU 保活策略，切换不丢失滚动位置。
- **泳道分屏并排（Split-to-Lane）**：任意标签可钉选为第二条并排泳道；当双站点泳道并排时，停靠中的 Reader 自动退让为「霹雳悬浮迷你条」，保证双泳道视野。
- **顶部聚合搜索**：搜索框左侧内置站点范围锚定浮层，回车即新建聚合搜索标签，支持在「按站泳道」与「混合流」间实时切换。

## 4. Reader 四态机与 Skwir 协同

融合音乐软件（Yoin）与视频软件（PiliPaw）姿态，彻底替代原工作空格：

- `docked`（泳道停靠）：与 Skwir / 站点泳道并排，右侧可开关非模态检查器（详情 / 霹雳参数 / 原位 AI）。
- `focus`（Yoin `FocusMode`，`⌘L`）：整窗沉浸态，叠加封面染色极光与半调点阵背景。
- `mini_dock`（霹雳悬浮迷你条）：可拖拽悬浮 4 块胶囊条，双站点分屏或全屏 Skwir 时自动退让到此态。
- `bar_only`（仅底栏）：仅保留 `BottomBar v3e`（72dp），中心区全部让给浏览或文件管理。

Skwir 本地资产沿用 Yoin `YOI-93` 三态左侧房间（`76px` 图标轨 ↔ 拖拽 `8px` 缝隙 `264px..45%` 面板 ↔ `⌘2` 全屏库），并通过统一 Rust 契约（`MediaSource`、`MediaEntry`、`MediaPage`、`ReaderSession`、`ThumbnailRequest`、`PrefetchRequest`、`ReaderPosition`）把打开与缓存失效交给 Wulfperl，不引入第二套书库数据库。

### Reader 混合实现与纹理路径

- **TSX + Rust 混合模式**：TSX 负责 Reader chrome、翻页命令、焦点和四态布局。Rust nshm 持有唯一阅读会话，调用 Rossi/Wulfperl 的本地来源与解码接口，并向 NSH GPU view 提供绘制结果。页序、来源错误、取消与解码不在 TSX 重复实现。
- **纹理所有权**：压缩包条目在 Rust 侧按需解码为受尺寸预算约束的像素缓冲，再由该 NSH GPU view 的 wgpu device 创建/更新其纹理并绘制到 view target。大块像素不序列化成 JSON 或逐帧跨 TSX bridge；页切换只传页索引/会话标识等小型控制数据。具体缓存与尺寸策略以 Wulfperl 单一来源为准。
- **平台边界**：NSH 自带的 GPU view 是 NSH 路径的首选验证对象。GPUI 宿主的原生视口单独实现和验收，不假设 NSH wgpu texture 与 GPUI/Metal texture 可互操作。Swift/Objective-C/Java/Kotlin 仅实现文件授权、窗口/显示层等平台 API 适配，不承载页序、归档读取或阅读状态机。
- **小型 E2E spike**：`nsh/spikes/reader-gpu` 使用真实 CBZ fixture 验证压缩包页枚举、Rust 解码、TSX 翻页控制及 GPU 纹理可见更新。该探针证明单个 NSH GPU 路径，不代表 GPUI 合成、系统 Metal 零拷贝、Flutter texture 互操作或移动端性能已验证。

## 5. 桌面 GPUI 宿主与移动端门禁

- **Host 与窗口解耦（参考 Apache Maka PR #6255）**：桌面端 `hosts/desktop-gpui` 通过 `nsh-platform-gpui` 的 `AppView` 嵌入 `nsh/workbench/`；后台下载、Breeze 插件执行、Skwir 索引、AI 管线留在 Rust Host 进程，关闭窗口仅断连，重开窗口可恢复会话。
- **原生阅读视口独立验证**：由于 NSH 0.10.1 的 GPUI 后端 `MountItem::GpuView` 为空实现，NSH GPU view 的 CBZ→纹理 spike 不能关闭 GPUI 验收。仍须在 `hosts/desktop-gpui` 单独验证原生 Rust 阅读视口与 NSH 工具栏的同窗合成（以及 GPUI 0.2.2 vs 0.3.0 与 Wulfperl 的依赖对齐）。
- **移动端门禁**：`nsh-ui` 尚未完成移动端官方审查，Android/iOS 过渡期维持 `flutter/` 生产路径，待 `nsh-ui` 编入 ARM64 NSH Runtime SDK 并通过真机触控、内存与 SAF/受限文件访问验收后分阶段开启。
