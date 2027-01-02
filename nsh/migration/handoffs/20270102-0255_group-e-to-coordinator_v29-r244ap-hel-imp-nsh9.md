# Handoff: Group E (`library` & `me`) -> Coordinator (`V29-R244AP-HEL-IMP-NSH9`)

- **任务卡**: `NSH-9`（`backlog/tasks/nsh-9 - Group-E-Library-Me-AST-独立适配器与交互行为验收.md`）
- **状态**: **PARTIAL**（不伪造 `VERIFIED`；实测未拿到新截图与四联图）
- **日期**: `2027-01-02`
- **工作目录**: `/Users/glow/Base/Code/Freya/Venire`
- **写域确认**: 仅修改 Group E 独立适配器（`PtiloMeControlWidgets.tsx`、`PtiloMeWidgetShell.tsx`）并新增本交接文件；未触碰 `*.gen.tsx`、公共 `index.ts`、生成器、`App.tsx`、其他分组、图片详情调用链、`vendor/ptilo`、`flutter/`，未执行 `git commit`。

## 1. 本轮实际代码改动

1. **`nsh/packages/venire-ui/src/components/me/PtiloMeControlWidgets.tsx`**
   - 移除 6 处无效的 `numberOfLines: 1` 内联样式属性（原行号 91、168、194、256、347、420），保留 `class="truncate"` + `flexShrink: 1, minWidth: 0, textOverflow: "ellipsis"`。
   - 复核：`numberOfLines` 计数 **6 → 0**。
2. **`nsh/packages/venire-ui/src/components/me/PtiloMeWidgetShell.tsx`**
   - 修正第 7 行过时注释（原 `MeTinyBadge -> ./MeTinyBadge.gen`，现实际导入 `./MeTinyBadge`，与仓库内无 `MeTinyBadge.gen.tsx` 的现状一致）。

## 2. 静态审计（全量 48 个 TS/TSX 文件）

- 审计目录：`nsh/packages/venire-ui/src/components/me/`（24 文件）与 `library/`（24 文件）。
- 结果：
  - 行数：全部 `<= 445` 行（远低于 1,000 行上限）。
  - `svg`：全部 **0** 处。
  - `numberOfLines`：修复后全部 **0** 处。
  - 硬编码 hex：仅 `me_tokens.ts`（103 处语义调色板定义），其余 47 个文件全部 **0** 处。
- 已有 Crux Rust 状态机复核：`core/venire_state_core/src/domain/{download.rs,library_guard.rs}` 与 `download_queue_adapter.ts` 契约完整（`MeDownloadsWidget` 仍按 Dart 原版以 `completed/total` 计算百分比，空队列显示 `100%`，与 `LaneE.test.tsx` 断言一致，未贸然改写破坏既有语义）。

## 3. 实测命令与退出码

### A. 磁盘空间检查（`df -h`）
- 退出码：`0`
- 输出摘要：
  - `/dev/disk3s1s1`: Size `460Gi`, Used `13Gi`, Avail **`3.8Gi`**, Capacity `78%`
  - `/dev/disk3s5` (`/System/Volumes/Data`): Size `460Gi`, Used `423Gi`, Avail **`3.8Gi`**, Capacity **`100%`**
- 提示：磁盘剩余仅 **3.8 GiB**，本轮未触发重型 `cargo build` 以防 `no space left on device`。

### B. `nsh check --offline` 与 `nsh test --target macos --offline`（`lanes/E/`）
- 命令：
  ```sh
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/E
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LaneE.test.tsx
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryAdapters.test.tsx
  ```
- 退出码：`1`
- 实测错误（真实阻断项）：
  1. `nsh check --offline`: `error download https://registry.npmjs.org/@typescript/typescript-darwin-arm64/-/typescript-darwin-arm64-7.0.2.tgz: io: failed to lookup address information: nodename nor servname provided, or not known`
  2. `LaneE.test.tsx`: **`[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3' in ../../../../packages/venire-ui/src/components/me/PtiloDownloadActiveStrip.tsx:18:41`**（`0 passed, 1 failed`, 249ms）
  3. `LibraryAdapters.test.tsx`: **`[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3' in ../../../../packages/venire-ui/src/components/me/PtiloMeWidgetShell.tsx:11:54`**（`0 passed, 3 failed`, 570ms）
- 根因：`nsh/migration/ptilo_ast/lanes/E/nsh.json` 未声明 `nsh-m3` 依赖（对比 `nsh/workbench/nsh.json` 含 `"nsh-m3": { "github": "H2Sxxa/nsh-m3", "rev": "main" }`）。

### C. Zeron CLI 与 Paseo CLI（截图采样通道）
- `/Users/glow/.local/zeron-cli/zeron status`：退出码 `0`（`Engine: running (pid 82803)`, `IPC: listening on 127.0.0.1:27654`）。
- `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin`：退出码 `1`，报错 `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`。
- `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json`：`Operation not permitted`（沙箱禁止执行该路径）。

### D. 基准图与工具核实
- 已确认存在：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png`（606,624 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png`（281,512 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png`（1,989,029 B）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-library.png`（584,883 B）
  - `nsh/migration/tools/compare_parity.py`（2,589 B）
- `lanes/E/screenshots/` 当前为空（**0 / 4 张新截图**，未产出新四联图与 MAE/Match）。

## 4. 阻塞路径与后续最小解锁步骤

1. **清理磁盘空间**（当前 `/System/Volumes/Data` 仅余 `3.8Gi`），再执行 Rust/NSH 重建。
2. **修复 `lanes/E/nsh.json` 的 `nsh-m3` 依赖或 `resolve.alias`**，并在已缓存 `@typescript/typescript-darwin-arm64@7.0.2` 与 `nsh-m3` 的宿主机终端（或 Zeron agent session / Paseo 终端）执行：
   ```sh
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/E
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LaneE.test.tsx
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryAdapters.test.tsx
   ./capture.sh
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png \
     ./screenshots/nsh-desktop-dark.png \
     ./screenshots/parity-desktop-me.png \
     "NSH-9 Group E Desktop Me"
   ```
3. 拿到实测截图、`MAE` 与 `Match(<=12)` 后再迭代 UI 并决定是否升级为 `VERIFIED`。
