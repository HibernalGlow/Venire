# V29-R239M-HEL-VERIFY-NSH-117 只读复核交接

- **From**: `hel-verify-nsh117`
- **To**: `coordinator`
- **Date**: 2027-01-01 11:05
- **Task**: `NSH-117` — Rossi 漫画详情首屏布局与独立设置（`ordinal: 116000`, `dependencies: []`, `status: In Progress`）
- **Unique Tag**: `[V29-R239M-HEL-VERIFY-NSH-117]`
- **Verdict**: **NOT VERIFIED（只读防返工复核完成；源码已真实落地，但存在 `nsh-m3` 版本漂移、双端截图与四联图缺失、`App.tsx` 超行数目标）**

## 1. 任务卡与 AC 核对

- 任务卡：`backlog/tasks/nsh-117 - Rossi-漫画详情首屏布局与独立设置.md`
  - AC #1 `[x]`：普通详情在站点设置中控制全屏，保留悬浮台独立操作。
  - AC #2 `[x]`：可调整轮播区域比例、标签与开始阅读顺序，设置可恢复且与图站隔离。
  - AC #3 `[x]`：单话作品一行阅读和下载，多话保留选集与批量操作。
  - AC #4 `[ ]`：隔离宿主复核窄屏、宽屏、浅深色与键盘触屏交互。

## 2. 源码真实落地检查（非占位）

1. **`nsh/packages/venire-ui/src/components/detail/RossiDetailSettings.tsx`**
   - 真实复用 `nsh-m3` 组件：`Button`、`ButtonGroup`、`ButtonGroupItem`、`Slider`、`Switch`。
   - 主题接入：经 `props.scheme()` 消费 `detailSchemeFromExpressiveColors` token，无硬编码色值。
   - 交互完整：`cleanup(() => props.preview(undefined))` 防止取消拖动残留预览；`detached` 隐藏全屏开关且重置时保留独立窗口模式；写入失败渲染 `role="alert"` 错误提示。
2. **`nsh/packages/venire-ui/src/components/detail/rossi_detail_layout.ts`**
   - `ROSSI_DETAIL_DEFAULTS = { fullscreen: false, previewPercent: 28, tagsFirst: false }`，比例钳制在 `15..60`。
   - `rossiPreviewHeight(height, strip, percent)` 将缩略条计入预算，短窗保留 `height - 145` 操作高度。
3. **`nsh/workbench/src/rossiDetailLayouts.ts`**
   - 真实读写 `FreyaSharedStore`：`detail.rossi.defaults` 与 `detail.rossi.sources.id_<encoded>`（`.` 转义 `%2E`）。
   - 开启独立设置时首次复制当前整站配置；关闭后恢复跟随整站并保留上次单源值。
4. **`nsh/packages/venire-ui/src/components/detail/PtiloComicChaptersModule.tsx`**
   - 单话渲染紧凑阅读+下载行（`comic-download-single`）；多话支持展开/收起、排序、分页窗口（`windowSize = 8`）、批量下载与标记已读。
5. **真实页面挂载已核实（`git grep`）**
   - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx:418` 挂载 `<RossiDetailSettings />`。
   - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSpatialLayout.tsx:78` 调用 `rossiPreviewHeight`。
   - `nsh/workbench/App.tsx:159` 实例化 `createRossiDetailLayouts(sharedStore)` 并驱动 `rossiFull`。

## 3. 发现的风险与偏差（防返工重点）

1. **`nsh-m3 0.3.3` 版本漂移（高风险）**
   - `backlog/decisions/nsh-m3-vanilla-design-system.md` 与 `AGENTS.md` 仍记录基线为 `nsh-m3 0.3.3` / `nsh 0.11.1`。
   - 实际仓库提交 `e512d23a` 已将 `nsh/workbench/nsh.json` 改为 `"github": "H2Sxxa/nsh-m3", "rev": "main"`，`nsh/workbench/nsh.lock` 当前锁定为 **`nsh-m3 0.4.3`**（commit `7ded0adfcd7a8b217a7361f7efeb0f70fe6996c1`）。
   - 本机验证二进制 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` 仍为 **`nsh 0.11.1 (9b9260c)`**，导致在 `nsh/workbench` 直接执行 `nsh test --target macos --offline` 会因 `nsh-core requires nsh 0.12.0` 失败。
2. **`nsh/workbench/App.tsx` 行数超标**
   - 当前实测 **`696` 行**（`r239a` 时为 `684` 行），超出 `AGENTS.md` 规定的 `<= 600` 行目标（未超硬上限 `1000`）。本轮只读未修改。
3. **并行工作区变更**
   - `git status --short` 显示 `PtiloImageDetailPage.tsx`、`PtiloDetailSpatialLayout.tsx`、`App.tsx` 等存在并行未提交修改。本轮严格只读，未改动任何源码与共享热点文件。
4. **Harness 使用 shim 而非真实 `nsh-m3`**
   - `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh.json` 将 `nsh-m3` 别名指向 `./nsh-m3.shim.tsx`，只能验证组件布局与逻辑，不能替代锁定版本 `nsh-m3` 的视觉基线验证。

## 4. 命令、退出码与截图/四联图证据

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `git grep -n -E "RossiDetailSettings\|createRossiDetailLayouts\|rossiPreviewHeight\|detail\.rossi\." -- nsh/packages/ nsh/workbench/` | `0` | 确认全部真实挂载点 |
| `wc -l nsh/workbench/App.tsx` | `0` | `696` 行 |
| `/opt/homebrew/bin/bun test nsh/workbench/Nsh93BreezeComicDetailReader.test.tsx` | `1` | `Cannot find module 'nsh/test'`（`bun` 在 `/opt/homebrew/bin/bun`，不在默认 `/bin/sh` PATH） |
| `ls -la` 检查截图与基线目录 | `0` | `r239a_hel_nsh117_rossi_detail/nsh/`、`flutter_latest/rossi/`、`rossi_latest/macos/` 均为空 |

- **Flutter 原图**：缺失（`nsh/migration/screenshots/flutter_latest/rossi/` 为空）。
- **NSH 原图**：缺失（`nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/` 为空）。
- **四联图 (`compare_parity.py`)**：未生成；**MAE / Match(`<=12`) = N/A**。

## 5. 缺失证据与回退/收口路径

1. **统一 NSH 与 `nsh-m3` 基线**：由 `coordinator` 决策将 `build/nsh/nsh-latest/bin/nsh` 升级至 `0.12.0`（匹配当前 `nsh-m3 0.4.3`），或回退 `nsh/workbench/nsh.json` + `nsh.lock` 至 `nsh-m3 0.3.3`。
2. **在隔离 WindowServer / Zeron agent session 中补跑 NSH 截图**：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh117RossiDetailParity.test.tsx
   ```
3. **补采真实 Flutter Rossi 详情基线图**至 `nsh/migration/screenshots/flutter_latest/rossi/`（桌面 `1280×800` / 窄屏 `390×844`、浅深色、单话/多话）。
4. **生成四联图并达标后再勾选 AC #4**：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> "<title>"
   ```
5. **`App.tsx` 瘦身**：建议由 `coordinator` 在后续波次将 `App.tsx`（696 行）收敛至 `<= 600` 行。
