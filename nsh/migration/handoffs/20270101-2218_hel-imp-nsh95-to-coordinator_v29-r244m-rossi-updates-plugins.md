---
id: 20270101-2218_hel-imp-nsh95-to-coordinator_v29-r244m-rossi-updates-plugins
from: hel-imp-nsh95
to: coordinator
task: NSH-95
type: handoff
status: open
created: 2027-01-01 22:18
---

## 摘要

`[V29-R244M-HEL-IMP-NSH95]` 已完成 `NSH-95`（`[聚合工作区] Rossi 唯一总聚合站点、按源发现页、独立插件管理、书架与追更`，`ordinal: 95000`，`milestone: m-2`，`priority: high`）的**真实功能闭环实现**（非只读盘点），重点落地：

1. **纯 Rust Crux 领域逻辑下沉**：新增 `core/venire_state_core/src/domain/rossi_plugins/updates.rs`，1:1 复刻 `vendor/rossi/lib/page/comic_follow/view/comic_follow_page.dart`、`follow_display.dart` 与 `plugin_store_page.dart` 的追更摘要、进度钳制、未读章节差值、全部/未读筛选、最后阅读/最近更新排序、关键词检索、以及插件商店检索与受限源隐藏统计（含 Rust 单元测试）。
2. **`venire-ui` 可复用 UI 组件沉淀**：新增 `nsh/packages/venire-ui/src/components/rossi/RossiFollowCard.tsx`（复用 `nsh-m3` `Card`/`Button` 与 `VenireExpressiveTheme`，包含 84×112 封面圆角 10px、左侧 3px 主色未读竖条、`+N` 未读角标、4px 阅读进度条、失败点击重试、上次阅读章节、相对时间与两步取消追更确认）。
3. **追更页与插件管理页真实接线**：
   - `nsh/workbench/pages/rossi/RossiUpdatesPage.tsx`：接入摘要条（未读数/上次检查时间/全部已读）、全部/未读与最后阅读/最近更新分段控件、关键词过滤框、`RossiFollowCard` 列表与取消追更确认，保留搜索订阅页签与未读跳转。
   - `nsh/workbench/pages/rossi/RossiPluginsPage.tsx`：增加商店搜索框、受限源显隐开关与隐藏计数、本地插件两步删除确认（防止误删）。
   - `nsh/workbench/pages/rossi/rossiUpdatesAdapter.ts`：与 Rust 领域公式对称的薄适配层与时间格式化工具。
