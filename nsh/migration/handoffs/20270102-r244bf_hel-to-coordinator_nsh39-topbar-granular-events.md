# NSH-39 交接单：顶部功能区 Crux 细粒度事件契约与纯 TS 状态机适配器（V29-R244BF-HEL-IMP-NSH39）

- **日期**：2027-01-02
- **任务**：`NSH-39`（`backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`，保持 `status: In Progress`）
- **批次**：`V29-R244BF-HEL-IMP-NSH39`
- **前序轮次**：`nsh/migration/handoffs/20270101-2345_group-customization-systems-to-coordinator_v29-r244u-hel-imp-nsh39.md`

## 本轮实际改动

1. **新增纯 TS Crux 契约与状态机适配器**：`nsh/packages/site-shell/src/shell/ptilo_top_bar_crux.ts`（`474` 行，`<= 1000`）
   - 与 Rust `core/venire_state_core/src/domain/top_bar_config.rs` 的 `#[serde(tag = "type", rename_all = "camelCase")]` 协议 1:1 对齐，完整覆盖全部 7 个细粒度事件（`toggleShowSearchBox`、`toggleMergeHeaderRows`、`setTabDisplayMode`、`moveTopBarAction`、`setTopBarActionPlacement`、`setTopBarActionShaped`、`setAllTopBarActionsShaped`）及生命周期事件（`hydrate`、`setActiveScope`、`updateDraftZone`、`setDraftBubblePlacement`、`clearDraftPageOverride`、`discardDraft`、`resetAllToDefault`、`commitDraft`）。
   - 提供 `applyTopBarConfigEvent` 纯 reducer（单调递增 `revision`、`hasUnsavedChanges`、`overridePageIds`、`isSlotPlaceholder` 禁止进入 `overflow` 且不被 `setAllTopBarActionsShaped` 着形、`commitDraft` 产出 `persistSettings` 副作用）及 `dispatchTopBarConfigEvent` 薄桥接分发器（`venire-state-nshm` 可用时走原生桥接，缺失或抛错时无损回退）。
2. **新增针对性单元测试**：`nsh/packages/site-shell/src/shell/ptilo_top_bar_crux.test.ts`（`164` 行，`<= 1000`）
   - 覆盖 21 个标准页面作用域（19 Ptilo + 2 Rossi）、7 个细粒度事件与槽位不变量、`commitDraft` → `hydrate` 往返持久化、`discardDraft` / `resetAllToDefault` / 损坏 JSON 恢复、原生桥接健康与异常回退。
3. **核实既有实现状态**：
   - `nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx`（`954` 行）已直接遍历完整 `PTILO_TOP_BAR_PAGE_IDS`（21 项），此前卡面记录的 `.slice(0, 8)` 截断已不存在。
   - `nsh/packages/site-shell/src/shell/ptilo_top_bar_config.ts`（`552` 行）未改动，零共享热点修改。

## 实测验证结果

- **Bun 单测**：`/opt/homebrew/bin/bun test nsh/packages/site-shell/src/shell/ptilo_top_bar_crux.test.ts` → **`5 pass / 0 fail`**（37 expect() calls，exit `0`）。
- **磁盘空间**：`df -h /Users/glow/Base/Code/Freya/Venire` → `/System/Volumes/Data` 可用 **`4.8Gi`（`99%`）**；按磁盘告警约束未执行重型 Cargo/NSH 构建，也未删除 `nsh/workbench/target`、`~/Library/Caches`、`~/.cargo`。
- **Zeron 状态**：Engine running (`pid 82803`)，IPC 未监听 `127.0.0.1:27654`。
- **既有阻塞**：`core/venire_state_core` lib test 编译仍被无关文件 `src/domain/bubbles/tests.rs:436` 的 `E0515` 阻塞（本轮未修改）。
- **四联图对账（诚实复用 r244u，本轮无 UI 像素改动）**：
  - Desktop (`1920×1210`)：`MAE=6.98`，`Match(<=12)=89.3%` — `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/compare/nsh39_topcustom_desktop_r244u_4panel.png`
  - Mobile (`586×1210`)：`MAE=14.35`，`Match(<=12)=82.4%` — `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/compare/nsh39_topcustom_mobile_r244u_4panel.png`

## 后续待办

- 磁盘空间恢复后，在 `nsh/workbench/ext/venire-state-nshm` 暴露 `topBarConfig` 原生分发入口并直连 `dispatchTopBarConfigEvent`。
- 解除 `src/domain/bubbles/tests.rs:436` 的 `E0515` 后重跑 `top_bar_config` Rust 单测。
- 由单一集成 owner 将 `PtiloTopBar` 与 `PtiloTopBarCustomizerPanel` 合入 `nsh/workbench/App.tsx` 并完成真机 headless 终验。
