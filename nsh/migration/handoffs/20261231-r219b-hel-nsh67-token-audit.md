# 20261231-r219b-hel-nsh67-token-audit

- **任务卡**: `【V29-R219B-HEL-NSH67-TOKEN-AUDIT】详情页动态颜色接入静态对账（NSH-67）`
- **关联 Backlog**: `backlog/tasks/nsh-67 - 详情页动态颜色全量接入与全功能闭环修复.md`（id: `NSH-67`, status: `To Do`, priority: `high`, dependencies: `NSH-53`, `NSH-37`）
- **状态**: `BLOCKED_TEST_ENV`（静态对账已完成，**0 处需要机械替换**；`nsh test` 在当前沙盒环境返回 `error File exists (os error 17)`，未产出新通过证据与本轮新截图，未标为 `VERIFIED`）
- **提交状态**: 未提交（仅新增本回执，未修改任何源码文件，未与 `CLEAN-DETAIL-A/B` 认领文件重叠）

## 1. 认领边界与并行冲突核查

- `CLEAN-DETAIL-A`（`20261231-r219-hel-clean-detail-a.md`）：`components/detail/` 字母序前 8 文件 — 未触碰。
- `CLEAN-DETAIL-B`（`20261231-r219-hel-clean-detail-b.md`）：`components/detail/` 字母序后 8 文件 — 未触碰。
- `CLEAN-DETAIL-C`：`nsh/migration/handoffs/` 未检索到对应回执。
- `nsh/workbench/pages/PtiloDetail*`：目录内 **0 个匹配文件**（详情宿主与 showcase 实际位于 `nsh/workbench/src/DesktopDetailSidebarHost*.tsx` 与 `nsh/workbench/Detail*Showcase.tsx`）。

## 2. 静态对账结果

### A. `nsh/packages/venire-ui/src/components/detail/`（105 个非测试 `.ts`/`.tsx` 文件，排除 `.nsh/`）

| 检查项 | 命中数 | 结论与明细 |
| --- | ---: | --- |
| `detail_tokens.ts` 之外的硬编码 hex | 1 | `bento_detail_media_parity.tsx:440` `color: "#FFFFFF"`（搭配 L434 `backgroundColor: "rgba(0, 0, 0, 0.56)"` 弹幕浮层半透黑底白字对比度覆盖，属有意保留，**不做机械替换**） |
| 裸颜色 token 字符串属性（`color`/`backgroundColor`/`borderColor`/`fill`/`stroke` 等） | 1 | `ptilo_site_detail_sections.tsx:241` `backgroundColor: "transparent"`（合法 CSS 关键字且该文件由 `CLEAN-DETAIL-B` 认领，未改） |
| Tailwind 硬编码调色板类名（`bg-zinc-*`/`text-white` 等） | 0 | 零残留 |
| `nsh-m3` 颜色 prop 字面量（`containerColor`/`contentColor`/`dividerColor` 等） | 0 | 零残留 |
| `0x...` 颜色整型 / CSS 命名色（`red`/`blue`/`gray` 等） | 0 | 零残留 |
| `getDetailScheme()` 业务组件直调 | 0 | 仅 `detail_tokens.ts:237` 自身导出定义，无外部调用 |
| 主题接入覆盖率 | 95/105 | `useVenireExpressiveTheme`：81 文件；`theme().colors` / `themeState().colors`：27 文件；`detailHexAlpha`：28 文件；余 10 文件为纯契约/布局/状态/辅助模块（`DetailGlyph.tsx`、`PtiloResponsiveMediaLayout.ts`、`bento_spatial_parity.ts`、`detail_customizer_contract.ts`、`detail_sidebar_modes_contract.ts`、`index.ts`、`ptilo_detail_dictionary_helper.tsx`、`reader_detail_adapter_contract.ts`、`translation/venire_translation_parity.ts`、`translation/venire_translation_state.ts`） |

### B. `nsh/workbench/` Detail 相关宿主与 Showcase

| 文件 | 命中数 | 明细与判断 |
| --- | ---: | --- |
| `src/DesktopDetailSidebarHost.tsx` | 0 | 干净 |
| `src/DesktopDetailSidebarHostParts.tsx` | 0 | 干净 |
| `src/ptilo/imageDetail.ts` | 0 | 干净 |
| `DetailShowcase.tsx` | 4 hex | 均为示例数据 `artistAccentHex` / `pageColors`（L29, L41） |
| `DetailParityShowcase.tsx` | 2 hex + 2 rgba | 均为示例封面背景与分割测试色（L85, L91, L113-114） |
| `DetailRealShowcase.tsx` | 13 hex | 均为样例作品 `colorHex` / `fallbackColor`（L46-L108） |
| `DetailCustomizerPreviewShowcase.tsx` | 4 静态 + 2 三元裸 token | `Icon` `color="onSurfaceVariant"`（L347, L356, L436）、`color={hidden ? "error" : "onSurfaceVariant"}`（L366）、`color={drawerOpen() ? "onPrimary" : "onSecondaryContainer"}`（L447）、`Divider` `color="outlineVariant"`（L458）。属 `nsh-m3@0.3.3` 语义 token API，**不做盲目 hex 替换** |
| `XFlareDetailHarness.tsx` | 1 裸 token | `Card` `containerColor="surfaceContainer"`（L52）。同上，属 `nsh-m3@0.3.3` 语义 token API |

