# Handoff: `[V29-R237K-HEL-NSH-67]` — NSH-67 详情页动态颜色全量接入与全功能闭环复核

- **唯一任务标记**: `[V29-R237K-HEL-NSH-67]`
- **日期**: `2026-12-31`
- **执行设备**: `glow-air`
- **关联任务卡**: `backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md`
  - `id`: `NSH-67` | `status`: `To Do` | `priority`: `high` | `dependencies`: `["NSH-53", "NSH-37"]`
- **承接交接**: `20261231-0325_neon-to-coordinator_r225-nsh67-detail-color-closure.md`、`20261231-r219b-hel-nsh67-token-audit.md`、`20261230-r213e_hel-nsh67-detail-color.md`
- **状态**: `PARTIAL`（**未标为 `VERIFIED`**，原因见第 4 节实测缺陷与阻塞项）
- **边界核查**:
  - 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx`（实测 555 行 `<= 600`）、`nsh/migration/ledger/`、`vendor/`、`flutter/` 或任何并行站点文件。
  - 未修改系统设置、未重启应用、未打开新标签、未执行 `git add/commit/push`。

---

## 1. 静态审计与边界核验

- `nsh/packages/venire-ui/src/components/detail/`（106 个非测试 `.ts`/`.tsx` 文件，排除 `detail_tokens.ts` 与 `.nsh/`）：
  - 硬编码 hex 命中：**`0`**
  - 空回调占位（`on*={() => {}}`）命中：**`0`**
- `nsh/packages/venire-ui/src/components/detail_real/`（7 个非测试 `.ts`/`.tsx` 文件）：
  - 硬编码 hex 命中：**`0`**
  - 空回调占位命中：**`0`**
- `nsh/workbench/App.tsx`：**`555` 行**（符合 `<= 600` 约束）。
- `nsh/workbench/.nsh/rust/.describe.lock`：存在（0 字节，`Dec 27 18:56`）。

---

## 2. 本轮实测发现的 3 个关键视觉/Harness 缺陷（新发现）

1. **`r225` 4 张桌面暗色截图字节完全一致（SHA256 实证）**：
   - `r225_desktop_center_dark.png`、`r225_desktop_custom_seed_dark.png`、`r225_desktop_dockedRight_dark.png`、`r225_desktop_energy_dark.png` 四张文件的 SHA256 均为 `2271dbbef738`（`239420` 字节）。
   - **根因 1（`dockedRight` 回退为 `floatingCenter`）**：`detail_sidebar_modes_contract.ts` 定义 `DETAIL_MINIMUM_BACKGROUND_WIDTH = 560` 且默认 `DETAIL_SIDEBAR_DEFAULT_WIDTH = 420`；在 `960px` 桌面测试宽度下 `420 + 560 = 980 > 960`，`needsNarrowWidthFallback()` 返回 `true`，强制将 `dockedRight` 回退为 `floatingCenter`。因此 `r225_desktop_dockedRight_dark.png` 顶栏高亮的是 **「居中」** 而非「右停靠」。后续 harness 需显式传 `sidebarWidth={() => 340}`（`340 + 560 = 900 <= 960`）以采集真实 `dockedRight` 状态。
   - **根因 2（零依赖 shim 固定色盘）**：`group_detail_nsh67_r225/nsh-m3.shim.tsx` 仅维护静态 `DARK_COLORS`/`LIGHT_COLORS`（`ptiloSage`），未按 `preset`（`energy`）或 `customSeedColor`（`#3E5BA9`）切换角色色，导致暗色下 `energy`、`customSeed` 与 `ptiloSage` 渲染结果完全相同。
2. **移动端 `VenireControlDial` 遮挡底部卡片交互区（真实 UI 缺陷）**：
   - 在 `r225_mobile_dark.png`（`584×1208`）中，`PtiloImageDetailPage.tsx` 在 `absolute left-[12px] bottom-[16px]` 挂载的 `VenireControlDial` 星爆按钮直接覆盖了左下方的系列条目（`四季光影札记`）以及收藏/点赞图标按钮，影响可读性与点击热区。
3. **桌面侧栏标题换行 & 标签未分组**：
   - `r225_desktop_dockedRight_dark.png` 中右侧顶栏「作品详情」被挤压成两行竖排（「作品」/「详情」）；`SAMPLE_DETAIL.tags` 未传 `category`，导致标签区全部落入「其他 5」。

