// vendor/ptilo/flutter/lib/features/dialogs/ptilo_multi_priority_sort_editor.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Each, signal, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface SortPriorityRule {
  readonly id: string;
  readonly label: string;
  readonly weight: number;
}

export interface MultiPrioritySortEditorProps {
  activeRules?: readonly SortPriorityRule[];
  candidates?: readonly { id: string; label: string }[];
  onChange?: (rules: SortPriorityRule[]) => void;
}

export function Tree__QuickComboPill_build(props: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <Chip
      variant="assist"
      selected={Boolean(props.selected)}
      label={props.label}
      onPress={props.onPress}
    />
  );
}

export function Tree__ActivePriorityRuleChip_build(props: {
  label: string;
  priority: number;
  onRemove?: () => void;
}) {
  return (
    <Chip
      variant="input"
      selected
      label={`#${props.priority} ${props.label}`}
      closeable
      onClose={props.onRemove}
    />
  );
}

export function Tree__CandidateSortChip_build(props: {
  label: string;
  onAdd?: () => void;
}) {
  return <Chip variant="assist" label={`+ ${props.label}`} onPress={props.onAdd} />;
}

export function Tree__WeightSliderRow_build(props: {
  label: string;
  weight: number;
  onChange?: (next: number) => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="flex-row items-center justify-between gap-[8px]">
      <Text class="text-[12px] truncate" style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}>
        {props.label}
      </Text>
      <View class="flex-row items-center gap-[6px]">
        <Button
          variant="outlined"
          size="small"
          disabled={props.weight <= 1}
          label="-"
          onPress={() => props.onChange?.(Math.max(1, props.weight - 1))}
        />
        <Text class="text-[12px] font-semibold" style={{ color: theme().colors.primary, minWidth: 28, textAlign: "center" }}>
          {`${props.weight}`}
        </Text>
        <Button
          variant="outlined"
          size="small"
          disabled={props.weight >= 10}
          label="+"
          onPress={() => props.onChange?.(Math.min(10, props.weight + 1))}
        />
      </View>
    </View>
  );
}

export function Tree_PtiloMultiPrioritySortEditor_build(
  props: MultiPrioritySortEditorProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const rules = signal<SortPriorityRule[]>(
    props.activeRules ? [...props.activeRules] : [
      { id: "recent", label: "最新收藏", weight: 5 },
      { id: "bookmarks", label: "高收藏数", weight: 3 },
    ],
  );
  const candidates = props.candidates ?? [
    { id: "recent", label: "最新收藏" },
    { id: "bookmarks", label: "高收藏数" },
    { id: "views", label: "高浏览量" },
    { id: "rating", label: "综合评分" },
  ];

  const updateRules = (next: SortPriorityRule[]) => {
    rules.set(next);
    props.onChange?.(next);
  };

  return (
    <Card testID="multi-priority-sort-editor" variant="outlined" radius={18} containerColor="surfaceContainerLow">
      <View class="p-[14px] gap-[10px]">
        <Text class="text-[14px] font-bold" style={{ color: theme().colors.onSurface }}>
          多优先级排序规则
        </Text>
        <View class="flex-row flex-wrap gap-[6px]">
          <Tree__QuickComboPill_build
            label="热度优先"
            onPress={() => updateRules([
              { id: "bookmarks", label: "高收藏数", weight: 8 },
              { id: "views", label: "高浏览量", weight: 5 },
            ])}
          />
          <Tree__QuickComboPill_build
            label="时效优先"
            onPress={() => updateRules([
              { id: "recent", label: "最新收藏", weight: 9 },
              { id: "bookmarks", label: "高收藏数", weight: 3 },
            ])}
          />
        </View>
        <View class="flex-row flex-wrap gap-[6px]">
          <Each items={rules()} key={(r, idx) => `${r.id}_${idx}`}>
            {(r, idx) => (
              <Tree__ActivePriorityRuleChip_build
                label={r().label}
                priority={idx() + 1}
                onRemove={() => updateRules(rules().filter((x) => x.id !== r().id))}
              />
            )}
          </Each>
        </View>
        <View class="flex-row flex-wrap gap-[6px]">
          <Each
            items={candidates.filter((c) => !rules().some((r) => r.id === c.id))}
            key={(c) => c.id}
          >
            {(c) => (
              <Tree__CandidateSortChip_build
                label={c().label}
                onAdd={() => updateRules([...rules(), { id: c().id, label: c().label, weight: 5 }])}
              />
            )}
          </Each>
        </View>
        <View class="flex-col gap-[6px]">
          <Each items={rules()} key={(r, idx) => `w_${r.id}_${idx}`}>
            {(r) => (
              <Tree__WeightSliderRow_build
                label={r().label}
                weight={r().weight}
                onChange={(w) =>
                  updateRules(rules().map((x) => (x.id === r().id ? { ...x, weight: w } : x)))
                }
              />
            )}
          </Each>
        </View>
      </View>
    </Card>
  );
}
