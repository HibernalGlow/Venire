# Lane D 共享生成器规则提案（交主负责人注册）

> 按公共要求第 2 条：共享工作树中 D 组不直接修改 `nsh/migration/ptilo_ast/emit.dart` 或 `.gen.tsx`，在此交付独立规则函数规格、输入样本与预期输出，由主负责人统一注册并全量重生成。

---

## 规则 1：`PtiloSearchWarningsBanner`（`ptilo_search_scope_controls.dart:203-236`）

- **目标**：消除 `PtiloSearchWarningsBanner` 的 5 个 `unresolved` + 1 个 `structural` 节点。
- **核心语义**：
  - 早返回守卫：`if (warnings.isEmpty) return const SizedBox.shrink();` → `<If when={visible().length > 0}>`
  - `warnings.take(3)` → `props.warnings().slice(0, 3)`
  - 节点映射：`Material(color: secondaryContainer.withValues(alpha: 0.72), borderRadius: 12)` → `Padding(12, 8)` → `Column` → `for (i = 0; i < taken.length; i++)` + `if (i > 0) SizedBox(height: 2)` + `Text(maxLines: 2, overflow: ellipsis)`。

### 规则函数（Dart 伪实现，与 `emit.dart` 同构）

```dart
EmitResult emitSearchWarningsBanner(ScannedWidget widget, EmitContext ctx) {
  ctx.expectEarlyReturn('warnings.isEmpty', 'SizedBox.shrink');
  ctx.expectTakeLimit('warnings', 3);
  return EmitResult(
    file: 'nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchWarningsBanner.gen.tsx',
    imports: [
      'import { Text, View } from "nsh";',
      'import { detailHexAlpha, type VenireDetailScheme } from "../detail/detail_tokens";',
    ],
    body: '''
export interface PtiloSearchWarningsBannerProps {
  readonly testID?: string;
  readonly warnings: () => readonly string[];
  readonly scheme: () => VenireDetailScheme;
}

export function PtiloSearchWarningsBanner(props: PtiloSearchWarningsBannerProps) {
  const taken = () => props.warnings().slice(0, 3);
  return (
    <If when={taken().length > 0}>
      <View testID={props.testID ?? "ptilo_search_warnings_banner"}
        style={{ borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: detailHexAlpha(props.scheme().secondaryContainer, 0.72) }}>
        <Each of={taken().map((text, idx) => ({ text, idx }))} key={(item) => item.idx + ":" + item.text}>{(item) => (
          <View>
            <If when={item().idx > 0}><View style={{ height: 2 }} /></If>
            <Text style={{ fontFamily: "PingFang SC", fontSize: 12, lineHeight: 16, numberOfLines: 2, textOverflow: "ellipsis", color: props.scheme().onSecondaryContainer }}>{item().text}</Text>
          </View>
        )}</Each>
      </View>
    </If>
  );
}
''',
  );
}
```

### 输入样本与预期输出

- **样本 A（空数组）**：`warnings = () => []` → 预期 DOM 无 `id:ptilo_search_warnings_banner` 节点。
- **样本 B（4 条警告）**：`warnings = () => ["w1", "w2", "w3", "w4"]` → 预期渲染 `"w1"`, `"w2"`, `"w3"`，不渲染 `"w4"`；第 2、3 条前存在 `height: 2` 间距。

---

## 规则 2：`_SmartSuggestionCapsule`（`ptilo_search_type_controls.dart:83-130`）

- **目标**：消除 `_SmartSuggestionCapsule` 的 5 个 `unresolved` + 3 个 `structural` 节点。
- **核心语义**：`Material(secondaryContainer, StadiumBorder)` → `InkWell(onTap)` → `SizedBox(height: 32)` → `Padding(left: 10, right: 12)` → `Row(min)` → `[Glyph(15, onSecondaryContainer), SizedBox(width: 6), Text(labelMedium w500)]`。
- **样本与预期**：`{ kind: "artist", value: "123456", label: "画师 #123456", glyph: "person" }` → 渲染高度 32px 胶囊，点击仅触发一次 `onTap(suggestion)`。

---

## 规则 3：`PtiloSearchHistoryPill`（`ptilo_search_grouping_widgets.dart:467-573`）

- **目标**：消除 `ptilo_search_grouping_widgets.dart` 仅剩的 16 个 `unresolved` + 1 个 `structural` 节点（使该文件实现率从 45/62 提升至 62/62）。
- **核心语义**：
  - 4 态三元色板：`pinned && matchesQuery ? primary/onPrimary : pinned ? primaryContainer/onPrimaryContainer : matchesQuery ? tertiaryContainer/onTertiaryContainer : surfaceContainerHigh/onSurface`
  - 圆角分支：`pinned ? 12 : 999`
  - 条件子项：`if (pinned)` 书签图标、`if (timeLabel?.isNotEmpty)` 时间文本（alpha 0.68）、`onTogglePin`（`pinned ? close : bookmark_border`）、`if (!pinned)` 移除图标（`onRemove`）
  - **关键交互约束**：外层容器不得直接绑定 `onPress`，必须拆分为兄弟热区（`tap`、`pin`、`remove`），防止点击置顶/移除冒泡触发 `onTap`。
- **参考实现**：已落地并通过离线测试的 `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx#PtiloSearchHistoryPill`。