---

## 3. 已执行命令、退出码与独立四联图产物

| 序号 | 命令 | 工作目录 | 退出码 | 结果 |
| ---: | --- | --- | ---: | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `Venire` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 2 | Python 静态扫描 `detail/` + `detail_real/` + `App.tsx` 行数 | `Venire` | `0` | hex=`0`、noop=`0`、`App.tsx=555` 行 |
| 3 | Python SHA256 校验 `group_detail_nsh67_r225/nsh/*.png` | `Venire` | `0` | 确认 4 张桌面暗色原图同哈希 `2271dbbef738` |
| 4 | `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline DetailShellRealParity.test.tsx` | `nsh/migration/screenshots/group_detail_shell_real` | `1` | `venire-reader.mock.tsx` 缺 `OperationBinding` 导出（历史 mock 过时） |
| 5 | `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline Nsh67DetailRealParity.test.tsx` | `nsh/migration/screenshots/r237k_hel_nsh67_detail` | `1` | **2/3 passed**：动态色矩阵 ✓、交互契约 ✓；截图用例报 `cannot start a dev server: Operation not permitted (os error 1)`（当前 `client:run_command` 离线沙盒禁止监听本地端口，且环境变量无 `ZERON_RUN_FILE`/`ZERON_MCP_URL`） |
| 6 | `python3 nsh/migration/tools/compare_parity.py ...`（3 组，`uv` 离线无网改为本机 `python3` + Pillow） | `Venire` | `0` | 独立产出 3 张 4-Panel（见下表） |

### 独立四联图输出（`nsh/migration/screenshots/r237k_hel_nsh67_detail/compare/`）

| 场景 | Flutter 原图（尺寸） | NSH 原图（尺寸） | 四联图路径 | MAE | Match(`<=12`) |
| --- | --- | --- | --- | ---: | ---: |
| Desktop `dockedRight` Dark | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png` (`1920×1209`) | `nsh/migration/screenshots/group_detail_nsh67_r225/nsh/r225_desktop_dockedRight_dark.png` (`1920×1208`) | `nsh/migration/screenshots/r237k_hel_nsh67_detail/compare/r237k_desktop_dockedRight_dark_4panel.png` | `28.15` | `59.2%` |
| Desktop `center` Dark | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-center.png` (`1920×1209`) | `nsh/migration/screenshots/group_detail_nsh67_r225/nsh/r225_desktop_center_dark.png` (`1920×1208`) | `nsh/migration/screenshots/r237k_hel_nsh67_detail/compare/r237k_desktop_center_dark_4panel.png` | `26.67` | `36.6%` |
| Mobile Dark | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/detail-ranking.png` (`585×1209`) | `nsh/migration/screenshots/group_detail_nsh67_r225/nsh/r225_mobile_dark.png` (`584×1208`) | `nsh/migration/screenshots/r237k_hel_nsh67_detail/compare/r237k_mobile_dark_4panel.png` | `23.92` | `60.0%` |

---

## 4. 未标 `VERIFIED` 原因与剩余步骤

1. **视觉 parity 未达 `>=95%` 门禁**（`36.6%–60.0%`），且缺少浅色桌面 (`1920×1209`) 与浅色移动 (`585×1209`) Flutter 详情页基线。
2. **本轮新采截图被本地沙盒网络限制阻塞**：`open()` 需要起本地 dev server（`os error 1`），且 `zeron status` 显示 `IPC: not listening`。需在 Zeron agent 会话或允许本地监听的宿主终端中执行：
   - 修正 `r237k_hel_nsh67_detail/Nsh67DetailRealParity.tsx`（传 `sidebarWidth={() => 340}`、为 `tags` 补充 `category`）并升级 shim 支持 `energy`/自定义 seed 后重采 7 态原图；
   - 修复 `PtiloImageDetailPage.tsx` 移动端 `VenireControlDial` 遮挡底部系列/收藏区的问题；
   - 修复 `group_detail_shell_real/venire-reader.mock.tsx` 缺失 `OperationBinding` 导出；
   - 在 `nsh/workbench` 无 `.describe.lock` 争用时补跑真实 `nsh-m3@0.3.3` 下的 `DetailShowcase.test.tsx`、`DetailParityShowcase.test.tsx`、`DetailRealShowcase.test.tsx`、`DetailImageSession.test.tsx`、`DynamicColorMatrix.test.tsx`。
