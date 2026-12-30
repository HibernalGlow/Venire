# V29-R212J-HEL-PARITY-MULTISITE-DANBOORU（Danbooru 多站点真实截图与 4-Panel 核查回执）

- **时间**: 2026-12-30
- **任务卡**: `NSH-18`（多站点适配 - Danbooru UI 适配与基准截图验收）
- **分组目录**: `nsh/migration/screenshots/group_multisite_danbooru_real/`
- **状态**: `BLOCKED`（缺真实同构 Danbooru Flutter 基线，且本会话沙箱无法连接 macOS WindowServer/XPC 或 Zeron IPC；**不标为 `VERIFIED`**）
- **边界确认**: 仅在 `group_multisite_danbooru_real/` 复制零依赖 shim 并新增本回执；未修改源码、`vendor/`、`.nsh/`（未主动编辑）、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git add/commit/push`。

## 1. 零依赖 Shim Harness 就绪情况

- `group_multisite_danbooru_real/nsh.json` 已使用 `resolve.alias`（无 `dependencies: {"nsh-m3": ...}`，避免 `.describe.lock`）。
- 已从 `group_recommend_shell_real/` 复用并复制到 `group_multisite_danbooru_real/`：
  - `nsh-m3.shim.tsx` (`12,352 B`)
  - `nsh-m3-icons.shim.ts` (`949 B`)
  - `venire-ptilo-native.mock.ts` (`567 B`)
- `PtiloSiteHomeView.tsx` 依赖确认：`import { Button, ButtonGroup, ButtonGroupItem, Card, Chip } from "nsh-m3";`。

## 2. 命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (`pid 695`)，synced；`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DanbooruRealParity.test.tsx`（沙箱默认） | `1` | `open("./DanbooruRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| 同上命令（`RequiresNetworkAccess: true`） | `1` | 60s 超时：`the host did not connect in 60 s`；`IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice`（沙箱无 GUI WindowServer/XPC） |
| `find nsh/migration/screenshots/flutter_latest -iname "*danbooru*" -o -iname "*booru*"` | `0` | 确认无 `danbooru/` 基线目录；仅存 `safebooru/` 与 `settings-booruSources.png` |
| `uv run --no-project --with pillow python ...`（尺寸与亮度统计） | `0` | 精确统计下列 NSH 截图与候选 Flutter 基线尺寸、`mean_rgb` 及字节数 |

## 3. 截图资产与 Flutter 基线尺寸对照

### 现有 Danbooru NSH 原图（保留在盘，未覆盖）

| 相对路径（`nsh/migration/screenshots/` 下） | 尺寸 | `mean_rgb` | 大小 |
| --- | --- | --- | --- |
| `group_multisite_danbooru_real/nsh/danbooru_desktop_dark_latest.png` | `1920×1208` | `44.9` | `475,246 B` |
| `group_multisite_danbooru_real/nsh/danbooru_desktop_dark_day_dated.png` | `1920×1208` | `45.6` | `491,701 B` |
| `group_multisite_danbooru_real/nsh/danbooru_desktop_light_day.png` | `1920×1208` | `194.1` | `485,300 B` |
| `group_multisite_danbooru_real/nsh/danbooru_mobile_dark_latest.png` | `780×1548` | `56.6` | `378,237 B` |

### `flutter_latest/` 候选非同构基线（严禁跨尺寸/跨站点混比）

| 相对路径（`nsh/migration/screenshots/` 下） | 尺寸 | `mean_rgb` | 大小 | 不可混比原因 |
| --- | --- | --- | --- | --- |
| `flutter_latest/safebooru/desktop/safebooru_dark_latest.png` | `1920×1209` | `25.4` | `151,900 B` | 站点不同（Safebooru 空态 `0 results`）且高度差 1px（`1209` vs `1208`） |
| `flutter_latest/safebooru/mobile/safebooru_dark_latest.png` | `585×1209` | `24.9` | `62,800 B` | 站点不同且尺寸不匹配（`585×1209` vs `780×1548`） |
| `flutter_latest/ptilo/desktop/settings-booruSources.png` | `1920×1209` | `34.3` | `240,299 B` | 设置页，非 Danbooru 首页 |
| `flutter_latest/ptilo/mobile/settings-booruSources.png` | `585×1209` | `39.6` | `111,236 B` | 设置页，非 Danbooru 首页 |

- **4-Panel 输出路径**: 未生成（`group_multisite_danbooru_real/flutter/` 与 `compare/` 仍为空）。
- **MAE / Match(<=12)**: **N/A**（缺真实同构 Danbooru Flutter 基线）。

## 4. Top 5 差异（基于 Danbooru NSH 现图与 `safebooru_dark_latest.png` 目视核对）

1. **基线同构性与尺寸不匹配**：`flutter_latest/` 无 Danbooru 真实基线；最接近的 Safebooru 桌面图为空态 `0 results` 且为 `1920×1209`（NSH `1920×1208`），移动端为 `585×1209`（NSH `780×1548`）。
2. **左侧导航壳结构差异**：Flutter Booru 页为宽侧边栏（站点徽章、`Home`、工作区气泡与「定制/收起」）；NSH 为窄 Rail（图标 +「首页/搜索/我的/设置」）。
3. **顶栏与筛选控件差异**：Flutter 为「搜索」标题 + 输入框 + 下拉筛选胶囊；NSH 为「Danbooru」「Booru」徽章 + 居中 5 段胶囊组（「最新/日榜/周榜/月榜/随机」）+ 右侧「搜索/瀑布流」按钮。
4. **内容区素材差异**：Flutter Safebooru 基线为真实空态（`No posts`）；NSH 使用 `assets/cover_*.png` 低分辨率渐变山景占位图与示例数据。
5. **卡片文案截断**：桌面端 `danbooru_desktop_dark_latest.png` 有 3 张卡片标题截断（`sousou...`、`voca...`、`gen...`），移动端 `danbooru_mobile_dark_latest.png` 标题与作者名 `mika_pi...` 截断明显。

## 5. 解阻所需剩余步骤

1. 在宿主 GUI/WindowServer 终端执行已就绪的零依赖 shim 测试以刷新最新 NSH 截图（并按需对齐视口高度 `1209` / 移动端 `585×1209`）：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_danbooru_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DanbooruRealParity.test.tsx
   ```
2. 从真实 `vendor/ptilo` 采集同尺寸、同主题、同状态的 Danbooru 桌面与移动端 Flutter 基线放入 `nsh/migration/screenshots/flutter_latest/danbooru/{desktop,mobile}/`。
3. 使用同尺寸两张原图运行 `compare_parity.py` 生成四联图（输出路径含目录）：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_multisite_danbooru_real/compare/<name>_4panel.png" "<title>"
   ```
4. 将实测 MAE / Match(<=12) 补录至新回执后，再评估是否标为 `VERIFIED`。
