// vendor/ptilo/flutter/lib/features/dialogs/ptilo_feed_density_popover.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).
// Polished dynamic light/dark semantic colors, slider track, Chinese labels & a11y ([V29-R168-HEL-UI-DLG-DENS]).

import { signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card, Chip, Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export type FeedDensityLevel = "compact" | "balanced" | "cozy";

export interface PtiloFeedDensityPanelProps {
  visible?: boolean;
  density?: FeedDensityLevel;
  columns?: number;
  gap?: number;
  showTimelineDate?: boolean;
  showCaptions?: boolean;
  onChange?: (next: {
    density: FeedDensityLevel;
    columns: number;
    gap: number;
    showTimelineDate: boolean;
    showCaptions: boolean;
  }) => void;
  onClose?: () => void;
}

const DENSITY_HINTS: Record<FeedDensityLevel, string> = {
  compact: "紧凑：每屏展示更多作品缩略图",
  balanced: "适中：平衡浏览密度与画面细节",
  cozy: "宽松：更大留白间距与清晰预览",
};

export function Tree__MiniChoiceChip_build(props: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const isSelected = Boolean(props.selected);

  return (
    <View
      accessibilityLabel={`排版密度选项：${props.label}${isSelected ? "（已选中）" : ""}`}
      accessibilityState={{ selected: isSelected }}
      style={{
        borderRadius: 999,
        borderWidth: 1,
        borderColor: isSelected ? theme().colors.primary : "transparent",
      }}
    >
      <Chip
        variant="filter"
        selected={isSelected}
        label={props.label}
        onPress={props.onPress}
      />
    </View>
  );
}

export function Tree__Section_build(props: {
  title: string;
  children?: unknown;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="flex-col gap-[8px]" accessibilityLabel={`${props.title}分组`}>
      <Text
        class="text-[12px] font-semibold"
        style={{ color: theme().colors.onSurfaceVariant }}
      >
        {props.title}
      </Text>
      {props.children as any}
    </View>
  );
}

export function Tree__SliderRow_build(props: {
  label: string;
  value: number;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  onChange?: (next: number) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const step = props.step ?? 1;
  const min = props.min ?? 1;
  const max = props.max ?? 10;
  const unit = props.unit ?? "";
  const clamped = Math.min(max, Math.max(min, props.value));
  const ratio = max > min ? (clamped - min) / (max - min) : 0;
  const isMin = clamped <= min;
  const isMax = clamped >= max;

  return (
    <View
      class="flex-col gap-[6px]"
      accessibilityLabel={`${props.label}，当前 ${clamped}${unit}，范围 ${min} 至 ${max}${unit}`}
    >
      <View class="flex-row items-center justify-between gap-[8px]">
        <View class="flex-col gap-[2px]">
          <Text class="text-[13px] font-medium" style={{ color: theme().colors.onSurface }}>
            {props.label}
          </Text>
          <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
            {`范围 ${min}–${max}${unit}`}
          </Text>
        </View>
        <View class="flex-row items-center gap-[6px]">
          <View
            accessibilityLabel={`减小${props.label}`}
            accessibilityState={{ disabled: isMin }}
            style={{ opacity: isMin ? 0.5 : 1 }}
          >
            <Button
              variant="outlined"
              size="small"
              disabled={isMin}
              label="-"
              onPress={() => props.onChange?.(Math.max(min, clamped - step))}
            />
          </View>
          <Text
            class="text-[12px] font-semibold"
            accessibilityLabel={`${props.label}当前值 ${clamped}${unit}`}
            style={{
              color: theme().colors.primary,
              minWidth: 42,
              textAlign: "center",
            }}
          >
            {`${clamped}${unit}`}
          </Text>
          <View
            accessibilityLabel={`增大${props.label}`}
            accessibilityState={{ disabled: isMax }}
            style={{ opacity: isMax ? 0.5 : 1 }}
          >
            <Button
              variant="outlined"
              size="small"
              disabled={isMax}
              label="+"
              onPress={() => props.onChange?.(Math.min(max, clamped + step))}
            />
          </View>
        </View>
      </View>
      <View style={{ position: "relative", height: 4, borderRadius: 999, overflow: "hidden" }}>
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            backgroundColor: theme().colors.onSurfaceVariant,
            opacity: 0.22,
          }}
        />
        <View
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: `${Math.round(ratio * 100)}%`,
            borderRadius: 999,
            backgroundColor: theme().colors.primary,
          }}
        />
      </View>
    </View>
  );
}

