---
id: 20270102-0235_hel-r244au-to-coordinator_nsh76-siteswitch-imp
from: hel-r244au
to: coordinator
task: NSH-76 (站点切换联动)
type: handoff
status: open
created: 2027-01-02 02:35
unique_tag: V29-R244AU-HEL-IMP-NSH76
---

## 摘要

本轮基于 `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`、`ptilo_direct_site_catalog.dart`、`vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart` 及既有交接清单（`r240i` / `r242g`），完成 `NSH-76` 剩余 3 项实质代码修复（**G-2、G-3、G-6**）及针对性单元测试补充，未改动共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/`、`App.tsx`）。

受当前 `client:run_command` 沙箱边界阻塞（`nsh 0.11.1` 与 `nsh-m3 0.4.3` 不匹配、`/Users/glow/.nsh/bin/nsh` 未授权报 `Operation not permitted`、`cargo` 报 `os error 17`、Zeron IPC 未监听 `127.0.0.1:27654`），本轮未能完成实机/无头单测通过与新的跨 archetype 四联截图采样。**严禁标为 `VERIFIED`**，当前状态：`CODE_UPDATED / BLOCKED_ON_SANDBOX_TOOLING_AND_PARITY_SCREENSHOTS`。

## 本轮代码变更与行数核对

| 文件路径 | 对应差异 | 行数 (`wc -l`) | 变更说明 |
| :--- | :--- | ---: | :--- |
| `nsh/workbench/src/appNavHelpers.ts` | G-6 | 268 | 在 `PtiloShellNavId` 增加 `"ranking"`，修复 `normalizeNavId("ranking")` 原本静默回退为 `"recommend"` 的断链，保持 Pixiv 侧边栏「榜单」高亮与 `toFeedTabKey("ranking")` 联动 |
| `nsh/workbench/src/freyaSharedStore.ts` | G-2 | 817 | 在 `resolveDesktopDestinations()` 中，当非 Pixiv、非独立站（`booru` / `creatorArchive` / `comic`）且无显式站点级 `siteDockLayouts.dockTabOrder` 时，将原型默认首页 Tab（如 `search`）重排到遗留 `discover` 之前 |
| `nsh/workbench/src/appBackendController.ts` | G-3 | 815 | 新增并导出 `resetFeedForSiteSwitch()`；在 `loadFeed()` 与 `triggerTabFeed()` 中增加 `activeSiteContext()` 守卫，非 Pixiv 且非多源站点（`booru` / `creatorArchive` / `telegram` / `x` / `comic`）不再触发 Pixiv 专属 `feed.*` / `novel.following` / `fetchAuxiliaryRecommendations("artist")` 请求，切站时通过 `feedSeq++` 丢弃在途请求并清空旧站点 `artworks` / `feedError` / `feedSourceBadge` |
| `nsh/workbench/SiteSwitchRuntimeLinkage.test.ts` | 单测 | 235 | 新增 2 项单元测试：非 Pixiv 站点（`booru.danbooru`、`pawchive`）无显式覆盖时默认首页 `search` 排在遗留 `discover` 之前；`normalizeNavId("ranking")` 与 `toFeedTabKey("ranking")` 保留 `"ranking"` 路由 |
| `core/venire_state_core/src/domain/site_switch.rs` | 基线（未改） | 569 | 纯 Rust Crux 核心切片已存在（`SiteArchetype`、`SidebarSection`、`canonical_site_key`、`allows_tab`、`tab_label`、`classify_sidebar_section`、`SiteSwitchModel`/`Event`/`Effect`/`ViewModel`） |
| `nsh/workbench/App.tsx` | 未改动 | 755 | 本轮未编辑共享热点 `App.tsx` |

## 实测验证结果与具体阻塞路径

1. **磁盘空间（无 `no space left on device`）**：
   - 命令：`df -h /Users/glow/Base/Code/Freya/Venire`（exit `0`）
   - 结果：`/dev/disk3s5` 总量 `460Gi`，已用 `420Gi`，可用 **`8.7Gi`**（`98%`）。
2. **Zeron CLI 状态**：
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）
   - 结果：`Mode: synced`、`Engine: running (pid 82803)`、`IPC: not listening on 127.0.0.1:27654`。
3. **NSH 单测阻塞**：
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`
   - 执行 `nsh test --target macos --offline SiteSwitchRuntimeLinkage.test.ts`（`EXIT=1`）：
     `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
   - 执行 `/Users/glow/.nsh/bin/nsh --version` 与 `nsh test`（`EXIT=126`）：
     `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（`/Users/glow/.nsh/bin` 不在当前会话的 `client:connect_folders` 授权列表内）
4. **Rust 核心单测阻塞**：
   - 命令：`RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib site_switch --offline`（exit `1`）
   - 错误：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`
5. **截图与四联图对照**：
   - 本轮未执行新的跨 archetype 截图采样与 `compare_parity.py` 四联图生成；**未测得新 MAE / Match(<=12)**，不伪造任何数值或 `VERIFIED` 状态。
   - 既有只读参考（来自 `r242g`，仅覆盖 Pixiv 单站）：
     - `nsh/migration/screenshots/v29_r241i_hel_nsh1/compare/venire_sidebar_energy_dark_compare.png`（MAE `8.73`, Match `93.9%`）
     - `nsh/migration/screenshots/v29_r241i_hel_nsh1/compare/venire_sidebar_shapes_dark_compare.png`（MAE `9.63`, Match `91.4%`）
     - `nsh/migration/screenshots/v29_r241i_hel_nsh1/compare/venire_sidebar_collapsed_shapes_dark_compare.png`（MAE `9.02`, Match `86%`）

## 后续宿主机可复现验证命令

```bash
# 1. 纯 Rust Crux 核心单测
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml --lib site_switch --offline

# 2. NSH 0.12.0 站点切换联动单测（nsh-m3 0.4.3 需 nsh 0.12.0）
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/.nsh/bin/nsh test --target macos --offline \
  SiteSwitchRuntimeLinkage.test.ts SiteSwitchCoordinator.test.ts \
  SiteArchetypeTransition.test.ts SiteArchetypeInvalidRoute.test.ts \
  FreyaSharedStore.test.tsx Nsh42ShellContract.test.tsx

# 3. 补齐跨 archetype（Pixiv / Danbooru / Pawchive / X / Telegram）Flutter 与 NSH 同尺寸截图后生成四联图
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  <flutter.png> <nsh.png> <out_quad.png> "NSH-76 Site Switch Parity"
```
