// vendor/ptilo/flutter/lib/features/dialogs/ptilo_expressive_datetime_range_dialog.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { Each, signal, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface ExpressiveDateTimeRangeValue {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
}

export interface ExpressiveDateTimeRangeDialogProps {
  visible?: boolean;
  title?: string;
  initial?: Partial<ExpressiveDateTimeRangeValue>;
  onConfirm?: (value: ExpressiveDateTimeRangeValue) => void;
  onClose?: () => void;
}

export function Tree__GridCellPill_build(props: {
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

export function Tree__QuickPill_build(props: {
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

export function Tree__ExpressiveDateTimeRangeBodyState__buildYearGrid(props: {
  selectedYear?: number;
  years?: readonly number[];
  onSelect?: (year: number) => void;
}) {
  const baseYear = new Date().getFullYear();
  const years = props.years ?? [baseYear - 3, baseYear - 2, baseYear - 1, baseYear];
  return (
    <View class="flex-row flex-wrap gap-[6px]">
      <Each items={years} key={(y) => `y_${y}`}>
        {(y) => (
          <Tree__GridCellPill_build
            label={`${y()}年`}
            selected={props.selectedYear === y()}
            onPress={() => props.onSelect?.(y())}
          />
        )}
      </Each>
    </View>
  );
}

export function Tree__ExpressiveDateTimeRangeBodyState__buildMonthGrid(props: {
  selectedMonth?: number;
  onSelect?: (month: number) => void;
}) {
  const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  return (
    <View class="flex-row flex-wrap gap-[6px]">
      <Each items={months} key={(m) => `m_${m}`}>
        {(m) => (
          <Tree__GridCellPill_build
            label={`${m()}月`}
            selected={props.selectedMonth === m()}
            onPress={() => props.onSelect?.(m())}
          />
        )}
      </Each>
    </View>
  );
}

export function Tree__ExpressiveDateTimeRangeBodyState__buildDayCalendar(props: {
  selectedDay?: number;
  maxDays?: number;
  onSelect?: (day: number) => void;
}) {
  const days = Array.from({ length: props.maxDays ?? 31 }, (_, i) => i + 1);
  return (
    <View class="flex-row flex-wrap gap-[6px]">
      <Each items={days} key={(d) => `d_${d}`}>
        {(d) => (
          <Tree__GridCellPill_build
            label={`${d()}`}
            selected={props.selectedDay === d()}
            onPress={() => props.onSelect?.(d())}
          />
        )}
      </Each>
    </View>
  );
}

export function Tree__ExpressiveDateTimeRangeBodyState__buildHourGrid(props: {
  selectedHour?: number;
  onSelect?: (hour: number) => void;
}) {
  const hours = [0, 6, 9, 12, 15, 18, 21, 23];
  return (
    <View class="flex-row flex-wrap gap-[6px]">
      <Each items={hours} key={(h) => `h_${h}`}>
        {(h) => (
          <Tree__GridCellPill_build
            label={`${String(h()).padStart(2, "0")}:00`}
            selected={props.selectedHour === h()}
            onPress={() => props.onSelect?.(h())}
          />
        )}
      </Each>
    </View>
  );
}

export function Tree__ExpressiveDateTimeRangeBodyState__buildMinuteGrid(props: {
  selectedMinute?: number;
  onSelect?: (minute: number) => void;
}) {
  const mins = [0, 15, 30, 45];
  return (
    <View class="flex-row flex-wrap gap-[6px]">
      <Each items={mins} key={(min) => `min_${min}`}>
        {(min) => (
          <Tree__GridCellPill_build
            label={`:${String(min()).padStart(2, "0")}`}
            selected={props.selectedMinute === min()}
            onPress={() => props.onSelect?.(min())}
          />
        )}
      </Each>
    </View>
  );
}

export function Tree__ExpressiveDateTimeRangeBodyState_build(
  props: ExpressiveDateTimeRangeDialogProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const now = new Date();
  const tab = signal<"year" | "month" | "day" | "hour" | "minute">("day");
  const year = signal(props.initial?.year ?? now.getFullYear());
  const month = signal(props.initial?.month ?? now.getMonth() + 1);
  const day = signal(props.initial?.day ?? now.getDate());
  const hour = signal(props.initial?.hour ?? 12);
  const minute = signal(props.initial?.minute ?? 0);

  return (
    <View class="flex-col gap-[12px]">
      <Text class="text-[13px] font-semibold" style={{ color: theme().colors.primary }}>
        {`${year()}-${String(month()).padStart(2, "0")}-${String(day()).padStart(2, "0")} ${String(hour()).padStart(2, "0")}:${String(minute()).padStart(2, "0")}`}
      </Text>
      <View class="flex-row flex-wrap gap-[6px]">
        <Tree__QuickPill_build label="年" selected={tab() === "year"} onPress={() => tab.set("year")} />
        <Tree__QuickPill_build label="月" selected={tab() === "month"} onPress={() => tab.set("month")} />
        <Tree__QuickPill_build label="日" selected={tab() === "day"} onPress={() => tab.set("day")} />
        <Tree__QuickPill_build label="时" selected={tab() === "hour"} onPress={() => tab.set("hour")} />
        <Tree__QuickPill_build label="分" selected={tab() === "minute"} onPress={() => tab.set("minute")} />
      </View>
      {tab() === "year" ? (
        <Tree__ExpressiveDateTimeRangeBodyState__buildYearGrid selectedYear={year()} onSelect={(v) => year.set(v)} />
      ) : tab() === "month" ? (
        <Tree__ExpressiveDateTimeRangeBodyState__buildMonthGrid selectedMonth={month()} onSelect={(v) => month.set(v)} />
      ) : tab() === "day" ? (
        <Tree__ExpressiveDateTimeRangeBodyState__buildDayCalendar selectedDay={day()} onSelect={(v) => day.set(v)} />
      ) : tab() === "hour" ? (
        <Tree__ExpressiveDateTimeRangeBodyState__buildHourGrid selectedHour={hour()} onSelect={(v) => hour.set(v)} />
      ) : (
        <Tree__ExpressiveDateTimeRangeBodyState__buildMinuteGrid selectedMinute={minute()} onSelect={(v) => minute.set(v)} />
      )}
      <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
        {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
        <Button
          testID="datetime-range-confirm-btn"
          variant="filled"
          size="small"
          label="确定"
          onPress={() =>
            props.onConfirm?.({
              year: year(),
              month: month(),
              day: day(),
              hour: hour(),
              minute: minute(),
            })
          }
        />
      </View>
    </View>
  );
}

export function Tree_showPtiloExpressiveDateTimeRangeDialog(
  props: ExpressiveDateTimeRangeDialogProps = {},
) {
  const theme = useVenireExpressiveTheme();
  if (props.visible === false) return null;

  return (
    <View testID="expressive-datetime-range-dialog" class="w-full items-center justify-center p-[16px]">
      <Card variant="elevated" radius={22} containerColor="surfaceContainerHigh" style={{ width: "100%", maxWidth: 440 }}>
        <View class="p-[18px] gap-[10px]">
          <Text class="text-[16px] font-bold" style={{ color: theme().colors.onSurface }}>
            {props.title ?? "选择日期与时间范围"}
          </Text>
          <Tree__ExpressiveDateTimeRangeBodyState_build {...props} />
        </View>
      </Card>
    </View>
  );
}
