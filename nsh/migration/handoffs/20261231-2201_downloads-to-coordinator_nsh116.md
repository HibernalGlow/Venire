---
id: 20261231-2201_downloads-to-coordinator_nsh116
from: downloads
to: coordinator
task: NSH-116
type: handoff
status: open
created: 2026-12-31 22:01
---

## 下载中心与详情下载

下载路由已切换到 `DownloadWorkspace` 和 `PtiloDownloadCenter`。宿主提供动态主题，目录管理从默认页面移入更多菜单。详情下载接入插画、多附件、Rossi 漫画选章、小说和系列。状态、历史、模板、迁移和阅读入口复用既有持久化服务。子模块边界、执行器方法及测试范围详见 NSH-116 任务卡。

## 验收证据

- Flutter 对照为 `vendor/ptilo/flutter/lib/features/downloads/ptilo_downloads_view.dart` 和 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/downloads-*.png`。未启动 NSH / GPUI，四组截图像素差与关键帧均未测。保留 PARTIAL，全仓 VERIFIED 0 / 483。
- 后台运行 `cargo test --lib domain::download`、Breeze FFI 库测试、Ptilo 原生桥接测试和 Ptilo 引擎 download 过滤测试，共 88 项通过。桥接通过临时 HOME 和回环 HTTP 访问真实动态库，未使用生产账号下载。
- `tools/nsh/download_center.test.ts`、`tools/nsh/download_controls.test.ts` 及工作台下载队列和目录适配器套件在 Bun 下共通过 26 项。控件结构测试单独运行，使用替身 JSX 与信号。应用入口静态检查另有 49 条非本任务文件的诊断。

## 集成与待验

- 重新编译带 `centerRequest` 的宿主，确保加载同版 `libptilo_uniffi` 和 `libvenire_breeze_ffi`。旧进程需重启。无需改主题、组件库统一出口或迁移账本。
- 在隔离设备复查宽窄布局、主题种子、进度刷新、历史筛选、右键和长按菜单、系统文件授权、真实 Pixiv 与 Rossi 站点下载。Android SAF 选树及桌面文件拖出仍待接入。