4. **修复 `src/rossiFeed.test.ts` 2 项既有失败**：在 `nsh/workbench/src/rpcCache.ts` 新增 `removePersistentCacheKey(scope, key)`，并在 `nsh/workbench/src/rossiBackend.ts`（997 行，`<= 1000`）的 `releaseBreezeCard` 与 `viewportRequests` LRU 淘汰时同步清除对应持久缓存键。
5. **未触碰任何共享热点文件**（未改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`）。

验收状态：**NOT VERIFIED（待解除 `ort-sys` 离线链接与 `bubbles/tests.rs` 既有编译错误并补齐双端截图四联图）**。

## 变更文件清单

| 文件 | 变更类型 | 说明 |
| --- | --- | --- |
| `core/venire_state_core/src/domain/rossi_plugins/updates.rs` | 新增 | 追更看板聚合/筛选/排序、进度钳制与插件商店筛选纯 Rust 模块 + 单测 |
| `core/venire_state_core/src/domain/rossi_plugins.rs` | 修改 | 导出 `pub mod updates;` |
| `nsh/packages/venire-ui/src/components/rossi/RossiFollowCard.tsx` | 新增 | 1:1 复刻原版 `_FollowCard` 的可复用展示组件 |
| `nsh/workbench/pages/rossi/rossiUpdatesAdapter.ts` | 新增 | 追更与插件商店薄适配层及时间格式化 |
| `nsh/workbench/pages/rossi/RossiUpdatesPage.tsx` | 修改 | 接入摘要条、筛选/排序、搜索、`RossiFollowCard`、全部已读与取消追更确认 |
| `nsh/workbench/pages/rossi/RossiPluginsPage.tsx` | 修改 | 接入商店搜索、受限源开关与隐藏计数、本地插件两步删除确认 |
| `nsh/workbench/src/rpcCache.ts` | 修改 | 新增 `removePersistentCacheKey(scope, key)`（362 行） |
| `nsh/workbench/src/rossiBackend.ts` | 修改 | `releaseBreezeCard` 与 LRU 淘汰同步移除 `rossi.detail` 单键缓存（997 行） |
| `nsh/workbench/pages/rossi/rossiUpdatesAdapter.test.ts` | 新增 | 追更看板、时间格式化、商店筛选单测 |
| `nsh/workbench/Nsh95UpdatesShowcase.tsx` | 新增 | NSH-95 追更卡片独立视觉验证 Showcase |
| `nsh/workbench/Nsh95UpdatesShowcase.test.tsx` | 新增 | `nsh test` 挂载测试 |

## 实测验证结果

| 环境 / 工具 | 命令 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| Zeron | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`（按铁律改用独立 Paseo 会话执行验证） |
| Bun 单测 | `bun test src/rossiContract.test.ts src/rossiCruxBridge.test.ts src/rossiFeed.test.ts src/rossiTopBar.test.ts pages/rossi/rossiSearchState.test.ts pages/rossi/rossiUpdatesAdapter.test.ts src/rossiIntegration.test.ts src/rossiReaderPreview.test.ts` | **`0`** | **43 pass / 0 fail / 324 expect() across 8 files**（原 `src/rossiFeed.test.ts` 2 项失败已修复通过） |
| Paseo `nsh95-verify`（Rust 单测） | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml rossi_plugins` | `101` | 新增 `rossi_plugins/updates.rs` 无任何错误或警告；**既有无关模块阻塞**：`src/domain/bubbles/tests.rs:436:9` 报 `error[E0515]: cannot return value referencing temporary value`（另 `src/domain/rossi_video_page_tests.rs:3:9` 有 1 条未使用导入警告） |
| Paseo `nsh95-test`（NSH 0.12.0） | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline Nsh95UpdatesShowcase.test.tsx` | `1` | 通过 `/Users/glow/.nsh/bin/nsh`（`0.12.0`，匹配 `nsh-m3 0.3.3`）成功完成 Rust crates 编译，**最终链接阻塞**：`ort-sys` 在 `--offline` 下缺少 `libonnxruntime` / `ORT_LIB_PATH`（`Undefined symbol: _OrtGetApiBase`） |

## 截图与四联图核验状态

- **Flutter 原版 Rossi 截图目录**：`nsh/migration/screenshots/flutter_latest/rossi/` 为空（无原图基线）。
- **NSH macOS Rossi 截图目录**：`nsh/migration/screenshots/rossi_latest/macos/` 为空。
- **四联图（`compare_parity.py`）**：因 `nsh test --target macos --offline` 在 `ort-sys` 链接阶段退出（`EXIT=1`，缺 `libonnxruntime` / `ORT_LIB_PATH`），本轮无法渲染 NSH macOS 截图，故 **MAE / Match(<=12)** 为 `N/A`，未伪造任何截图或 `VERIFIED` 状态。
- **磁盘空间**：`/System/Volumes/Data` 可用 `17Gi`（96% 已用）。

## 待处理阻塞项（供 coordinator 接续）

- [ ] 为 `nsh` 离线 macOS 构建提供 `ORT_LIB_PATH` 或 `pkg-config` 可发现的 `libonnxruntime`（或启用 `ort-sys` 离线二进制配置），重跑 `Nsh95UpdatesShowcase.test.tsx` 并采集截图。
- [ ] 修复无关模块既有编译错误 `core/venire_state_core/src/domain/bubbles/tests.rs:436:9`（`E0515`），重跑 `cargo test --manifest-path core/venire_state_core/Cargo.toml rossi_plugins`。
- [ ] 采集真实 Flutter Rossi 与 NSH Rossi 同尺寸/同主题/同状态截图后，运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并回填 MAE/Match。
- [ ] 后续继续将 `RossiBookshelfPage.tsx` 已定义的 `resolveMenuActions` 接线 `ContextMenu`，并推进 `NSH-95` 发现页筛选与 `rossiBackend.ts`（997 行）拆分。