export function Tree__SwitchRow_build(props: {
  label: string;
  checked: boolean;
  onChange?: (next: boolean) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const stateLabel = props.checked ? "已开启" : "已关闭";

  return (
    <View
      class="flex-row items-center justify-between gap-[8px]"
      style={{ paddingVertical: 4 }}
      accessibilityLabel={`${props.label}，${stateLabel}`}
      accessibilityState={{ checked: props.checked }}
    >
      <View class="flex-col gap-[2px]">
        <Text class="text-[13px] font-medium" style={{ color: theme().colors.onSurface }}>
          {props.label}
        </Text>
        <Text
          class="text-[11px]"
          style={{
            color: props.checked ? theme().colors.primary : theme().colors.onSurfaceVariant,
          }}
        >
          {stateLabel}
        </Text>
      </View>
      <Switch checked={props.checked} onChange={() => props.onChange?.(!props.checked)} />
    </View>
  );
}

export function Tree__TimelineConfigSection_build(props: {
  showTimelineDate: boolean;
  showCaptions: boolean;
  onChangeTimelineDate?: (v: boolean) => void;
  onChangeCaptions?: (v: boolean) => void;
}) {
  return (
    <Tree__Section_build title="时间线与卡片信息">
      <Tree__SwitchRow_build
        label="显示日期分组"
        checked={props.showTimelineDate}
        onChange={props.onChangeTimelineDate}
      />
      <Tree__SwitchRow_build
        label="显示作品标题"
        checked={props.showCaptions}
        onChange={props.onChangeCaptions}
      />
    </Tree__Section_build>
  );
}

export function Tree_PtiloFeedDensityPanel_build(props: PtiloFeedDensityPanelProps = {}) {
  const theme = useVenireExpressiveTheme();
  const density = signal<FeedDensityLevel>(props.density ?? "balanced");
  const columns = signal(props.columns ?? 3);
  const gap = signal(props.gap ?? 8);
  const showTimelineDate = signal(props.showTimelineDate ?? true);
  const showCaptions = signal(props.showCaptions ?? true);

  const emit = () => {
    props.onChange?.({
      density: density(),
      columns: columns(),
      gap: gap(),
      showTimelineDate: showTimelineDate(),
      showCaptions: showCaptions(),
    });
  };

  return (
    <View
      testID="ptilo-feed-density-panel"
      class="flex-col gap-[12px]"
      accessibilityLabel="瀑布流密度设置面板"
    >
      <Tree__Section_build title="排版密度">
        <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="排版密度选择">
          <ButtonGroupItem
            label="紧凑"
            selected={density() === "compact"}
            onPress={() => {
              density.set("compact");
              emit();
            }}
          />
          <ButtonGroupItem
            label="适中"
            selected={density() === "balanced"}
            onPress={() => {
              density.set("balanced");
              emit();
            }}
          />
          <ButtonGroupItem
            label="宽松"
            selected={density() === "cozy"}
            onPress={() => {
              density.set("cozy");
              emit();
            }}
          />
        </ButtonGroup>
        <Text class="text-[11px]" style={{ color: theme().colors.onSurfaceVariant }}>
          {DENSITY_HINTS[density()]}
        </Text>
      </Tree__Section_build>
      <Tree__SliderRow_build
        label="列数"
        value={columns()}
        min={1}
        max={6}
        step={1}
        unit="列"
        onChange={(v) => {
          columns.set(v);
          emit();
        }}
      />
      <Tree__SliderRow_build
        label="间距"
        value={gap()}
        min={2}
        max={20}
        step={2}
        unit="px"
        onChange={(v) => {
          gap.set(v);
          emit();
        }}
      />
      <Divider />
      <Tree__TimelineConfigSection_build
        showTimelineDate={showTimelineDate()}
        showCaptions={showCaptions()}
        onChangeTimelineDate={(v) => {
          showTimelineDate.set(v);
          emit();
        }}
        onChangeCaptions={(v) => {
          showCaptions.set(v);
          emit();
        }}
      />
    </View>
  );
}

export function Tree_showPtiloFeedDensityPopover(props: PtiloFeedDensityPanelProps = {}) {
  const theme = useVenireExpressiveTheme();
  if (props.visible === false) return null;

  return (
    <View
      testID="ptilo-feed-density-popover"
      class="w-full items-center justify-center p-[16px]"
      accessibilityLabel="瀑布流信息流密度弹层"
    >
      <Card
        variant="elevated"
        radius={22}
        containerColor="surfaceContainerHigh"
        style={{ width: "100%", maxWidth: 360 }}
      >
        <View class="p-[18px] gap-[12px]">
          <View class="flex-col gap-[2px]">
            <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
              信息流密度设置
            </Text>
            <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
              实时调整瀑布流列数、卡片间距与展示信息
            </Text>
          </View>
          <Tree_PtiloFeedDensityPanel_build {...props} />
          {props.onClose ? (
            <View class="flex-row justify-end">
              <View accessibilityLabel="完成信息流密度设置">
                <Button variant="filled" size="small" label="完成" onPress={props.onClose} />
              </View>
            </View>
          ) : null}
        </View>
      </Card>
    </View>
  );
}
