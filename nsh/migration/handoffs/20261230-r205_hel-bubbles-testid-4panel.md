# V29-R206-HEL-BUBBLES-TESTID-4PANEL 回执

- **日期**: 2026-12-30 | **任务**: NSH-2 气泡 `testID` 收口 + 4-Panel 复跑命令 + `dark_iso` 94.32% 双描边只读分析
- **边界核验**: 未碰 `nsh.json`（保留零依赖 `resolve.alias` shim）、`expressive_theme.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`nsh/workbench/target`；未跑 `cargo` 或 `git commit`。

## 1. 代码改动（已验证）
- `nsh/migration/screenshots/group_b_bubbles_real/RealBubblesPopover.tsx`:
  - L185: `id="close-manage"` → `testID="close-manage"`（保留 `accessibilityLabel="关闭管理面板"`）
  - L227: `id="create-workspace"` → `testID="create-workspace"`（保留 `accessibilityLabel="新建工作空间"`）
- 正则核验: `\bid=` 命中 **0**；`testID=` 命中 **4**（`open-switcher`、`close-manage`、`create-workspace`、`toggle-theme`）。

## 2. 截图与 4-Panel 状态（沙箱 XPC 阻断）
- 在 `group_b_bubbles_real` 执行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealBubblesPopover.test.tsx`：
  - 默认沙箱：`cannot start a dev server: Operation not permitted (os error 1)`（exit 1）。
  - 放行本地回环后：`com.apple.hiservices-xpcservice` Connection invalid，60s `host did not connect` 超时（exit 1）。
- 因此本轮未产出 `nsh/real_bubbles_popover_light.png` 与 `compare/real_bubbles_popover_light_4panel.png`（不以旧图冒充）。

### 宿主机复跑命令
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_b_bubbles_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealBubblesPopover.test.tsx
python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  flutter/sidebar_bubbles_real_light.png \
  nsh/real_bubbles_popover_light.png \
  compare/real_bubbles_popover_light_4panel.png \
  "RealBubblesPopover Light Parity"
```

## 3. `dark_iso` 94.32%（差 0.68pp）双描边根因（只读）
- **`expressive_theme.tsx` 无责（未改动）**；根因在 Flutter 侧 `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`：
  - `VenireInteractiveSurface`（L196–L224）**已在 `de9ee5c9`（2026-12-27 22:17）修复**：`Material` 改用无 `side` 的 `clipShape`，仅 `AnimatedContainer` 的 `ShapeDecoration` 绘制单层 `side`。
  - 但 `flutter/sidebar_bubbles_real_dark.png` 基线（2026-12-27）仍为修复前旧渲染：同一 `side (alpha=0.35)` 被双层叠画，等效 `alpha_eff = 1 - (1 - 0.35)^2 = 0.5775`（`rgb(154,157,160)` vs NSH 单层 `0.35` 的 `rgb(107,110,114)`）。
  - 另检出同文件 **`VenireSurfaceCard`（L99–L133）仍存在同款双描边**：`AnimatedContainer` 与外层 `Material` 共用带 `side` 的 `shape`。
- **NSH 侧已正确锁定单层 `0.35`**：`packages/venire-ui/src/components/bubbles/types.ts` 中 `VENIRE_SURFACE_SELECTED_BORDER_ALPHA = 0.35`。
- **建议**: 宿主机按 `de9ee5c9` 后代码重采 `flutter/sidebar_bubbles_real_{dark,light}.png` 即可复核 `dark_iso >= 95%`；若需同步消除卡片双描边，另行评估 `VenireSurfaceCard` 拆分 `clipShape`。
