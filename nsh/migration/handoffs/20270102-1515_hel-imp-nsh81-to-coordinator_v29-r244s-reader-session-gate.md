---
id: 20270102-1515_hel-imp-nsh81-to-coordinator_v29-r244s-reader-session-gate
from: hel-imp-nsh81
to: coordinator
task: NSH-81
tag: V29-R244S-HEL-IMP-NSH81
type: handoff
status: open
created: 2027-01-02 15:15
---

# V29-R244S-HEL-IMP-NSH81 · NSH-81 全入口 Crux 阅读会话与下载避让门禁统一

- **任务卡片**: `backlog/tasks/nsh-81 - 总控-Ptilo-NSH-点图进入-Rosier-级性能-Reader-重构.md`（总控卡，`ordinal: 81000`，依赖 `NSH-82`~`NSH-87`）
- **当前判定**: **`PARTIAL_IMPLEMENTED`（严禁标 `VERIFIED`）**
- **合规边界**: 未修改 `nsh/workbench/App.tsx`（当前实测 `755` 行，超 `600` 行目标，留待总控拆分）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`；未触碰 Telegram / Quill。

---

## 一、本轮实际代码改动（Crux-first 统一会话路由 + 下载避让门禁）

根因：`nsh/workbench/src/PtiloReaderHost.tsx` 的 `ReaderOverlay` 此前仅在 `launch.source.kind === "breezeComic"` 时调用 `hydrateRossiReaderGlobalPreference`、`openRossiReaderSession`、`turnRossiReaderPage`、`closeRossiReaderSession` 与偏好覆盖同步。导致 **Ptilo 在线原图** (`kind: "ptilo"`) 与 **本地文件 / 下载完成项 / Skwir 归档** (`kind: "local"`) 进入 Reader 时，既未向 `core/venire_state_core` 的 `rossi_reader_session` 同步会话状态与页码，也未触发 `rossi_download` 的 `ReaderActivityGate` (`set_reader_active`) 让后台下载避让阅读解码 I/O。

| 文件 | 行数 | 操作 | 说明 |
| :--- | ---: | :---: | :--- |
| `nsh/workbench/src/ptilo/readerLaunch.ts` | 353 | 修改 | 新增 `ReaderSessionTarget` 与纯函数 `resolveReaderSessionTarget(launch)`，为 `breezeComic` / `ptilo` / `local` 三类入口生成统一 Crux 会话标识（`uniqueKey` + `chapterId`）。 |
| `nsh/workbench/src/PtiloReaderHost.tsx` | 693 | 修改 | 将 `hydrateRossiReaderGlobalPreference`、`openRossiReaderSession`、`cleanup(closeRossiReaderSession)`、`turnRossiReaderPage`（`syncBreezeHistory` 内前置调用，而 `recordBreezeReadingProgress` 仍严格限于 `breezeComic`）、`mergeRossiReaderPreferences`、`setRossiBookPreferenceOverride` 统一覆盖全部 3 类 Reader 入口，使 Ptilo/本地阅读同样激活后台下载避让门禁。 |
| `nsh/workbench/src/ptilo/readerLaunch.test.ts` | 347 | 修改 | 新增针对性单测 `ptilo and local launches drive Crux rossi_reader_session and download ReaderActivityGate`，验证 `resolveReaderSessionTarget` 与 `rossi_download` `set_reader_active` `true → false` 及 `rossi_reader_session` `open_book`/`turn_page`/`close_book` 事件序列。 |

---

## 二、验证命令、退出码与实测结果

| # | 命令 | 退出码 | 实测结果 |
| :---: | :--- | :---: | :--- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| 2 | `df -h / /System/Volumes/Data` | `0` | 初始可用 **`3.1Gi`**（收尾 `5.6Gi`，`/System/Volumes/Data` 99%）；本轮严格避免大体积 Cargo 重建 |
| 3 | `git -C vendor/rossi/vendor/rosier status --short` | `0` | 输出为空（`ROSIER_CLEAN=YES`） |
| 4 | `bun test --preload /tmp/nsh_test_preload.ts nsh/workbench/src/ptilo/readerLaunch.test.ts`（`mock.module("nsh/test", () => bunTest)`，跑完即删临时 preload） | `0` | **`11 pass, 0 fail, 58 expect() calls`**（`bun test v1.4.5`, `175.00ms`），含新增全入口 Crux 会话与下载避让门禁单测 |
| 5 | `bun test nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts` | `0` | **`30 pass, 0 fail, 335 expect() calls`**（`93.00ms`） |
| 6 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...desktop/settings-reader.png ...r242a_neon_nsh83_reader/nsh/desktop_dark_1920x1208.png ...` | `0` | **`MAE=22.99, Match(<=12)=48.2%`** |
| 7 | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...mobile/settings-reader.png ...r242a_neon_nsh83_reader/nsh/mobile_dark_584x1208.png ...` | `0` | **`MAE=26.11, Match(<=12)=50.6%`** |
| 8 | `build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（`nsh-m3` 要求 `0.12.0`） |
| 9 | `/Users/glow/.nsh/bin/nsh test --target macos --offline src/ptilo/readerLaunch.test.ts` | `126` | 当前受限 sandbox 对 `/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted` |
| 10 | `cargo tree --offline --locked -p rossi-reader-engine ...` | 未执行 | 当前受限 shell 未找到 `cargo`（`CARGO=MISSING`）；`/Users/glow/.cargo/bin/cargo` 返回 `No such file or directory` |

