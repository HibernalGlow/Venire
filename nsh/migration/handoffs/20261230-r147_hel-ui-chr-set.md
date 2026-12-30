# R147 只读审计：`ConnectedSettingsToolbar.tsx`

- **范围**：`nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`（全文共 116 行）
- **约束核对**：只读审计；未改源码/`vendor/`/`theme.json`/`venire-ui/src/index.ts`/`ledger/`；未写 `done_queue.jsonl`

## 1. 硬编码色值与主题 Token 建议

- **硬编码色值**：0 处 hex/rgb 字面量，颜色均来自 `VENIRE_EXPRESSIVE_SURFACES.{dark,light}`（`surfaceContainer` L52、`onSurface` L68、`onSurfaceVariant` L78）。
- **风险与建议**：
  - L42 `isDark = () => (props.isDark ? props.isDark() : true)` 默认写死暗色，脱离宿主动态明暗主题；建议改为读取 `nsh-m3` 主题上下文或显式要求宿主注入。
  - 建议将 `VENIRE_EXPRESSIVE_SURFACES` 语义角色收敛至单源 `theme.json` role token，确保与 `nsh-m3` 动态色板一致。

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度

- **控件与图标复用**：
  - 直接从 `nsh-m3/icons/rounded` 引入图标，但存在占位重复：`LAYERS` 同时作为 `VIEW_AGENDA`（`below` 与 `overlay` 同图标），`APPS` 别名作 `CROP_SQUARE`（L11-15）。
  - 交互区复用本地 `PtiloConnectedPillGroup` 与 `ConnectedButtonGroup`（L84-112），未直接调用 `nsh-m3` 控件；需在后续任务核验底层封装是否已复用 `nsh-m3@0.3.3` 的 Connected ButtonGroup 与 Expressive shape morphing/弹簧动效。
- **硬编码布局与圆角**：
  - 外层容器字面量：`padding: 14`（L50）、`borderRadius: 20`（L51）、`rowGap: 10`（L53）。
  - 文本排版字面量：`fontSize: 13/11`、`lineHeight: 19`（L65-67、L75-77）。
  - `compact` 仅透传子组件 `size`（`"xs"`/`"s"`）及 `expand`/`equalWidth`，未联动收缩容器 `padding`/`borderRadius`/`rowGap`。
  - 建议替换为 M3 Expressive shape/spacing/typeScale token。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

| 行号 | 当前文案 / 表达 | 建议 `nsh-i18n` Key |
| --- | --- | --- |
| L71 | `画框信息与排序` | `settings.toolbar.title` |
| L27 | `图下信息` | `settings.toolbar.cardStyle.below` |
| L28 | `叠层标题` | `settings.toolbar.cardStyle.overlay` |
| L29 | `纯净画框` | `settings.toolbar.cardStyle.minimal` |
| L104 | `最新` | `settings.toolbar.sort.latest` |
| L105 | `最高分` | `settings.toolbar.sort.score` |
| L106 | `随机` | `settings.toolbar.sort.random` |
| L107 | `锁定` | `settings.toolbar.sort.locked` |
| L81 | `` `${cardStyle()} · ${sortMode()}` `` | 改为映射后的 i18n label + `settings.toolbar.summaryFormat`（避免泄漏英文枚举） |

## 4. 最小单测缺口

1. **默认与初始态**：校验默认摘要为 `below · latest`，以及 `initialCardStyle` / `initialSortMode` / `testID` 透传生效。
2. **交互切换**：依次切换 `cardStyle`（`below`/`overlay`/`minimal`）与 `sortMode`（`latest`/`score`/`random`），断言 `connected-settings-active-summary` 同步更新。
3. **禁用态守卫**：点击 `locked`（`enabled: false`）不得改变当前 `sortMode`。
4. **响应式与主题**：覆盖 `compact={true}` 与 `compact={false}` 的 `size`/`expand`/`equalWidth` 分支，以及 `isDark={() => false}` 与默认 `true` 的色板切换。
5. **i18n 回归（改造后）**：断言渲染文本不含未翻译中文及原始枚举值。
