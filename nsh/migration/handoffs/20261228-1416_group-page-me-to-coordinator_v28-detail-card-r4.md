# [V28-DETAIL-CARD-R4] 汇总更新 `backlog/tasks/nsh-4` 任务卡（保持 `In Progress` / `PARTIAL`）

- **任务编号**：`V28-DETAIL-CARD-R4`
- **角色**：`group-page-me` → `coordinator`
- **状态**：`COMPLETE`（任务卡已只追加更新，未虚标 `VERIFIED`）
- **边界核查**：仅追加更新 `backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md` 并新增本 handoff；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 更新摘要
- 保留 `nsh-4` 原有 frontmatter（`status: In Progress`）、Description 与 Acceptance Criteria（AC #1 未勾选）。
- 追加「V28 双端与自定义系统升级记录」，汇总：
  - `detail_customizer_contract.ts`（595 行）
  - `PtiloImageDetailPage.tsx`（860 行）桌面 `VenireNonModalSideDrawer` + 移动 `VenireControlDial`
  - `PtiloDetailInspectorPanel.tsx`（349 行）`nsh-m3` `Slider` 侧栏宽度 + `toolbarActions` 上移/下移排序
  - 硬编码色值清零（`hex=[]`、`uni=[]`）
  - `DetailCustomizerPreviewShowcase.{tsx,test.tsx}` 与 `DetailParityShowcase.test.tsx` 回归覆盖
  - 诚实列出未完缺口（同尺寸 `4-Panel >= 95%` 实测、`imageDetail.ts` 会话接线、`detail_real/` 残余伪图标/硬编码色）及全部关联 handoff 链接。

## 命令与退出码
- `client:find_by_name` 定位 `nsh-4*`：**success**
- `client:view_file` 读取 `nsh-4` 任务卡：**success**
- `write_to_file(Append=true)` 追加更新 `nsh-4`：**success**
- `client:write_to_file` 新增本 handoff：**success**
