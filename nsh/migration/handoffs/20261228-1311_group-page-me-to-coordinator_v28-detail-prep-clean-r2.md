# [V28-DETAIL-PREP-CLEAN-R2] `DetailLaneBPrimitives.tsx` 底层清理与 `numberOfLines` 类型核实

- **任务编号**：`V28-DETAIL-PREP-CLEAN-R2`
- **角色**：`group-page-me` → `coordinator` / `Neon`
- **状态**：`COMPLETE`（仅修改授权文件 `DetailLaneBPrimitives.tsx` 并追加本 handoff）
- **边界核查**：仅修改 `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

---

## 一、关键核实发现（避免误改破坏编译）

### `style={{ numberOfLines: 1 }}` 在 `nsh 0.11.1` 中是**合法的 `TextStyle` 属性**
已直接核对本仓两份真实类型声明：
- `nsh/workbench/.nsh/types/nsh/types.d.ts:493-496`：
  ```ts
  /** The most lines a `<Text>` shows (CSS's `line-clamp`, class `line-clamp-*`); 0 shows them all. */
  numberOfLines?: number;
  /** CSS's `text-overflow`: how a clamped `<Text>` is cut, with an ellipsis at its end (the default), clipped, or with the ellipsis at its start or in its middle. */
  textOverflow?: "ellipsis" | "clip" | "ellipsis-start" | "ellipsis-middle";
  ```
- `nsh/migration/ptilo_ast/mirror/.nsh/types/nsh/types.d.ts:493-496`：定义完全一致。

因此，`LaneBMiniPill`（L256）、`LaneBSectionHeader` 标题（L298）与计数（L321）中的 `style={{ numberOfLines: 1, textOverflow: "ellipsis", ... }}` **均保留原样**，避免误迁为 `<Text numberOfLines={1}>` 导致 TS 报错。

---

## 二、已执行的无风险清理（`DetailLaneBPrimitives.tsx`）

1. **`LaneBGlyph` 增加可选语义覆写 `spineColor?: () => string`**（零破坏性，兼容全部 5 个调用方：`PtiloArtistMangaSeriesSectionAdapter.tsx`、`PtiloArtistNovelSeriesSectionAdapter.tsx`、`PtiloArtistWorkspaceProfileAdapter.tsx`、`PtiloMangaSeriesWorkspaceAdapter.tsx`、`PtiloNovelExternalOpenAdapter.tsx`）。
2. **`book`（`filled` 态）书脊描边色**：将原直接写死的 `cx.strokeStyle = "rgba(0,0,0,0.18)";` 改为 `cx.save()` / `cx.restore()` 作用域保护 + `props.spineColor?.() ?? "rgba(0,0,0,0.18)"` 语义优先与安全回退，避免后续 Canvas 绘制状态泄漏。
3. **其余原语复核**：`LaneBMiniPill`、`LaneBSectionHeader`、`LaneBShapedBox`、`LaneBBentoSurface` 均已完全通过 `props.scheme()` / `resolveDetailBentoStyle` 消费语义令牌，**无其他硬编码色值**。

---

## 三、命令与退出码
- `python3` 核查 `numberOfLines` 类型定义与 `DetailLaneBPrimitives` 调用方：**exit 0**
- `python3` 核对 `workbench/.nsh/types/nsh/types.d.ts`、`mirror/.nsh/types/nsh/types.d.ts` 与 `VenireDetailScheme`：**exit 0**
- 未运行 `nsh check/test --offline`（当前 shell 沙箱无 `~/.cargo` / `~/.nsh` 权限；已交由宿主环境在 `Neon` 开工 Wave 1 时统一校验）。