---

## 三、截图与四联对照图路径（本轮隔离产出）

- 桌面四联图：`nsh/migration/screenshots/r244s_hel_imp_nsh81/parity/desktop_dark_reader_4panel.png`（`MAE=22.99`, `Match(<=12)=48.2%`）
  - 左图（Flutter 基线）：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-reader.png`
  - 右图（NSH Reader）：`nsh/migration/screenshots/r242a_neon_nsh83_reader/nsh/desktop_dark_1920x1208.png`
- 移动四联图：`nsh/migration/screenshots/r244s_hel_imp_nsh81/parity/mobile_dark_reader_4panel.png`（`MAE=26.11`, `Match(<=12)=50.6%`）
  - 左图（Flutter 基线）：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-reader.png`
  - 右图（NSH Reader）：`nsh/migration/screenshots/r242a_neon_nsh83_reader/nsh/mobile_dark_584x1208.png`

> **如实说明**：`flutter_latest/ptilo/*/settings-reader.png` 为 Ptilo 全局设置「阅读」页，而 `r242a_neon_nsh83_reader` 为激活态 Reader 视口，页面状态不对齐导致 `Match(<=12)` 为 `48.2%`/`50.6%`。当前仓库尚缺 Flutter 版激活态 Reader 同尺寸基线，且本机剩余磁盘仅 `3.1–5.6Gi`，**严禁标为 `VERIFIED`**。

---

## 四、具体阻塞路径与下一步建议

1. **磁盘空间告警**：`/System/Volumes/Data` 当前仅剩 `5.6Gi`（初始 `3.1Gi`，99% 满），执行大规模 Cargo 构建/升级前请先清理冗余缓存。
2. **环境阻塞**：在具备 `cargo` 与 `/Users/glow/.nsh/bin/nsh`（`0.12.0`）的独立终端复跑：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo tree --offline --locked -p rossi-reader-engine --manifest-path vendor/rossi/rust/reader_engine/Cargo.toml
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh test --target macos --offline src/ptilo/readerLaunch.test.ts
   ```
3. **总控后续门禁**：`NSH-82`（Rosier 正式性能基线与 A/A 噪声）、`NSH-83`/`84`（`nsh-gpu` G1–G3 实机采样）、`NSH-85`（`reader-feature-ledger.json` VERIFIED 项与同状态 Flutter Reader 基线四联图）、`NSH-86`/`87`（6 入口实机联调与 10 分钟 soak）；另请总控关注 `nsh/workbench/App.tsx` 当前为 `755` 行（超过 `600` 行目标）。

**唯一标记**: `V29-R244S-HEL-IMP-NSH81`
