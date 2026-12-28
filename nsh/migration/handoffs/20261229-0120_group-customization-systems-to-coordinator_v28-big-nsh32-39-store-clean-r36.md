# V28-BIG-NSH32-39-STORE-CLEAN-R36 Handoff

- **时间**: 2026-12-29 01:20
- **任务包**: `V28-BIG-NSH32-39-STORE-CLEAN-R36`（`NSH-32` / `NSH-39`）
- **范围**: `nsh/workbench/src/freyaSharedStore.ts`（1358 行拆分评估与自定义契约全审）+ `nsh/workbench/FreyaSharedStore.test.tsx`（边界单测补充）
- **约束遵守**: 未执行 `git commit`；未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；100% 保留全部导出与 `resolveMobileDockTabs(..., includeWulfperl = false)`。

## 1. `freyaSharedStore.ts` 当前规模与契约审计

- **总行数**: 1,358 行（超出 1,000 行阈值）
- **静态规范检查**:
  - `numberOfLines`: 0 处
  - `<svg`: 0 处
  - `includeWulfperl`: 6 处（L605 `resolveDesktopDestinations` 默认 `true`，L678 `resolveMobileDockTabs` 默认 **`false`**，符合移动端隐藏 Skwir 契约）
  - `ptiloAccount` 敏感字段剥离: 3 处（L253 `flattenKv`、L847 `applySnapshot`、L1123 `importCustomizersSnapshot`）
  - 硬编码 hex: 11 处，全部集中于 `THEME_PRESET_SEEDS` 预设种子表及兜底常量（L429–L436、L459、L477、L480），属主题种子定义而非 UI 色值泄露。
- **契约隐患与重复点**:
  1. `THEME_PRESET_SEEDS`（L428–L437）、`normalizeHexSeed`（L439–L443）、`clampInt`（L503）、`parseFeedLayoutMode`（L538）、`toTopBarGlyph`（L766）均定义在 `createFreyaSharedStore` 闭包内，每次创建 store 实例都会重新分配，实际为零状态纯函数/常量。
  2. `setShapeConfig`（L903–L962）与 `importCustomizersSnapshot`（L1196–L1241）存在 `appearance.shape*` 9 个 key 的重复字段映射，建议统一由纯映射表驱动。
  3. `exportCustomizersSnapshot`（L1088）与 `importCustomizersSnapshot`（L1118–L1356）占据约 270 行，与响应式信号管理耦合度极低。

## 2. 推荐无破坏拆分方案（保持 100% 导出兼容）

| 目标模块 | 拟抽离符号 / 原行号范围 | 预估行数 | 拆分收益 |
| --- | --- | --- | --- |
| `freyaStoreKv.ts` | `decodeStringList` (L178), `decodeJsonObject` (L197), `readNested` (L214), `writeNested` (L231), `flattenKv` (L251), `clampInt` (L503), `normalizeHexSeed` (L439), `THEME_PRESET_SEEDS` (L428) | ~130 行 | 消除每次实例创建的纯函数/常量重分配，独立可测 |
| `freyaStoreCustomizers.ts` | `parseTopBarZoneConfig` (L282), `parseFeedLayoutMode` (L538), `exportCustomizersSnapshot` (L1088), `importCustomizersSnapshot` (L1118–L1356), `appearance.shape*` 统一字段表 | ~340 行 | 最大减重项，隔离 Schema v1 迁移/钳制/账号剥离逻辑 |
| `freyaStoreNav.ts`（可选） | `TAB_CATALOG` (L124), `TAB_BY_ID` (L142), `DEFAULT_HIDDEN_TAB_IDS` (L146), `workspaceAllowsTab` (L264), `toTopBarGlyph` (L766) | ~90 行 | 集中维护导航目录与工作区权限过滤 |

拆分后 `freyaSharedStore.ts` 预计由 **1,358 行降至 ~798 行**，所有导出类型（`PtiloNavTabId`、`TopBarHeaderItemRule`、`TopBarZoneConfig`、`TopBarCustomizationConfig`、`FreyaBackendAdapter`、`FreyaSharedStore`）与 `createFreyaSharedStore` 返回对象签名保持 100% 不变。

## 3. 本轮新增边界单测

- 文件: `nsh/workbench/FreyaSharedStore.test.tsx`
- 新增用例: `R36 edge cases: offline workspace fallback, nested JSON/CSV decoding, customizer import sanitization & account stripping`
  - `fetchWorkspaces` 失败时保持 `OFFLINE_FALLBACK_WORKSPACES`（`ptilo`）。
  - 逗号分隔字符串 `dockTabOrder`、JSON 数组字符串 `mobileDockTabOrder`、空白 rule `id` 过滤、`shaped` 布尔强转与未知页面回退 `defaultConfig`。
  - `importCustomizersSnapshot`：负/浮点 `schemaVersion` 归一、空 `mobileDockTabOrder` 不覆盖既有顺序、非法 `bubblePlacement`/`labelMode`/`randomTrigger` 回退、`NaN`/`Infinity` `randomIntervalSeconds` 忽略、legacy `feedLayoutMode`/`cardCornerRadiusDp`/`cardGridSpacingDp` 与 `"grid"` → `"masonry"` 迁移、`ptiloAccount` 剥离、导出快照不含 `ptiloAccount` 且移动端默认隐藏 `wulfperl`。

## 4. 待宿主机 / Zeron 执行命令

当前沙箱受 `Operation not permitted` 限制无法直接执行 `nsh` CLI，请在宿主机或 Zeron 终端运行：

```bash
nsh check --offline && nsh test --offline --target macos --headless FreyaSharedStore.test.tsx GlobalCustomizersContract.test.tsx
```
