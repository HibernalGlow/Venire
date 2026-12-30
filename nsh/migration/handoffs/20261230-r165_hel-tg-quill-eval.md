# Quill 承载方案评估与定型决策表（NSH-88 / R165）

- **日期**：2026-12-30｜**关联任务**：`NSH-88`（取代 `NSH-28` 自写 Telegram UI 路线）
- **状态**：`EVALUATION_DRAFT`（待宿主机拉取 `shinycake/quill` 源码核实后定型）
- **既有资产冻结**：`nsh/packages/venire-ui/src/components/telegram/`、`TelegramShowcase*`（R26 静态合规，10 文件 / 1332 行）暂冻结保留，停止新增自写 UI。

## 1. 承载模式对比（模式 1 嵌入 vs 模式 2 独立进程）

| 评估维度 | 模式 1：入口拆分 / 进程内窗口嵌入 | 模式 2：独立进程拉起 Quill（推荐首发） |
| :--- | :--- | :--- |
| 核心边界 | 仅拆分启动入口与聊天界面入口，保留完整 GPUI 前端与 Rust 后端 | NSH 桌面宿主直接 spawn 完整 Quill 进程，保留独立窗口 |
| 启动与窗口适配 | 需拆分 `main`、GPUI `App` 生命周期与 `Window` 创建/销毁及尺寸同步 | 零改造，直接使用 Quill 原生 `main` / `App` / `Window` |
| 焦点 / 快捷键 | 需仲裁 NSH 与 GPUI 双层焦点切换、IME、全局/局部快捷键冲突 | 操作系统级窗口隔离，无跨框架焦点与快捷键冲突 |
| 菜单 / 托盘 | 需去重或合并 macOS 顶栏菜单与系统托盘图标/退出语义 | 各自独立（或由宿主按需隐藏重复托盘，待核实） |
| 上游同步成本 | 高：入口层改造成本随上游 GPUI/窗口重构产生合并冲突 | 极低：几乎零侵入，可直接跟进 `shinycake/quill` 发版 |
| 移动端排除 | 需在 Cargo features / `targets` 排除 Quill + GPUI + TDLib 依赖图 | 同左：参照 `venire-skwir-native` 条件编译/链接，Android/iOS 零编译零打包 |
| 崩溃隔离 | 低：Quill 或 TDLib FFI 异常可能拖垮 NSH 主进程 | 高：子进程崩溃不影响 NSH 主工作台 |

**适配清单（若后续选模式 1，须逐项核实并落点）**：`main`（剥离 CLI/env 初始化为可调用 bootstrap）、`App`（单一 GPUI `Application` 归属与事件循环合并）、`Window`（子视图挂载/resize/DPI 缩放）、焦点（键盘/IME 穿透与失焦清理）、快捷键（屏蔽与 NSH 冲突的组合键）、菜单（macOS `AppKit` 菜单所有权）、托盘（单实例与退出联动）。

**定型建议**：**首发采用模式 2（独立进程拉起）**以零侵入打通完整 Quill + TDLib `1.8.73` 并保持低同步成本；若后续强需求要求单窗口内嵌，再基于宿主机核实的 GPUI 版本评估模式 1。

## 2. TDLib `1.8.73` 分发方案对比（方案 A vs 方案 B）

| 评估维度 | 方案 A：外部共享运行时（开发/轻量首选） | 方案 B：单份内置 `Frameworks`（正式发布首选） |
| :--- | :--- | :--- |
| 存放路径 | `Shared Runtime/libtdjson.dylib`（NSH.app 内不带 TDLib） | `NSH.app/Contents/Frameworks/libtdjson.dylib`（仅打包一份） |
| 加载方式 | 宿主显式注入 `QUILL_TDJSON_PATH=/path/to/libtdjson.dylib` | 宿主显式注入包内绝对路径 `QUILL_TDJSON_PATH` |
| 依赖注意 | Quill 不自动搜索 Homebrew 目录，宿主必须显式解析并传入 | 需核实 `@rpath` / install name 与 macOS 签名/公证（notarization） |
| 安装体积与体验 | `NSH.app` 体积最小；用户需单独安装或共享运行时 | 开箱即用，无需用户另装，且不重复打包多份 TDLib |
| 版本锁定 | 宿主启动前校验 `1.8.73` 版本与架构（arm64/x86_64） | 构建期锁定 `1.8.73` 单一 dylib，规避环境漂移 |

**定型建议**：开发期与内部测试优先 **方案 A**（省体积、易复用）；正式分发包采用 **方案 B**（单份内置 `NSH.app/Contents/Frameworks/libtdjson.dylib`）。无论 A/B，均由 NSH 桌面宿主显式传入 `QUILL_TDJSON_PATH`，**不依赖 Homebrew 自动搜索**。

## 3. 数据隔离、自有凭据与上游同步策略

- **独立数据目录**：为 Venire/NSH 分配专属 Telegram 数据目录（与独立安装版 Quill 隔离），由宿主通过启动参数/环境变量显式透传（具体变量名待核实 Quill 源码）。
- **自有 API ID / Hash 注入**：使用 Venire/NSH 自行注册的 Telegram **API ID / Hash**；**严禁复用 Quill 官方发行版凭据**（参考 `NSH-88` 提及的 Quill `docs/credentials.md`），凭据经本地配置/环境或 Infisical 注入，不硬编码进仓库。
- **上游同步策略**：
  1. 以独立 fork 分支或外部锁定 commit 管理 `shinycake/quill`（**不污染 `vendor/` 子模块**，遵守 `AGENTS.md`）。
  2. 模式 2 下优先零补丁透传启动；确需补丁时限制为最小配置/入口 patch 队列，每次上游升级只重放该队列并复验 `1.8.73` ABI。
  3. 桌面端独占条件链接（参照 `nsh/workbench/ext/venire-skwir-native/src/lib.rs` 隔离模式），确保移动端构建图零引用。

## 4. 待宿主机拉取 `shinycake/quill` 源码核实清单

> 以下条目因当前环境未拉取 `shinycake/quill` 源码，**严禁臆造实现细节**，须由宿主机 AGY 核实后回填：

- [ ] **GPUI 版本与来源**：`Cargo.toml` / `Cargo.lock` 中 GPUI crate 版本、git rev 及特性集，对比 NSH 当前依赖是否存在同进程冲突。
- [ ] **导出符号与入口结构**：`src/main.rs`（或 workspace root）启动流程、是否存在可复用的 lib crate 入口及 Window/App 创建符号。
- [ ] **构建依赖与工具链**：Rust MSRV/toolchain、系统框架/C++ 依赖、编译脚本 `build.rs` 对 TDLib 头文件/动态库的要求。
- [ ] **TDLib `1.8.73` 与环境变量**：`QUILL_TDJSON_PATH` 的读取时机与 fallback 行为，以及 TDLib `1.8.73` 绑定/ABI 兼容性校验方式。
- [ ] **凭据与数据目录协议**：`docs/credentials.md` 原文规范、API ID/Hash 的编译期 vs 运行期注入变量名、数据目录/缓存目录覆盖方式。
- [ ] **窗口/菜单/托盘/单实例**：是否内置单实例锁（防止与独立 Quill 冲突）、托盘开关与 CLI 启动参数清单。
- [ ] **移动端排除验证**：确认桌面端 Cargo target/feature 门控后，Android/iOS 构建日志无 Quill/GPUI/TDLib 产物。

## 5. 约束合规检查

- 未修改任何业务源码，未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。
- 后续实施待本清单核实定型后拆分 `NSH-88` 子卡执行，当前保持 `To Do` / `PARTIAL`。
