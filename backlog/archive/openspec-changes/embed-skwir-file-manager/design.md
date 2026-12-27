## Context

Venire 继续用 Flutter 装配工作区。文件操作、TagSpaces 侧车、文件名标签和词典设置交给固定版本的 Skwir 桌面界面。Rossi 负责阅读器、起始页和卡片生命周期。内嵌 Skwir 直接读写共享独立 Skwir 的 `settings.toml`、`data.toml` 与缓存目录（复用 Skwir 原生的原子合并写入与文件监听热重载），仅将内嵌窗口/标签页会话状态（`state.toml`）及后续 Venire 专属数据隔离在 `~/.freya/projects/skwir/`，文件本身的编辑仍由 Skwir 处理。

## Goals / Non-Goals

- 只在支持嵌入、允许文件写操作且卡片可见时首次挂载，同一张卡片只由一个文件管理器持有。
- 复用宿主色板、阅读入口、Apple GPU 资源分配逻辑。屏幕上的各卡片独立持有视图与回调。
- 范围外（out of scope）包括 NSH 应用壳、重新实现 Flutter 标签编辑器、把内嵌窗口会话状态（`state.toml`）同步回独立 Skwir，以及本次交付 Windows 或 iOS 原生宿主。

## Decisions

### 帧提交和输入分离

每个视图按需请求绘制。宿主提供物理像素尺寸与目标，GPUI 编码，宿主提交并在 GPU 完成后通知 Flutter。尺寸、屏幕比例和遮挡改变时丢弃过期完成回调。Dart 只传控制事件和纹理标识，不接收像素。平台输入层处理指针、焦点和输入法。该契约允许多个实例，避免绑定到单例控制器。

macOS 默认将 GPUI 绘制到 IOSurface 支撑的 BGRA 缓冲区，用 CVMetalTextureCache 包装，再交给 Flutter Texture。透明 AppKit 视图承接输入。每个尺寸的池按需分配至多三帧，每个视图同时只提交一帧，按需绘制上限 60 帧每秒。窗口完全遮挡时停止提交并丢弃宿主持有的前帧和池，消费者持有的旧帧可继续存活。切换工作区面板时保留原视图和搜索会话，关闭卡片时注销纹理、消息回调和 GPUI 视图。GPUI 和 Skwir 共用的运行时、插件与缓存仍驻留进程。

### 故障回退与替代方案

Flutter 负责卡片合成时优先纹理。直接使用 CAMetalLayer 可能减少合成成本，作为 macOS 回退保留。目标连续四次失败后按最后位置重建直显视图。可通过 Dart 编译选项 VENIRE_SKWIR_DIRECT=true 单独对照直显。宿主探测或视图创建失败、只读模式、未提供原生宿主的平台继续使用已有 Flutter 路径。动态库通过宿主加载，原生接口只处理视图生命周期、帧和事件，不向 Dart 暴露裸指针。构建从固定提交应用补丁，不改用户的 Skwir 工作树。

### 上游解耦与补丁清单（v0.11.0 / `82bc1a359ce3c3c2abcaf068fa203c01af733bab`）

所有面向 Skwir 上游的功能增强与缺陷修复严格遵守「优先插件/拓展或解耦补丁，不得直接改写上游源码树」原则，统一由 `tools/skwir/prepare.py` 以 `-p1 -F0` 应用，并同步归档至专属仓库 `Wulfperl/embed/patches/`：

- **TagSpaces 评分与索引增强（`tools/skwir/tagspaces_rating.patch` -> `Wulfperl/embed/patches/tagspaces_rating.patch`）**：
  - `crates/plugins/tagspaces/src/lib.rs`：`notes_of()` / `edit()` 支持顶层 JSON `"rating"`（1–5 星，0.5 步进，与 Skwir 内部 `1..=10` 半星 `u64` 双向映射，清空时移除字段）；`TagSpacesStore::holds()` 开启 `rating: true` 且 `limits: None`；`TagSpacesStore::write()` 将 `notes.rating.is_some()` 纳入 `has_notes`；`IndexHint::index()` 同时读取 `.ts/tsi.json` 中的顶层 `tags` 与 `meta.tags` 并按 `same_tag` 去重。
  - `crates/plugins/tagspaces/src/tests.rs`：补充文件侧车 / 文件夹 `tsm.json` 半星与整数星读写、清空、非法值忽略及 `tsi.json` `meta.tags` 去重单元测试。
