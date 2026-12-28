# Handoff: 【V28-CORE-NSH4-DETAIL-R23】`NSH-4` 详情页双端钳位/无障碍/空态审计与边界测试

- **From**: `worker`
- **To**: `coordinator`
- **Task**: `NSH-4`（保持 **`In Progress` / `PARTIAL`**，未达 95% 不虚标 `VERIFIED`）
- **Timestamp**: `2026-12-28T17:05`

## 1. 改动文件（严格遵循写入边界）
- `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`
- `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`
- `backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md`
- `nsh/migration/handoffs/20261228-1705_worker-to-coordinator_core-nsh4-detail-r23.md`（本文件，只追加）

未触碰：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 审计与改动详情
1. **桌面端 `VenireNonModalSideDrawer` 宽度钳位 & 工具栏重排**：
   - `detail_customizer_contract.ts`：`maxContainerWidth` 钳位 `[480, 3840]`，`sideDrawer.width` 钳位 `[220, clamp(maxContainerWidth * 0.52, 220, 440)]`，`wideBreakpointPx` 钳位 `[640, 1600]`。
   - `PtiloImageDetailPage.tsx`：透传钳位值 `width={drawerWidth()}`；`detail-toolbar` 左侧 `flexShrink: 1, minWidth: 0` + `textOverflow: "ellipsis"`，右侧 `flexShrink: 0`，移动端 `Chip` 精简为 `${artwork.pageCount}P`。
2. **移动端 `VenireControlDial` 响应式切换边界**：
   - `!props.wideLayout` 时挂载于 `left-[12px] bottom-[16px]`，底部 `pb-[72px]` 保证滚动内容不被转盘遮挡。
3. **无障碍标签 & 空态/错误态**：
   - `PtiloImageDetailPage.tsx` 含 6 处 `accessibilityLabel`（返回、详情页自定义、切换布局、关闭详情、动态工具栏动作、关闭面板）。
   - 补齐 `tags` 模块空态（`artwork.tags.length === 0` → `暂无标签`），与既有 `暂无评论` 及缺失封面占位卡片对齐。
4. **测试补充**：
   - `DetailCustomizerPreviewShowcase.test.tsx` 新增 `sideDrawer width clamping, wideBreakpointPx bounds & empty/error fallback guards (NSH-4 R23)`，覆盖窄容器钳位（`200→480px`, 抽屉 `400→250px`）、下界钳位（`80→220px`）、`wideBreakpointPx`（`300→640px`）、空 `radialActions` 回退、`NaN` 半径/超大按钮钳位与缺失 `contextOverrides` 回退至 `globalZone`。

## 3. 静态扫描验证（`python3` → `exit 0`）
- `PtiloImageDetailPage.tsx`：`code_hex=0, nol=0, svg=0, a11y=6`
- `detail_customizer_contract.ts`：`code_hex=0, nol=0, svg=0`
- `DetailCustomizerPreviewShowcase.tsx`：`code_hex=0, nol=0, svg=0, a11y=3`

## 4. 退出码与阻塞
- `python3` 静态审计：**`exit 0`**。
- 阻塞：沙箱无 `nsh` CLI（未伪造 `nsh check` / `nsh test`），且同尺寸 4-Panel `Match(<=12px) >= 95%`（Wide Dark / Energy Dark / Energy Light）与 `imageDetail.ts` 会话错误重试态待宿主侧完成。
