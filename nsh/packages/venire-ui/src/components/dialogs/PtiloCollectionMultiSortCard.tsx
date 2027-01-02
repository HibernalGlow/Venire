/**
 * Multi-priority sort rule chain & formula weight editor for the unified
 * collection filter sheet. Mirrors Flutter `PtiloMultiPrioritySortEditor`.
 */

import { Text, View } from "nsh";
import { Button, Card, Chip, Divider, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";
import {
  PTILO_FORMULA_WEIGHT_PRESETS,
  PTILO_SORT_FIELD_OPTIONS,
  formatSortRuleShortLabel,
  type PtiloFormulaWeights,
  type PtiloSortRule,
} from "./ptilo_unified_filter_model";

export interface PtiloCollectionMultiSortCardProps {
  readonly rules: readonly PtiloSortRule[];
  readonly formulaWeights: PtiloFormulaWeights;
  readonly onRulesChanged: (next: readonly PtiloSortRule[]) => void;
  readonly onFormulaWeightsChanged: (next: PtiloFormulaWeights) => void;
}

const QUICK_SORT_COMBOS: ReadonlyArray<{
  readonly id: string;
  readonly label: string;
  readonly rules: readonly PtiloSortRule[];
}> = [
  { id: "default", label: "默认顺序", rules: [] },
  {
    id: "popular",
    label: "热度优先",
    rules: [{ field: "bookmarks", descending: true }],
  },
  {
    id: "latest",
    label: "最新发布",
    rules: [{ field: "published", descending: true }],
  },
  {
    id: "rate",
    label: "收藏率优先",
    rules: [{ field: "rate", descending: true }],
  },
  {
    id: "hot_recent",
    label: "热度+时效",
    rules: [
      { field: "bookmarks", descending: true },
      { field: "published", descending: true },
    ],
  },
  {
    id: "formula",
    label: "综合公式",
    rules: [{ field: "formula", descending: true }],
  },
];

const WEIGHT_PRESETS: ReadonlyArray<{
  readonly id: keyof typeof PTILO_FORMULA_WEIGHT_PRESETS;
  readonly label: string;
}> = [
  { id: "balanced", label: "均衡" },
  { id: "bookmarksOnly", label: "纯收藏" },
  { id: "exposureOnly", label: "纯曝光" },
  { id: "conversionOnly", label: "纯转化" },
];

function sameRules(
  a: readonly PtiloSortRule[],
  b: readonly PtiloSortRule[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].field !== b[i].field || a[i].descending !== b[i].descending) {
      return false;
    }
  }
  return true;
}

function sameWeights(a: PtiloFormulaWeights, b: PtiloFormulaWeights): boolean {
  return (
    Math.abs(a.bookmarks - b.bookmarks) < 1e-6 &&
    Math.abs(a.views - b.views) < 1e-6 &&
    Math.abs(a.rate - b.rate) < 1e-6
  );
}

function clampRound(value: number, min: number, max: number, digits: number): number {
  const factor = Math.pow(10, digits);
  return Math.max(min, Math.min(max, Math.round(value * factor) / factor));
}

