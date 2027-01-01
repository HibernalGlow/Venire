# [V29-R240M-HEL-FEAT-M3EXPRESSIVE] nsh-m3 0.3.3 Expressive 组件映射补缺与第一批闭环迁移

- **任务标记**：`V29-R240M-HEL-FEAT-M3EXPRESSIVE`
- **From**：`hel-feat-m3expressive`
- **To**：`coordinator`
- **状态**：`PARTIAL`（盘点与 3 文件薄适配迁移已完成；因 `nsh-m3 0.4.3` 与 `nsh 0.11.1` 不兼容阻塞 `nsh test` 与截图采样，**未标为 `VERIFIED`**）
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`

## 1. 环境与验证命令实测结果

| 命令 | 退出码 | 关键输出 |
|---|---:|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| `df -h /Users/glow/Base/Code/Freya/Venire` | `0` | `/dev/disk3s5 460Gi 404Gi 26Gi 95%`（可用 `26Gi`，未触发磁盘满） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ExpressiveShowcase.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `ls -la ~/.nsh/nshms/nsh-m3/` | `0` | 本地仍缓存 `0.3.3` |

- **截图 / 四联图（`compare_parity.py`）**：因 `nsh-m3 0.4.3` 与 `nsh 0.11.1` 版本不兼容阻断测试宿主启动，本轮**未产出**本次变更文件对应的原图与四联图（MAE / Match 记为未验证，不伪造）。
- **既有 Expressive 截图目录**：`nsh/migration/screenshots/group_m3e_expressive/` 下存有 5 张 12 月 31 日采集的历史截图（`expressive_desktop_dark.png`、`expressive_desktop_energy_dark.png`、`expressive_desktop_light.png`、`expressive_mobile_dark.png`、`expressive_mobile_light.png`）。

## 2. `venire-ui` 对照 `nsh-m3 0.3.3` 基线实时盘点

1. **导入覆盖率**（`nsh/packages/venire-ui/src`，非测试 `.tsx`）：
   - 总计：**595** 个文件；已导入 `nsh-m3`：**412** 个（69.2%）；未导入：**183** 个。
   - 通用命名 TSX 中未导入 `nsh-m3`：**32** 个。
2. **`0.4.3` 独有导出风险核查**（对比 `20261228-1105` 锁定的 `0.3.3` 清单与当前 `.nsh/types/nsh-m3.d.ts` 70 项导出）：
   - `0.4.3` 新增导出：`MenuGroup`、`RefreshIndicator`、`SearchAppBar` → 在 `venire-ui/src` 中引用均为 **0** 个文件。
   - `0.3.3` → `0.4.3` 移除：`Drawer`。
   - 结论：回锁 `nsh-m3 0.3.3` 在 `venire-ui` 源码层**无反向依赖风险**。
3. **直接绕过 `nsh-m3` 导入 `'nsh/base'` 的文件**：共 **36** 个（含 `Button`、`Checkbox`、`Switch`、`Slider`、`Menu`、`MenuItem`、`ContextMenu`、`Tooltip`、`Input`、`Toast`、`Carousel` 等）。

## 3. 本轮已完成的多文件闭环迁移（`3 files changed, 78 insertions(+), 109 deletions(-)`）

全部遵循「库组件 → 薄适配 → Venire 领域行为」，未修改任何共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/workbench/nsh.json`、`nsh/workbench/nsh.lock`、`index.ts`、`ledger/`）。

1. **`nsh/packages/venire-ui/src/components/dialogs/PtiloDialogActionButtons.tsx`**
   - 将 `PtiloDialogCancelButton` 手搓 `<View role="button">` 迁移为 `nsh-m3` `Button`（`variant="text"`, `size="small"`, `shape="round"`）。
   - 将 `PtiloDialogConfirmButton` 手搓 `<View role="button">` 迁移为 `nsh-m3` `Button`（`variant={props.danger ? "tonal" : "filled"}`, `size="small"`, `shape="round"`）。
   - 保留 `PtiloDialogSubmitGuard` 单次提交保护、`ensureReadableForeground` 对比度保障、全部 `testID` 与 `accessibilityLabel`。
2. **`nsh/packages/venire-ui/src/components/x/XActionButton.tsx`**
   - 将手搓 `<View role="button">` 迁移为 `nsh-m3` `Button`（`variant="text"`, `size="extraSmall"`, `shape="round"`）并外包 `nsh-m3` `Tooltip`。
   - 保留自定义 Canvas 图标绘制（`reply` / `retweet` / `like` / `bookmark`）、`activeColor`、`formatXCount` 与 `testID` / `accessibilityLabel`。
3. **`nsh/packages/venire-ui/src/components/settings/PtiloDirectTestLeaves.tsx`**
   - 将 `PtiloTunerTierChip` 手搓胶囊迁移为 `nsh-m3` `Chip`（`variant="suggestion"`）。
   - 将 `PtiloDirectTestCheckboxRow` 的 `'nsh/base'` `Checkbox` / `Button` 迁移为 `nsh-m3` `Checkbox` / `Button`（`variant="text"`, `shape="square"`），保留隔离单次触发 `onChanged`。
   - 将 `PtiloDirectTargetResultCard` 外壳与折叠按钮迁移为 `nsh-m3` `Card`（`variant="filled"`, `containerColor="surfaceContainerHigh"`, `radius={28}`）与 `nsh-m3` `Button`。

## 4. 阻塞项与剩余步骤（需 `coordinator` 解锁）

- **P0 阻塞**：`nsh/workbench/nsh.json` 使用浮动 `"nsh-m3": { "github": "H2Sxxa/nsh-m3", "rev": "main" }`，`nsh.lock` 解析为 `0.4.3`（要求 `nsh 0.12.0`），而本机 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`。
- **建议解锁（二选一，属共享依赖文件，本轮未私改）**：
  1. 将 `nsh/workbench/nsh.json` 与 `nsh.lock` 固定回本地已缓存且兼容 `nsh 0.11.1` 的 `nsh-m3 0.3.3`。
  2. 将本机 `nsh` 运行时升级至 `>=0.12.0` 并同步更新规范文档。
- **解锁后待补跑验证与后续批次**：
  1. 执行 `nsh test --target macos --offline` 验证本轮 3 个文件与 `ExpressiveShowcase.test.tsx`。
  2. 采集原版 Flutter 与 NSH 同尺寸同主题截图，运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并记录实测 MAE / Match(`<=12`)。
  3. 后续批次继续迁移剩余 `'nsh/base'` 直引文件与通用命名未接入文件（`PtiloTagActionMenuRow.tsx`、`PtiloDownloadProgressAndStatus.tsx`、`PtiloSearchBar.tsx`、`VenireMobileWorkspaceSheet.tsx` 等）。

## 5. 边界确认

- 未触碰用户原生 Telegram 对话及其远程浏览器/Quill 会话。
- 未修改 `App.tsx`、`nsh/theme.json`、`nsh.json`、`nsh.lock`、`index.ts`、`ledger/` 或 `vendor/`。
- 未主动重启应用、未修改系统设置、未打开新标签。

`[V29-R240M-HEL-FEAT-M3EXPRESSIVE]`
