// vendor/ptilo/flutter/lib/features/dialogs/ptilo_expressive_datetime_range_dialog.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-DIALOGS-1-R45]).

import { signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Chip, Dialog } from "nsh-m3";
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
      {years.map((y) => (
        <Tree__GridCellPill_build
          label={`${y}年`}
          selected={props.selectedYear === y}
          onPress={() => props.onSelect?.(y)}
        />
      ))}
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
      {months.map((m) => (
        <Tree__GridCellPill_build
          label={`${m}月`}
          selected={props.selectedMonth === m}
          onPress={() => props.onSelect?.(m)}
        />
      ))}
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
      {days.map((d) => (
        <Tree__GridCellPill_build
          label={`${d}`}
          selected={props.selectedDay === d}
          onPress={() => props.onSelect?.(d)}
        />
      ))}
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
      {hours.map((h) => (
        <Tree__GridCellPill_build
          label={`${String(h).padStart(2, "0")}:00`}
          selected={props.selectedHour === h}
          onPress={() => props.onSelect?.(h)}
        />
      ))}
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
      {mins.map((min) => (
        <Tree__GridCellPill_build
          label={`:${String(min).padStart(2, "0")}`}
          selected={props.selectedMinute === min}
          onPress={() => props.onSelect?.(min)}
        />
      ))}
    </View>
  );
}

interface DateTimeRangeState {
  readonly tab: () => "year" | "month" | "day" | "hour" | "minute";
  readonly setTab: (next: "year" | "month" | "day" | "hour" | "minute") => void;
  readonly year: () => number;
  readonly setYear: (next: number) => void;
  readonly month: () => number;
  readonly setMonth: (next: number) => void;
  readonly day: () => number;
  readonly setDay: (next: number) => void;
  readonly hour: () => number;
  readonly setHour: (next: number) => void;
  readonly minute: () => number;
  readonly setMinute: (next: number) => void;
}

function createDateTimeRangeState(
  initial?: Partial<ExpressiveDateTimeRangeValue>,
): DateTimeRangeState {
  const now = new Date();
  const tab = signal<"year" | "month" | "day" | "hour" | "minute">("day");
  const year = signal(initial?.year ?? now.getFullYear());
  const month = signal(initial?.month ?? now.getMonth() + 1);
  const day = signal(initial?.day ?? now.getDate());
  const hour = signal(initial?.hour ?? 12);
  const minute = signal(initial?.minute ?? 0);
  return {
    tab,
    setTab: (v) => tab.set(v),
    year,
    setYear: (v) => year.set(v),
    month,
    setMonth: (v) => month.set(v),
    day,
    setDay: (v) => day.set(v),
    hour,
    setHour: (v) => hour.set(v),
    minute,
    setMinute: (v) => minute.set(v),
  };
}

function DateTimeRangeQuickPanels(props: { state: DateTimeRangeState }) {
  const theme = useVenireExpressiveTheme();
  const s = props.state;
  return (
    <View class="flex-col gap-[12px]">
      <Text class="text-[13px] font-semibold" style={{ color: theme().colors.primary }}>
        {`${s.year()}-${String(s.month()).padStart(2, "0")}-${String(s.day()).padStart(2, "0")} ${String(s.hour()).padStart(2, "0")}:${String(s.minute()).padStart(2, "0")}`}
      </Text>
      <ButtonGroup variant="connected" size="extraSmall" spacing={2} accessibilityLabel="时间维度切换">
        <ButtonGroupItem label="年" selected={s.tab() === "year"} onPress={() => s.setTab("year")} />
        <ButtonGroupItem label="月" selected={s.tab() === "month"} onPress={() => s.setTab("month")} />
        <ButtonGroupItem label="日" selected={s.tab() === "day"} onPress={() => s.setTab("day")} />
        <ButtonGroupItem label="时" selected={s.tab() === "hour"} onPress={() => s.setTab("hour")} />
        <ButtonGroupItem label="分" selected={s.tab() === "minute"} onPress={() => s.setTab("minute")} />
      </ButtonGroup>
      {s.tab() === "year" ? (
        <Tree__ExpressiveDateTimeRangeBodyState__buildYearGrid selectedYear={s.year()} onSelect={s.setYear} />
      ) : s.tab() === "month" ? (
        <Tree__ExpressiveDateTimeRangeBodyState__buildMonthGrid selectedMonth={s.month()} onSelect={s.setMonth} />
      ) : s.tab() === "day" ? (
        <Tree__ExpressiveDateTimeRangeBodyState__buildDayCalendar selectedDay={s.day()} onSelect={s.setDay} />
      ) : s.tab() === "hour" ? (
        <Tree__ExpressiveDateTimeRangeBodyState__buildHourGrid selectedHour={s.hour()} onSelect={s.setHour} />
      ) : (
        <Tree__ExpressiveDateTimeRangeBodyState__buildMinuteGrid selectedMinute={s.minute()} onSelect={s.setMinute} />
      )}
    </View>
  );
}

export function Tree__ExpressiveDateTimeRangeBodyState_build(
  props: ExpressiveDateTimeRangeDialogProps = {},
) {
  const state = createDateTimeRangeState(props.initial);

  return (
    <View class="flex-col gap-[12px]">
      <DateTimeRangeQuickPanels state={state} />
      <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
        {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
        <Button
          testID="datetime-range-confirm-btn"
          variant="filled"
          size="small"
          label="确定"
          onPress={() =>
            props.onConfirm?.({
              year: state.year(),
              month: state.month(),
              day: state.day(),
              hour: state.hour(),
              minute: state.minute(),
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
  const state = createDateTimeRangeState(props.initial);
  const title = props.title ?? "选择日期与时间范围";

  return (
    <Dialog
      testID="expressive-datetime-range-dialog"
      variant="basic"
      open={props.visible !== false}
      title={title}
      accessibilityLabel={title}
      closeOnBackdrop={true}
      onDismiss={props.onClose}
      actions={
        <>
          {props.onClose ? <Button variant="text" size="small" label="取消" onPress={props.onClose} /> : null}
          <Button
            testID="datetime-range-confirm-btn"
            variant="filled"
            size="small"
            label="确定"
            onPress={() =>
              props.onConfirm?.({
                year: state.year(),
                month: state.month(),
                day: state.day(),
                hour: state.hour(),
                minute: state.minute(),
              })
            }
          />
        </>
      }
    >
      <DateTimeRangeQuickPanels state={state} />
    </Dialog>
  );
}
