# 20261230 r215c_hel NSH-7 PtiloSpotlightArticleCard 真实导入基线重采与验收回执

- **任务**：`V29-R215C-HEL-NSH7-SPOTLIGHT`
- **任务卡**：`backlog/tasks/nsh-7 - Tag-Article-PtiloSpotlightArticleCard-真实导入基线重采与验收.md`（ordinal: `7000`, milestone: `m-0`, assignee: `@group-tag-article`, dependencies: `[]`）
- **状态**：`In Progress` / `PARTIAL`（缺新鲜 NSH macOS 真截图与 4-Panel 实测数值，**未标记 VERIFIED**）
- **提交**：未执行 `git commit`；未改动 `vendor/`、`.nsh/`、共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。

## 1. 源码与任务卡核对

- **Flutter 对应源码**：
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_tag_and_article_cards.dart`（`vendor/ptilo` HEAD：`27bc6bf9c`，branch `venire`，commit time `2026-12-26 13:16:31 +0800`）
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart` 第 844 行 `class _CornerBadge`
  - 关键参数：
    - 卡片：`M3ECard(variant: M3ECardVariant.filled, color: scheme.surfaceContainerHigh, borderRadius: BorderRadius.circular(20), padding: EdgeInsets.zero, elevation: 0, width: 248)`
    - 封面：`AspectRatio(aspectRatio: 16 / 9)`，`BoxFit.cover`
    - 角标：`Positioned(top: 8, left: 8)`，`padding: EdgeInsets.symmetric(horizontal: 7, vertical: 2.5)`，`borderRadius: BorderRadius.circular(8)`，`background: scheme.tertiaryContainer.withValues(alpha: 0.94)`，`foreground: scheme.onTertiaryContainer`，`fontSize: 10.5`，`fontWeight: FontWeight.w700`
    - 文本区：`EdgeInsets.fromLTRB(12, 10, 12, 10)`，标题 `maxLines: 2` / `w700`，间距 `4px`，日期 `publishDate.split('T').first`
- **NSH 组件核对与修复**（`nsh/packages/venire-ui/src/components/tag_article_cards/PtiloSpotlightArticleCard.tsx`）：
  - `<Badge>` 已在历史提交 `8218ab51`（`2026-12-30 21:10:29 +0800`）中替换为 `containerColor={theme().colors.tertiaryContainer}` 与 `contentColor={theme().colors.onTertiaryContainer}`，无裸 token 字符串残留。
  - 本轮核对发现并修复了剩余主题色偏差：
    - `cardBg`: `theme().colors.surfaceContainerLow` → `theme().colors.surfaceContainerHigh`（对齐 Flutter `scheme.surfaceContainerHigh`）
    - `coverBg`: `theme().colors.surfaceContainerHigh` → `theme().colors.surfaceContainerHighest`（与同仓库 `discover/ptilo_feed_tag_and_article_cards.tsx` 一致）
    - 备注：写入后执行 `git log` 可见并行提交 `92d76216`（`2026-12-30 22:43:38 +0800`）已将上述改动纳入工作区历史（本会话未执行任何提交）。

## 2. 真实 Flutter 基线与独立零依赖 Shim Harness

- **真实 Flutter 基线路径与尺寸**：
  - Desktop：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png`（`1920×1209`，右下「PIXIVISION 特辑」含 `PtiloSpotlightArticleCard`）
  - Mobile：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png`（`585×1209`）
  - 已裁剪桌面卡片对比基准：`nsh/migration/screenshots/r215c_hel_nsh7_spotlight/flutter/spotlight_desktop_card_crop.png`（`525×520`，来自桌面 `tab-discover.png` 区域 `(1020, 620, 1545, 1140)`）
- **独立零依赖 harness 目录**：`nsh/migration/screenshots/r215c_hel_nsh7_spotlight/`
  - `nsh.json`（零 `dependencies`，`resolve.alias` 指向本地 `nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`）
  - `nsh-m3.shim.tsx`（补齐 `tertiaryContainer` / `onTertiaryContainer`，`Badge` 几何对齐 `_CornerBadge`：`borderRadius: 8`, `paddingHorizontal: 7`, `paddingVertical: 2.5`, `fontSize: 10.5`, `fontWeight: "700"`）
  - `App.tsx`
  - `SpotlightParityDesktop.tsx`（`1920×1209`，Expressive `ptiloSage` Dark/Light + Energy Dark + 悬停抬升）
  - `SpotlightParityMobile.tsx`（`585×1209`，Expressive `ptiloSage` Dark/Light）
  - `SpotlightParity.test.tsx`
  - `assets/work_1.png`、`assets/cover_main.png`（自仓库现有资源复制）

## 3. 执行命令、退出码与阻塞记录

| 命令 | 退出码 | 结果 / 错误 |
|---|---|---|
| `/Users/glow/.local/zeron-cli/zeron status`（沙盒默认） | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`（沙盒隔离回环） |
| `/Users/glow/.local/zeron-cli/zeron status`（允许网络） | `0` | `Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654` |
| `ls -la .../build/nsh/nsh-latest/bin/nsh && .../nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target ... nsh test --target macos --offline SpotlightParity.test.tsx`（沙盒默认） | `1` | `open("./SpotlightParityDesktop.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target ... nsh test --target macos --offline SpotlightParity.test.tsx`（`RequiresNetworkAccess: true`） | `9`（超时终止） | `open("./SpotlightParityDesktop.tsx"): the host did not connect in 60 s`：`IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice`（沙盒屏蔽 macOS WindowServer/HID） |
| `paseo --host 127.0.0.1:6767 workspace create ...`（备选） | `0`（JSON 错误） | `DAEMON_NOT_RUNNING`: `Cannot connect to daemon at 127.0.0.1:6767` |
| `uv run --no-project --with pillow python -c "..."`（读取基线尺寸与裁剪） | `0` | 桌面 `1920×1209`，移动 `585×1209`，已保存 `flutter/spotlight_desktop_card_crop.png`（`525×520`） |

## 4. 缺失证据与后续步骤

- 本轮 `nsh/migration/screenshots/r215c_hel_nsh7_spotlight/nsh/` 为空，尚未产出新鲜 NSH 桌面/移动 PNG 与 4-Panel 对比图，因此 **MAE / Match(<=12) 暂无本轮实测值**，不可标记为 `VERIFIED`。
- 建议调度者在具备 WindowServer 权限的非沙盒 Zeron MCP 会话（或启动 Paseo daemon 后）直接执行：
  1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r215c_hel_nsh7_spotlight && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SpotlightParity.test.tsx`
  2. 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 依次传入真实 Flutter 基线图、新鲜 NSH 截图、输出路径 `compare/*.png` 与标题，生成四联图并核验 `Match(<=12) >= 95%`。
  3. 补齐实测数据后更新 `backlog/tasks/nsh-7*` 状态。