### C. Flutter 原版对照（`vendor/ptilo/flutter/lib/features/detail/`，共 71 个 `.dart` 文件）

- 主题色直连 `Theme.of(context).colorScheme` 的关键文件：`ptilo_action_controls.dart`（2）、`ptilo_ai_compare_viewer.dart`（1）、`ptilo_detail_bento_cards.dart`（3）、`ptilo_detail_novel_inspector.dart`（1）、`ptilo_detail_preview_works_card.dart`（2）、`ptilo_external_detail_widgets.dart`（4）、`ptilo_tag_category_badges.dart`（2）。
- Flutter 原版自身仍保留少量 `Color(0x...)` 字面量（`ptilo_action_controls.dart`: 1、`ptilo_ai_compare_viewer.dart`: 4、`ptilo_detail_bento_cards.dart`: 4、`ptilo_detail_novel_inspector.dart`: 3、`ptilo_detail_preview_works_card.dart`: 4、`ptilo_external_detail_widgets.dart`: 2）。

## 3. 仍需 Neon / 深层 UI 闭环的缺口清单

1. **`nsh-m3@0.3.3` 颜色契约双轨冲突**：`nsh-m3` 组件（`Card.containerColor`、`Divider.color`、`Icon.color`）期望语义 token 字符串，而 Venire 动态色通过 `useVenireExpressiveTheme()` 返回 hex 字符串（既往 `r213e` 已记录 `warn Card.containerColor / Divider.color` 告警）。需在 `VenireExpressiveThemeProvider` 底层同步覆盖 `M3ThemeProvider` 语义 token 或统一薄封装契约后，再一次性收口 `DetailCustomizerPreviewShowcase.tsx` / `XFlareDetailHarness.tsx` 与 `detail/` 内 `nsh-m3` 调用。
2. **媒体浮层对比度 token**：`bento_detail_media_parity.tsx:434/440` 的弹幕半透黑底（`rgba(0, 0, 0, 0.56)`）与纯白字（`#FFFFFF`）建议抽为语义 scrim token（如 `mediaScrim` / `onMediaScrim`），避免明暗主题与动态色审计反复报出例外。
3. **`detail_tokens.ts` 废弃静态方案清理**：`getDetailScheme()` 与 `VENIRE_DETAIL_SCHEME_*`、`DETAIL_THUMBNAIL_FALLBACK_TINTS` 已无 `detail/` 内业务调用，待外部测试与跨包引用确认后再清理。
4. **既有单测与四联图差距（引自前轮 `20261230-r213e_hel-nsh67-detail-color.md`，本轮未重跑成功）**：
   - `DetailImageSession.test.tsx:224` 竞态丢弃断言待修。
   - `DynamicColorMatrix.test.tsx:305` 对比度断言（3.83 < 4.5）待修。
   - 桌面 Center Dark 四联图 `MAE=56.05` / `Match(<=12)=36.1%`、DockedRight Dark `MAE=32.33` / `Match(<=12)=54.3%`，距 `>=95%` 门禁仍有明显差距；移动端缺同状态 `detail-main` 基线。

## 4. 已执行命令与退出码

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| Python 静态扫描 `nsh/packages/venire-ui/src/components/detail/`（105 文件） | `0` | 硬编码 hex=1（`bento_detail_media_parity.tsx:440`）、裸 token=1（`transparent`）、`getDetailScheme` 外部调用=0 |
| Python 静态扫描 `nsh/workbench/` Detail 相关 8 文件 | `0` | 宿主/logic 0 命中；Showcase/Harness 含样例色值与 `nsh-m3` 语义 token |
| Python 静态统计 `vendor/ptilo/flutter/lib/features/detail/`（71 Dart 文件） | `0` | 已核对原版 `colorScheme` 与 `Color(0x...)` 分布 |
| `git status --short -- nsh/packages/venire-ui/src/components/detail/ nsh/workbench/` | `0` | 已核查既有并行改动，未触碰 |
| `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| `HOME=/Users/glow CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx` | `1` | `error File exists (os error 17)` |

## 5. 剩余步骤

- 本轮因沙盒 `nsh test` `os error 17` 且 `zeron tool list` 缺少 `ZERON_RUN_FILE`/`ZERON_MCP_URL`，未产生新的测试通过日志与新四联图；维持非 `VERIFIED` 状态。
- 待调度者/宿主终端补跑：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShowcase.test.tsx
  ```
