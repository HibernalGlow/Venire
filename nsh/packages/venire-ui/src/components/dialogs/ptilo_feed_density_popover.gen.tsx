// vendor/ptilo/flutter/lib/features/dialogs/ptilo_feed_density_popover.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { signal, Text, View } from "nsh";
import { Button, Card, Chip, Divider, Switch } from "nsh-m3";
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

export function Tree__MiniChoiceChip_build(props: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <Chip
      variant="filter"
      selected={Boolean(props.selected)}
      label={props.label}
      onPress={props.onPress}
    />
  );
}

export function Tree__Section_build(props: {
  title: string;
  children?: unknown;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="flex-col gap-[6px]">
      <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSurfaceVariant }}>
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

  return (
    <View class="flex-row items-center justify-between gap-[8px]">
      <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
        {props.label}
      </Text>
      <View class="flex-row items-center gap-[6px]">
        <Button
          variant="outlined"
          size="small"
          disabled={props.value <= min}
          label="-"
          onPress={() => props.onChange?.(Math.max(min, props.value - step))}
        />
        <Text class="text-[12px] font-semibold" style={{ color: theme().colors.primary, minWidth: 36, textAlign: "center" }}>
          {`${props.value}${props.unit ?? ""}`}
        </Text>
        <Button
          variant="outlined"
          size="small"
          disabled={props.value >= max}
          label="+"
          onPress={() => props.onChange?.(Math.min(max, props.value + step))}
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
  return (
    <View class="flex-row items-center justify-between">
      <Text class="text-[13px]" style={{ color: theme().colors.onSurface }}>
        {props.label}
      </Text>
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
      <Tree__SwitchRow_build label="显示日期分组" checked={props.showTimelineDate} onChange={props.onChangeTimelineDate} />
      <Tree__SwitchRow_build label="显示作品标题" checked={props.showCaptions} onChange={props.onChangeCaptions} />
    </Tree__Section_build>
  );
}

export function Tree_PtiloFeedDensityPanel_build(props: PtiloFeedDensityPanelProps = {}) {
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
    <View testID="ptilo-feed-density-panel" class="flex-col gap-[12px]">
      <Tree__Section_build title="排版密度">
        <View class="flex-row flex-wrap gap-[6px]">
          <Tree__MiniChoiceChip_build label="紧凑" selected={density() === "compact"} onPress={() => { density.set("compact"); emit(); }} />
          <Tree__MiniChoiceChip_build label="适中" selected={density() === "balanced"} onPress={() => { density.set("balanced"); emit(); }} />
          <Tree__MiniChoiceChip_build label="宽松" selected={density() === "cozy"} onPress={() => { density.set("cozy"); emit(); }} />
        </View>
      </Tree__Section_build>
      <Tree__SliderRow_build label="列数" value={columns()} min={1} max={6} step={1} unit="列" onChange={(v) => { columns.set(v); emit(); }} />
      <Tree__SliderRow_build label="间距" value={gap()} min={2} max={20} step={2} unit="px" onChange={(v) => { gap.set(v); emit(); }} />
      <Divider />
      <Tree__TimelineConfigSection_build
        showTimelineDate={showTimelineDate()}
        showCaptions={showCaptions()}
        onChangeTimelineDate={(v) => { showTimelineDate.set(v); emit(); }}
        onChangeCaptions={(v) => { showCaptions.set(v); emit(); }}
      />
    </View>
  );
}

export function Tree_showPtiloFeedDensityPopover(props: PtiloFeedDensityPanelProps = {}) {
  const theme = useVenireExpressiveTheme();
  if (props.visible === false) return null;

  return (
    <View testID="ptilo-feed-density-popover" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 360 }}>
        <View class="p-[18px] gap-[12px]">
          <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
            信息流密度设置
          </Text>
          <Tree_PtiloFeedDensityPanel_build {...props} />
          {props.onClose ? (
            <View class="flex-row justify-end">
              <Button variant="filled" size="small" label="完成" onPress={props.onClose} />
            </View>
          ) : null}
        </View>
      </Card>
    </View>
  );
}
