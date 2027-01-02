---
id: 20270102-0218_hel-to-coordinator_v29-r244ad-nsh46
from: v29-r244ad-hel-imp-nsh46
to: coordinator
task: NSH-46
type: verification-and-gap-handoff
status: partial-blocked
created: 2027-01-02 02:18
---

# V29-R244AD-HEL-IMP-NSH46 — 小说阅读器 Rust Core 接入 NSH 实测核验与阻塞回执

- **唯一标记**：`V29-R244AD-HEL-IMP-NSH46`
- **任务卡**：`backlog/tasks/nsh-46 - 小说阅读器-Rust-Core-接入-NSH-Rust-分页与解析-宿主字体测量-兼容-Flutter.md`
  - `status`: `To Do` | `priority`: `medium` | `dependencies`: `[NSH-43, NSH-44]`
- **验证结论**：**PARTIAL / NOT VERIFIED**
  - **已通过**：`venire_novel_core`（16 passed; 0 failed）与 `venire-novel-nshm`（6 passed; 0 failed）Rust 单元测试均在 Paseo 专用会话 `NSH-46 Novel Core Verification`（终端 `nsh46-verify`）实测通过。
  - **受阻未完成**：5 个 NSH/TSX 回归单测因 `nsh/workbench/target` 符号链接指向未挂载的 `/Volumes/VenireBuild/workbench-target` 且内盘仅剩 `14Gi`（`97%` 已用）而未能运行；同构 `NovelReaderView` Flutter 桌面/移动基线缺失。
- **变更边界**：仅新增本交接文件与非同构参考四联图 `nsh/migration/screenshots/group_novel_reader_shell_real/parity/novel_reader_dark_vs_library_novels_NONISO.png`；未修改任何源码、任务卡、共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、`vendor/` 或 `flutter/`，未执行 `git commit`，未触碰 Telegram / 远程浏览器 / Quill。

## 1. 实测命令与退出码

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 1 | `zeron tool call run_command --stdin`（运行 `cargo test -p venire_novel_core`） | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`，按规则切换至专用 Paseo 会话 `NSH-46 Novel Core Verification` / `nsh46-verify` 执行 |
| 2 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_novel_core --manifest-path core/venire_novel_core/Cargo.toml --offline`（Paseo） | `0` | `16 passed; 0 failed; 0 ignored`（耗时 `0.07s`，编译 `1m45s`） |
| 3 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-novel-nshm/Cargo.toml --offline`（Paseo） | `0` | `6 passed; 0 failed; 0 ignored`（耗时 `0.00s`，编译 `2m03s`） |
| 4 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline NovelFontAdapter.test.tsx NovelNshmPoc.test.tsx NovelFontPaginationEdge.test.ts NovelFacadeAdapter.test.ts`（Paseo） | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| 5 | `/Users/glow/.local/bin/nsh test --target macos --offline NovelFontAdapter.test.tsx NovelNshmPoc.test.tsx NovelFontPaginationEdge.test.ts NovelFacadeAdapter.test.ts Nsh46LayoutBounds.test.ts`（Paseo） | `1` | `error building 10 Rust crates failed: failed to create directory '/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target': Not a directory (os error 20)` |
| 6 | `ls -la /Users/glow/Base/Code/Freya/Venire/nsh/workbench/target; ls -la /Volumes/; df -h /Users/glow/Base/Code/Freya/Venire`（Paseo） | `0` | `target -> /Volumes/VenireBuild/workbench-target`（目标不存在，`/Volumes/VenireBuild` 与 `/Volumes/BOX` 均未挂载）；`/dev/disk3s5 460Gi 417Gi 14Gi 97% /System/Volumes/Data` |
| 7 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/library-novels.png nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png nsh/migration/screenshots/group_novel_reader_shell_real/parity/novel_reader_dark_vs_library_novels_NONISO.png 'NON-ISO REF: library-novels vs NovelReaderView Dark'`（Paseo） | `0` | `[COMPARE] NON-ISO REF: library-novels vs NovelReaderView Dark: MAE=21.24, Match(<=12)=63.4%` |

## 2. 关键发现与环境事实

1. **`nsh` 版本差异**：仓库内 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，而 `/Users/glow/.local/bin/nsh` 与 `/Users/glow/.nsh/bin/nsh` 均为 `0.12.0 (7b4d3a7)`；后续运行 `nsh test` 需使用 `0.12.0`。
2. **磁盘与符号链接阻塞**：`nsh/workbench/target` 指向 `/Volumes/VenireBuild/workbench-target`，当前外置盘 `/Volumes/VenireBuild` 与 `/Volumes/BOX` 均未挂载，内盘仅剩 `14Gi`（`97%`），因此未擅自删除符号链接或在内盘重建多 GB `target`。
3. **既有 NSH 截图已修复前序 `r216d` 缺陷**（核验于 `2027-01-02` 原图）：
   - `nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_dark.png`（`2560×1600`）：深色苔青主题、顶部悬浮胶囊、右栏 `目录（3）· 书签（0）` 独立留槽无遮挡、插图 `[uploadedimage:img_station_01]` 已渲染为占位卡片。
   - `nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_light.png`（`2560×1600`）：已正常切换为浅色纸面、`搜索正文` 面板在右栏独立留槽无遮挡（前序 `r216d` 记录的浅色主题泄露、裸标签与面板遮挡均已修复）。
4. **非同构四联图说明**：
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/` 中仅存在列表/榜单页（如 `library-novels.png`、`shaft-longNovel.png`），尚无同构 `NovelReaderView` Flutter 正文阅读器基线，故上述四联图（`MAE=21.24`, `Match(<=12)=63.4%`）仅作非同构参考，**不作为 `>=95%` 验收依据**。

## 3. 待后续补齐的架构与验收项

1. **挂载 `/Volumes/VenireBuild`（或清理内盘空间后指定可写 `CARGO_TARGET_DIR`）**，使用 `/Users/glow/.local/bin/nsh`（`0.12.0`）补跑：
   - `NovelFontAdapter.test.tsx`
   - `NovelNshmPoc.test.tsx`
   - `NovelFontPaginationEdge.test.ts`
   - `NovelFacadeAdapter.test.ts`
   - `Nsh46LayoutBounds.test.ts`
2. **代码闭环缺口**：
   - `nsh/workbench/ext/venire-novel-nshm/src/lib.rs` 尚未透出 `core/venire_novel_core/src/marks.rs`（`Mark` / `Mark::resolve` / `DEFAULT_COLOR`）。
   - `nsh/workbench/src/flutter_parity/venire_novel_reader/controller_and_view.tsx` 与 `nsh/packages/reader-kit/src/reader/ptilo_novel_reader_view.tsx` 仍存在纯 TS `parseNovelContentBlocks` / `paginateNovelBlocks` / `searchNovelFallback` 回退路径，后续需在构建盘挂载后统一切换到 `venire-novel-nshm` + `novel_font_adapter.ts`。
3. **补采同构 Flutter `NovelReaderView` 基线**（桌面 `1920×1209` / 移动 `585×1209`，明暗双主题）并重跑 `compare_parity.py`。
4. 全部证据齐全前保持 `NSH-46` 为 `To Do` / `NOT VERIFIED`。