function WeightStepRow(props: {
  readonly label: string;
  readonly value: number;
  readonly step: number;
  readonly min: number;
  readonly max: number;
  readonly digits: number;
  readonly onChange: (next: number) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const formatted = () =>
    props.digits > 0 ? props.value.toFixed(props.digits) : String(Math.round(props.value));

  return (
    <View class="flex-row items-center justify-between gap-[8px]">
      <Text
        class="text-[12px] font-medium"
        style={{ color: c().onSurface, flex: 1, minWidth: 0 }}
      >
        {props.label}
      </Text>
      <View class="flex-row items-center gap-[6px]">
        <Button
          variant="outlined"
          size="extraSmall"
          disabled={props.value <= props.min}
          label="-"
          accessibilityLabel={`减少${props.label}`}
          onPress={() =>
            props.onChange(clampRound(props.value - props.step, props.min, props.max, props.digits))
          }
        />
        <Text
          class="text-[12px] font-bold"
          style={{ color: c().primary, minWidth: 48, textAlign: "center" }}
        >
          {formatted()}
        </Text>
        <Button
          variant="outlined"
          size="extraSmall"
          disabled={props.value >= props.max}
          label="+"
          accessibilityLabel={`增加${props.label}`}
          onPress={() =>
            props.onChange(clampRound(props.value + props.step, props.min, props.max, props.digits))
          }
        />
      </View>
    </View>
  );
}

export function PtiloCollectionMultiSortCard(
  props: PtiloCollectionMultiSortCardProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const hasFormula = () => props.rules.some((r) => r.field === "formula");
  const candidates = () =>
    PTILO_SORT_FIELD_OPTIONS.filter(
      (opt) => !props.rules.some((r) => r.field === opt.field),
    );

  const toggleDirection = (index: number) => {
    const next = props.rules.map((r, i) =>
      i === index ? { ...r, descending: !r.descending } : r,
    );
    props.onRulesChanged(next);
  };

  const moveRule = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= props.rules.length) return;
    const next = [...props.rules];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    props.onRulesChanged(next);
  };

  const removeRule = (index: number) => {
    props.onRulesChanged(props.rules.filter((_, i) => i !== index));
  };

  return (
    <Card
      testID="ptilo_collection_multi_sort_card"
      variant="outlined"
      radius={18}
      containerColor="surfaceContainerLow"
    >
      <View class="p-[12px] gap-[10px]">
        <View class="flex-row items-center justify-between gap-[8px]">
          <Text class="text-[12.5px] font-extrabold" style={{ color: c().onSurface }}>
            多条件优先级排序
          </Text>
          <Text class="text-[10.5px]" style={{ color: c().onSurfaceVariant }}>
            {props.rules.length > 0 ? `已设 ${props.rules.length} 级` : "默认顺序"}
          </Text>
        </View>

        <View class="flex-row flex-wrap gap-[6px]">
          {QUICK_SORT_COMBOS.map((combo) => (
            <Chip
              variant="filter"
              label={combo.label}
              selected={sameRules(props.rules, combo.rules)}
              onPress={() => props.onRulesChanged(combo.rules)}
            />
          ))}
        </View>

        {props.rules.length > 0 ? (
          <View class="flex-col gap-[6px]">
            {props.rules.map((rule, idx) => (
              <View
                class="flex-row items-center justify-between gap-[6px] rounded-[12px] px-[10px] py-[6px]"
                style={{ backgroundColor: c().surfaceContainerHigh }}
              >
                <View
                  role="button"
                  accessibilityLabel={`切换 #${idx + 1} ${formatSortRuleShortLabel(rule)} 升降序`}
                  onPress={() => toggleDirection(idx)}
                  class="flex-row items-center gap-[6px] flex-1"
                  style={{ minWidth: 0 }}
                >
                  <View
                    class="px-[6px] py-[2px] rounded-full"
                    style={{ backgroundColor: c().primaryContainer }}
                  >
                    <Text
                      class="text-[10.5px] font-extrabold"
                      style={{ color: c().onPrimaryContainer }}
                    >
                      {`#${idx + 1}`}
                    </Text>
                  </View>
                  <Text
                    class="text-[12px] font-bold"
                    style={{ color: c().onSurface }}
                  >
                    {formatSortRuleShortLabel(rule)}
                  </Text>
                </View>

                <View class="flex-row items-center gap-[2px]" style={{ flexShrink: 0 }}>
                  {props.rules.length >= 2 ? (
                    <>
                      <IconButton
                        variant="text"
                        size={26}
                        disabled={idx === 0}
                        accessibilityLabel="上移排序优先级"
                        onPress={() => moveRule(idx, -1)}
                      >
                        <VenireGlyph
                          name="chevronUp"
                          size={14}
                          color={() =>
                            idx === 0 ? c().outlineVariant : c().onSurfaceVariant
                          }
                        />
                      </IconButton>
                      <IconButton
                        variant="text"
                        size={26}
                        disabled={idx === props.rules.length - 1}
                        accessibilityLabel="下移排序优先级"
                        onPress={() => moveRule(idx, 1)}
                      >
                        <VenireGlyph
                          name="chevronDown"
                          size={14}
                          color={() =>
                            idx === props.rules.length - 1
                              ? c().outlineVariant
                              : c().onSurfaceVariant
                          }
                        />
                      </IconButton>
                    </>
                  ) : null}
                  <IconButton
                    variant="text"
                    size={26}
                    accessibilityLabel={`移除排序规则 ${formatSortRuleShortLabel(rule)}`}
                    onPress={() => removeRule(idx)}
                  >
                    <VenireGlyph
                      name="close"
                      size={13}
                      color={() => c().onSurfaceVariant}
                    />
                  </IconButton>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {candidates().length > 0 ? (
          <View class="flex-row flex-wrap gap-[6px]">
            {candidates().map((opt) => (
              <Chip
                variant="assist"
                label={`+ ${opt.label}`}
                onPress={() =>
                  props.onRulesChanged([
                    ...props.rules,
                    { field: opt.field, descending: opt.defaultDescending },
                  ])
                }
              />
            ))}
          </View>
        ) : null}

        {hasFormula() ? (
          <View class="gap-[8px] pt-[4px]">
            <Divider />
            <Text class="text-[11.5px] font-bold" style={{ color: c().onSurfaceVariant }}>
              自定义热度综合公式权重
            </Text>
            <View class="flex-row flex-wrap gap-[6px]">
              {WEIGHT_PRESETS.map((preset) => {
                const value = PTILO_FORMULA_WEIGHT_PRESETS[preset.id];
                return (
                  <Chip
                    variant="filter"
                    label={preset.label}
                    selected={sameWeights(props.formulaWeights, value)}
                    onPress={() => props.onFormulaWeightsChanged(value)}
                  />
                );
              })}
            </View>
            <View class="gap-[6px]">
              <WeightStepRow
                label="收藏权重"
                value={props.formulaWeights.bookmarks}
                step={0.5}
                min={0}
                max={20}
                digits={1}
                onChange={(bookmarks) =>
                  props.onFormulaWeightsChanged({
                    ...props.formulaWeights,
                    bookmarks,
                  })
                }
              />
              <WeightStepRow
                label="浏览权重"
                value={props.formulaWeights.views}
                step={0.01}
                min={0}
                max={1}
                digits={2}
                onChange={(views) =>
                  props.onFormulaWeightsChanged({
                    ...props.formulaWeights,
                    views,
                  })
                }
              />
              <WeightStepRow
                label="收藏率权重"
                value={props.formulaWeights.rate}
                step={20}
                min={0}
                max={500}
                digits={0}
                onChange={(rate) =>
                  props.onFormulaWeightsChanged({
                    ...props.formulaWeights,
                    rate,
                  })
                }
              />
            </View>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