- **搜索标签页保活修复（`tools/skwir/search_tab_preserve.patch` -> `Wulfperl/embed/patches/search_tab_preserve.patch`）**：
  - `crates/core/src/tabs.rs`：新增 `App::sleepable_panes()`，在 `select_tab()`、`settle_window()`、`apply_tabs_sleep()`、`move_tab_to_window()` 中跳过当前展示搜索结果（`self.is_search(location)`）的隐藏面板，防止在新标签页打开搜索结果后关闭新标签页时触发原搜索页重新执行并重置；补充 `search_tab_stays_awake_when_opening_and_closing_another_tab` 单元测试。
  - `crates/ui/src/tabs.rs`：`sync_tabs()` 与 `present()` 先调用 `settle_window()`，仅在核心面板实际进入 `is_dormant()` 或被移除时才执行 `ui.let_go()` 与 `release_usage()`，完整保留未休眠搜索标签页的列表与滚动状态。
- **搜索路径匹配与排除（`tools/skwir/query_path_exclude.patch` -> `Wulfperl/embed/patches/query_path_exclude.patch`）**：
  - 在 Skwir 原生支持的 `-tag:`、`-#tag`、`NOT tag:`、`-name:`、`-ext:`、`-(...)` 基础上，为 `crates/plugins/query/src/{lang.rs,assist.rs,lens.rs,lib.rs}` 新增 `path:` / `-path:` / `NOT path:` 路径关键词匹配与排除（含词法解析、`Candidate::path` 求值、查询回写、自动补全、语法高亮与 `lens::reads_metadata`），零修改 `skwir-core` / `skwir-ui`。
- **跨文件夹通用搜索预设（`tools/skwir/query_presets.patch` -> `Wulfperl/embed/patches/query_presets.patch`）**：
  - 在 `crates/plugins/query/src/{saved.rs,lib.rs}` 中扩展 `SavedQuery` / `Key` 支持无目录绑定预设（`preset: true`，自动剥离 `in:` 作用域），新增 `query.save_preset` 与 `query.apply_preset` 命令、侧边栏 `Presets` 分组（左键作用于当前目录、中键 `tab: true` 在新标签页应用且不继承原面板 lens、右键 `Apply to Current Folder` 亦可用于已有已保存搜索），完整支持撤销/重做、重命名、编辑、排序与删除，零修改 `skwir-core` / `skwir-ui`。

### 其他平台

Windows 接入前需要 unified Runner、GPUI D3D11 离屏目标和输入适配。优先复用 Rossi 的 DXGI shared handle 路线，核对同显卡、BGRA 格式、生产者完成同步和消费者释放时机。设备丢失、DPI 变化与缩放需使旧帧失效。先通过中文输入、焦点、拖放及多窗口验收再公布能力。iOS 可复用 Apple 分配器，另需 UIKit 输入和 GPUI 渲染适配。

## Risks / Trade-offs

- 共享纹理省去应用层 CPU 像素回读，仍有合成和显存开销。早期探针观察到挂载和释放后内存均高于基线，空闲 CPU 数据有波动。不能由此认定某一路径最低。比较两种模式时需固定目录、窗口尺寸与缩放，分别测量冷启动、空闲、滚动、遮挡、关闭和重复挂载。
- GPUI 嵌入依赖上游平台和窗口补丁。升级时必须重新应用、编译，核对视图释放、宿主窗口所有权、签名、导出符号和归档进程。
- 无窗口测试覆盖缓冲池、标签文件、阅读参数和回退。完整应用中的输入法、拖放、标签编辑、视觉与性能对照仍待验证。

## Migration Plan

先在统一 macOS 宿主注册能力。停用注册即可恢复 Flutter 文件卡片，无需转换用户文件或标签。更新 Skwir 时同时检查固定提交、依赖锁、补丁、协议和许可文件。
