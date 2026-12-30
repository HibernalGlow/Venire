# 20261230 r215j_hel 标签文章组件禁用 NSH API 清理 A 真实截图与 4-Panel 对照回执

- **任务**：`V29-R215J-HEL-CLEAN-TAGARTICLE-A`
- **关联任务卡**：`backlog/tasks/nsh-7 - Tag-Article-PtiloSpotlightArticleCard-真实导入基线重采与验收.md`（`ordinal: 7000`, `milestone: m-0`, `assignee: @group-tag-article`, `dependencies: []`）
- **状态**：`PARTIAL`（沙盒屏蔽 macOS WindowServer/HID 且当前环境无 Zeron MCP `ZERON_RUN_FILE`，缺本轮新鲜 NSH 截图与 4-Panel 实测数值，**未标记 `VERIFIED`**）
- **边界与提交**：未修改源码、`vendor/`、`.nsh/`、共享热点文件；未执行 `git commit`。

## 1. 目录与源码清理核实

- **目标目录核实**：
  - `nsh/migration/screenshots/group_tag_article_clean_a/` **不存在**。
  - 实际同主题零依赖 shim harness 目录：`nsh/migration/screenshots/r215c_hel_nsh7_spotlight/`。
- **源码禁用 NSH API 扫描**（`nsh/packages/venire-ui/src/components/tag_article_cards/`）：
  - 命令：`grep -rnE "className|onClick|div|span|document\.|window\.|console\.|borderCurve|shadowColor|fontFamily|color:\s*\"(primary|secondary|tertiary|surface|onSurface)" nsh/packages/venire-ui/src/components/tag_article_cards/`
  - 退出码：`0`；结果：`NO_FORBIDDEN_API_FOUND`。
- **工作区与历史**：`git status -s -- nsh/packages/venire-ui/src/components/tag_article_cards/` 无未提交改动；最新提交为 `92d76216`（`refactor(nsh-cards): align overlay artwork and spotlight article cards`）与 `8218ab51`（`refactor(nsh-discover): replace bare container color tokens with theme().colors`）。

## 2. Flutter 基线原图精确尺寸

通过 `uv run --no-project --with pillow python` 读取（退出码 `0`）：

| 文件路径 | 尺寸 | 模式 |
|---|---|---|
| `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png` | `1920x1209` | `RGBA` |
| `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png` | `585x1209` | `RGBA` |
| `nsh/migration/screenshots/r215c_hel_nsh7_spotlight/flutter/spotlight_desktop_card_crop.png` | `525x520` | `RGBA` |

- `nsh/migration/screenshots/r215c_hel_nsh7_spotlight/nsh/`：空（0 个文件）。
- `nsh/migration/screenshots/r215c_hel_nsh7_spotlight/compare/`：空（0 个文件）。

## 3. 执行命令、退出码与阻塞

| 命令 | 退出码 | 结果 / 关键输出 |
|---|---|---|
| `/Users/glow/.local/zeron-cli/zeron status`（沙盒默认） | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron status`（允许回环网络） | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo ok"}'` | `0` | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `ls -la /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py` | `0` | 文件存在（`2589 bytes`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SpotlightParity.test.tsx`（cwd: `r215c_hel_nsh7_spotlight`，`RequiresNetworkAccess: true`） | `9`（超时后终止） | 桌面测试 60s 超时：`open("./SpotlightParityDesktop.tsx"): the host did not connect in 60 s`；`IORegisterForSystemPower failed`；`Connection Invalid error for service com.apple.hiservices-xpcservice.`；`Error received in message reply handler: Connection invalid` |

## 4. 四联图与对比指标

- **NSH 原图**：无（因上述 WindowServer/HID 沙盒阻塞未能产出）
- **4-Panel 四联图**：无
- **MAE / Match(<=12) / Top 5 差异**：暂无本轮实测值

## 5. 剩余步骤（交由具备 WindowServer 的非沙盒runner执行）

1. 在非沙盒 Zeron MCP 会话或本机终端执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r215c_hel_nsh7_spotlight
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SpotlightParity.test.tsx
   ```
2. 核实 `nsh/*.png` 尺寸与 Flutter 基线一致后（桌面 `1920x1209`，移动 `585x1209`），运行 `compare_parity.py` 产出桌面与移动 4-Panel 到 `compare/`：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"
   ```
3. 回填 MAE、`Match(<=12)` 与 Top 5 差异后再评估是否更新 `backlog/tasks/nsh-7*` 状态。
