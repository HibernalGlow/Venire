# NSH 三层架构边界、原生能力采纳与手写范围决策

- **状态**: 已采纳（2026-12-29）
- **适用范围**: Venire（Ptilo + Rossi）全量 Flutter → NSH 迁移的组件选型、Rust/NSHM/TSX 分层边界与性能红线。
- **关联文档**:
  - [`nsh-m3-vanilla-design-system.md`](./nsh-m3-vanilla-design-system.md)
  - `AGENTS.md`（Crux `core/venire_state_core` 与 `nshm` 主桥接规范）

## 1. 组件分层与选型原则

不重复造轮子、不混用多套视觉体系，按以下三层组合：

```text
NSH primitives
  ├── nsh/base       无样式行为原语（焦点、无障碍、导航、弹层、ColorPicker、TextView、Toast）
  ├── nsh-m3         主视觉层（Material 3 Expressive；当前锁定 0.3.3，由 NSH-69 评估升级 0.4.1）
  └── Venire 领域模块  仅承载 Ptilo / Rossi 专属布局、交互与业务组合（shared-ui / reader-kit / site-shell）
```

- `nsh-ui` / `nsh-design` 仅在 `nsh-m3` 与 `nsh/base` 均缺少某项通用复杂控件时按需局部补充，严禁与 `nsh-m3` 混用默认视觉风格。
- 不采纳仍停留在 NSH 0.10.0 依赖线的社区库（如 `ely-nsh-ui`、`ely-nsh-industry`）。
- 优先直接采纳 NSH 0.11.1 原生能力，避免为已被底层覆盖的 Flutter 包重写基础设施（详见 `NSH-70`）：
  - `photo_view` → `Scroll` 原生双指缩放、平移、回弹、居中与 `zoomTo`
  - `flutter_sticky_header` / `scrollview_observer` → `List.stickyHeaderIndices` 与 `viewability`
  - `easy_refresh` → `Scroll` / `List` 原生 `refreshing` 与 `onRefresh`
  - `flutter_reorderable_grid_view` → 通用拖放原语 `dragValue` / `canDrop` / `onDragOver` / `onDrop` + 薄排序逻辑
  - `plat` / `multi_split_view` → `DockArea` / `ResizablePanelGroup`（仅在需要时将高级命令/快照语义保留在 Rust）

## 2. 严格三层架构：Framework-Independent Rust Core → Thin NSHM Adapter → TSX UI

```text
TSX UI (nsh-m3 + nsh/base + 领域视图)
  │  类型化 Command / Snapshot / Event（自动生成 .d.ts，逐步淘汰手写 JSON-RPC 与 *.gen.ts）
  ▼
Thin NSHM Adapter (nsh/workbench/ext/*-nshm)
  │  仅负责 #[module]/#[class] 实例生命周期、异步任务调度、Signal 同步、零拷贝句柄映射
  ▼
Framework-Independent Rust Core (core/*: Domain + Application Engine)
  │  零 nsh-core / gpui / flutter_rust_bridge 依赖；复用现有 ptilo-domain / ptilo-engine / rossi_rust / venire_state_core
  ▼
Infrastructure Adapters (SQLite / HTTP / MPV / GPU / OS Platform Services)
```

## 3. 性能与状态红线

1. **禁止逐帧跨边界 RPC**：
   - **业务命令（Command）** 交由 Rust 处理（翻页、切模式、收藏、完成回顾、保存布局）。
   - **连续手势交互**（缩放、拖动分割线、卡片拖拽排序、轮盘滑动）在 TSX / NSH UI 线程本地即时反馈，手势结束时将最终结果一次性提交 Rust 校验与持久化。
   - **连续动画**（弹簧、页面转场、Sheet 拖动）由 NSH UI 线程执行插值，Rust 只下发目标状态与参数，禁止 60 FPS 推送进度。
2. **禁止前后端双重状态真相**：Rust Core 为唯一业务状态权威；TSX 仅保留瞬态视觉预览，最终收敛回后端 Snapshot。
3. **禁止大对象序列化过桥**：图像像素、视频帧、压缩包字节流与模型数据严禁通过 JSON Snapshot 传递，一律经由资源 ID、缓存键或原生缓冲区句柄引用。

## 4. 真正需要自研/移植的领域清单

- **Rossi**：漫画阅读器 `Reader` / `ReaderPageSurface`（含 `rossi-reader-domain` 下沉与 `gpu_present` 接入）、局部放大镜 `Magnifier`、自由尺寸 `Widget Board`、可选多环 `Radial Menu`、`libmpv` 播放器后端与 M3E 控制 UI。
- **Ptilo**：`Masonry Grid`（列高平衡与横向分页瀑布流）、`Workspace Bubbles`、`Quick Review`（含 Control Dial）、`Bento Detail` / `Side Detail`、`Ugoira Player`、`AI Compare Viewer`、各站点/社交/Telegram 业务视图。
- **非 UI 平台服务**：系统相册保存（`gal` 等价能力）、长时后台下载前景服务、自定义 SOCKS5 代理网络层、按需设备/电池信息模块。
