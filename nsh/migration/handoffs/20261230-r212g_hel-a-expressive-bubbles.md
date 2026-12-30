# V29-R212G-HEL-A-EXPRESSIVE-BUBBLES — NSH 禁用 API 清零回执

- **批次/分片**: `V29-R212G-HEL-A-EXPRESSIVE-BUBBLES`（12 文件）
- **时间**: `2026-12-30`
- **结论**: 静态扫描确认本分片 **0 项** NSH 禁用/过时 API 或非法属性违规，无需修改源码；已完成全量 12 文件只读核验与自检记录。
- **Zeron CLI 状态**: `/Users/glow/.local/zeron-cli/zeron status` 退出码 `0`（Engine running pid 695，synced；IPC 未监听）。

## 文件清单（12 文件，改动 0 行）

1. `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.test.tsx` (75 lines)
2. `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx` (586 lines)
3. `nsh/packages/venire-ui/src/components/bubbles/types.ts` (606 lines)
4. `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.test.ts` (50 lines)
5. `nsh/packages/venire-ui/src/components/chrome/VenireFloatingBackButton.tsx` (245 lines)
6. `nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx` (489 lines)
7. `nsh/packages/venire-ui/src/components/chrome/chrome_tokens.ts` (239 lines)
8. `nsh/packages/venire-ui/src/components/energy/energy_core_parity.ts` (578 lines)
9. `nsh/packages/venire-ui/src/components/expressive/VenireNonModalSideDrawer.tsx` (360 lines)
10. `nsh/packages/venire-ui/src/components/expressive/VenireShapedWidgets.tsx` (341 lines)
11. `nsh/packages/venire-ui/src/components/expressive/VenireSwipeToggleCapsule.tsx` (407 lines)
12. `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx` (573 lines)

## 改动前后禁用 API 静态扫描计数

| 禁用/过时 API 规则 | 改动前违规数 | 改动后违规数 | 备注（非违规命中说明） |
|---|---:|---:|---|
| `<Each>` / `</Each>` | 0 | 0 | — |
| `<If>` / `</If>` | 0 | 0 | — |
| `<Pressable>` / `</Pressable>` | 0 | 0 | — |
| `<ScrollView>` / `</ScrollView>` | 0 | 0 | — |
| `onCleanup` | 0 | 0 | — |
| `numberOfLines=` | 0 | 0 | 仅 2 个测试文件包含负向断言 `expect(src).not.toContain("numberOfLines")`（`VenireSidebarWorkspaceBubbles.test.tsx:70,73`、`ConnectedSettingsToolbar.test.ts:46,48`） |
| `accessibilityLabel`（非 string） | 0 | 0 | 全部 16 处均为 string 字面量、模板字符串或返回 `string` / `string \| undefined` 的函数/属性 |
| `<Image>` `fit=` / `resizeMode=` | 0 | 0 | 本分片无 `<Image>` 标签 |
| JSX `key=` | 0 | 0 | `VenireSegmentedBar.tsx:306,308,310` 为键盘事件属性 `e.key` |
| 非法 `errorContainer` / `onErrorContainer` / `accessibilityRole` 属性 | 0 | 0 | `VenireShapedWidgets.tsx:71` 为 `ColorRole -> hex` switch 分支（已映射为 `c.error`） |
| 原生元素 `id=` | 0 | 0 | `VenireWorkspaceSwitcherPopover.tsx:378` 为自定义组件 `<VenireWorkspaceEmblem id={ws.id} />` 的业务 prop；`ConnectedSettingsToolbar.test.ts:28` 为字符串断言 |
| 裸 token 字符串充当颜色值（`tertiaryContainer`/`onTertiaryContainer` 等） | 0 | 0 | `VenireShapedWidgets.tsx` 与 `expressive_theme.tsx` 中的 token 名称均用于 `ColorRole` / `ColorOverrides` 键查找或 `nsh-m3` `<Shape>` 的 `ColorRole` prop |
| **违规合计** | **0** | **0** | — |

## 自检与边界确认

- 仅对任务指定的 12 个文件执行静态正则扫描（未执行 `cargo`、未执行全仓测试、未执行 `git add` 或提交）。
- 未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`。

## 剩余风险与后续建议

- **低风险提示（非本次禁令项）**：`VenireWorkspaceSwitcherPopover.tsx`（4 处）、`VenireSegmentedBar.tsx`（2 处）、`VenireNonModalSideDrawer.tsx`（1 处）中 `<View role="button">` 仍使用 `onPress=`（而非 `onClick=`）。若后续批次统一收敛 `<View>` 点击事件名，可按需核对 NSH 运行时类型定义后迁移。
- **低风险提示（视觉对齐）**：本轮按任务约束未跑 `cargo` / 截图采集，如后续需对本分片涉及组件升级为 `VERIFIED`，需在独立 harness 中补采 Flutter/NSH 双端同尺寸同主题截图并用 `compare_parity.py` 生成四联图核验 MAE / `Match(<=12)`。
- **`nsh-m3` 语义角色核对**：`VenireNonModalSideDrawer.tsx:333,341` 的 `<Icon color={...}>` 与 `<Divider color={...}>` 使用 `onSurface`/`onSurfaceVariant`/`outline`/`outlineVariant` `ColorRole` 字符串，保留原样以维持 `nsh-m3` 主题联动。
