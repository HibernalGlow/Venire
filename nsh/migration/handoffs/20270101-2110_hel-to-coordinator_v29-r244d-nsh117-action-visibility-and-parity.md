# V29-R244D-HEL-IMP-NSH117 交接文件

- **From**: `hel`
- **To**: `coordinator`
- **Date**: 2027-01-01 21:10
- **Task**: `NSH-117` — Rossi 漫画详情首屏布局与独立设置（`ordinal: 116000`, `dependencies: []`, `status: In Progress`）
- **Unique Tag**: `[V29-R244D-HEL-IMP-NSH117]`
- **Verdict**: **IN PROGRESS / NOT VERIFIED**（已完成原版 Rossi `ComicDetailSettingPage` 4 项详情操作显隐开关下沉 Rust Crux Core + TS 契约 + NSH UI 复刻 + 5 态 macOS 真实 NSH 截图 + 四联状态差异图实测；因 `flutter_latest/rossi/` 仍缺失真实 Flutter 基线 PNG，暂不标 `VERIFIED`，保留 AC #4 未勾选）

## 1. 本轮实际代码变更（多文件闭环，未触碰共享热点）

1. **`core/venire_state_core/src/domain/rossi_detail_layout.rs`**（Rust Crux 领域切片）
   - 对照原版 `vendor/rossi/lib/page/setting/global/comic_detail_setting_page.dart`，在 `RossiDetailLayout`、`RossiDetailLayoutPatch`、`RossiDetailSourceRecord`、`decode_rossi_detail_record`、`plan_set_independent`、`plan_update_layout`、`plan_reset_layout` 及 `RossiDetailLayoutState` 中新增 4 项详情操作显隐开关（全部通过 `default_true` 默认 `true`，兼容既有 3 字段 JSON 记录）：
     - `show_like_action` (`showLikeAction`)
     - `show_comment_action` (`showCommentAction`)
     - `show_local_collect_action` (`showLocalCollectAction`)
     - `show_cloud_collect_action` (`showCloudCollectAction`)
   - 保持 `plan_set_independent` 首次开启复制整站值、关闭后保留上次私有值；保持 `plan_reset_layout(detached: true)` 保留 `fullscreen` 并重置其余布局与操作显隐项。
   - 扩充单元测试：更新 `independent_copies_site_once_and_preserves_private_value_when_toggled_off` 与 `detached_reset_preserves_fullscreen_and_restores_action_visibility`，并新增 `legacy_three_field_record_defaults_action_visibility_to_true`。
2. **`nsh/packages/venire-ui/src/components/detail/rossi_detail_layout.ts`**
   - 扩展 `RossiDetailLayout` 与 `ROSSI_DETAIL_DEFAULTS`，新增可选且默认 `true` 的 `showLikeAction` / `showCommentAction` / `showLocalCollectAction` / `showCloudCollectAction`。
3. **`nsh/workbench/src/rossiDetailLayouts.ts`**
   - 在 `decodeFallback` 回退解码中透传 4 项操作显隐开关（`!== false` 默认 `true`）。
4. **`nsh/packages/venire-ui/src/components/detail/RossiDetailSettings.tsx`**
   - 复用 `nsh-m3` `Switch`（未手搓平行通用 M3 组件），新增「详情操作显隐」分组（`显示点赞` / `显示评论` / `显示本地收藏` / `显示云端收藏`），直连 `layouts.update(pluginId, patch)` 并在重置时恢复默认值（悬浮台 `detached: true` 继续保留 `fullscreen`）。
5. **`nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh-m3.shim.tsx`**
   - 将 `Switch` 等组件回退颜色改为响应 `currentIsDark()` 读取。

## 2. 执行环境、命令与实测结果

- **磁盘空间实测**（`df -h / /Users/glow/Base/Code/Freya/Venire`）：
  - 初始检查：`/dev/disk3s5` 可用 **`24Gi`（95%）**。
  - Paseo 终端运行前：`/dev/disk3s5` 可用 **`19Gi`（96%）**（未触发 `no space left on device`）。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`。
- **Paseo 独立终端**：已创建专属会话 `NSH-117 Rossi Detail Parity (R244D)` / 终端 `nsh117-r244d-run`（项目 `Venire`）完成真实 macOS 无沙箱核验。

| 命令 | 退出码 | 实测结果 |
| --- | --- | --- |
| `(cd nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh117RossiDetailParity.test.tsx)` | `0` | **`4 tests: 4 passed, 0 failed` (`18.8s`)**，重新采样全部 5 张 macOS Retina PNG |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ... nsh_state_diff_read_vs_tags_1280x800_r244d.png "NSH-117 R244D Read-First 28% vs Tags-First 40%"` | `0` | **`MAE=4.56, Match(<=12)=88.2%`**（NSH 内部状态对照：阅读在前 28% vs 标签在前 40%） |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib rossi_detail_layout -- --nocapture` | 待锁释放 | 终端显示 `Blocking waiting for file lock on build directory`（共享 `nsh/workbench/target` 目录锁被并行构建占用），未伪造通过结果 |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib` | 待锁释放 | 同上，串联在前一条 Cargo 测试之后等待共享目录锁 |

## 3. 截图与四联对照图路径

- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/desktop_wide_dark_1280x800.png`
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/desktop_wide_dark_tags_first_1280x800.png`
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/desktop_wide_light_single_detached_1280x800.png`
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/mobile_narrow_dark_390x844.png`
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/nsh/mobile_narrow_light_390x844.png`
- `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/compare/nsh_state_diff_read_vs_tags_1280x800_r244d.png`

## 4. 视觉自查与剩余阻塞

1. **视觉自查已确认**：
   - 在 `desktop_wide_light_single_detached_1280x800.png` 中，「详情操作显隐」4 项开关（`显示点赞` / `显示评论` / `显示本地收藏` / `显示云端收藏`）已正确渲染；悬浮台分离模式继续隐藏 `当前页全屏`；单话紧凑行（`开始阅读 | 单行本全一话 | 下载`）正常。
   - 在 `nsh_state_diff_read_vs_tags_1280x800_r244d.png` 中，4× 差异图准确高亮了轮播高度 `28% -> 40%`、`阅读在前 / 标签在前` 切换以及阅读行与标签行互换。
   - 已知 shim 渲染差异：独立截图 `nsh-m3.shim.tsx` 中因 NSH JSX 子节点先于 `ThemeProvider` 求值，浅色模式首帧部分 `Switch` 标签与 `Chip` 仍读到初始深色值；此为 shim 限制，不影响真实 `nsh-m3` 宿主。
2. **剩余阻塞（如实保留 `NOT VERIFIED` / AC #4 未勾选）**：
   - `nsh/migration/screenshots/flutter_latest/rossi/` 仍无真实 Flutter Rossi 基线 PNG，无法产出 Flutter-vs-NSH 双端四联图与 `>=95%` 验收值。
   - `core/venire_state_core` 与 `venire-state-nshm` 的 Cargo 单测仍在 Paseo 终端 `nsh117-r244d-run` 中排队等待 `nsh/workbench/target` 文件锁，需在并行构建释放锁后复核退出码与通过数。
